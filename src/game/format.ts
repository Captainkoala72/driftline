import { KM_PER_MILE } from "./constants";

const SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi"];

/** 1234 → "1.23K", 950 → "950", 1200000 → "1.20M". */
export function fmt(n: number): string {
  if (!isFinite(n)) return "∞";
  const neg = n < 0 ? "-" : "";
  n = Math.abs(n);
  if (n < 1000) {
    return neg + (n < 10 && n % 1 !== 0 ? n.toFixed(1) : Math.floor(n).toString());
  }
  let i = 0;
  while (n >= 1000 && i < SUFFIXES.length - 1) {
    n /= 1000;
    i++;
  }
  return neg + n.toFixed(n < 100 ? 2 : 1) + SUFFIXES[i];
}

/** Rate with sign, e.g. "+2.4/min". */
export function fmtRate(perMin: number): string {
  if (perMin <= 0) return "—";
  return `+${fmt(perMin)}/min`;
}

export function milesToUnits(miles: number, units: "mi" | "km"): number {
  return units === "km" ? miles * KM_PER_MILE : miles;
}

export function unitLabel(units: "mi" | "km"): string {
  return units === "km" ? "km" : "mi";
}

export function fmtDistance(miles: number, units: "mi" | "km", digits = 1): string {
  return milesToUnits(miles, units).toFixed(digits);
}

export function fmtSpeed(mph: number, units: "mi" | "km"): string {
  const v = units === "km" ? mph * KM_PER_MILE : mph;
  return `${Math.round(v)} ${units === "km" ? "km/h" : "mph"}`;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
