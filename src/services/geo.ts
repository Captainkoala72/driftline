import { useEffect, useRef, useState } from "react";
import {
  MAX_ACCURACY_M,
  MAX_SPEED_MPS,
  MIN_STEP_M,
} from "../game/constants";
import type { GeoSample, TrackerStatus } from "../game/types";

const EARTH_R = 6371000; // meters

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(a)));
}

const METERS_PER_MILE = 1609.344;

interface TrackerCallbacks {
  /** Fired with each accepted movement delta. */
  onMiles: (miles: number) => void;
}

interface Tracker {
  status: TrackerStatus;
  speedMph: number;
  wakeLocked: boolean;
}

/**
 * Real-mile drive tracker.
 *
 * - GPS mode: geolocation watchPosition + haversine with jitter filtering
 *   (bad accuracy, teleports, and parked-car wander are all rejected).
 * - Sim mode: advances miles at a fixed speed for desktop testing / demos.
 * - Holds a screen Wake Lock while active so a dash-mounted phone stays lit.
 */
export function useDriveTracker(
  active: boolean,
  sim: boolean,
  simSpeedMph: number,
  callbacks: TrackerCallbacks,
): Tracker {
  const [status, setStatus] = useState<TrackerStatus>("off");
  const [speedMph, setSpeedMph] = useState(0);
  const [wakeLocked, setWakeLocked] = useState(false);

  const cbRef = useRef(callbacks);
  cbRef.current = callbacks;
  const lastRef = useRef<GeoSample | null>(null);
  const wakeRef = useRef<{ release?: () => Promise<void> } | null>(null);

  // ---- Wake Lock -------------------------------------------------------
  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    const acquire = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> };
        };
        if (!nav.wakeLock) return;
        const lock = await nav.wakeLock.request("screen");
        if (cancelled) {
          void lock.release();
          return;
        }
        wakeRef.current = lock;
        setWakeLocked(true);
      } catch {
        setWakeLocked(false);
      }
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") void acquire();
    };

    void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void wakeRef.current?.release?.();
      wakeRef.current = null;
      setWakeLocked(false);
    };
  }, [active]);

  // ---- Simulation mode -------------------------------------------------
  useEffect(() => {
    if (!active || !sim) return;
    setStatus("sim");
    setSpeedMph(simSpeedMph);
    const TICK_MS = 1000;
    const id = window.setInterval(() => {
      cbRef.current.onMiles(simSpeedMph / 3600);
    }, TICK_MS);
    return () => {
      window.clearInterval(id);
      setSpeedMph(0);
      setStatus("off");
    };
  }, [active, sim, simSpeedMph]);

  // ---- GPS mode --------------------------------------------------------
  useEffect(() => {
    if (!active || sim) return;
    if (!("geolocation" in navigator)) {
      setStatus("unavailable");
      return;
    }
    setStatus("acquiring");
    lastRef.current = null;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const sample: GeoSample = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          accuracy: pos.coords.accuracy ?? 999,
          speedMps: pos.coords.speed,
          timestamp: pos.timestamp,
        };
        setStatus("tracking");

        // Reject low-quality fixes outright.
        if (sample.accuracy > MAX_ACCURACY_M) return;

        const last = lastRef.current;
        if (!last) {
          lastRef.current = sample;
          return;
        }

        const dtSec = (sample.timestamp - last.timestamp) / 1000;
        if (dtSec <= 0) return;

        const meters = haversineMeters(last.lat, last.lon, sample.lat, sample.lon);
        const impliedMps = meters / dtSec;

        // Teleport (tunnel exit, tower handoff) — resync, count nothing.
        if (impliedMps > MAX_SPEED_MPS) {
          lastRef.current = sample;
          setSpeedMph(0);
          return;
        }

        // Parked-car wander — keep the old anchor so drift can't accumulate.
        if (meters < Math.min(MIN_STEP_M, sample.accuracy)) {
          setSpeedMph(
            sample.speedMps != null ? Math.max(0, sample.speedMps) * 2.23694 : 0,
          );
          return;
        }

        lastRef.current = sample;
        cbRef.current.onMiles(meters / METERS_PER_MILE);
        const mps = sample.speedMps != null ? sample.speedMps : impliedMps;
        setSpeedMph(Math.max(0, mps) * 2.23694);
      },
      (err) => {
        setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable");
        setSpeedMph(0);
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 },
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
      lastRef.current = null;
      setSpeedMph(0);
      setStatus("off");
    };
  }, [active, sim]);

  return { status, speedMph, wakeLocked };
}
