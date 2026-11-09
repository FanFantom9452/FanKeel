# TODO 全表盤點 — survey

fankeel map — .fankeel/map.md: 1951 markdown files, 5 planned, not built, 489 retired, 400 undeclared (snapshot of HEAD c596c374e)

fankeel survey — 3819 files, matching: todo; source: git; skipped: 1 over the size cap, 1559 with no pattern for their extension; excluded: 489 archive, 2 plan, 110 decision, 619 report files. 命中 `docs/90-agent/todo/*.md`（一條一個檔）與 `lib/todo.js`、`scripts/todo-check.js`。

結論：53 條開著的條目全部逐條查過。15 條現在就能做（`do now`），其中 9 條是 station 小修，可合成約 3 個 build；2 條要使用者決定；其餘 36 條不用動作（等事件或繼續 Watch）。沒有 Watch 戳記超過 60 天（最舊 2026-11-07），所以本輪沒有「要不要保留」的問題。我派了 5 個 `fankeel-reader`（sonnet），每條只信我看過的 path:line；它們沒有跑測試、沒有開 `.fankeel/sessions/*.json`、沒有查網路（knip、安全清單這類 upstream 查不到）。

entries: 53 listed, 53 in TODO

## Ready
- gate-28 — 查了 `skills/fankeel-survey/SKILL.md:387-396`、`assets/station/gate-tab.js:63-70`：do now 標題仍在摺疊內，disposition: do now（`lib/handoff.js` 如何組 groups 尚未查）
- judge-7 — 查了 `scripts/judge.js:123-126`：`path.relative` 仍可能以 `..` 開頭，disposition: do now（`lib/gatepage.js` 是否也要改未查）
- land-16 — 查了 `docs/01-guide/development.md:292`：流程已寫，但需要一個真的 worktree 任務走到 land，disposition: waiting on 下一個走 worktree 的 bounded 任務
- phone-qr-1 — 查了 `assets/station/mobile.js:1802`：程式已落地，只剩真機驗證，disposition: waiting on phone-qr-2 的 iPhone 驗證
- phone-qr-2 — 查了 `assets/station/mobile.js:1807`：需要實體 iPhone 掃描，disposition: needs the user
- record-3 — 查了 `scripts/migrate.js:3`、`scripts/memory-check.js:89`：只有 plan，pack/unpack 尚未做，disposition: do now
- station-83 — 查了 `assets/station/mobile.js:827`、`assets/station/mobile.css:896`：未重現，先在 680px 量，disposition: do now
- station-84 — 查了 `assets/station/focus-page.js:182`、`gate-tab.js:190`、`i18n.js:448`：仍是兩段式文案，disposition: do now
- station-85 — 查了 `assets/station/float.js:372`：要先列出卡住的訊息，disposition: do now
- station-86 — 查了 `assets/station/remote-card.js:228-247`：沒有 clipboard 缺席的 else 分支，disposition: do now
- station-87 — 查了 `assets/station/station.js:1445`、`i18n.js:657`：舊文案仍在，disposition: do now
- station-a11y-1 — 只開了檔頭，大型 CSS 工作，disposition: do now
- station-a11y-3 — 查了 `assets/station/board-edit.css:18`：base focus-visible 規則仍缺，disposition: do now
- station-layout-1 — 查了 `assets/station/live-page.js:392`：成因未量過，disposition: do now
- station-layout-2 — 查了 `assets/station/nav.js:148`：成因未量過，與 a11y-3 的 reflow 同一個 `s-shells` 區塊，disposition: do now
- test-22 — 只讀條目本身（`lib/suite.js` 未開）：多 session 突變抽樣很大，disposition: needs the user
- test-23 — 查了 `lib/act.js:6`：`KINDS` 沒有 expect，disposition: do now
- todo-8 — 查了 `lib/todo.js:27`、`scripts/todo-check.js:404`：`MAX_ENTRY_CHARS = 200` 仍在，使用者明說要拿掉，disposition: do now
- verify-8 — 查了 `lib/schema-redline.js`（不存在）、`alembic/versions`（0 個追蹤檔）：disposition: waiting on 第一個動到 alembic/versions 的 fankeel 任務

