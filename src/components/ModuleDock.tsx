import { ARCHETYPES } from "../game/constants";
import { fmt, fmtRate } from "../game/format";
import { buildCost, canAfford, moduleCount, useGame } from "../game/state";
import type { BuiltModule, ModuleArchetype } from "../game/types";

interface Props {
  onBuild: (arch: ModuleArchetype) => void;
  onRename: (m: BuiltModule) => void;
}

/**
 * The build list. Each unlocked archetype is one card: what it does, what
 * it costs, what you own. Building is a single tap; renaming is a tap on
 * any docked instance.
 */
export function ModuleDock({ onBuild, onRename }: Props) {
  const { state } = useGame();
  const unlocked = ARCHETYPES.filter((a) => a.tierRequired <= state.milestonesClaimed);
  const nextLocked = ARCHETYPES.find((a) => a.tierRequired === state.milestonesClaimed + 1);

  return (
    <section className="dock">
      <div className="dock-head">
        <span className="section-label">Module dock</span>
        <span className="dock-count mono">{state.modules.length} docked</span>
      </div>

      {unlocked.map((arch) => {
        const count = moduleCount(state, arch.id);
        const cost = buildCost(state, arch.id);
        const affordable = canAfford(state, arch.id);
        const maxed = count >= arch.max;
        const owned = state.modules.filter((m) => m.archetypeId === arch.id);
        const effect = arch.produces
          ? `${fmtRate(arch.produces.perMin)} ${
              state.resources[arch.produces.tier]?.def.name ?? `tier-${arch.produces.tier}`
            }`
          : arch.blurb;

        return (
          <article className={`card ${maxed ? "card-maxed" : ""}`} key={arch.id}>
            <div className="card-top">
              <div className="card-id">
                <h3 className="card-class">{arch.classLabel}</h3>
                <p className="card-effect">{arch.produces ? effect : arch.blurb}</p>
              </div>
              <button
                className="btn-build"
                disabled={!affordable || maxed}
                onClick={() => onBuild(arch)}
              >
                {maxed ? (
                  "Max"
                ) : (
                  <>
                    <span className="btn-build-label">Build</span>
                    <span className="btn-build-cost mono">
                      {fmt(cost.de)} DE
                      {cost.extra &&
                        ` + ${fmt(cost.extra.amount)} ${
                          state.resources[cost.extra.tier]?.def.name ?? ""
                        }`}
                    </span>
                  </>
                )}
              </button>
            </div>

            {owned.length > 0 && (
              <div className="card-owned">
                {owned.map((m) => (
                  <button
                    key={m.uid}
                    className={`tag ${m.nameSource === "ai" ? "tag-ai" : ""}`}
                    onClick={() => onRename(m)}
                    title="Tap to rename"
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            )}
          </article>
        );
      })}

      {nextLocked && (
        <div className="card card-locked">
          <span className="lock-glyph" aria-hidden="true">
            ◇
          </span>
          <p>
            <strong>{nextLocked.classLabel}</strong> unlocks at the next milestone.
          </p>
        </div>
      )}
    </section>
  );
}
