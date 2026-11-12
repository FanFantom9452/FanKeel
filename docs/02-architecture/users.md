---
status: current
last_verified: 2026-11-13
source_of_truth: .fankeel/render.json, assets/station/index.html, lib/station.js, scripts/station.js, station-ui/package.json, lib/remote.js
---

# Users

fankeel keeps long Claude Code tasks on a route of stages; its front end is the station, a page on this machine listing every session and the gate each one waits at.

## Frame

- Framework and components: two fronts. The station's pages are plain HTML, CSS and JavaScript under `assets/station/`, and the root `package.json` has no `dependencies`. Station v2, at `/v2`, is built from `station-ui/` (React 19.3.1, Vite 8.3.8, Tailwind 4.3.5, Radix, cmdk, Sonner and Vaul, all `devDependencies` of `station-ui/package.json`) into `assets/station-v2/` by `npm run build` there; nothing under `station-ui/` ships.
- Shell: the station page's header (`.mast` in `assets/station/index.html`: brand, crumbs, search, language, appearance, bell), its side nav `aside#nav` and footer; a session's focus page at `/f/<id>/gate` and `/f/<id>/plan` (`focusShell` in `lib/station.js`); the phone page at `/m`; and station v2 at `/v2` (`assets/station-v2/index.html`), which a paired phone reaching it through the tailnet is sent on to `/m` from unless it asks `?full=1` (`lib/remote.js`).

## Roles

| role | the problem it comes to solve | the three things it sees first | most frequent task: entry → steps → done (steps) | cannot see or do |
|---|---|---|---|---|
| guest | which of my sessions needs me now, and what it is asking | the sessions waiting at a gate; each one's task and stage; the gate countdown float, which carries the question and its options | answer a gate: any station page → pick an option on the floating gate countdown, sent as `POST /answer` only while the hook holds the gate on the station (1); without the float, home → the session → 關卡 → option (3); on the phone at `/m`, 首頁 or 等你 → tap the gate card (`data-action="open-gate"`) → pick and 送出 in the sheet (2) | nothing hidden on this machine — the station serves its one user; through the tailnet a paired phone is refused the loopback-only routes (`remote.policy`) |

roles ↔ render.json: match
