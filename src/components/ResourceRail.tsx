import { fmt, fmtRate } from "../game/format";
import { useGame } from "../game/state";

/**
 * Horizontal rail of everything the ship holds. Distance Energy leads;
 * discovered exotic tiers follow in their own colors. Tap a chip to read
 * its DeepSeek-written description.
 */
export function ResourceRail() {
  const { state, derived } = useGame();
  const tiers = Object.keys(state.resources)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <div className="rail" role="list" aria-label="Resources">
      <div className="chip chip-de" role="listitem">
        <span className="chip-dot" style={{ background: "var(--thrust)" }} />
        <div className="chip-body">
          <span className="chip-name">Distance Energy</span>
          <span className="chip-amt mono">{fmt(state.de)}</span>
        </div>
        <span className="chip-rate mono">{derived.dePerMile.toFixed(0)}/mi</span>
      </div>

      {tiers.map((t) => {
        const r = state.resources[t];
        const rate = derived.perMin[t] ?? 0;
        return (
          <details className="chip" role="listitem" key={t}>
            <summary>
              <span className="chip-dot" style={{ background: r.def.color }} />
              <div className="chip-body">
                <span className="chip-name" style={{ color: r.def.color }}>
                  {r.def.name}
                </span>
                <span className="chip-amt mono">{fmt(r.amount)}</span>
              </div>
              <span className="chip-rate mono">{fmtRate(rate)}</span>
            </summary>
            <p className="chip-desc">{r.def.desc}</p>
          </details>
        );
      })}
    </div>
  );
}
