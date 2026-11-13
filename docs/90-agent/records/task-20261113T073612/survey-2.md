> fankeel map — 2333 markdown files, 5 planned, not built, 567 retired, 611 undeclared（HEAD fe331cb29）

> fankeel survey — 4113 files, matching: suite, treefor, runsuite, suitelock, wait, land
> source: git
> skipped: 1 over the size cap, 1552 with no pattern for their extension

- lib/suite.js:140 — `treeFor`：land 的 suite 跑在任務自己的 worktree，沒有就跑專案根目錄，也就是共用資料夾，鄰座未提交、未追蹤的檔一起被測。
- tests/sources-doc.test.js:14 — 測試用 `readdirSync` 讀磁碟，所以鄰座一份未追蹤的報告就讓它變紅（79968ebf 等的就是這種）。
- scripts/suite.js:246 — `--baseline` 已經會在臨時的乾淨 worktree（detached，鎖住後跑完即刪）跑整套測試；乾淨 checkout 可直接沿用這段。
- lib/suite.js:470 — `blocker` 只在 `rec.tree` 還存在時對它比 HEAD，否則回到 `treeFor`；臨時 checkout 與主樹同一個 HEAD sha，所以 `--check` 不受影響。
- skills/fankeel-ask/SKILL.md — d5f2863c 等的紅燈是鄰座**已提交**的（ce2a123f4 寫到 9605 bytes，14 分鐘後 63bada626 修回）；4cadf701 等的 survey-module-miss 設計檔也在它開工後才由 1739f889d 提交。乾淨的 HEAD 擋不掉這一半。
- scripts/task.js:862 — 登記檔沒有記錄「本任務的 commit」，只能用「開工後的 commit」推，而共用資料夾裡那也含鄰座的。
- lib/suite.js:91 — `redOwners` 已能把紅燈指到鄰座的 claims。
- F:/ymlab/SBIR/ProjectWorkspace/Trovara/.gitignore:18 — Trovara 沒有 `.fankeel/suite.json` 也沒有根目錄 `package.json`，`.env`、`frontend/node_modules` 不進 git，`.venv` 在 repo 外一層；31922a3a 等的是重拍截圖，不是 suite。
- modules: lib/gatereport.js — not checked
- modules: lib/taskcard.js — not checked
- modules: scripts/task.js — not touched — 只呼叫 `blocker`，記錄格式不變的話不用改
- modules: skills/fankeel-land/SKILL.md — touched
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: docs/01-guide/development.md — touched
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: skills/fankeel-build/SKILL.md — not touched — build close 用 `--wait HEAD`，不是 land
- modules: skills/fankeel-verify/SKILL.md — not touched — verify 跑 `--fast`，不在這次範圍
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-judge.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked

planned, not built: none 與此有關（5 頁都不碰 suite）
not found: 「本任務自己的 commit 清單」不存在
unknown: c7f8ac1e、ec953041 與 station-95.md 是已提交還是未追蹤，沒有逐一查；Trovara 現在跑 land 時 suite.js 印什麼沒有實跑
skipped: 1552 個無宣告樣式的檔與 1 個超大檔只計數，沒有一個與 suite 有關
users: none — 這是 CLI 流程，不碰前端
considerations: stops=none; away=n; neighbours=none
class: bounded — 結果是「land 不再因鄰座未提交的檔或紅燈而停」，改的是已存在的 suite 流程；若 design 要給 suite.json 加新欄位，仍算新增不算改介面。
route: unchanged

結論：乾淨 checkout 只解決一半。五筆 fankeel 等待裡，至少兩筆的紅燈是鄰座已提交的，HEAD 本身就紅。design 要決定兩件事：一是乾淨 checkout 用「HEAD」還是「開工點＋只挑本任務的 commit」（後者要先知道哪些 commit 是自己的）；二是像 Trovara 這種靠未進 git 的 `.env`、`node_modules` 才跑得動的專案，要把這些目錄連結進臨時 checkout，還是退回共用資料夾並明說。

reads:
lib/suite.js — treeFor、blocker、redOwners、againstBase
scripts/suite.js — baselineRun 的臨時 worktree 做法與主流程的 tree 決定
skills/fankeel-land/SKILL.md — 第 1 步 suite 與 red-at-base 流程
scripts/task.js — 862 行起：任務改了什麼怎麼推
docs/01-guide/development.md — One suite at a time 一節

```json gate
{
  "plain": {
    "done": "我讀了 land 跑 suite 的程式和五筆卡住的紀錄，並查了紅燈是誰、什麼時候提交的。",
    "result": "乾淨的臨時 checkout 能擋掉鄰座未提交的檔，但至少兩筆卡住的紅燈是鄰座已提交的，所以只用 HEAD 只解一半。",
    "decide": "你要確認這是 bounded 任務，並讓 design 決定用 HEAD 還是只挑本任務 commit，以及 Trovara 這類要 .env 的專案怎麼辦。",
    "risk": "另外兩筆等待與那份 station 調查報告是否已提交，我沒有查，Trovara 的 suite 我也沒有實跑。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : land 只測自己的 commit，照 bounded 進 design 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Design (Recommended)", "description": "接受 bounded 分類進 design，由 design 決定臨時 checkout 的內容，以及 Trovara 這類靠 .env 的專案怎麼跑。" },
        { "label": "Stay in Survey", "description": "留在 survey，改分類或改這一步的範圍，例如只處理鄰座未提交的檔、已提交的紅燈另開任務。" },
        { "label": "暫停", "description": "先停在這裡，之後從 design 接著做；調查結果已寫在這份報告裡。" }
      ]
    }
  ],
  "next": "survey 完成：bounded，進 design 決定 HEAD 或只挑本任務 commit，與 Trovara 依賴怎麼處理"
}
```
