/** DRIFTLINE — core type definitions. */

export type NameSource = "fallback" | "ai" | "user";

export interface ResourceDef {
  tier: number;
  name: string;
  desc: string;
  color: string;
  source: NameSource;
}

export interface ResourceState {
  def: ResourceDef;
  amount: number;
}

export type BonusType = "dePerMile" | "prodMult" | "costMult" | "offlineCap";

export interface Bonus {
  type: BonusType;
  /** Fractional addend for mults (0.25 = +25%), hours for offlineCap. */
  value: number;
}

export type ModuleRole =
  | "collector"
  | "thruster"
  | "refinery"
  | "habitat"
  | "array"
  | "nav"
  | "forge"
  | "sanctum"
  | "gate"
  | "core";

export interface ModuleArchetype {
  id: string;
  role: ModuleRole;
  /** Human class label, e.g. "Collector Frame". Instances get unique names. */
  classLabel: string;
  /** Milestones that must be CLAIMED before this appears (0 = available at launch). */
  tierRequired: number;
  baseCostDE: number;
  costGrowth: number;
  /** Optional secondary cost in a resource tier. */
  extraCost?: { tier: number; base: number };
  produces?: { tier: number; perMin: number };
  bonus?: Bonus;
  max: number;
  /** Visual slot index on the ship (0..9). */
  slot: number;
  blurb: string;
  fallbackNames: string[];
}

export interface BuiltModule {
  uid: string;
  archetypeId: string;
  name: string;
  nameSource: NameSource;
}

export interface UpgradeDef {
  id: string;
  name: string;
  blurb: string;
  bonus: Bonus;
}

export interface Settings {
  apiKey: string;
  model: string;
  units: "mi" | "km";
  sim: boolean;
  simSpeedMph: number;
}

export interface GameState {
  version: number;
  shipName: string;
  totalMiles: number;
  de: number;
  lifetimeDe: number;
  resources: Record<number, ResourceState>;
  modules: BuiltModule[];
  /** Count of milestones whose threshold has been crossed. */
  milestonesReached: number;
  /** Count of milestones the player has claimed. Claim index = this value. */
  milestonesClaimed: number;
  /** Pending choose-one-of-three upgrade offer, or null. */
  upgradeOffer: UpgradeDef[] | null;
  /** Owned upgrade ids (stacking allowed — duplicates count). */
  upgrades: string[];
  lastSeen: number;
  settings: Settings;
}

export interface DerivedStats {
  dePerMile: number;
  prodMult: number;
  costMult: number;
  offlineCapHours: number;
  /** Production per minute keyed by resource tier. */
  perMin: Record<number, number>;
}

export interface GeoSample {
  lat: number;
  lon: number;
  accuracy: number;
  speedMps: number | null;
  timestamp: number;
}

export type TrackerStatus =
  | "off"
  | "acquiring"
  | "tracking"
  | "denied"
  | "unavailable"
  | "sim";
