---
status: design-intent
last_verified: 2026-11-16
---

# 任務交件聯鎖：每個 build 任務跑專案宣告的 `task` 層檢查 — plan 索引

**Spec:** [2026-11-16-task-check-design.md](2026-11-16-task-check-design.md)
**Planned at:** fea1d00e9

spec 動到十幾個檔，超過一份計畫三個 task、800 行的上限，所以照 fankeel-plan 的拆組規則切成六組。每組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。組與組之間只透過下表的介面相連：一組用到另一組的名字，那個名字一定在 `## 共用介面` 裡，形狀照表寫。

spec 的「做法」是編號清單（1 到 11），「會失敗的成功條件」也是編號清單（1 到 7）。下表的 spec sections 欄以「做法 N」「成功條件 N」稱呼它們。

檢查紀錄放在 ledger 旁邊（`.fankeel/build/<計畫檔名>/task-check.json`），以計畫檔為鍵而不是以 session 為鍵，因為 `ledger.js complete` 只拿得到 `--root` 與 `--plan`，沒有 `--session`（`scripts/ledger.js:72`）。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `suppressionsFor` | B | A | `lib/lenses.js` 匯出 `suppressionsFor(diffText: string, { named = [] }: { named?: string[] }) → { block: Hit[], list: Hit[] }`，`Hit = { file: string, line: number, kind: 'whole' \| 'no-rule' \| 'no-reason' \| 'config' \| 'named', rule: string \| null, reason: string \| null }`。只看 diff 新增的行；`file` 取自 `+++ b/<path>`，`line` 取自 hunk 標頭 `@@ … +<start>` 往下數。`kind` 為 `whole`、`no-rule`、`no-reason`、`config` 的進 `block`，`named`（單行、指名規則、帶理由）進 `list`。`config` 是 diff 動到檢查設定檔（`eslint.config.*`、`.eslintrc*`、`tsconfig*.json`、`ruff.toml`、`.ruff.toml`、`pyproject.toml`、`mypy.ini`、`.mypy.ini`、`setup.cfg`、`.fankeel/suite.json`）而該路徑不在 `named` 裡，一檔一筆，`line` 為 `0`、`rule` 與 `reason` 為 `null`。從不 throw |
| `lenses.js` 的 `## Suppressions` 段 | B | D | `node <plugin>/scripts/lenses.js <range> [--root <dir>]` 在既有輸出之後（沒有 lens 時是 `none` 之後），`suppressionsFor` 有任一筆時多印 `## Suppressions`，接著每筆一行：`block <file>:<line> <kind> <rule 或 -> — <reason 或 ->`，`list <file>:<line> <rule> — <reason>`。lenses.js 不讀計畫，`named` 傳 `[]`，所以它的 `block` 只供參考，擋不擋以 `suite.js --task` 為準。結束碼規則不變（找到什麼都是 0） |
| `TASK_TIMEOUT_MS` | A | A, C | `lib/suite.js` 匯出常數 `180000`；`runTaskTier` 讀環境變數 `FANKEEL_TASK_TIMEOUT_MS`（正整數時取代它），測試靠它把時限縮成幾百毫秒 |
| `declared(tree).task` | A | C | `lib/suite.js` 的 `TIERS` 變成 `['daily', 'nightly', 'task']`；`declared(tree)` 回傳的物件多一個 `task: Array<{ dir, run }>`，沒寫時是 `[]`（不可列舉，`tests/suite-tiers.test.js:37` 的 `deepEqual` 才不變），驗證規則與 daily 相同。讀的一方直接讀 `.task`，不要展開物件 |
| `taskCheckPath` | A | C | `lib/ledger.js` 匯出 `taskCheckPath(root: string, planFile: string) → string`：`path.join(path.dirname(ledgerPath(root, planFile)), 'task-check.json')`，也就是 `progress.md` 旁邊 |
| `readTaskCheck` | A | C | `lib/suite.js` 匯出 `readTaskCheck(root, planFile) → null \| { unreadable: string } \| { baseline: Base \| null, runs: { [sha: string]: Run } }`。`Base = { sha, at, entries: Entry[] }`；`Entry = { dir, run, code: number \| null, lines: number, ms: number, timeout: boolean }`（`lines` 是 stdout 加 stderr 的非空行數，逾時時 `code` 為 `null`）；`Run = { range, n, at, ok: boolean, entries: Array<Entry & { verdict, baseLines: number \| null }>, suppressions: { block: Hit[], list: Hit[] }, tail: string }`。`verdict` 取值：`green`（綠）、`red`（基準綠或無基準、現在紅）、`held`（基準紅、行數沒變多）、`grew`（基準紅、行數變多）、`fewer`（基準紅、行數變少）、`timeout`、`skipped`（`dir` 底下沒有檔被 range 改到）。`ok` 是「沒有 `red`、沒有 `grew`、`suppressions.block` 是空的」。`tail` 是每個 `red`／`grew` 條目輸出的最後 40 行，以 `--- <dir>: <run>` 分段，結尾一行 `修根本原因，不要關掉檢查`。磁碟上的檔案就是這個物件的 JSON |
| `suite.js --task-baseline` | A | D, F | `node <plugin>/scripts/suite.js --task-baseline --plan <f> [--root <dir>] [--tree <dir>]`：`tree` 是 `--tree`，否則計畫檔所在目錄的 git top；`root` 沒給時是 `registry.rootFor({ cwd })`，與 `scripts/ledger.js` 同一種認法。跑 `task` 層每一條（全部跑完、不拿 `lib/suitelock.js` 的鎖、單項 `TASK_TIMEOUT_MS`），把 `baseline` 寫進 `taskCheckPath`，保留既有 `runs`。每條印一行 `baseline <dir>: <run> — exit <code 或 timeout>, <lines> lines, <ms> ms`，最後一行 `task-check baseline: <n> entries at <sha 前 8 碼>`；沒宣告 `task` 層時只印 `task-check: no task tier` 並 exit 0 |
| `suite.js --task` | A | C, D, F | `node <plugin>/scripts/suite.js --task <base>..<sha> --plan <f> --n <n> [--root <dir>] [--tree <dir>]`：只跑 `dir` 為 `.` 或 `dir` 底下有檔被 `git diff --name-only <range>` 列出的條目，全部跑完、不拿鎖、單項時限 `TASK_TIMEOUT_MS`（逾時砍整棵程序樹）；`named` 是計畫第 `<n>` 個 task 的 `modify` 加 `test`（`lib/plantasks.js` `parsePlan`，去掉 `:a-b` 行號範圍），丟給 `suppressionsFor(git diff <range>, { named })`；每個 `git diff` 都帶 `-c core.quotepath=false diff --no-color --no-ext-diff --src-prefix=a/ --dst-prefix=b/`，與 B 組的 `scripts/lenses.js` 相同，使用者設了 `diff.noprefix` 時路徑才不會錯。結果以 `<sha>` 的完整 sha 為鍵寫進 `runs`；有 `fewer` 時把該條目的新行數寫回 `baseline`。每條印一行 `<verdict> <dir>: <run> — exit <code 或 timeout>, <lines> lines` 加上（有基準時）` (base <baseLines>)`，`skipped` 只印 `skipped <dir>: <run>`，每筆跳過註解印 `lenses.js` 同格式的 `block …`／`list …` 行，`held` 條目多印 `起點就紅：<dir>: <run>、<baseLines> 行`，最後一行 `task-check: pass` 或 `task-check: red`，紅時再印 `tail`。exit：pass 0、red 1、用法錯誤 2。沒宣告 `task` 層時只印 `task-check: no task tier` 並 exit 0；全部 `skipped` 且沒有 `block` 時印 `task-check: nothing to run` 並記一筆 `ok: true` 的 Run |
| `scripts/suite.js` | A | C, D | 檔本身：C 組的端到端測試執行它，D 組的 skill 引用它。旗標與輸出只照上兩列，其餘不得依賴 |
| `ledger.js complete` 的拒絕 | C | D | 專案（計畫檔所在目錄的 git top）的 `declared(tree).task` 非空時：沒有 `--range` 就 exit 1，印 `fankeel ledger — this project declares a task tier in .fankeel/suite.json, and --range <base>..<head> is what the task check is recorded under.`；`readTaskCheck` 沒有 range 尾端 sha 的 Run，或那筆 `ok` 不是 `true`，就 exit 1，第一行 `fankeel ledger — task check: <no run at <sha 前 8 碼> \| red at <sha 前 8 碼>>`，接著每個 `red`／`grew` 條目一行 `  <verdict> <dir>: <run>`、每筆 `block` 一行 `  block <file>:<line> <kind>`，最後一行 `Run: node <plugin>/scripts/suite.js --task <range> --plan <f> --n <n>`。`<plugin>` 印成 ledger.js 自己所在 repo 的絕對路徑。`.fankeel/suite.json` 不存在、不能解析或沒有 `task` 層：行為完全不變 |
| brief 尾端的檢查清單 | C | D | `ledger.js brief`／`workflow` 寫出的 brief（與 `brief --prefix` 的共用前段），在 `## Rules you cannot infer` 清單的最後多一行（只在 `declared(tree).task` 非空時）：`- Before you return, run each check below from its directory and fix what it reports at the cause — never switch the check off: ` 後接 `` `<dir>`: `<run>` `` 以 `; ` 串起。`FOOTER` 常數本身不變，這行另外接在後面 |
| `scripts/ledger.js` | C | D, E | 檔本身：D、E 組引用它的 `complete` 拒絕與 brief 那一行，形狀只照上兩列 |
| `tests/suite-task-cli.test.js` | A | E | E 組只讀它，核對文件引用的 `suite.js` 輸出行與 A 組實作一致 |
| `tests/ledger-task-check.test.js` | C | E | E 組只讀它，核對文件引用的 `complete` 拒絕訊息 |

