---
status: current
last_verified: 2026-11-18
source_of_truth: .fankeel/render.json, station-ui/src/components/Shell.tsx, assets/station-v2/index.html, lib/station.js, scripts/station.js, station-ui/package.json, lib/remote.js, hooks/pane.ts, lib/overview-fields.json, hooks/pane-svg.ts
---

# Users

fankeel keeps long Claude Code tasks on a route of stages; its front end is the station, a page on this machine listing every session and the gate each one waits at.

nature: tool, app

## Frame

- Framework and components: the station is built from `station-ui/` (React 19.3.1, Vite 8.3.8, Tailwind 4.3.5, Radix, cmdk, Sonner and Vaul, all `devDependencies` of `station-ui/package.json`) into `assets/station-v2/` by `npm run build` there; nothing under `station-ui/` ships, and the root `package.json` has no `dependencies`. The plain HTML, CSS and JavaScript pages that came before it left in the 2026-11-17 cutover; since then both `/` and `/v2` serve the React station.
- Shell: the React station's frame, `Shell` in `station-ui/src/components/Shell.tsx` — one full-width top bar (the project switch, the four tabs 現在, 工作, 檔案 and 回顧, the live dot, the bell with the gates waiting, ⌘K search and the 偏好 gear) and no side nav, with appearance and the old footer facts under 偏好 (`PrefsNav`, `About`); the phone page at `/m`; and the page that holds it, `assets/station-v2/index.html` at `/v2`, which a paired phone reaching it through the tailnet is sent on to `/m` from unless it asks `?full=1` (`lib/remote.js`). The phone page at `/m` has four tabs, 等你, Sessions, TODO and 回顧, and opens a session from its row.
- Pane: inside Claude Code itself, the fankeel mod (`hooks/pane.ts`) draws one side pane on the terminal and on Claude Desktop.
  Desktop has six tabs (`TABS` in `hooks/pane-status.ts`), each opening with the one question it answers.
  Overview asks does this session need me now, and agents asks who is running, for how long, who sent whom.
  Shell asks which background commands still run and how they ended, and tasks asks what is left on the plan.
  Notes asks what was written down, and spend asks where the money went.
  On the spend tab the money is a ring split by kind; pressing a kind dims the others and lists that kind's agents under the ring.
  Each shows its $ and share, largest first, and the ×, Esc or a second press on the kind closes the list.
  The pills carry their counts and never truncate.
  Since 2026-11-17 it is the mod's only drawing.
  The two rows above the prompt (the Band) are no longer drawn.
  What they held is in the Pane's overview, in the order of `lib/overview-fields.json`.
  That order is the gate with its seconds left, the files another session also holds, and away.
  Next is the task with its route as a station timeline, then ctx / 5h / 7d, the counts and the spend.
  Every overview block but the clash carries a › and opens its tab; the gate opens the station's gate page (`#/s/<id>/gate`).
  The agents tab folds each agent's own agents away at its chevron and marks one quiet past ten minutes as stalled.
  The overview's TODO block comes right after the summary rows: a ring split by state with the total in it, drawn whether or not the station runs.
  A session with no task entry gets no ring (`hooks/pane-svg.ts:1129`).
  With the station up each state's row opens the station's TODO group.
  With it off the rows are plain, and one dim line says 開監控站後，點一類看清單.
  The foot is a status bar two rows high.
  Its first row holds 模型 with the model, 思考 with the effort as a five-step bar, and 遠端, the Remote Control chip.
  The chip is a dot when connected, a hollow ring when not, and a dashed ring where the session file cannot be read; the version follows when it fits.
  Its second row holds the station button, 監控站, or a dashed slot saying 監控站沒開 · 輸入 /fankeel when no station runs.
  The language button, EN, sits beside it.
  Short of width the version drops first (to row 2's left edge, or away), then the remote icon.
  Then the model name is cut in its middle before 思考 drops, and again before 模型 drops, which goes last.
  Remote Control and the mobile app draw no mod (`PLACES` in `hooks/pane.ts`); there the phone page `/m` shows the same overview fields.

## Roles

| role | the problem it comes to solve | the three things it sees first | most frequent task: entry → steps → done (steps) | cannot see or do |
|---|---|---|---|---|
| guest | which of my sessions needs me now, and what it is asking | the sessions waiting at a gate; each one's task and stage; the gate countdown float, which carries the question and its options | answer a gate: any station page → pick an option on the floating gate countdown, sent as `POST /answer` only while the hook holds the gate on the station (1); without the float, home → the session → 關卡 → option (3); on the phone at `/m`, 等你 → a one-question single-select gate is answered on its row (the row button or a left swipe, with 5 s to 復原) (2); any other gate → open the session page → tap its gate bar → pick an option in the sheet (3) | nothing hidden on this machine — the station serves its one user; through the tailnet a paired phone is refused the loopback-only routes (`remote.policy`) |

roles ↔ render.json: match

## Screens

- 現在 (Now: the sessions waiting at a gate and what is running, on one screen) — kind: dashboard
- 工作 (Work: a task card with its tabs Diff, Gate, Dispatch, Trail and Chat, and the drawer of changed files)
- 檔案 (Files: the tree, search, content and diff against HEAD, and editing)
- 回顧 (Review: overview, dashboard, explore and spend over tasks and versions) — kind: dashboard
- 偏好 (Preferences: the settings page, moved into the frame as it was)
- /m 等你 (phone: the sessions waiting at a gate, answered on the row where one question is enough) — kind: phone-home
- /m Sessions (phone: every open session, grouped 等你, 在跑 and 停著, each row with its project, machine and online dot)
- /m TODO (phone: the project's TODO list)
- /m 回顧 (phone: the tasks that finished)
- /m session (phone: one session, its chat, its changed files, and a gate bar that opens the options)
- /m ☰ menu (phone: 範圍 to switch the project scope, 檔案 to read a changed file, 設定 and 關於)
- Pane overview (the side pane inside Claude Code: does this session need me now) — kind: dashboard