## Needs a decision
（phone-qr-2、test-22 兩條的選項放在 gate 的第二、三題。）

## Blocked
- audit-1 — 查了 `docs/90-agent/todo/audit-1.md:8`、`scripts/docs-move.js`：腳本已備，disposition: waiting on 使用者換新機器且其餘功能落地
- build-17 — 查了 `docs/90-agent/todo/build-17.md:12`：knip 6.44.2 仍找不到 import，disposition: waiting on knip 修好 CJS namespace（upstream，查不到網路）
- chartroom-1 — 查了 `lib/chartroom/README.md:8-12`：使用者 11-09 說不碰外部 repo，disposition: waiting on 使用者決定這份拷貝可以抽出
- docs-1 — 查了 `package.json`（無 mermaid、cytoscape）：disposition: waiting on 別的專案先做出流程圖生成
- foreign-1 — 查了 `docs/90-agent/todo/foreign-1.md:16`：沒有 foreign-week 報告，disposition: waiting on RH 環境備好與跑滿一週
- security-1 — 查了 `agents/fankeel-reviewer.md:126`：disposition: waiting on 共用的 AI CODING SECURITY 清單（upstream，查不到）
- spend-6 — 查了 `scripts/usage-compare.js`、條目內 `on: 11-10`：今天到期，重量上週（11-03..11-09）；分母不一，也可能結論是量不出來，disposition: do now
- test-19 — 查了 `tests/bench-projects.test.js`：拆檔已落地（da501ee0c），disposition: waiting on 機器安靜時在主目錄連跑三次 `npm test`（BRIEF_MAX 是否扣路徑長度未決）

## Watch
- agent-2 — 查了 `docs/90-agent/todo/agent-2.md:8`：三個重開條件都沒到，disposition: keep
- altitude-1 — 查了 `docs/90-agent/todo/altitude-1.md:8`：11-08 後只有 8 筆任務，不滿 10 筆，disposition: keep
- await-15 — 查了 `tests/await.test.js:551`：沒有新紅，disposition: keep
- away-5 — 查了 `docs/90-agent/todo/away-5.md:20`、`lib/guard.js`：沒有新的硬停回報，disposition: keep
- away-6 — 查了 `docs/90-agent/todo/away-6.md:8`：五個前提未滿足，disposition: keep
- design-2 — 查了 `lib/stages.js:500`：沒有新的前端任務，disposition: keep
- entry-1 — 查了 `docs/90-agent/todo/entry-1.md:7`：沒有第二個 host 的使用者，disposition: keep
- entry-4 — 查了 `docs/90-agent/todo/entry-4.md:20`：沒有真的 gate 標記，disposition: keep
- explain-2 — 查了 `docs/90-agent/todo/explain-2.md:8`：沒有發版需要影片，disposition: keep
- flaky-1 — 查了 `docs/90-agent/todo/flaky-1.md:14`：10-16 之後沒有新紅（沒跑整套驗證），disposition: keep
- flaky-3 — 查了 `docs/90-agent/todo/flaky-3.md:14`：同上，disposition: keep
- flaky-4 — 查了 `docs/90-agent/todo/flaky-4.md:14`：同上，disposition: keep
- flaky-5 — 查了 `docs/90-agent/todo/flaky-5.md:12`：同上，disposition: keep
- flaky-6 — 查了 `docs/90-agent/todo/flaky-6.md:12`：斷言訊息已改善，等下一次紅，disposition: keep
- model-3 — 查了 `lib/stages.js:771`：事件未發生，disposition: keep
- notify-3 — 查了 `lib/notify.js`（不存在）：仍沒有非第三方的推送路徑，disposition: keep
- pane-18 — 查了 `hooks/stop.js:76`：引擎沒有 tasks.list API，disposition: keep
- ponytail-1 — 查了 `agents/fankeel-reviewer.md:89`：沒有事故，disposition: keep
- render-2 — 查了 `agents/fankeel-render-reviewer.md:5`：沒有成本或離線需求，disposition: keep
- stage-agents-10 — 查了 `docs/90-agent/todo/stage-agents-10.md:43`：10-14 後沒再現，disposition: keep
- survey-1 — 查了 `scripts/survey.js:232`：沒有第十一種語言，disposition: keep
- survey-2 — 查了 `scripts/survey.js:232`：兩個 hook 衝突仍未解，disposition: keep
- test-1 — 查了 `tests/todo-check-folder.test.js:216`：沒有新紅，disposition: keep
- test-8 — 查了 `docs/01-guide/development.md:127`：未再發生（條目寫的 README.md 應是 development.md），disposition: keep
- test-14 — 查了 `tests/station-chartroom.test.js:114`、`tests/station-cli.test.js:248`：沒有新紅，disposition: keep
- tour-2 — 查了 `assets/station`（無 tour 檔）：事件未來，disposition: keep

