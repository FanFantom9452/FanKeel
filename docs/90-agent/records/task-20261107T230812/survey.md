# TODO 全表盤點 11-08 (2) — survey

fankeel map：1831 份 markdown，6 份 planned, not built，476 份 retired，330 份 undeclared；快照 HEAD c9e602097，現在 HEAD 是 ac7cd728f（只多兩個 docs commit）。盤點對象是 TODO 的 39 條，不是新功能，所以沒有要用 `survey.js` 掃的術語；`node scripts/todo.js list` 的最後一行是 `39 open`。

entries: 39 listed, 39 in TODO

結論：今天稍早才盤點過，所以這一輪沒有新的 Blocked 條件滿足，也沒有過期的 Watch（全部戳記 11-07 或 11-08，不到六十天）。真正能開工的是五條 Ready；三條要使用者決定或動手；其餘等事件。

## Ready
- skills-8 — 讀 skills/fankeel/SKILL.md（44096 B，上限 CAPS.fankeel 44100，tests/skill-size.test.js:17）與 2026-11-08 的設計頁，設計已寫好、後續 build 未做 — do now
- station-81 — 條目要補 station.md 的 GET /station/page 與 phone.json gate.page；lib/gatepage.js 存在，lib/hookusage.js:36 讀 context_window.current_usage，文件未補 — do now
- design-13 — assets/station/gate-frame.css 的五項 a11y 缺口，條目寫明 11-08 前就存在，仍可 render.js --a11y --layout 重量 — do now
- design-14 — assets/station/mobile.css 的 focus-visible 等四項缺口，條目附最便宜的第一步 — do now
- test-19 — 11-08 已拆 bench-projects，牆鐘仍 6 到 9 分鐘；下一步找新的最長檔與負載下計時測試 — do now
- away-5 — 使用者決定改成 Watch（事件：auto mode 遇到硬停時補實測），plan 階段處理；查 records/task-20261104T200130/verify.md:27，明寫「真實 auto mode 的 decider 沒驗」；record 裡找不到實測 — needs the user（要在真實 auto mode 下跑）
- gate-25 — 使用者決定排進這輪，先 design 再 build；完成標準是使用者在 station gate 頁看過新版面並接受 — needs the user
- station-75 — 使用者決定排進這輪；完成標準是使用者重畫樣本並覺得好用 — needs the user
- phone-qr-1 — 程式碼已落地（158e47ef6、57f1da3cd），等 phone-qr-2 — waiting on phone-qr-2
- phone-qr-2 — 需要真的 iPhone 掃 QR，session 做不到 — needs the user
- land-16 — timing 是下一個 bounded 任務進 land — waiting on 下一個 bounded land

## Needs a decision
none（沒有 `needs a decision` 狀態的條目；上面三條 needs the user 都是 Ready 但要使用者介入）

## Blocked
- audit-1 — 讀條目：等新機器測 Trovara，docs-move.js 在 scripts/ — waiting on 使用者換新機器
- build-17 — 今天 `npm view knip version` 為 6.44.2，條目 11-08 已用 6.44.2 量過仍 (no imports found) — waiting on knip 新版
- docs-1 — 使用者 10-05 決定在另一個專案先做 — waiting on 另一個專案的流程圖
- foreign-1 — 等 RH 環境備妥跑滿一週 — waiting on RH 專案一週
- security-1 — F:/ymlab/sec-test 最後 commit 仍是 2026-09-02，沒新清單 — waiting on AI CODING SECURITY 定案
- spend-6 — timing on: 11-10，今天 11-08 未到 — waiting on 11-10 重量

## Watch（事件都沒發生，戳記都不到六十天）
- await-15 — keep（事件：全套再紅）
- design-2 — keep（事件：下一個前端任務）
- entry-1 — keep（事件：第二個 host）
- entry-4 — keep（事件：真 gate 頁標記 node）
- explain-2 — keep（事件：發版需講解影片）
- flaky-1 — keep（事件：整套再紅）
- flaky-3 — keep（事件：整套再紅）
- flaky-4 — keep（事件：整套再紅）
- flaky-5 — keep（事件：整套再紅）
- flaky-6 — keep（事件：整套再紅）
- model-3 — keep（事件：brain 來回偏高）
- notify-3 — keep（事件：要手機通知）
- pane-18 — keep（事件：$.tasks.list 出現）
- ponytail-1 — keep（事件：reviewer 難指認）
- render-2 — keep（事件：渲染審查成瓶頸）
- stage-agents-10 — keep（事件：no verdict 再現）
- survey-1 — keep（事件：第十一種語言）
- survey-2 — keep（事件：grep 找不到跨檔關係）
- test-1 — keep（事件：整套再紅）
- test-8 — keep（事件：VirtualAlloc failed 等）
- test-14 — keep（事件：兩測試再紅）
- tour-2 — keep（事件：對外展示）

planned, not built: 6 份 design-intent 頁，與這輪 TODO 無關，未逐頁展開
not found: none（沒有術語要掃）
unknown: away-5 是否有人做過實測，只查了 task-20261104T200130 的 verify.md 與 records/2026-11.md，沒查 away-1 以外的所有 record
skipped: 沒有開 scanner，沒派 reader；各條目的「已完成與否」只重核了 Ready 與有外部可查的 Blocked，Watch 只看戳記與事件，未重驗事件是否發生
users: none — 這是 TODO 盤點，沒有新的前端面向要建 user map
considerations: stops=none; away=n; neighbours=none
class: bounded — patrol 路線 survey,plan,build,verify,land，五條 do now 都是既有檔案的範圍內修改
route: 已加入 design，路線現為 survey,design,plan,build,verify,land（使用者回答要重排 gate 版面）

reads:
docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md — skills-8 的搬移順序與位元組數
skills/fankeel/SKILL.md — skills-8 要瘦身的主檔，44096 B
tests/skill-size.test.js — CAPS.fankeel 要降低
lib/hookusage.js — station-81 要實測的 current_usage
lib/gatepage.js — station-81 要補進文件的 source_of_truth
assets/station/mobile.css — design-14 的 :focus-visible 起點
assets/station/gate-frame.css — design-13 的缺口所在

## 使用者已答
Go to Plan；away-5 改成 Watch；gate-25 排進這輪並加 design；station-75 排進這輪。範圍因此是五條 do now 加 gate-25 與 station-75，另把 away-5 降為 Watch。

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : TODO 全表盤點 11-08 (2)，範圍定案，進 design？","multiSelect":false,"options":[{"label":"Go to Design (Recommended)","description":"依你的回答，路線已加 design：先出 gate 排版方案，再 plan：五條 do now 加所有 gate 的排版與 .board 調整共七條，gate 排版先走 design；確認 auto mode 硬停實測 降為 Watch；其餘 Blocked 與 Watch 維持。"},{"label":"Stay in Survey","description":"範圍還要改，例如把 .board 或 gate 排版移出這一輪。"},{"label":"暫停","description":"回答已記下，回來再進 design。"}]}],"next":"範圍已定：七條進 plan，硬停實測降為 Watch"}
```
