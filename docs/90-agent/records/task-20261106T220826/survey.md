# TODO 全表盤點 — survey

結論：54 張 TODO 全部盤過，17 張還成立且本 session 做得完（`do now`），7 張要使用者決定，其餘是等事件或等日期。我派了 6 個 fankeel-reader（sonnet，各 8–10 張），並自己抽開 7 處 path:line 確認屬實（lib/registry.js:802、lib/guard.js:427、assets/station/mobile.js:705、lib/taskcard.js:115、hooks/gate.js:432、station-70 的 `timing: on: 11-07`、`claude/bold-clarke-b6690a` 分支仍在）。

map: 1775 markdown files, 5 planned, not built, 455 retired, 313 undeclared（HEAD 4350908d2）
scanner（`survey.js todo`）: 3648 files; skipped: 1 over the size cap, 1542 with no pattern for their extension; excluded: 455 archive, 2 plan, 107 decision, 507 report。

entries: 54 listed, 54 in TODO

## Ready
- away-5 — records/task-20261104T200130/verify.md:27,42 說真實 auto mode 的 decider 沒驗 — do now（要在真 auto mode 跑一次）
- brain-2 — todo/brain-2.md:27、lib/render.js:841 `BRIEF_MAX = 9500` — do now（先削 brief 固定文字再搬 commit-file 條目；8151 為 TODO 自述，未重量）
- design-9 — todo/design-9.md:10-14，`.fankeel/tmp/ux_snacks/guide.md` 存在且未追蹤 — do now
- eval-3 — scripts/eval.js:5,40 有 `--runs`，無 compare／baseline — do now
- gate-25 — todo/gate-25.md:1-9，無程式連結 — needs the user（排版範圍）
- gate-batch-1 — hooks/gate.js:432-435 只讀 gate.invalid；gateProblems 僅在 lib/handoff.js:491 — do now
- guard-exe-1 — lib/guard.js:427 launch 正則仍會擋 where／taskkill／findstr／robocopy — do now
- land-14 — lib/suite.js 無 baseline 處理 — do now
- land-15 — `claude/bold-clarke-b6690a` 分支與 worktree 仍在 — do now（先確認 ec0cbc783 是否已取代 e7ad5a323）
- land-16 — todo/land-16.md:1-12，尚無 bounded 以上任務走到 land — waiting on 下一個 bounded 以上任務到 land
- phone-qr-1 — assets/station/mobile.js:1685-1697 已有 jsQR fallback — waiting on phone-qr-2 的真機驗證
- phone-qr-2 — 同上，需實體 iPhone — waiting on 使用者的 iPhone
- settings-1 — .claude/settings.local.json:19,43 仍放行 `git checkout *`、`git reset *` — do now
- station-75 — todo/station-75.md，抱怨太模糊 — needs the user
- station-77 — lib/live.js:206,217 只處理 `.key`，usage 未處理 — do now
- station-78 — lib/taskcard.js:102-121 靜態檔無任務卡 — do now
- station-79 — assets/station/mobile.js:705-718 gate 送出鍵無 disabled — do now
- station-80 — lib/taskcard.js:115-121 失敗結果被快取 — do now
- test-19 — scripts/suite.js 無 concurrency — do now（大，可與 test-20 併）
- test-20 — tests/station-focus-route.test.js:42 仍是 200 ms — do now

## Needs a decision
- away-3 — lib/registry.js:802 `leave()` 仍無條件寫 `leavingAt` — needs the user（保留原值並只更新預答，建議）
- guard-5 — lib/guard.js:355 COMMAND_WORDS 無 git log／merge-base；`cd … && git` 探測被擋（未能查出哪個 token 觸發）— needs the user
- guard-8 — todo/guard-8.md:1-32，五輪繞過 — needs the user（關閉並維持擋，建議；我未讀 freeDelete 本體）
- phone-html-1 — scripts/station.js:821-836 只服務 .png — needs the user
- skills-6 — tests/skill-size.test.js:10-17 上限 44100 — needs the user

