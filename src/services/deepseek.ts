import type { ResourceDef } from "../game/types";

/**
 * DeepSeek V4 content service.
 *
 * The API is only ever used for CONTENT (names, flavor) — never for the
 * economy math — so the game is fully playable offline or with no key.
 * Model default: "deepseek-v4-pro" (the deepseek-chat / deepseek-reasoner
 * aliases retire July 24, 2026).
 */

const ENDPOINT = "https://api.deepseek.com/chat/completions";

interface ChatOpts {
  apiKey: string;
  model: string;
  system: string;
  user: string;
  maxTokens?: number;
}

async function chat(opts: ChatOpts): Promise<string | null> {
  if (!opts.apiKey.trim()) return null;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20_000);
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${opts.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: opts.model || "deepseek-v4-pro",
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.user },
        ],
        max_tokens: opts.maxTokens ?? 300,
        temperature: 1.1,
      }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const text: unknown = data?.choices?.[0]?.message?.content;
    return typeof text === "string" ? text : null;
  } catch {
    return null;
  }
}

function extractJson(text: string): unknown {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/**
 * Invent the next exotic resource tier. Returns null on any failure —
 * the caller keeps the built-in fallback definition.
 */
export async function inventResource(
  apiKey: string,
  model: string,
  tier: number,
  milestoneMiles: number,
  existingNames: string[],
): Promise<ResourceDef | null> {
  const raw = await chat({
    apiKey,
    model,
    system:
      "You invent exotic sci-fi resources for an idle game about a spacecraft " +
      "colony powered by real miles driven. Respond with ONLY a JSON object, " +
      "no prose, no markdown fences.",
    user:
      `Invent resource tier ${tier}, unlocked after ${milestoneMiles} real miles. ` +
      `Higher tiers are stranger and more precious. Avoid these existing names: ` +
      `${existingNames.join(", ") || "none"}. ` +
      `Return JSON: {"name": "1-3 words", "desc": "one evocative sentence under 90 chars", ` +
      `"color": "#RRGGBB bright enough to read on a near-black background"}`,
  });
  if (!raw) return null;
  const obj = extractJson(raw) as { name?: unknown; desc?: unknown; color?: unknown } | null;
  if (!obj || typeof obj.name !== "string" || !obj.name.trim()) return null;
  const name = obj.name.trim().slice(0, 26);
  const desc =
    typeof obj.desc === "string" && obj.desc.trim()
      ? obj.desc.trim().slice(0, 96)
      : "An uncharted material.";
  const color =
    typeof obj.color === "string" && HEX.test(obj.color.trim()) ? obj.color.trim() : "#eaf0fc";
  return { tier, name, desc, color, source: "ai" };
}

/**
 * Name a newly built module in-theme. Returns null on any failure —
 * the caller keeps the fallback name.
 */
export async function nameModule(
  apiKey: string,
  model: string,
  classLabel: string,
  blurb: string,
  shipName: string,
  existingNames: string[],
): Promise<string | null> {
  const raw = await chat({
    apiKey,
    model,
    system:
      "You name modules aboard a spacecraft colony in an idle game. Names are " +
      "short, evocative, and unique. Respond with ONLY a JSON object, no prose.",
    user:
      `The ship is called "${shipName}". Name a newly built "${classLabel}" ` +
      `(${blurb}). Avoid these existing names: ${existingNames.join(", ") || "none"}. ` +
      `Return JSON: {"name": "1-3 words, no quotes inside"}`,
    maxTokens: 120,
  });
  if (!raw) return null;
  const obj = extractJson(raw) as { name?: unknown } | null;
  if (!obj || typeof obj.name !== "string" || !obj.name.trim()) return null;
  return obj.name.trim().slice(0, 28);
}
