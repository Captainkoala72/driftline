import { useMemo } from "react";
import { ARCHETYPES } from "../game/constants";
import { moduleCount, useGame } from "../game/state";
import type { ModuleRole } from "../game/types";

/**
 * The living ship — DRIFTLINE's signature element.
 *
 * A blueprint-style line-art spacecraft drawn along a central spine.
 * Every module archetype owns a hull slot; building one docks it with a
 * glow animation, milestones weld structural rings around the hull, and
 * the thruster plume answers the real speed of the car.
 */

const SLOTS: { x: number; y: number; side: -1 | 1 }[] = [
  { x: 92, y: 148, side: -1 },
  { x: 228, y: 148, side: 1 },
  { x: 92, y: 196, side: -1 },
  { x: 228, y: 196, side: 1 },
  { x: 92, y: 244, side: -1 },
  { x: 228, y: 244, side: 1 },
  { x: 92, y: 292, side: -1 },
  { x: 228, y: 292, side: 1 },
  { x: 92, y: 340, side: -1 },
  { x: 228, y: 340, side: 1 },
];

function NodeShape({ role }: { role: ModuleRole }) {
  switch (role) {
    case "collector": // open hex intake
      return (
        <>
          <polygon points="-16,0 -8,-14 8,-14 16,0 8,14 -8,14" />
          <line x1="-8" y1="-6" x2="8" y2="-6" />
          <line x1="-10" y1="0" x2="10" y2="0" />
          <line x1="-8" y1="6" x2="8" y2="6" />
        </>
      );
    case "thruster": // chevron stack
      return (
        <>
          <polyline points="-14,-10 0,-2 14,-10" />
          <polyline points="-14,0 0,8 14,0" />
          <polyline points="-14,10 0,18 14,10" />
        </>
      );
    case "refinery": // stacked kiln
      return (
        <>
          <rect x="-13" y="-16" width="26" height="10" rx="2" />
          <rect x="-15" y="-3" width="30" height="10" rx="2" />
          <rect x="-11" y="10" width="22" height="8" rx="2" />
          <line x1="0" y1="-16" x2="0" y2="-22" />
        </>
      );
    case "habitat": // dome on deck
      return (
        <>
          <path d="M -15 6 A 15 15 0 0 1 15 6" />
          <line x1="-18" y1="6" x2="18" y2="6" />
          <line x1="-8" y1="6" x2="-8" y2="-6" />
          <line x1="8" y1="6" x2="8" y2="-6" />
          <circle cx="0" cy="-2" r="2.5" />
        </>
      );
    case "array": // dish + mast
      return (
        <>
          <path d="M -14 -6 A 16 16 0 0 1 14 -6" />
          <line x1="0" y1="-14" x2="0" y2="14" />
          <line x1="-9" y1="14" x2="9" y2="14" />
          <circle cx="0" cy="-16" r="2.5" />
        </>
      );
    case "nav": // compass diamond
      return (
        <>
          <polygon points="0,-16 12,0 0,16 -12,0" />
          <circle cx="0" cy="0" r="4" />
          <line x1="0" y1="-16" x2="0" y2="-22" />
        </>
      );
    case "forge": // pressure furnace
      return (
        <>
          <polygon points="-14,12 0,-16 14,12" />
          <line x1="-8" y1="4" x2="8" y2="4" />
          <circle cx="0" cy="7" r="2.5" />
        </>
      );
    case "sanctum": // ring within ring
      return (
        <>
          <circle cx="0" cy="0" r="15" />
          <circle cx="0" cy="0" r="8" />
          <line x1="0" y1="-15" x2="0" y2="-8" />
        </>
      );
    case "gate": // far door
      return (
        <>
          <path d="M -13 14 L -13 -4 A 13 13 0 0 1 13 -4 L 13 14" />
          <line x1="-17" y1="14" x2="17" y2="14" />
          <line x1="0" y1="14" x2="0" y2="-10" />
        </>
      );
    case "core": // concentric heart
      return (
        <>
          <circle cx="0" cy="0" r="16" />
          <circle cx="0" cy="0" r="10" />
          <circle cx="0" cy="0" r="4" className="fill-glow" />
        </>
      );
  }
}

