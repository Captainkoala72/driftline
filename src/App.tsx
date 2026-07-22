import { useCallback, useEffect, useRef, useState } from "react";
import { MilestoneTrack } from "./components/MilestoneTrack";
import { MilestoneModal, RenameModal, SettingsModal, UpgradeModal } from "./components/Modals";
import { ModuleDock } from "./components/ModuleDock";
import { Odometer } from "./components/Odometer";
import { ResourceRail } from "./components/ResourceRail";
import { Ship } from "./components/Ship";
import { Starfield } from "./components/Starfield";
import { StatusBar } from "./components/StatusBar";
import { MILESTONES } from "./game/constants";
import { uid } from "./game/format";
import { useGame } from "./game/state";
import type { BuiltModule, ModuleArchetype } from "./game/types";
import { inventResource, nameModule } from "./services/deepseek";
import { useDriveTracker } from "./services/geo";

interface Toast {
  id: string;
  text: string;
}

export default function App() {
  const { state, derived, dispatch, awayMs } = useGame();

  const [driving, setDriving] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [milestoneOpen, setMilestoneOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<
    { kind: "ship" } | { kind: "module"; module: BuiltModule } | null
  >(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const stateRef = useRef(state);
  stateRef.current = state;

  const toast = useCallback((text: string) => {
    const t = { id: uid(), text };
    setToasts((prev) => [...prev.slice(-2), t]);
    window.setTimeout(
      () => setToasts((prev) => prev.filter((x) => x.id !== t.id)),
      5000,
    );
  }, []);

  /* ------------------------------ Driving ------------------------------ */

  const onMiles = useCallback(
    (miles: number) => dispatch({ type: "DRIVE", miles }),
    [dispatch],
  );

  const tracker = useDriveTracker(
    driving,
    state.settings.sim,
    state.settings.simSpeedMph,
    { onMiles },
  );

  useEffect(() => {
    if (tracker.status === "denied") {
      toast("Location was denied. Allow it in browser settings, or turn on Simulated drive in Settings.");
    }
    if (tracker.status === "unavailable") {
      toast("No GPS here. Try Simulated drive in Settings to see the loop.");
    }
  }, [tracker.status, toast]);

  /* --------------------------- Welcome-back ---------------------------- */

  useEffect(() => {
    if (awayMs > 60_000 && stateRef.current.modules.some((m) => !!m)) {
      const hours = Math.min(awayMs / 3600_000, derived.offlineCapHours);
      if (hours >= 0.02) {
        toast(`Welcome back. The crew kept working for ${hours.toFixed(1)}h while you were away.`);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------- DeepSeek: resource discoveries ------------------- */

  const requestedTiers = useRef(new Set<number>());
  useEffect(() => {
    const { apiKey, model } = state.settings;
    if (!apiKey) return;
    for (let tier = 1; tier <= state.milestonesReached; tier++) {
      const res = state.resources[tier];
      if (!res || res.def.source !== "fallback") continue;
      if (requestedTiers.current.has(tier)) continue;
      requestedTiers.current.add(tier);
      const existing = Object.values(state.resources).map((r) => r.def.name);
      void inventResource(apiKey, model, tier, MILESTONES[tier - 1], existing).then(
        (def) => {
          if (def) dispatch({ type: "SET_RESOURCE_DEF", def });
          else requestedTiers.current.delete(tier); // allow retry next unlock
        },
      );
    }
  }, [state.milestonesReached, state.resources, state.settings, dispatch]);

  /* ----------------------- DeepSeek: module names ----------------------- */

  const handleBuild = useCallback(
    (arch: ModuleArchetype) => {
      const s = stateRef.current;
      const owned = s.modules.filter((m) => m.archetypeId === arch.id).length;
      const fallback =
        arch.fallbackNames[owned % arch.fallbackNames.length] +
        (owned >= arch.fallbackNames.length
          ? ` ${Math.floor(owned / arch.fallbackNames.length) + 1}`
          : "");
      const moduleUid = uid();
      dispatch({
        type: "BUILD",
        archetypeId: arch.id,
        moduleUid,
        name: fallback,
        nameSource: "fallback",
      });

      const { apiKey, model } = s.settings;
      if (!apiKey) return;
      const existing = s.modules.map((m) => m.name);
      void nameModule(apiKey, model, arch.classLabel, arch.blurb, s.shipName, existing).then(
        (name) => {
          if (name) {
            dispatch({ type: "RENAME_MODULE", moduleUid, name, source: "ai" });
          }
        },
      );
    },
    [dispatch],
  );

  /* -------------------------------- View -------------------------------- */

  const showOnboarding =
    state.totalMiles === 0 && state.modules.length === 0 && !driving;

  return (
    <div className="app">
      <header className="topbar">
        <span className="wordmark">DRIFTLINE</span>
        <button className="shipname" onClick={() => setRenameTarget({ kind: "ship" })}>
          {state.shipName}
          <span className="shipname-edit" aria-hidden="true">
            ✎
          </span>
        </button>
        <button
          className="btn-gear"
          onClick={() => setSettingsOpen(true)}
          aria-label="Settings"
        >
          ⚙
        </button>
      </header>

      <main className="scroll">
        <section className="hero">
          <Starfield speedMph={driving ? tracker.speedMph : 0} />
          <Ship speedMph={driving ? tracker.speedMph : 0} />
          <div className="hero-instruments">
            <Odometer miles={state.totalMiles} units={state.settings.units} />
            <span className="hero-rate mono">
              ⚡ {Math.round(derived.dePerMile)} DE / mile
            </span>
          </div>
        </section>

        {showOnboarding && (
          <p className="onboard">
            Mount the phone, tap <strong>Start drive</strong>, and every real mile
            feeds the colony. Your launch reserves cover the first build below.
          </p>
        )}

        <ResourceRail />
        <MilestoneTrack onClaim={() => setMilestoneOpen(true)} />
        <ModuleDock
          onBuild={handleBuild}
          onRename={(m) => setRenameTarget({ kind: "module", module: m })}
        />

        <p className="fineprint">
          Progress saves on this device. GPS counts miles only while the app is
          open on a drive.
        </p>
      </main>

      <StatusBar
        driving={driving}
        status={driving ? tracker.status : "off"}
        speedMph={tracker.speedMph}
        wakeLocked={tracker.wakeLocked}
        onToggle={() => setDriving((v) => !v)}
      />

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.text}
          </div>
        ))}
      </div>

      {milestoneOpen && <MilestoneModal onClose={() => setMilestoneOpen(false)} />}
      <UpgradeModal />
      {renameTarget && (
        <RenameModal target={renameTarget} onClose={() => setRenameTarget(null)} />
      )}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
