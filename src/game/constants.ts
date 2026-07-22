import type { ModuleArchetype, ResourceDef, UpgradeDef } from "./types";

/* ================================ TUNING ================================ */

export const SAVE_KEY = "driftline.save.v1";
export const SAVE_VERSION = 1;

/** Distance Energy earned per mile before multipliers. */
export const BASE_DE_PER_MILE = 10;
/** Launch reserves so the first build is reachable in the driveway. */
export const STARTING_DE = 25;
/** Base offline production cap, in hours. */
export const BASE_OFFLINE_CAP_HOURS = 4;
/** Milestone claim reward: miles × dePerMile × this, plus flat. */
export const MILESTONE_REWARD_MULT = 2;
export const MILESTONE_REWARD_FLAT = 100;

/** Mile thresholds. Each claimed milestone unlocks resource tier index+1. */
export const MILESTONES = [5, 25, 100, 500, 2000, 8000, 30000, 100000];

export const KM_PER_MILE = 1.60934;

/* ============================ GPS FILTERING ============================= */

/** Ignore fixes with worse horizontal accuracy than this (meters). */
export const MAX_ACCURACY_M = 60;
/** Ignore jumps implying more than this (m/s ≈ 145 mph) — GPS teleports. */
export const MAX_SPEED_MPS = 65;
/** Ignore micro-movements below this (meters) — parked-car drift. */
export const MIN_STEP_M = 12;

/* ============================== RESOURCES =============================== */

/** Tier 0 is Distance Energy itself, rendered separately. Tiers 1+ below. */
export const FALLBACK_RESOURCES: ResourceDef[] = [
  {
    tier: 1,
    name: "Ferrite Dust",
    desc: "Micrometeorite grit swept from the hull lanes.",
    color: "#b8c4d9",
    source: "fallback",
  },
  {
    tier: 2,
    name: "Cryo Helium",
    desc: "Superfluid coolant harvested from shadowed ice.",
    color: "#86d7ff",
    source: "fallback",
  },
  {
    tier: 3,
    name: "Ion Glass",
    desc: "Vitrified plasma residue. It hums, faintly.",
    color: "#9f8cff",
    source: "fallback",
  },
  {
    tier: 4,
    name: "Tachyon Silk",
    desc: "Threads of causality spun slightly ahead of the ship.",
    color: "#ff9de0",
    source: "fallback",
  },
  {
    tier: 5,
    name: "Chrono Amber",
    desc: "Fossilized seconds. Warm to the touch.",
    color: "#ffb03a",
    source: "fallback",
  },
  {
    tier: 6,
    name: "Void Chorale",
    desc: "A standing wave that remembers every road so far.",
    color: "#7cffc4",
    source: "fallback",
  },
  {
    tier: 7,
    name: "Singularity Seed",
    desc: "A pocket of collapsed spacetime, politely contained.",
    color: "#ffd166",
    source: "fallback",
  },
  {
    tier: 8,
    name: "Axiom Prime",
    desc: "The last resource. Everything else was practice.",
    color: "#ffffff",
    source: "fallback",
  },
];

/* =============================== MODULES ================================ */