## Blocked
- audit-1 — todo/audit-1.md:7-20 — waiting on 使用者換新機，未滿足
- build-1 — todo/build-1.md:12；`npm view knip version` 仍 6.44.1 — waiting on 新版 knip
- docs-1 — todo/docs-1.md:11-14 — waiting on 另一專案的流程圖工作
- foreign-1 — todo/foreign-1.md:1-16 — waiting on RH 環境就緒再跑一週
- security-1 — sec-test 最後提交 2026-09-02 — waiting on 上游更新（GitHub remote 未查）
- spend-6 — frontmatter `on: 11-10` — waiting on 11-10（今天 11-07）
- station-70 — `timing: on: 11-07` 今日到期，quotaShare 已出貨 — do now（解除 Blocked，用一週資料做量測表）

## Watch（stamp 皆 2026-11 初，無一滿 60 天，不問是否保留）
- await-15 — todo/await-15.md:11，127 次重跑綠 — keep
- design-2 — todo/design-2.md:14-20 — keep
- entry-1 — todo/entry-1.md:5-15 — keep
- entry-4 — 最後紀錄 11-02 — keep
- explain-2 — todo/explain-2.md:1-12 — keep
- flaky-1 — 最後紀錄 2026-10-16，無再現 — keep
- flaky-3 — 同上 10-16 紀錄 — keep
- flaky-4 — 同上 10-16 紀錄 — keep
- flaky-5 — todo/flaky-5.md:8-12，單檔綠 — keep
- flaky-6 — todo/flaky-6.md:8-12，已加診斷訊息 — keep（五張同一觸發，可合併，需使用者同意）
- model-3 — agents/fankeel-brain.md:5 — keep
- notify-3 — lib/notify.js 不存在 — keep
- pane-18 — hooks/pane.ts 無 tasks.list — keep
- ponytail-1 — agents/fankeel-reviewer.md:89 — keep
- render-2 — agents/fankeel-render-reviewer.md:5 — keep
- stage-agents-10 — 最後紀錄 11-02 — keep
- survey-1 — scripts/survey.js:265,273 — keep
- survey-2 — survey.js 無 graphify — keep
- test-1 — tests/station-cli.test.js:248，10-21 後無新紅 — keep
- test-8 — todo/test-8.md:23-28（連結路徑應改 docs/01-guide/development.md）— keep
- test-14 — tests/station-chartroom.test.js:114 — keep（可併入 test-1）
- tour-2 — 無 assets/station/*tour* — keep

planned, not built: 5 頁 design-intent（map 摘要所列，本任務不涉及）
not found: 無（本任務不設搜尋詞）
unknown: guard-5 觸發的 token、guard-8 freeDelete 本體、brain-2 的 8151 未重量、security-1 的 GitHub remote
skipped: 1 超過大小上限、1542 無宣告樣式；皆為非程式檔，與盤點無關，只回報不派工
users: none — 本任務是 TODO 盤點，不涉前端
considerations: stops=none; away=n; neighbours=none
class: bounded — 盤點由 patrol 帶入路線 survey,plan,build,verify,land，不降級
route: unchanged

建議下一站 Plan 做小而獨立的一批：guard-exe-1、station-79、station-80、station-78、gate-batch-1、settings-1、land-15、station-70。大項（test-19／20、land-14、brain-2、eval-3、station-77、design-9、away-5）留下次。

reads:
docs/90-agent/todo/guard-exe-1.md — 允許清單範圍
lib/guard.js — 第 427 行 launch 正則
lib/taskcard.js — station-78／80 同檔
assets/station/mobile.js — 第 705 行 gate 送出鍵
hooks/gate.js — 第 432 行 gate.invalid 處理
docs/90-agent/todo/station-70.md — 解除 Blocked 與量測表

```json gate
{"questions":[{"header":"Survey→Plan","question":"Survey -> Plan | fankeel : TODO 全表盤點","options":[{"label":"Go to Plan (Recommended)","description":"接受 bounded 路線。下一站規劃八張小項，如 guard 放行 exe、gate 送出鍵、任務卡快取。其餘留下次。"},{"label":"Stay in Survey","description":"先決定五張要使用者拍板的項目（離開覆寫計時、唯讀 git 被擋、mktemp 放行、手機 HTML 頁、主 skill 大小）再進 Plan；它們目前都不在計畫批次內。"},{"label":"暫停","description":"盤點結果留在報告，不進 Plan；下次 patrol 從這份清單接續。"}]}],"next":"盤點完成，建議 Plan 先做八張小項，其餘留下次"}
```
