---
status: design-intent
task: task-20261121T201432
---

# 手機版 /m 重新設計 — Index

**Spec:** [2026-11-23-mobile-station-design.md](2026-11-23-mobile-station-design.md)
**Planned at:** 4fce1a7cb

Mockup the user approved: `.fankeel/build/2026-11-22-mobile-station/prototype.html` — every screen the frontend groups build is drawn there; copy its structure, text and behaviour, not its inline styles (use `assets/station-v2/app.css` tokens and the existing station-ui components).

Do not touch, until the TODO 全表盤點 session lands: `scripts/station.js:700-800`, `station-ui/src/App.tsx` (`useStation`), `station-ui/src/lib/poll.js`.

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `/station/mobile.json` row `ask` | A | C | `ask: { questions: PQuestion[]; plain: string[] } \| null` — non-null exactly when the row's `gate` is true; `questions` is `s.pending.questions`, `plain` is `plainRows(report.gate.plain)` (`lib/mobile.js:307`), `[]` when the report has none |
| `/station/phone.json` `gate.report` | A | D | `gate.report: string \| null` — `reportOf(root, id).text` (`lib/mobile.js:289`), null when no report reads |
| `phone.say(root, sid, text, now, device)` | A | A | `say(root: string, sid: string, text: string, now: number, device?: string) → { ok: true, attached: boolean } \| { ok: false, code, reason }` — attaches first (`attach(root, sid, device \|\| 'phone', now)`) when not attached; `attached: true` when it did |
| `remote.PHONE_KEYS` | A | C | `new Set(['phone.hold', 'gate.station'])` — a paired phone may POST `/profile` `scope=project key=gate.station value=<seconds\|off>` |
| `MobileAsk` | B | C, D | `export function MobileAsk(p: { questions: PQuestion[]; plain: string[]; report: string \| null; compact?: boolean; disabled?: boolean; onSend(answers: Record<string, string>): void })` in `station-ui/src/components/MobileAsk.tsx`; `compact` = inbox row (one-tap for a single single-select question, no report); `onSend` gets one answer per question keyed by question text — multiSelect joined with `, `, 其他 as the typed text, an unanswered one as its option whose label ends in `(Recommended)` (or the first option) |
| `reportBlocks` | B | B, D | `export function reportBlocks(md: string): Block[]` in `station-ui/src/lib/mreport.ts`; `type Block = { kind: 'section'; title: string; body: Block[] } \| { kind: 'para'; text: string } \| { kind: 'list'; ordered: boolean; items: string[]; start?: number } \| { kind: 'table'; head: string[]; rows: string[][] } \| { kind: 'warn'; text: string }`; `foldable(md) → boolean` true when `md.length > 900` and 3+ sections that fold (sections that render inline — short `**標題：** 內文` ones — do not count); `start` is set only on an ordered list whose first number is not 1 |
| `PQuestion` | existing | B, C, D | `station-ui/src/components/MobileSession.tsx:18` — `{ question; header?; options: { label; description? }[]; multiSelect? }`; it stays in MobileSession.tsx and B, C import it as a type-only import |
| `/station/todos.json` | E | E | `GET /station/todos.json?root=<project root>[&task=<session id>]` (an entry belongs to a session when its registry entry lists it under `todo`, or the entry's text names the session's `task-<stamp>` build dir) → `{ todos: { id: string; title: string; state: 'ready' | 'decision' | 'blocked' | string; task: string | null }[] }`, open entries only, read with `lib/todo.js`; 404 for a root no registry lists; added to the peer GET allow-list in `lib/peers.js` |
| `MobileTodos` | E | C, D | `export function MobileTodos(p: { base?: string; root: string | null; machine?: string; task?: string /* session id */; empty: string })` in `station-ui/src/components/MobileTodos.tsx` — fetches `base + '/station/todos.json'`, draws one row per entry (title, state chip), `empty` when none; `root: null` (scope 全部專案) reads `/station/mobile.json` itself, fetches every distinct machine · root in its rows (peers through `/station/peer/<machine>`) and merges; with `machine` set, only that machine's roots. The wrapper is `data-block="m-todo"`; a caller adds no second one |
| `MobileSession` | D | C | `export function MobileSession(p: { id: string; machine?: string; back(): void })` — no `data` prop (station-data.js not read) |
| `MobileInbox` | C | C | `export function MobileInbox(p: { rows: MRow[]; scope: Scope; host: string; open(id: string, machine?: string): void })` (`host` = this station's machine name, so a peer's rows are told apart) in `station-ui/src/components/MobileInbox.tsx` |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A backend | [2026-11-23-mobile-station-a-backend.md](2026-11-23-mobile-station-a-backend.md) | §3 | `lib/phone.js`, `lib/remote.js`, `lib/mobile.js`, `scripts/station.js:1360-1400`, `tests/phone-say-attach.test.js`, `tests/mobile-ask.test.js`, `tests/remote-phone-keys.test.js`, `tests/phone.test.js`, `tests/station-phone.test.js`, `tests/remote-profile-keys.test.js`, `tests/mobile-model.test.js` | 250 | `/station/mobile.json` row `ask`, `/station/phone.json` `gate.report`, `phone.say`, `remote.PHONE_KEYS` | none |
| B ask | [2026-11-23-mobile-station-b-ask.md](2026-11-23-mobile-station-b-ask.md) | §2 | `station-ui/src/components/MobileAsk.tsx`, `station-ui/src/components/MobileAsk.test.tsx`, `station-ui/src/lib/mreport.ts`, `station-ui/src/lib/mreport.test.ts` | 700 | `MobileAsk`, `reportBlocks` | none |
| C shell | [2026-11-23-mobile-station-c-shell.md](2026-11-23-mobile-station-c-shell.md) | §1 (bottom bar, ☰, scope, back) | `station-ui/src/components/Mobile.tsx`, `station-ui/src/components/Mobile.test.tsx`, `station-ui/src/components/MobileInbox.tsx`, `station-ui/src/components/MobileInbox.test.tsx` | 750 | `MobileInbox` | A, B, D, E |
| D session | [2026-11-23-mobile-station-d-session.md](2026-11-23-mobile-station-d-session.md) | §1 (session page) | `station-ui/src/components/MobileSession.tsx`, `station-ui/src/components/MobileSession.test.tsx`, `station-ui/src/components/MobileFiles.tsx`, `station-ui/src/components/MobileFiles.test.tsx` | 700 | `MobileSession` | A, B, E |

| E todos | [2026-11-23-mobile-station-e-todos.md](2026-11-23-mobile-station-e-todos.md) | §1 (TODO tab and bottom tab data) | `lib/phonetodos.js`, `tests/phone-todos.test.js`, `lib/peers.js`, `scripts/station.js:1220-1230`, `station-ui/src/components/MobileTodos.tsx`, `station-ui/src/components/MobileTodos.test.tsx` | 400 | `/station/todos.json`, `MobileTodos` | none |
| F styles | [2026-11-23-mobile-station-f-styles.md](2026-11-23-mobile-station-f-styles.md) | §1, §2 (look of every new block) | `station-ui/src/components/Mobile.css`, `station-ui/src/components/MobileCss.test.tsx` | 400 | none | C, D, B |

build order: A, B and E at once; D after A, B, E; C after D (C renders `MobileSession` and reads its new props); F last.
