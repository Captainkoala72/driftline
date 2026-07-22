import { milesToUnits, unitLabel } from "../game/format";

const DIGITS = "0123456789";

function Reel({ digit }: { digit: number }) {
  return (
    <span className="odo-reel">
      <span className="odo-strip" style={{ transform: `translateY(${-digit}em)` }}>
        {DIGITS.split("").map((d) => (
          <span key={d}>{d}</span>
        ))}
      </span>
    </span>
  );
}

/**
 * Mechanical odometer: five integer reels, one tenth reel.
 * Leading zeros stay lit-but-dim, like a real instrument cluster.
 */
export function Odometer({ miles, units }: { miles: number; units: "mi" | "km" }) {
  const value = Math.min(99999.9, milesToUnits(miles, units));
  const str = value.toFixed(1).padStart(7, "0"); // "00042.7"
  const ints = str.slice(0, 5).split("").map(Number);
  const tenth = Number(str.slice(6));
  const firstLive = ints.findIndex((d) => d !== 0);

  return (
    <div className="odometer" role="status" aria-label={`${value.toFixed(1)} ${unitLabel(units)} traveled`}>
      <div className="odo-reels">
        {ints.map((d, i) => (
          <span key={i} className={firstLive === -1 || i < firstLive ? "odo-dim" : ""}>
            <Reel digit={d} />
          </span>
        ))}
        <span className="odo-dot">.</span>
        <span className="odo-tenth">
          <Reel digit={tenth} />
        </span>
      </div>
      <span className="odo-unit">{unitLabel(units)}</span>
    </div>
  );
}
