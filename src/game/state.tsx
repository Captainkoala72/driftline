import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from "react";
import {
  ARCHETYPE_BY_ID,
  BASE_DE_PER_MILE,
  BASE_OFFLINE_CAP_HOURS,
  DEFAULT_SHIP_NAME,
  FALLBACK_RESOURCES,
  MILESTONES,
  MILESTONE_REWARD_FLAT,
  MILESTONE_REWARD_MULT,
  SAVE_KEY,
  SAVE_VERSION,
  STARTING_DE,
  UPGRADE_POOL,
} from "./constants";
import type {
  BuiltModule,
  DerivedStats,
  GameState,
  NameSource,
  ResourceDef,
  Settings,
  UpgradeDef,
} from "./types";

/* ============================== INITIAL ============================== */

const DEFAULT_SETTINGS: Settings = {
  apiKey: "",
  model: "deepseek-v4-pro",
  units: "mi",
  sim: false,
  simSpeedMph: 45,
};

export function freshState(): GameState {
  return {
    version: SAVE_VERSION,
    shipName: DEFAULT_SHIP_NAME,
    totalMiles: 0,
    de: STARTING_DE,
    lifetimeDe: STARTING_DE,
    resources: {},
    modules: [],
    milestonesReached: 0,
    milestonesClaimed: 0,
    upgradeOffer: null,
    upgrades: [],
    lastSeen: Date.now(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

/* ============================== DERIVED ============================== */

export function computeDerived(s: GameState): DerivedStats {
  let deAdd = 0;
  let prodAdd = 0;
  let costCut = 0;
  let offlineAdd = 0;

  for (const m of s.modules) {
    const a = ARCHETYPE_BY_ID[m.archetypeId];
    if (!a?.bonus) continue;
    if (a.bonus.type === "dePerMile") deAdd += a.bonus.value;
    if (a.bonus.type === "prodMult") prodAdd += a.bonus.value;
  }
  for (const id of s.upgrades) {
    const u = UPGRADE_POOL.find((x) => x.id === id);
    if (!u) continue;
    if (u.bonus.type === "dePerMile") deAdd += u.bonus.value;
    if (u.bonus.type === "prodMult") prodAdd += u.bonus.value;
    if (u.bonus.type === "costMult") costCut += u.bonus.value;
    if (u.bonus.type === "offlineCap") offlineAdd += u.bonus.value;
  }

  const prodMult = 1 + prodAdd;
  const perMin: Record<number, number> = {};
  for (const m of s.modules) {
    const a = ARCHETYPE_BY_ID[m.archetypeId];
    if (!a?.produces) continue;
    perMin[a.produces.tier] = (perMin[a.produces.tier] ?? 0) + a.produces.perMin * prodMult;
  }

  return {
    dePerMile: BASE_DE_PER_MILE * (1 + deAdd),
    prodMult,
    costMult: Math.max(0.4, 1 - costCut),
    offlineCapHours: BASE_OFFLINE_CAP_HOURS + offlineAdd,
    perMin,
  };
}

export function moduleCount(s: GameState, archetypeId: string): number {
  let n = 0;
  for (const m of s.modules) if (m.archetypeId === archetypeId) n++;
  return n;
}

export function buildCost(
  s: GameState,
  archetypeId: string,
): { de: number; extra?: { tier: number; amount: number } } {
  const a = ARCHETYPE_BY_ID[archetypeId];
  const d = computeDerived(s);
  const n = moduleCount(s, archetypeId);
  const de = Math.ceil(a.baseCostDE * Math.pow(a.costGrowth, n) * d.costMult);
  if (!a.extraCost) return { de };
  return {
    de,
    extra: {
      tier: a.extraCost.tier,
      amount: Math.ceil(a.extraCost.base * Math.pow(a.costGrowth, n) * d.costMult),
    },
  };
}

export function canAfford(s: GameState, archetypeId: string): boolean {
  const c = buildCost(s, archetypeId);
  if (s.de < c.de) return false;
  if (c.extra && (s.resources[c.extra.tier]?.amount ?? 0) < c.extra.amount) return false;
  return true;
}

function ensureResource(s: GameState, tier: number): GameState {
  if (s.resources[tier]) return s;
  const def = FALLBACK_RESOURCES[tier - 1] ?? {
    tier,
    name: `Stratum ${tier}`,
    desc: "An uncharted material.",
    color: "#eaf0fc",
    source: "fallback" as NameSource,
  };
  return { ...s, resources: { ...s.resources, [tier]: { def: { ...def }, amount: 0 } } };
}

function rollUpgradeOffer(): UpgradeDef[] {
  const pool = [...UPGRADE_POOL];
  const out: UpgradeDef[] = [];
  while (out.length < 3 && pool.length) {
    out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return out;
}

/* ============================== ACTIONS ============================== */

export type Action =
  | { type: "TICK"; seconds: number }
  | { type: "DRIVE"; miles: number }
  | { type: "BUILD"; archetypeId: string; moduleUid: string; name: string; nameSource: NameSource }
  | { type: "CLAIM_MILESTONE" }
  | { type: "CHOOSE_UPGRADE"; id: string }
  | { type: "RENAME_MODULE"; moduleUid: string; name: string; source: NameSource }
  | { type: "RENAME_SHIP"; name: string }
  | { type: "SET_RESOURCE_DEF"; def: ResourceDef }
  | { type: "SET_SETTINGS"; patch: Partial<Settings> }
  | { type: "OFFLINE_GAINS"; ms: number }
  | { type: "IMPORT"; state: GameState }
  | { type: "RESET" };

export function reducer(s: GameState, a: Action): GameState {
  switch (a.type) {
    case "TICK": {
      const d = computeDerived(s);
      const tiers = Object.keys(d.perMin);
      if (!tiers.length) return s;
      let next = s;
      const resources = { ...s.resources };
      for (const t of tiers) {
        const tier = Number(t);
        next = ensureResource(next, tier);
        const cur = next.resources[tier] ?? resources[tier];
        resources[tier] = {
          ...cur,
          amount: cur.amount + (d.perMin[tier] / 60) * a.seconds,
        };
      }
      return { ...next, resources: { ...next.resources, ...resources } };
    }

    case "DRIVE": {
      if (a.miles <= 0) return s;
      const d = computeDerived(s);
      const gained = a.miles * d.dePerMile;
      let next: GameState = {
        ...s,
        totalMiles: s.totalMiles + a.miles,
        de: s.de + gained,
        lifetimeDe: s.lifetimeDe + gained,
      };
      while (
        next.milestonesReached < MILESTONES.length &&
        next.totalMiles >= MILESTONES[next.milestonesReached]
      ) {
        next = ensureResource(next, next.milestonesReached + 1);
        next = { ...next, milestonesReached: next.milestonesReached + 1 };
      }
      return next;
    }

    case "BUILD": {
      const arch = ARCHETYPE_BY_ID[a.archetypeId];
      if (!arch) return s;
      if (moduleCount(s, a.archetypeId) >= arch.max) return s;
      if (arch.tierRequired > s.milestonesClaimed) return s;
      if (!canAfford(s, a.archetypeId)) return s;
      const cost = buildCost(s, a.archetypeId);
      let next: GameState = { ...s, de: s.de - cost.de };
      if (cost.extra) {
        const r = next.resources[cost.extra.tier];
        next = {
          ...next,
          resources: {
            ...next.resources,
            [cost.extra.tier]: { ...r, amount: r.amount - cost.extra.amount },
          },
        };
      }
      if (arch.produces) next = ensureResource(next, arch.produces.tier);
      const built: BuiltModule = {
        uid: a.moduleUid,
        archetypeId: a.archetypeId,
        name: a.name,
        nameSource: a.nameSource,
      };
      return { ...next, modules: [...next.modules, built] };
    }

    case "CLAIM_MILESTONE": {
      if (s.milestonesClaimed >= s.milestonesReached) return s;
      const idx = s.milestonesClaimed;
      const d = computeDerived(s);
      const reward =
        MILESTONES[idx] * d.dePerMile * MILESTONE_REWARD_MULT + MILESTONE_REWARD_FLAT;
      let next = ensureResource(s, idx + 1);
      next = {
        ...next,
        de: next.de + reward,
        lifetimeDe: next.lifetimeDe + reward,
        milestonesClaimed: idx + 1,
        upgradeOffer: rollUpgradeOffer(),
      };
      return next;
    }

    case "CHOOSE_UPGRADE": {
      if (!s.upgradeOffer) return s;
      if (!s.upgradeOffer.some((u) => u.id === a.id)) return s;
      return { ...s, upgrades: [...s.upgrades, a.id], upgradeOffer: null };
    }

    case "RENAME_MODULE": {
      const name = a.name.trim().slice(0, 28);
      if (!name) return s;
      return {
        ...s,
        modules: s.modules.map((m) =>
          m.uid === a.moduleUid && (a.source !== "ai" || m.nameSource === "fallback")
            ? { ...m, name, nameSource: a.source }
            : m,
        ),
      };
    }

    case "RENAME_SHIP": {
      const name = a.name.trim().slice(0, 24).toUpperCase();
      return name ? { ...s, shipName: name } : s;
    }

    case "SET_RESOURCE_DEF": {
      const cur = s.resources[a.def.tier];
      if (!cur) return s;
      // AI content only replaces fallback content; never a player edit.
      if (a.def.source === "ai" && cur.def.source !== "fallback") return s;
      return {
        ...s,
        resources: { ...s.resources, [a.def.tier]: { ...cur, def: a.def } },
      };
    }

    case "SET_SETTINGS":
      return { ...s, settings: { ...s.settings, ...a.patch } };

    case "OFFLINE_GAINS": {
      const d = computeDerived(s);
      const capped = Math.min(a.ms, d.offlineCapHours * 3600_000);
      if (capped <= 0) return s;
      return reducer(s, { type: "TICK", seconds: capped / 1000 });
    }

    case "IMPORT":
      return { ...a.state, lastSeen: Date.now() };

    case "RESET": {
      const settings = s.settings; // keep API key & prefs through resets
      return { ...freshState(), settings };
    }

    default:
      return s;
  }
}

/* ============================ PERSISTENCE ============================ */

export function loadState(): { state: GameState; awayMs: number } {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: freshState(), awayMs: 0 };
    const parsed = JSON.parse(raw) as GameState;
    if (parsed.version !== SAVE_VERSION) return { state: freshState(), awayMs: 0 };
    const awayMs = Math.max(0, Date.now() - (parsed.lastSeen ?? Date.now()));
    return {
      state: {
        ...freshState(),
        ...parsed,
        settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
        lastSeen: Date.now(),
      },
      awayMs,
    };
  } catch {
    return { state: freshState(), awayMs: 0 };
  }
}

export function saveState(s: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...s, lastSeen: Date.now() }));
  } catch {
    /* storage full or unavailable — play on */
  }
}

/* ============================== CONTEXT ============================== */

interface Store {
  state: GameState;
  derived: DerivedStats;
  dispatch: Dispatch<Action>;
  awayMs: number;
}

const GameContext = createContext<Store | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(loadState, []);
  const [state, dispatch] = useReducer(reducer, initial.state);
  const derived = useMemo(() => computeDerived(state), [state]);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Grant capped offline production once on boot.
  useEffect(() => {
    if (initial.awayMs > 60_000) {
      dispatch({ type: "OFFLINE_GAINS", ms: initial.awayMs });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 1 Hz production tick.
  useEffect(() => {
    const id = window.setInterval(() => dispatch({ type: "TICK", seconds: 1 }), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Autosave.
  useEffect(() => {
    const id = window.setInterval(() => saveState(stateRef.current), 5000);
    const onHide = () => saveState(stateRef.current);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);

  const value = useMemo(
    () => ({ state, derived, dispatch, awayMs: initial.awayMs }),
    [state, derived, initial.awayMs],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): Store {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside <GameProvider>");
  return ctx;
}
