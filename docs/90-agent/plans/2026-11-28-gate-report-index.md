---
status: design-intent
last_verified: 2026-11-28
task: task-20261127T211413
---

# gate 只印連結＋共用報告渲染器＋Pane SVG 進度條 — plan index

**Spec:** [2026-11-28-gate-report-design.md](2026-11-28-gate-report-design.md)
**Planned at:** 27f1c673b

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/mdhtml.js` `reportHtml` | B | C | `reportHtml(md: string) → { html: string, toc: Array<{ id: string, title: string }>, truncated: boolean }` — 去掉結尾 ```json gate``` 塊；無 `##` 時依結構切段，每段 `<section id="r-<n>">`；`html` 不超過 102400 bytes，超過時 `truncated: true` 且以 `<p class="md-cut">已截斷，全文見原稿</p>` 結尾；`path:line` 成 `<a class="md-ref" href="#/files?path=<encodeURIComponent(rel)>&mode=content&line=<n>">` |
| `lib/mdhtml.js` `mdToHtml` | B | B | `mdToHtml(md: string, svgs?: object) → string`，與 `lib/judgepage.js:66` 現行簽名相同，judgepage 改從 mdhtml 取用並照舊 export |
| gate 回應的 `html`、`toc` 欄 | B | C | `lib/gatereport.js` `read()` 回 `{ stage, path, text, gate, parts, html: string \| null, toc: Array<{id,title}> }`；`text` 為空時 `html: null, toc: []` |
| `lib/render.js` `gateLinks` | E | A | `gateLinks(serve: object, sessionId: string) → string[]`，簽名與 :299 現行相同：`['gate page: <url>f/<id>/gate', 'phone: <remote>m#/s/<id>/gate'?, GATE_LINKS_RULE]`，station 沒開回 `[]` |
| v3 `gateFrom` 的 `html` 欄 | B | C | `lib/station-v3-card.js` `gateFrom(...)` 回傳物件多一欄 `html: string \| null`，值同上 |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A links | [2026-11-28-gate-report-a-links.md](2026-11-28-gate-report-a-links.md) | §1 | `scripts/await.js`, `lib/stages.js`, `lib/profile.js`, `hooks/gate.js`, `skills/fankeel-survey/SKILL.md`, `skills/fankeel-land/SKILL.md`, `skills/fankeel-ask/SKILL.md`, `skills/registry.json`, `docs/01-guide/profile.md`, `tests/await-gate-rules.test.js`, `tests/await.test.js`, `tests/await-idle-fresh.test.js`, `tests/stages.test.js`, `tests/survey-gate-url.test.js`, `tests/profile.test.js`, `tests/inject-machine.test.js`, `tests/render-machine.test.js` | 250 | none | none |
| B renderer | [2026-11-28-gate-report-b-renderer.md](2026-11-28-gate-report-b-renderer.md) | §2, §3 server half | `lib/mdhtml.js`, `lib/judgepage.js`, `lib/gatereport.js`, `lib/station-v3-card.js`, `tests/mdhtml.test.js`, `tests/gatereport.test.js` | 500 | `reportHtml`, `mdToHtml`, gate 回應 `html`/`toc`, v3 `gateFrom.html` | none |
| C gate page | [2026-11-28-gate-report-c-page.md](2026-11-28-gate-report-c-page.md) | §3 client half | `station-ui/src/components/GatePage.tsx`, `station-ui/src/components/GatePage.css`, `station-ui/src/components/GatePage.test.tsx`, `station-ui/src/v3/task/GatePage.tsx`, `assets/station-v2/`, `assets/station-v3/` | 400 | none | B |
| E inject | [2026-11-28-gate-report-e-inject.md](2026-11-28-gate-report-e-inject.md) | §1 bullet 2 | `lib/render.js`, `tests/brief.test.js`, `tests/render.test.js`, `tests/gate-links.test.js` | 80 | `gateLinks`（簽名不變） | none |
| D pane | [2026-11-28-gate-report-d-pane.md](2026-11-28-gate-report-d-pane.md) | §4, §5 | `hooks/pane.ts`, `hooks/pane-svg.ts`, `hooks/pane-status.ts`, `tests/pane-v3-overview.test.js`, `tests/pane-multi-group.test.js` | 300 | none | none |

build order: B, D, E 同時；A 等 E；C 等 B