export function Ship({ speedMph }: { speedMph: number }) {
  const { state } = useGame();

  const thrust = speedMph >= 45 ? 3 : speedMph >= 10 ? 2 : speedMph >= 1 ? 1 : 0;

  const nodes = useMemo(
    () =>
      ARCHETYPES.map((a) => ({
        arch: a,
        count: moduleCount(state, a.id),
        unlocked: a.tierRequired <= state.milestonesClaimed,
        slot: SLOTS[a.slot],
      })),
    [state],
  );

  const rings = state.milestonesClaimed;

  return (
    <svg
      className="ship"
      viewBox="0 0 320 480"
      role="img"
      aria-label={`${state.shipName} — ${state.modules.length} modules docked`}
    >
      <defs>
        <filter id="glowAmber" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id="flame" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--thrust)" stopOpacity="0.95" />
          <stop offset="70%" stopColor="var(--thrust)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--thrust)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Structural rings — one welded on per claimed milestone */}
      <g className="ship-rings">
        {Array.from({ length: rings }, (_, i) => (
          <ellipse
            key={i}
            className="ring"
            cx="160"
            cy="244"
            rx={54 + i * 17}
            ry={128 + i * 24}
            style={{ animationDelay: `${i * 0.4}s` }}
          />
        ))}
      </g>

      {/* Command pod */}
      <g className="ship-line">
        <polygon points="160,58 182,108 138,108" />
        <path d="M 160 74 A 9 9 0 1 1 159.9 74" className="cockpit" />
        <line x1="138" y1="108" x2="150" y2="118" />
        <line x1="182" y1="108" x2="170" y2="118" />
      </g>

      {/* Spine with ribs */}
      <g className="ship-line ship-spine">
        <line x1="150" y1="118" x2="150" y2="382" />
        <line x1="170" y1="118" x2="170" y2="382" />
        {Array.from({ length: 14 }, (_, i) => (
          <line key={i} x1="150" y1={130 + i * 19} x2="170" y2={130 + i * 19} />
        ))}
      </g>

      {/* Engine bell */}
      <g className="ship-line">
        <polygon points="150,382 170,382 184,414 136,414" />
        <line x1="142" y1="422" x2="178" y2="422" />
      </g>

      {/* Thruster plume */}
      <g className={`plume plume-${thrust}`}>
        <path d="M 148 424 Q 160 486 172 424 Z" fill="url(#flame)" />
        <path d="M 153 424 Q 160 462 167 424 Z" fill="url(#flame)" className="plume-inner" />
      </g>

      {/* Module nodes */}
      {nodes.map(({ arch, count, unlocked, slot }) => {
        if (!unlocked) return null;
        const spineX = slot.side === -1 ? 150 : 170;
        const strutEnd = slot.x + slot.side * -1 * 20;
        return (
          <g key={arch.id}>
            <line
              className={count > 0 ? "strut" : "strut ghost"}
              x1={spineX}
              y1={slot.y}
              x2={strutEnd}
              y2={slot.y}
            />
            {count > 0 ? (
              <g transform={`translate(${slot.x} ${slot.y})`} filter="url(#glowAmber)">
                <g key={`built-${count}`} className="node docked">
                  <NodeShape role={arch.role} />
                  {count > 1 && (
                    <text className="node-count" x="0" y="30" textAnchor="middle">
                      ×{count}
                    </text>
                  )}
                </g>
              </g>
            ) : (
              <g transform={`translate(${slot.x} ${slot.y})`}>
                <g className="node ghost">
                  <NodeShape role={arch.role} />
                </g>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
