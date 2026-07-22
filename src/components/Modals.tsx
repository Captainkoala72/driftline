import { useEffect, useState, type ReactNode } from "react";
import { MILESTONES, MILESTONE_REWARD_FLAT, MILESTONE_REWARD_MULT } from "../game/constants";
import { fmt, fmtDistance, unitLabel } from "../game/format";
import { saveState, useGame } from "../game/state";
import type { BuiltModule } from "../game/types";

function Sheet({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose?: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="scrim" onClick={onClose}>
      <div
        className={`sheet ${wide ? "sheet-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <h2 className="sheet-title">{title}</h2>
          {onClose && (
            <button className="btn-x" onClick={onClose} aria-label="Close">
              ✕
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

/* --------------------------- Milestone claim --------------------------- */

export function MilestoneModal({ onClose }: { onClose: () => void }) {
  const { state, derived, dispatch } = useGame();
  const idx = state.milestonesClaimed;
  if (idx >= state.milestonesReached) return null;

  const miles = MILESTONES[idx];
  const tier = idx + 1;
  const res = state.resources[tier];
  const reward = Math.round(
    miles * derived.dePerMile * MILESTONE_REWARD_MULT + MILESTONE_REWARD_FLAT,
  );
  const units = state.settings.units;

  return (
    <Sheet title={`Milestone — ${fmtDistance(miles, units, 0)} ${unitLabel(units)}`}>
      <p className="sheet-sub">The colony charts a new material in your wake.</p>

      {res && (
        <div className="reveal" style={{ borderColor: res.def.color }}>
          <span className="reveal-kicker" style={{ color: res.def.color }}>
            New resource discovered
          </span>
          <span className="reveal-name" style={{ color: res.def.color }}>
            {res.def.name}
          </span>
          <p className="reveal-desc">{res.def.desc}</p>
          {res.def.source === "fallback" && state.settings.apiKey && (
            <p className="reveal-note">DeepSeek is still charting this one…</p>
          )}
        </div>
      )}

      <button
        className="btn-primary"
        onClick={() => {
          dispatch({ type: "CLAIM_MILESTONE" });
          onClose();
        }}
      >
        Claim {fmt(reward)} DE
      </button>
    </Sheet>
  );
}

/* ---------------------------- Upgrade choice ---------------------------- */

export function UpgradeModal() {
  const { state, dispatch } = useGame();
  if (!state.upgradeOffer) return null;

  return (
    <Sheet title="Choose one upgrade">
      <p className="sheet-sub">The engineers can pursue exactly one line of work.</p>
      <div className="upgrade-grid">
        {state.upgradeOffer.map((u) => (
          <button
            key={u.id}
            className="upgrade-card"
            onClick={() => dispatch({ type: "CHOOSE_UPGRADE", id: u.id })}
          >
            <span className="upgrade-name">{u.name}</span>
            <span className="upgrade-blurb">{u.blurb}</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/* ------------------------------- Rename -------------------------------- */

export function RenameModal({
  target,
  onClose,
}: {
  target: { kind: "ship" } | { kind: "module"; module: BuiltModule };
  onClose: () => void;
}) {
  const { state, dispatch } = useGame();
  const initial = target.kind === "ship" ? state.shipName : target.module.name;
  const [name, setName] = useState(initial);

  const commit = () => {
    if (target.kind === "ship") {
      dispatch({ type: "RENAME_SHIP", name });
    } else {
      dispatch({
        type: "RENAME_MODULE",
        moduleUid: target.module.uid,
        name,
        source: "user",
      });
    }
    onClose();
  };

  return (
    <Sheet
      title={target.kind === "ship" ? "Rename ship" : "Rename module"}
      onClose={onClose}
    >
      <input
        className="input"
        value={name}
        maxLength={28}
        autoFocus
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        aria-label="New name"
      />
      <button className="btn-primary" onClick={commit} disabled={!name.trim()}>
        Save name
      </button>
    </Sheet>
  );
}

/* ------------------------------- Settings ------------------------------- */

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useGame();
  const s = state.settings;
  const [showKey, setShowKey] = useState(false);
  const [importText, setImportText] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const exportSave = async () => {
    saveState(state);
    const raw = localStorage.getItem("driftline.save.v1") ?? "";
    try {
      await navigator.clipboard.writeText(raw);
      alert("Save copied to clipboard.");
    } catch {
      setImportText(raw);
    }
  };

  const importSave = () => {
    try {
      const parsed = JSON.parse(importText);
      if (parsed && typeof parsed === "object" && "version" in parsed) {
        dispatch({ type: "IMPORT", state: parsed });
        onClose();
      } else {
        alert("That doesn't look like a DRIFTLINE save.");
      }
    } catch {
      alert("Couldn't read that save string.");
    }
  };

  return (
    <Sheet title="Settings" onClose={onClose} wide>
      <div className="set-group">
        <span className="set-label">DeepSeek API key</span>
        <div className="set-row">
          <input
            className="input"
            type={showKey ? "text" : "password"}
            placeholder="sk-…"
            value={s.apiKey}
            onChange={(e) => dispatch({ type: "SET_SETTINGS", patch: { apiKey: e.target.value } })}
            aria-label="DeepSeek API key"
          />
          <button className="btn-ghost" onClick={() => setShowKey((v) => !v)}>
            {showKey ? "Hide" : "Show"}
          </button>
        </div>
        <p className="set-hint">
          Powers new resource discoveries and module names. Stored only in this
          browser. Leave blank to play fully offline with built-in content.
        </p>
      </div>

      <div className="set-group">
        <span className="set-label">Model</span>
        <input
          className="input"
          value={s.model}
          onChange={(e) => dispatch({ type: "SET_SETTINGS", patch: { model: e.target.value } })}
          aria-label="DeepSeek model"
        />
        <p className="set-hint">Default: deepseek-v4-pro</p>
      </div>

      <div className="set-group">
        <span className="set-label">Units</span>
        <div className="seg">
          {(["mi", "km"] as const).map((u) => (
            <button
              key={u}
              className={`seg-btn ${s.units === u ? "seg-on" : ""}`}
              onClick={() => dispatch({ type: "SET_SETTINGS", patch: { units: u } })}
            >
              {u === "mi" ? "Miles" : "Kilometers"}
            </button>
          ))}
        </div>
      </div>

      <div className="set-group">
        <div className="set-row set-row-between">
          <span className="set-label">Simulated drive</span>
          <button
            className={`toggle ${s.sim ? "toggle-on" : ""}`}
            role="switch"
            aria-checked={s.sim}
            onClick={() => dispatch({ type: "SET_SETTINGS", patch: { sim: !s.sim } })}
          >
            <span className="toggle-knob" />
          </button>
        </div>
        <p className="set-hint">
          Advances miles without GPS — for testing on a desk. Turn off for real
          drives.
        </p>
        {s.sim && (
          <label className="set-slider">
            <span className="mono">{s.simSpeedMph} mph</span>
            <input
              type="range"
              min={5}
              max={80}
              step={5}
              value={s.simSpeedMph}
              onChange={(e) =>
                dispatch({
                  type: "SET_SETTINGS",
                  patch: { simSpeedMph: Number(e.target.value) },
                })
              }
            />
          </label>
        )}
      </div>

      <div className="set-group">
        <span className="set-label">Save data</span>
        <div className="set-row">
          <button className="btn-ghost" onClick={exportSave}>
            Copy save
          </button>
          <button className="btn-ghost" onClick={importSave} disabled={!importText.trim()}>
            Import
          </button>
        </div>
        <textarea
          className="input input-area"
          placeholder="Paste a save string here to import"
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          aria-label="Save string"
        />
      </div>

      <div className="set-group">
        {confirmReset ? (
          <div className="set-row">
            <button
              className="btn-danger"
              onClick={() => {
                dispatch({ type: "RESET" });
                onClose();
              }}
            >
              Yes, wipe the colony
            </button>
            <button className="btn-ghost" onClick={() => setConfirmReset(false)}>
              Keep it
            </button>
          </div>
        ) : (
          <button className="btn-ghost btn-danger-ghost" onClick={() => setConfirmReset(true)}>
            Reset all progress…
          </button>
        )}
      </div>
    </Sheet>
  );
}
