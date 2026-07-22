import { fmtSpeed } from "../game/format";
import { useGame } from "../game/state";
import type { TrackerStatus } from "../game/types";

interface Props {
  driving: boolean;
  status: TrackerStatus;
  speedMph: number;
  wakeLocked: boolean;
  onToggle: () => void;
}

const STATUS_TEXT: Record<TrackerStatus, string> = {
  off: "GPS idle",
  acquiring: "Acquiring fix…",
  tracking: "GPS lock",
  denied: "GPS denied",
  unavailable: "GPS unavailable",
  sim: "Simulated",
};

/**
 * The cockpit strip. One big control — START DRIVE / END DRIVE — plus the
 * three facts that matter mid-drive: fix status, speed, screen lock.
 */
export function StatusBar({ driving, status, speedMph, wakeLocked, onToggle }: Props) {
  const { state } = useGame();
  const bad = status === "denied" || status === "unavailable";

  return (
    <footer className="hud">
      <button
        className={`btn-drive ${driving ? "btn-drive-on" : ""}`}
        onClick={onToggle}
      >
        {driving ? "End drive" : "Start drive"}
      </button>

      <div className="hud-facts">
        <span className={`hud-dot ${driving ? (bad ? "dot-bad" : "dot-good") : ""}`} />
        <span className="hud-status">{STATUS_TEXT[status]}</span>
        <span className="hud-speed mono">
          {driving ? fmtSpeed(speedMph, state.settings.units) : "—"}
        </span>
        <span
          className={`hud-wake ${driving && wakeLocked ? "wake-on" : ""}`}
          title={wakeLocked ? "Screen will stay awake" : "Screen may sleep"}
        >
          ◉
        </span>
      </div>
    </footer>
  );
}
