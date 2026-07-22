# DRIFTLINE

**A distance-powered idle colony. Real miles driven are the only engine.**

Mount the phone on the dash, tap **Start drive**, and every real mile feeds
Distance Energy into your ship. Spend it on modules that produce exotic
resources while you roll. Milestones weld new structural rings onto the hull
and unlock stranger tiers of material — invented on the fly by DeepSeek V4.

Three taps run the whole game: **claim a milestone**, **choose one upgrade**,
**rename a module** (or the ship). Everything else happens because you drove.

---

## Deploy to Google AI Studio (recommended)

1. Push this folder to a GitHub repository.
2. In [Google AI Studio](https://aistudio.google.com) → **Build**, import the
   repo. `metadata.json` already requests **geolocation** frame permission.
3. Open the app on your phone. Allow location when prompted.

## Run locally

```bash
npm install
npm run dev        # local dev server
npm run build      # type-check + production build to dist/
```

Geolocation requires a secure context: `localhost` works, plain-IP LAN
addresses generally don't. AI Studio's hosted URL is HTTPS, so phones are
happy there.

## DeepSeek setup (optional — the game runs fully without it)

Open **⚙ Settings** in-app and paste your DeepSeek API key.

- Model default: **`deepseek-v4-pro`** (the legacy `deepseek-chat` /
  `deepseek-reasoner` aliases retire July 24, 2026).
- The key is stored only in your browser's localStorage and sent only to
  `api.deepseek.com`.
- DeepSeek generates **content only** — new resource tiers as you hit
  milestones, and names for freshly built modules. All economy math is local,
  and built-in fallback content covers every tier, so no key / no signal /
  API outage never blocks play.
- AI names never overwrite anything you've renamed yourself.

## Driving notes

- GPS counts miles only while the app is **open and tracking**. A Wake Lock
  keeps the screen lit while a drive is active (the ◉ turns green).
- The tracker rejects bad fixes: poor accuracy (>60 m), GPS teleports, and
  parked-car wander are all filtered, so idling at a red light earns nothing
  and costs nothing.
- No GPS at your desk? **Settings → Simulated drive** advances miles at a
  chosen speed so you can feel the whole loop before the first real trip.
- Passenger seats, buses, and trains count too. It's distance energy, not
  driver energy.

## Save data

Progress autosaves to this device every 5 seconds and on tab switch. Module
production continues while you're away, capped at 4 h (extendable via the
*Deep Sleep Buffers* upgrade). **Settings → Copy save / Import** moves a
colony between devices.

## Tuning

All economy knobs live in `src/game/constants.ts`: DE per mile, milestone
thresholds, module costs and growth rates, upgrade pool, offline cap, and
GPS filter strictness.

## Stack

React 18 + TypeScript + Vite. No other runtime dependencies. Design system
in `src/styles.css`; the growing blueprint ship is hand-drawn SVG in
`src/components/Ship.tsx`.
