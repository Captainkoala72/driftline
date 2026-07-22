import { MILESTONES } from "../game/constants";
import { fmtDistance, unitLabel } from "../game/format";
import { useGame } from "../game/state";

/**
 * Progress toward the next milestone, plus a pulsing claim banner when a
 * reward is waiting. One glanceable strip — no reading required at 60 mph.
 */
export function MilestoneTrack({ onClaim }: { onClaim: () => void }) {
  const { state } = useGame();
  const units = state.settings.units;
  const claimable = state.milestonesClaimed < state.milestonesReached;
  const nextIdx = state.milestonesReached;
  const done = nextIdx >= MILESTONES.length;

  if (claimable) {
    const miles = MILESTONES[state.milestonesClaimed];
    return (
      <button className="claim-banner" onClick={onClaim}>
        <span className="claim-kicker">Milestone reached</span>
        <span className="claim-title">
          {fmtDistance(miles, units, 0)} {unitLabel(units)} — tap to claim
        </span>
      </button>
    );
  }

  if (done) {
    return (
      <div className="milestone">
        <div className="milestone-head">
          <span className="section-label">Milestones</span>
          <span className="milestone-next mono">All charted. Keep driving.</span>
        </div>
        <div className="track">
          <div className="track-fill" style={{ width: "100%" }} />
        </div>
      </div>
    );
  }

  const target = MILESTONES[nextIdx];
  const prev = nextIdx > 0 ? MILESTONES[nextIdx - 1] : 0;
  const pct = Math.min(
    100,
    Math.max(0, ((state.totalMiles - prev) / (target - prev)) * 100),
  );

  return (
    <div className="milestone">
      <div className="milestone-head">
        <span className="section-label">Next milestone</span>
        <span className="milestone-next mono">
          {fmtDistance(state.totalMiles, units, 1)} / {fmtDistance(target, units, 0)}{" "}
          {unitLabel(units)}
        </span>
      </div>
      <div className="track" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className="track-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
