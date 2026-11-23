---
status: design-intent
task: task-20261121T201432
---

# 手機版 /m 重新設計 — design

**Mockup (approved by the user 11-23, 「方向可以」):** `.fankeel/build/2026-11-22-mobile-station/prototype.html`
**Design record:** `.fankeel/build/task-20261121T201432/design.md` (`## Situation` Q1–Q5, `## Shell, final`), research in `research-nav.md`, real-ask samples in `scratch/real/samples.json`.

## What the user gets

On the phone they can do what Claude mobile does — read a session's conversation, type a reply, answer an AskUserQuestion — and on top of that the fankeel layer: the gate's `plain` block, stage progress, the task's TODO, and skills one tap away.

## Shell

- Bottom bar: 等你 · Sessions · TODO · 回顧. Home is the 等你 inbox; a simple gate is answered on the row (with 復原).
- ☰ top-left holds only the secondary: 範圍, 檔案, 設定 (配對, 機器, JUSSAY, 深淺色), 關於.
- Scope = a machine · project chip opening a sheet (machine state, pinned, recent, search). Default 全部機器 · 全部專案. Rows carry project and machine tags and an online dot; an off machine's rows show `was` and no answer buttons.
- Session page is pushed: `← 任務名 •••`; tabs 對話 · 進度 · Diff · 派工 · TODO; reply box at the bottom with a quick row 問判官 · 下一站 · 全部 skill; ••• holds 交還電腦 and 停止.
- Nothing opens from a screen edge (Android gesture nav = back). Back closes one level at a time through history entries.

## Asks and long content (from 846 real asks)

- Gate report: `plain` block first; headings fold into an outline when the report is over 900 characters with 3+ sections, plus 全部展開; every ⚠ note in one fold.
- A markdown table wider than the phone becomes two-line rows with no field dropped, first 3 rows shown.
- A long stem: the asking sentence becomes the heading, the rest clamps to 3 lines.
- Option descriptions clamp to 2 lines and expand when picked.
- 2–4 questions in one call: a numbered answered/unanswered strip, one question per page, a review page (沒選的照建議), one send.
- multiSelect shows checkboxes; 其他 opens a text box.
- The answer strip and the send button stay pinned in the thumb zone however long the report is.

## Backend the shell needs

1. `/phone/say` without attach: sending a reply attaches the session first (`lib/phone.js:68` refuses with 409 today).
2. `/answer` for an AskUserQuestion that is not a fankeel gate, and a free-text 其他 answer (`scripts/station.js:1490` needs `handoff.readPending`, which only a gate `hooks/gate.js` holds has).
3. `/station/mobile.json` carries what the inbox draws — the waiting ask's questions and its report — so /m stops reading the 11 MB `station-data.js`.
4. Peers: every write goes through `/station/peer/<machine>/…` (`lib/peers.js:173` allow-list already holds `/answer`, `/phone/say`, `/phone/attach`, `/station/stop`).

## Out of scope

- The 讀取中 stopgap (TODO 全表盤點 session); do not touch `scripts/station.js:758`, `station-ui/src/App.tsx` `useStation`, `station-ui/src/lib/poll.js` until it lands.
- Voice input through JUSSAY (`docs/90-agent/todo/station-ui-22.md`, decision).
- Starting a new task from the phone: the prototype draws it; whether the station can start one is unverified and decided at plan.

## Done when

- `MobileAsk.test.tsx`: a 4-question ask sends all four answers in one POST `/answer`, and an unanswered one goes as its recommended option — fails today (no such component), passes after.
- `lib/phone.js` test: `say()` on a session the phone has not attached returns `ok: true` — fails today (409).
- `lib/mobile.js` test: a mobile.json row whose session waits at an ask carries `questions` — fails today.
- The user opens the built /m on their phone and approves the screens.