## 收尾
planned, not built: 5 頁（design-intent，與本任務無關，未逐頁讀）
not found: 無（`todo` 命中條目與程式）
unknown: gate-28 的 `lib/handoff.js` 組法；judge-7 是否牽涉 `lib/gatepage.js`；station-a11y-1 逐元素清單在 `.fankeel/build/render-head/index.json`（未開）；整套測試沒有重跑，flaky 類只憑條目本文
skipped: 1559 個無宣告樣式的檔案（多為 md/json/html）與 1 個超大檔，皆非本任務要讀的範圍
users: none — 盤點本身不改畫面；station 小修若進 build 再由 plan 帶出
considerations: stops=none; away=n; neighbours=none
class: bounded — 結果是「每條 TODO 都有明確處置，能做的排進 plan」，路線已是 survey,plan,build,verify,land
route: unchanged

reads:
docs/90-agent/todo/todo-8.md — 使用者明說要做的一條，規則在 lib/todo.js:27
docs/90-agent/todo/gate-28.md — 要先查 lib/handoff.js 與 assets/station/gate-tab.js:63-70
docs/90-agent/todo/judge-7.md — scripts/judge.js:123-126
docs/90-agent/todo/spend-6.md — on: 11-10 今天到期，scripts/usage-compare.js
docs/90-agent/todo/station-84.md — 同組文案修，assets/station/i18n.js
docs/90-agent/todo/station-a11y-1.md — 與 a11y-3 同組，需先開 render-head/index.json

```json gate
{"questions":[{"header":"Survey→Plan","question":"Survey -> Plan | fankeel : TODO 全表盤點，要把哪些 do now 排進 plan？","multiSelect":false,"options":[{"label":"Go to Plan (Recommended)","description":"接受盤點，把 15 條 do now 排進 plan（6 條規則類加 9 條 station 小修）；其餘 36 條維持原狀。"},{"label":"Stay in Survey","description":"盤點結果有誤或要把某幾條移出 do now 時選這個；我會依你的說法重查並重寫報告。"},{"label":"暫停","description":"不進 plan，盤點報告留在檔案裡，之後再接。"}]},{"header":"iPhone 驗證","question":"需要實體 iPhone 掃配對 QR 的驗證，要怎麼處理？","multiSelect":false,"options":[{"label":"你現在掃 (Recommended)","description":"程式已落地，只差真機一次掃描；你掃完，兩條相關條目都能一起關掉。"},{"label":"併入下次手機驗證","description":"不單獨處理，等下次本來就要用手機時順便驗，條目維持原狀。"},{"label":"以單元測試為準並關閉","description":"接受沒有真機證據，直接關掉兩條；風險是 iOS 實機行為沒被確認。"}]},{"header":"突變抽樣","question":"抽樣突變檢驗測試有沒有意義，這件大工作要怎麼切？","multiSelect":false,"options":[{"label":"先抽 30 個檔 (Recommended)","description":"只抽 30 個測試檔量殺死率並列出結果，由你決定哪些測試可刪；成本可控。"},{"label":"只分類釘文字的測試","description":"不跑突變，只把靠比對文字通過的測試挑出來，最便宜但證據較弱。"},{"label":"放棄，靠既有的 verify 驗證","description":"不做抽樣，把條目關掉；風險是無意義的測試繼續留著。"}]}],"next":"盤點完成，等你決定是否把 15 條 do now 排進 plan"}
```