## 組

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A 每任務檢查與紀錄 | [2026-11-16-task-check-a-suite.md](2026-11-16-task-check-a-suite.md) | 做法 1 的基準跑法、做法 3、做法 4；成功條件 2、3、4 | `lib/suite.js`, `scripts/suite.js`, `lib/ledger.js`, `tests/suite-task.test.js`, `tests/suite-task-cli.test.js` | 575 | `TASK_TIMEOUT_MS`、`declared(tree).task`、`taskCheckPath`、`readTaskCheck`、`suite.js --task-baseline`、`suite.js --task`、`scripts/suite.js`、`tests/suite-task-cli.test.js` | B |
| B 跳過檢查註解分級 | [2026-11-16-task-check-b-lenses.md](2026-11-16-task-check-b-lenses.md) | 做法 5；成功條件 5 | `lib/lenses.js`, `scripts/lenses.js`, `tests/lenses-suppress.test.js` | 300 | `suppressionsFor`、`lenses.js` 的 `## Suppressions` 段 | none |
| C ledger 拒絕與 brief | [2026-11-16-task-check-c-ledger.md](2026-11-16-task-check-c-ledger.md) | 做法 2、做法 8、做法 11 的 ledger 部分；成功條件 1、6 | `scripts/ledger.js`, `tests/ledger-task-check.test.js`, `tests/ledger-brief-task.test.js` | 350 | `ledger.js complete` 的拒絕、brief 尾端的檢查清單、`scripts/ledger.js`、`tests/ledger-task-check.test.js` | A |
| D build、verify 與兩個 agent 的規則 | [2026-11-16-task-check-d-skills.md](2026-11-16-task-check-d-skills.md) | 做法 1 的 skill 部分、做法 6、7、9、10、11 的 skill 部分 | `skills/fankeel-build/SKILL.md`, `skills/fankeel-verify/SKILL.md`, `agents/fankeel-implementer.md`, `agents/fankeel-reviewer.md`, `tests/skill-size.test.js`, `tests/skill-task-check.test.js` | 200 | none | A, B, C |
| E 文件與決定紀錄 | [2026-11-16-task-check-e-docs.md](2026-11-16-task-check-e-docs.md) | 「檔案」表的文件那一列；「不在第一版」那一句 | `docs/01-guide/development.md`, `docs/90-agent/reference/enforcement.md`, `docs/03-decisions/2026-11-16-task-check.md`, `docs/90-agent/todo/verify-10.md`, `docs/README.md` | 150 | none | A, B, C |
| F Trovara 第一份清單與實地驗收 | [2026-11-16-task-check-f-trovara.md](2026-11-16-task-check-f-trovara.md) | 「Trovara 第一份清單」、成功條件 7、「沒驗過」第一點 | `F:/ymlab/SBIR/ProjectWorkspace/Trovara/.fankeel/suite.json` | 30 | none | A, B, C, D |

build order: B 先跑；A 等 B；C 等 A；D、E 等 C 完成後同時；F 最後，等 D。

鄰座的分支管理任務（task-20261115T170642）也改過 `tests/skill-size.test.js` 與 `docs/README.md`，它那兩組已經 commit（`a42cb16ee`、`bfbdf5b6b`），所以 D、E 不必等它 land，但要在當時的 HEAD 上重讀這兩個檔再改。D 組要調高 `tests/skill-size.test.js` 裡 `fankeel-build` 的上限（44600，計畫量到改完約 46538 位元組，預計調成 46600），E 組要把新決定頁加進 `docs/README.md`（CONTRIBUTING.md:25：新頁的索引列要在同一個改動裡），兩者都以文字而不是行號定位。

F 組是 `Dispatch: user`：清單寫在另一個 repo，成功條件 7 的 (a) 要在 Trovara 真的跑一次 build，子 agent 都做不到。它在拋棄式 worktree 裡驗收，Trovara 主 checkout 只寫 `.fankeel/suite.json`；後端 `run` 字串的 Windows 寫法要先試出來。