export const ARCHETYPES: ModuleArchetype[] = [
  {
    id: "collector",
    role: "collector",
    classLabel: "Collector Frame",
    tierRequired: 0,
    baseCostDE: 30,
    costGrowth: 1.55,
    produces: { tier: 1, perMin: 2 },
    max: 12,
    slot: 0,
    blurb: "Sweeps the lane for tier-1 material while you roll.",
    fallbackNames: ["Dust Scoop", "Lane Skimmer", "Grit Harrow", "Mote Rake"],
  },
  {
    id: "thruster",
    role: "thruster",
    classLabel: "Thruster Vane",
    tierRequired: 0,
    baseCostDE: 60,
    costGrowth: 1.6,
    bonus: { type: "dePerMile", value: 0.2 },
    max: 10,
    slot: 1,
    blurb: "+20% Distance Energy per mile, each.",
    fallbackNames: ["Ion Vane", "Kestrel Fin", "Drift Blade", "Tailwind Spur"],
  },
  {
    id: "refinery",
    role: "refinery",
    classLabel: "Refinery Stack",
    tierRequired: 1,
    baseCostDE: 180,
    costGrowth: 1.6,
    extraCost: { tier: 1, base: 40 },
    produces: { tier: 2, perMin: 0.8 },
    max: 10,
    slot: 2,
    blurb: "Distills tier-2 resource from raw haul.",
    fallbackNames: ["Cold Crucible", "Frost Still", "Helix Kiln", "Pale Furnace"],
  },
  {
    id: "habitat",
    role: "habitat",
    classLabel: "Habitat Ring",
    tierRequired: 1,
    baseCostDE: 250,
    costGrowth: 1.7,
    bonus: { type: "prodMult", value: 0.1 },
    max: 8,
    slot: 3,
    blurb: "Crew morale: +10% all production, each.",
    fallbackNames: ["Meridian Ring", "Garden Torus", "Quiet Deck", "Aurora Hall"],
  },
  {
    id: "array",
    role: "array",
    classLabel: "Field Array",
    tierRequired: 2,
    baseCostDE: 900,
    costGrowth: 1.6,
    extraCost: { tier: 2, base: 25 },
    produces: { tier: 3, perMin: 0.4 },
    max: 8,
    slot: 4,
    blurb: "Condenses tier-3 resource from the wake.",
    fallbackNames: ["Wake Antenna", "Glass Trellis", "Ion Loom", "Signal Orchard"],
  },
  {
    id: "nav",
    role: "nav",
    classLabel: "Nav Beacon",
    tierRequired: 2,
    baseCostDE: 1200,
    costGrowth: 1.7,
    bonus: { type: "dePerMile", value: 0.5 },
    max: 6,
    slot: 5,
    blurb: "Charts faster lanes: +50% DE per mile, each.",
    fallbackNames: ["Polaris Pin", "Lodestar Mast", "Compass Rose", "Waypoint Spire"],
  },
  {
    id: "forge",
    role: "forge",
    classLabel: "Deep Forge",
    tierRequired: 3,
    baseCostDE: 5200,
    costGrowth: 1.65,
    extraCost: { tier: 3, base: 18 },
    produces: { tier: 4, perMin: 0.2 },
    max: 6,
    slot: 6,
    blurb: "Weaves tier-4 resource under pressure.",
    fallbackNames: ["Anvil Heart", "Silk Press", "Ember Vault", "Gravity Loom"],
  },
  {
    id: "sanctum",
    role: "sanctum",
    classLabel: "Sanctum Deck",
    tierRequired: 3,
    baseCostDE: 8000,
    costGrowth: 1.8,
    bonus: { type: "prodMult", value: 0.25 },
    max: 5,
    slot: 7,
    blurb: "Focus and ritual: +25% all production, each.",
    fallbackNames: ["Still Point", "Observatory Nave", "Zenith Chapel", "Long Room"],
  },
  {
    id: "gate",
    role: "gate",
    classLabel: "Gate Segment",
    tierRequired: 4,
    baseCostDE: 30000,
    costGrowth: 1.7,
    extraCost: { tier: 4, base: 12 },
    produces: { tier: 5, perMin: 0.1 },
    max: 5,
    slot: 8,
    blurb: "A door that only opens at highway speed. Yields tier-5.",
    fallbackNames: ["Thresh Arch", "Amber Gate", "Latch of Hours", "Far Door"],
  },
  {
    id: "core",
    role: "core",
    classLabel: "Deep Core",
    tierRequired: 5,
    baseCostDE: 120000,
    costGrowth: 2.0,
    extraCost: { tier: 5, base: 8 },
    bonus: { type: "prodMult", value: 1.0 },
    max: 3,
    slot: 9,
    blurb: "The colony's heart: +100% all production, each.",
    fallbackNames: ["First Light", "Deep Chord", "Origin Bloom"],
  },
];

export const ARCHETYPE_BY_ID: Record<string, ModuleArchetype> = Object.fromEntries(
  ARCHETYPES.map((a) => [a.id, a]),
);

/* =============================== UPGRADES =============================== */

export const UPGRADE_POOL: UpgradeDef[] = [
  {
    id: "fairings",
    name: "Aerodynamic Fairings",
    blurb: "+25% Distance Energy per mile.",
    bonus: { type: "dePerMile", value: 0.25 },
  },
  {
    id: "slipstream",
    name: "Slipstream Charter",
    blurb: "+50% Distance Energy per mile.",
    bonus: { type: "dePerMile", value: 0.5 },
  },
  {
    id: "coolant",
    name: "Coolant Loops",
    blurb: "+25% production from all modules.",
    bonus: { type: "prodMult", value: 0.25 },
  },
  {
    id: "drones",
    name: "Autonomous Drones",
    blurb: "+50% production from all modules.",
    bonus: { type: "prodMult", value: 0.5 },
  },
  {
    id: "frames",
    name: "Modular Frames",
    blurb: "−12% build costs (stacks, floor 40%).",
    bonus: { type: "costMult", value: 0.12 },
  },
  {
    id: "sleep",
    name: "Deep Sleep Buffers",
    blurb: "+4 hours offline production cap.",
    bonus: { type: "offlineCap", value: 4 },
  },
];

/* ============================ SHIP NAME POOL ============================ */

export const DEFAULT_SHIP_NAME = "WAYFARER-01";
