---
label: stage-agents
title: 權限｜auto 模式偶爾擋下寫檔
description: 現在：寫 `.fankeel/build/` 的放行規則 Edit(/.fankeel/build/**) 已在設定檔裡，10-10 用 `claude --debug`（印出內部判定過程的除錯模式）實測，規則有讀到、寫入成功。缺什麼：10-08 規則涵蓋的路徑仍回 no verdict（判定器沒給答案，寫入被擋），10-14 又在 `docs/90-agent/todo/` 的編輯上回 no verdict，那次沒開 debug，不知道卡在哪一步。不補會怎樣：no verdict 再發生時仍查不出判定走到哪一步，只能手動切成 accept edits（使用者放行編輯的模式）才寫得進去。
state: watch
link: docs/90-agent/reference/subagents.md
group: 放行規則有沒有效
timing: if: no verdict 下次再發生 — 當場開 claude --debug 看判定走到哪
stamp: 2026-11-07
accept: d90b6511580e240d11f75ee0e3d924180d7dbfa254e4621d06a07b97923be39d
---

來源：報告 docs/90-agent/reports/2026-09-28-allow-rule-probe.md 隨 45e53abe（2026-09-28）進來，「watch-three」這個標籤出自 docs/90-agent/plans/2026-09-28-watch-three.md（e60ac583 只改寫 TODO.md 的 bullet 與 subagents.md）；報告用 10 次 headless claude -p（A 帶 local 設定、B 不帶）量 `Edit(/.fankeel/build/**)`，兩組都 5/5 寫成功，重現不出 auto mode 在 09-22 對站 agent 回的 no verdict。
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）[docs/90-agent/judgements/2026-11-02-cc-2-1-300-316.md] [docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md] ： docs/90-agent/judgements/2026-11-02-cc-2-1-300-316.md:21 docs/90-agent/judgements/2026-11-02-cc-2-1-300-316.md:63 docs/90-agent/judgements/2026-11-02-cc-2-1-300-316.md:72 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:37 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:40 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:42 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:57 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:58 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:67 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:70 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:73 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:84 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:92 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:105 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:106 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:121 docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:148

## 10-08 再發生

2026-10-09 擴大 Haiku 角色測試與飄移（session 8846548c）的 land 從 transcript 數出來：10-08 auto mode 回 no verdict 共 10 次（時間是 UTC）。

- 主 session 4 次，18:27 到 18:28：Write `.fankeel/build/probe/main-tiny.txt`、Write `.fankeel/build/probe/main-4k.txt`、Edit `.fankeel/build/probe/main-bash.txt`、Write 根目錄的 `fk-probe-root.txt`。
- 三個 brain 子 agent 共 6 次：16:11 與 16:17 Write `.fankeel/build/task-20261008T155402/survey.md`；16:31 Write 設計頁（plans 資料夾）、16:33 Write `.fankeel/build/task-20261008T155402/design.md`；17:46 Write 計畫頁（plans 資料夾）、17:48 Write `.fankeel/build/task-20261008T155402/plan.md`。

規則：`.claude/settings.local.json` 第 4 行是 `Edit(/.fankeel/build/**)`。這個檔最後一次修改在 16:36（加一條 gate-check 的 Bash 規則），之後 17:48、18:27 兩次、18:28 一次，共四次寫的都是這條規則涵蓋的路徑，仍然 no verdict，所以這四次規則確定在檔案裡。拒絕訊息只說 classifier 沒有判定，看不出規則有沒有被讀到。當時 session 用 `--plugin-dir` 載入、開著 Remote Control、切換過多次模式；使用者切到 accept edits 之後，同樣的寫入都成功。

證據：`~/.claude/projects/F--ymlab-fankeel/8846548c-26e8-4b4a-a6cd-c8d649c9de33.jsonl` 與同名資料夾下的 subagents/，tool_result 開頭是 "The server-side auto mode classifier gave no verdict"。

## 10-10 實跑

使用者在 auto mode 下開 `claude --debug`（v2.1.296，debug 檔 `~/.claude/debug/e901f755-1bb1-450d-86bc-8b5852332415.txt`，transcript 的 `permissionMode` 四筆都是 `auto`），請它 Write `.fankeel/build/probe.md`：

- 第 16 行，啟動時 `Applying permission update: Adding 4 allow rule(s) to destination 'localSettings'`，第一條就是 `Edit(/.fankeel/build/**)`：規則有被讀到。
- 第 530–535 行，`guard.js`、`budget.js` 兩個 PreToolUse hook 回 0 之後，`tool_dispatch_start tool=Write ... permissionDecisionMs=8`，中間沒有任何 API request：判定看來是在本機由規則放行，沒有送到 classifier（debug 檔沒有直接寫出比中的規則）。
- 第 542 行寫入成功，沒有跳出確認。

所以「auto mode、主 session、規則在檔案裡」這一次沒有重現 no verdict。10-08 那次和這次不同的地方：用 `--plugin-dir` 載入、開著 Remote Control、中途切換過多次模式，而且六次發生在 brain 子 agent 裡。

## 10-14 再發生

session 82155bbc 的 transcript（2026-10-14）：一個子 agent 對 `docs/90-agent/todo/pane-2.md` 做了三次 Edit，三次都回 "auto mode's classifier gave no verdict"，是 10-10 之後第一次。`Edit(/.fankeel/build/**)` 不涵蓋 `docs/90-agent/todo/`，所以這次是 no verdict 再發生，不是涵蓋路徑的規則被略過。當時沒有開 `claude --debug`，判定走到哪一步仍不知道。

- 2026-11-02 CC 2.1.314 修了 auto mode 安全檢查無判定時回報 blocked（changelog :97）；2.1.316 重跑本條再現條件，不再發生就關 TODO。另可評估 /auto-mode-setup（見 init-4）（judgement: docs/90-agent/judgements/2026-11-02-cc-2-1-300-316.md）

2026-11-26 2026-11-26 CC 2.1.319 起 auto mode 在 telemetry 或 feature flag 關掉時，伺服器查不了的呼叫改成問或拒、不再退回內建 classifier，設 `CLAUDE_CODE_AUTO_MODE_SERVER=0` 可留用內建的（changelog :1831）；2.1.329 起 `claude -p` 在 auto mode 因沒有安全檢查而被拒時，text 與 JSON 輸出都以 exit 1 結束（:1856）。no verdict 再發生時，先試這個開關，headless 探針用結束碼分辨（judgement: docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md）

## 要做的
- docs/90-agent/reports/2026-09-28-allow-rule-probe.md — 報告那半已在 10-08 補完；no verdict 再發生時，在同一個 session 用 `claude --debug` 查判定走到哪一步：規則有沒有被讀到、判定有沒有走到 classifier；先試 `CLAUDE_CODE_AUTO_MODE_SERVER=0`，headless 探針用 exit 1 分辨，結果寫進報告。確認不再發生，就在報告寫明哪一版、哪個再現條件跑過，再關掉此條。

## 驗收
- measure: count-matches CLAUDE_CODE_AUTO_MODE_SERVER docs/90-agent/reports/2026-09-28-allow-rule-probe.md >= 1
- measure: count-matches permissionDecisionMs docs/90-agent/reports/2026-09-28-allow-rule-probe.md >= 1

## 不算完成
- touch: hooks/guard.js
- touch: hooks/budget.js

驗收改過：2026-11-29 改成三段驗收
