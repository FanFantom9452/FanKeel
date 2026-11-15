---
status: design-intent
last_verified: 2026-11-16
---

# Trovara 第一份 `task` 層清單與實地驗收 Implementation Plan

**Goal:** 在 Trovara 寫下第一份 `.fankeel/suite.json` 的 `task` 層，並在 Trovara 實地證明成功條件 7 的 (a) 到 (d)。
**Architecture:** 一個 `Dispatch: user` 任務。先在 Windows 試出後端 `run` 字串怎麼帶 `UV_PROJECT_ENVIRONMENT=.venv-uv`，因為 `lib/suite.js:291` 以 `spawnSync(cmd, { shell: true })` 跑 `run`，在 Windows 上就是 `cmd.exe`，POSIX 的 `VAR=x cmd` 寫法在那裡不成立。接著把清單寫進 Trovara，在一個拋棄式 worktree 裡做探針 commit，逐條跑 `suite.js --task`、`ledger.js complete` 與一次真的 build，對照每條該印出的那一行。
**Tech Stack:** Trovara frontend：eslint ^9.16.0、eslint-plugin-react-refresh 0.4.26（已安裝；`configs.vite` 把 `react-refresh/only-export-components` 設成 `error`、`allowConstantExport: true`）、typescript ~5.8.2；backend：uv、ruff、mypy（`[project.optional-dependencies] dev`）；fankeel-dist 的 `scripts/suite.js`、`scripts/ledger.js`，A 到 D 組 land 之後的版本。
**Spec:** [2026-11-16-task-check-design.md](2026-11-16-task-check-design.md)
**Planned at:** fea1d00e9

## Global Constraints

Trovara 沒有 `CLAUDE.md`。以下取自 `node F:/ymlab/fankeel-dist/scripts/map.js --root F:/ymlab/SBIR/ProjectWorkspace/Trovara`（map.md 在 Trovara HEAD 6a117986 產生，`read first: README.md`）、Trovara `README.md` 與 `.fankeel/profile.json`：

- commit 訊息要符合 `^(feat|fix|docs|refactor|test|chore|perf|merge)(\([^)]+\))?:`（`.fankeel/profile.json` 的 `commit.format`）。
- 文件與回報用繁體中文（`.fankeel/profile.json` 的 `language`）。`land.push` 是 `false`：不推。
- 後端 Python 一律 `uv run`，環境走 `.venv-uv`；每個新 shell 都要設 `UV_PROJECT_ENVIRONMENT`，沒設就會打到 `backend/.venv`，沒有任何提示（README.md:112-113、:366）。PowerShell 寫法是 `$env:UV_PROJECT_ENVIRONMENT='.venv-uv'`（README.md:112）。
- 少了 `--extra dev` 會得到 `Failed to spawn: <tool>`；`uv sync` 預設 exact 會刪套件，`uv run` 預設 inexact（README.md:166、:368）。
- `uv run --extra dev ruff format src` 會改寫檔案（README.md:160），不能進 `task` 層。
- 前端型別檢查一律 `npm run typecheck`（＝ `tsc -b --noEmit`，frontend/package.json:9）；`npx tsc --noEmit` 永遠 exit 0，是假驗證（README.md:370）。
- `npm run lint`（＝ `eslint .`，frontend/package.json:15）要 0 error、0 warning；停用某條規則要在同一行寫理由（README.md:351）。2026-11-16 實跑：exit 0、`✖ 1 problem (0 errors, 1 warning)`，那一個 warning 在 `frontend/src/pages/bom/bom-detail.page.tsx:105:61`（`react-hooks/exhaustive-deps`，`mineRef.current` 在 cleanup 裡讀）。
- 不建 CI；該由 CI 守的門在本地守（README.md:343）。
- `.fankeel/build/` 被 `.fankeel/.gitignore:2` 忽略；`frontend/node_modules`、`backend/.venv-uv` 也被忽略（frontend/.gitignore:1、.gitignore:9），所以新的 worktree 沒有它們。
- `task` 層不放測試（spec 做法 3）；條目只有 `{dir, run}`，第一版不加新鍵（spec 做法開頭）。
- Trovara 的 `.fankeel/*.json` 以兩個空格縮排（`.fankeel/profile.json`）。

## Risks

- `cmd.exe` 的 `set X=v && …` 會把 `&&` 前的空格算進值，`UV_PROJECT_ENVIRONMENT` 變成 `.venv-uv `，uv 就在 `backend/` 建一個新的 `.venv-uv ` 目錄 — Task 1 — Step 1 的探針印出 `sys.prefix`，結尾必須正好是 `backend\.venv-uv`，多一個空格、或印出 `.venv`，那個寫法就淘汰。
- Trovara 主 checkout 在 `feat/role-workbench` 上有別人未提交的改動（`backend/src/modules/billing/service.py` 等），而且鄰座 session 共用這個 checkout — Task 1 — 探針 commit 一律做在拋棄式 worktree `F:/ymlab/SBIR/ProjectWorkspace/Trovara-taskcheck-trial`，主 checkout 只寫 `.fankeel/suite.json` 這一個檔，最後只 `git add` 這一個檔。
- (a) 的任務若派給 implementer，brief 尾端會叫它交件前跑檢查並修好（index 的「brief 尾端的檢查清單」），型別錯就活不到 parent 的檢查 — Task 1 — 探針計畫的任務寫 `Dispatch: in-session`，Step 7 開跑前先看 `ledger.js --plan <探針計畫> show` 裡任務 1 未完成。
- worktree 裡第一次 `uv run` 會先建環境，把建環境的秒數算進基準 — Task 1 — Step 3 先 `uv sync --extra dev` 一次，再跑基準。
- A、B、C、D 組還沒 land 時 `suite.js` 不認得 `--task-baseline` — Task 1 — Step 3 第一行先看 `suite.js --task-baseline` 的輸出是不是 `baseline …` 行；印出用法錯誤就停，回報 A 組未 land。

## Task 1: 寫下 Trovara 的 `task` 層並實地跑完成功條件 7

**Files:**
- Modify: `F:/ymlab/SBIR/ProjectWorkspace/Trovara/.fankeel/suite.json` — 新檔，`task` 層五條
- Read: `F:/ymlab/SBIR/ProjectWorkspace/Trovara/frontend/package.json` — `lint`、`typecheck`、`check:tokens` 三個 script 名
- Read: `F:/ymlab/SBIR/ProjectWorkspace/Trovara/README.md` — 112-113 行的 `UV_PROJECT_ENVIRONMENT`、159 與 161 行的 ruff／mypy 指令
- Read: `F:/ymlab/SBIR/ProjectWorkspace/Trovara/frontend/eslint.config.js` — `reactRefresh.configs.vite`，決定 (b) 的預期
- Read: `F:/ymlab/fankeel-dist/scripts/suite.js` — `--task-baseline`、`--task` 兩種跑法（A 組產出）
- Read: `F:/ymlab/fankeel-dist/scripts/ledger.js` — `complete` 的拒絕（C 組產出）、`show`
- Read: `F:/ymlab/fankeel-dist/lib/suite.js` — 291 行 `shell: true`，`run` 在 Windows 由 `cmd.exe` 執行

**Interfaces:**
- Consumes: `suite.js --task-baseline`、`suite.js --task`（A 組，index `## 共用介面` 的形狀與印出的行）、`ledger.js complete` 的拒絕（C 組）；`readTaskCheck` 的紀錄格式只拿來讀 `entries[].ms`，不呼叫函式。
- Produces: none

**Dispatch:** user — 清單寫在另一個 repo，(a) 要在 Trovara 開一個 Claude Code session 真的跑一次 build，再看那個 session 有沒有派 reviewer；子 agent 開不了另一個 repo 的 build session，也看不到它的 transcript。

以下指令都在 Git Bash 下打（Windows）。`T` 是拋棄式 worktree，`P` 是探針計畫：

```bash
TROVARA=F:/ymlab/SBIR/ProjectWorkspace/Trovara
T=F:/ymlab/SBIR/ProjectWorkspace/Trovara-taskcheck-trial
P=docs/plans/2026-11-16-task-check-trial.md
FK=F:/ymlab/fankeel-dist
```

### Step 1：試出後端 `run` 的 Windows 寫法

`suite.js` 用 `spawnSync(run, { shell: true, cwd: <dir> })`（`lib/suite.js:291`），Windows 上就是 `cmd.exe /d /s /c "<run>"`。下面的探針用同一種方式執行字串，先清掉外層 shell 可能已經設好的 `UV_PROJECT_ENVIRONMENT`，免得假過：

```bash
cd "$TROVARA"
probe() { env -u UV_PROJECT_ENVIRONMENT node -e "const r=require('child_process').spawnSync(process.argv[1],{shell:true,cwd:'backend',encoding:'utf8'});process.stdout.write('exit '+r.status+'\n'+r.stdout+r.stderr)" "$1"; }

# 候選 A：set 與 && 之間不留空格
probe 'set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run --extra dev python -c "import sys; print(repr(sys.prefix))"'

# 候選 B：set 用引號包住整個指派，&& 前可以留空格
probe 'set "UV_PROJECT_ENVIRONMENT=.venv-uv" && uv run --extra dev python -c "import sys; print(repr(sys.prefix))"'
```

判讀：第一行是 `exit 0`，最後一行是 `'F:\\ymlab\\SBIR\\ProjectWorkspace\\Trovara\\backend\\.venv-uv'`（`repr` 會讓結尾的空格現形）——這個寫法成立。印出 `…\\backend\\.venv'`、`…\\.venv-uv '`，或輸出裡有 `Creating virtual environment at:`，這個寫法淘汰；後兩種情況要把 uv 剛建出來的目錄（`backend/.venv` 或 `backend/.venv-uv `）刪掉。

不試的寫法：`UV_PROJECT_ENVIRONMENT=.venv-uv uv run …`（POSIX 指派，`cmd.exe` 會把 `UV_PROJECT_ENVIRONMENT=.venv-uv` 當成指令名，`'UV_PROJECT_ENVIRONMENT' is not recognized`），以及不帶指派的 `uv run --extra dev ruff check src`（環境變數沒設時 uv 走 `backend/.venv`，README.md:366）。

兩個候選都成立時用 A（Step 2 的 JSON 就是 A）。只有 B 成立，Step 2 的兩條後端 `run` 換成 `set "UV_PROJECT_ENVIRONMENT=.venv-uv" && uv run --extra dev ruff check src` 與 `set "UV_PROJECT_ENVIRONMENT=.venv-uv" && uv run --extra dev mypy src`。兩個都不成立就停，回報兩次探針的完整輸出。

再用選定的寫法把兩條真的檢查各跑一次，對照 2026-11-16 的基準（ruff 1、80 個錯；mypy 1、505 個錯；主 checkout 有未提交的改動，數字差幾個不算錯）：

```bash
probe 'set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run --extra dev ruff check src' | tail -3
probe 'set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run --extra dev mypy src' | tail -1
```

證明的行：ruff 那條最後是 `Found <約 80> errors.`、第一行 `exit 1`；mypy 那條最後是 `Found <約 505> errors in … files (checked … source files)`。看到 `Failed to spawn: ruff` 就是 `--extra dev` 沒進去或環境不對。

### Step 2：在 Trovara 寫下清單

寫 `F:/ymlab/SBIR/ProjectWorkspace/Trovara/.fankeel/suite.json`（新檔；Trovara 目前沒有這個檔），內容一字不差：

```json
{
  "task": [
    { "dir": "frontend", "run": "npm run lint" },
    { "dir": "frontend", "run": "npm run typecheck" },
    { "dir": "frontend", "run": "npm run check:tokens" },
    { "dir": "backend", "run": "set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run --extra dev ruff check src" },
    { "dir": "backend", "run": "set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run --extra dev mypy src" }
  ]
}
```

確認 `suite.js` 讀得到它，並且沒有 `daily`／`nightly` 層不會讓它出錯：

```bash
node -e "console.log(JSON.stringify(require('$FK/lib/suite.js').declared('$TROVARA').task.length))"
```

證明的行：`5`。

### Step 3：拋棄式 worktree、探針計畫與基準

```bash
cd "$TROVARA"
git worktree add -b trial/task-check "$T" HEAD
cmd //c mklink /J "F:\\ymlab\\SBIR\\ProjectWorkspace\\Trovara-taskcheck-trial\\frontend\\node_modules" "F:\\ymlab\\SBIR\\ProjectWorkspace\\Trovara\\frontend\\node_modules"
cd "$T/backend" && UV_PROJECT_ENVIRONMENT=.venv-uv uv sync --extra dev && cd "$T"
cp "$TROVARA/.fankeel/suite.json" "$T/.fankeel/suite.json"
```

在 `$T/docs/plans/2026-11-16-task-check-trial.md` 寫下探針計畫（只活在 `trial/task-check` 分支上，Step 8 連 worktree 一起丟掉）：

```
---
status: design-intent
---

# Task check trial Implementation Plan

**Goal:** 證明一個讓 tsc -b 出錯的任務在 build 標不了完成。
**Architecture:** 一個任務、一個新檔、一行型別錯。
**Tech Stack:** typescript ~5.8.2。
**Planned at:** 6a117986

## Global Constraints

- 這是驗收探針，不 land、不推。

## Risks

- none found

## Task 1: 型別錯的探針

**Files:**
- Modify: `frontend/src/trial-taskcheck.ts` — 新檔，一行型別錯

**Interfaces:**
- Produces: none

**Dispatch:** in-session — 型別錯要活到 parent 的檢查；被叫去修檢查的 implementer 會把它修掉。

1. 寫 `frontend/src/trial-taskcheck.ts`，內容只有這一行：`export const trialBroken: number = "not a number";`
2. 不修這個型別錯，它就是本任務的結果。
3. Commit：`test: task check probe`。
```

把清單與探針計畫提交成探針的起點 `B0`，再跑基準：

```bash
cd "$T"
git add .fankeel/suite.json "$P"
git commit -m "chore: task check trial baseline"
B0=$(git rev-parse HEAD)
node "$FK/scripts/suite.js" --task-baseline --plan "$P" --root "$T" --tree "$T"
```

證明的行（每條一行，最後一行定案）：

```text
baseline frontend: npm run lint — exit 0, <n> lines, <ms> ms
baseline frontend: npm run typecheck — exit 0, <n> lines, <ms> ms
baseline frontend: npm run check:tokens — exit 1, <n> lines, <ms> ms
baseline backend: set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run --extra dev ruff check src — exit 1, <n> lines, <ms> ms
baseline backend: set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run --extra dev mypy src — exit 1, <n> lines, <ms> ms
task-check baseline: 5 entries at <B0 前 8 碼>
```

結束碼與 2026-11-16 的基準不同（例如 lint 不是 0、mypy 是 0），先停下來看那條的輸出，不往下走。印出用法錯誤而不是 `baseline` 行：A 組還沒 land，停。

### Step 4：(b) 頁面檔的非元件 export 讓 lint 非零結束

```bash
cd "$T"
printf '\nexport function trialHelper() {\n  return 1;\n}\n' >> frontend/src/pages/bom/bom-detail.page.tsx
git commit -am "test: probe b non-component export"
S=$(git rev-parse HEAD)
node "$FK/scripts/suite.js" --task "$B0..$S" --plan "$P" --n 1 --root "$T" --tree "$T"; echo "suite exit $?"
node "$FK/scripts/ledger.js" --plan "$P" --range "$B0..$S" complete 1 "probe b"; echo "ledger exit $?"
```

`trialHelper` 是函式而不是常數，`allowConstantExport: true` 放不過它。證明的行：

```text
red frontend: npm run lint — exit 1, <n> lines (base <m>)
task-check: red
suite exit 1
fankeel ledger — task check: red at <S 前 8 碼>
  red frontend: npm run lint
ledger exit 1
```

`tail` 段裡要有 `react-refresh/only-export-components` 與 `修根本原因，不要關掉檢查`。

印的是 `green frontend: npm run lint — exit 0` 時，(b) 的備案成立：Step 2 的第一條改成 `{ "dir": "frontend", "run": "npm run lint -- --max-warnings 0" }`，而且要先清掉 `frontend/src/pages/bom/bom-detail.page.tsx:105:61` 那一個 `react-hooks/exhaustive-deps` warning，否則基準就紅。那個頁面檔不在本組的 `owns` 裡：在這裡停，回報「(b) 走備案」，清 warning 另開一個任務，清完再回到 Step 3 重跑基準。

結束後回到起點：

```bash
git reset --hard "$B0"
```

### Step 5：(c) 新增一個 ruff 違規，行數變多而被擋

```bash
cd "$T"
printf '\nimport os  # trial probe c\n' >> backend/src/main.py
git commit -am "test: probe c ruff violation"
S=$(git rev-parse HEAD)
node "$FK/scripts/suite.js" --task "$B0..$S" --plan "$P" --n 1 --root "$T" --tree "$T"; echo "suite exit $?"
node "$FK/scripts/ledger.js" --plan "$P" --range "$B0..$S" complete 1 "probe c"; echo "ledger exit $?"
```

檔尾的 `import os` 同時犯 F401（沒用到）與 E402（不在檔頭），ruff 至少多兩個錯。證明的行（`<m>` 大於 Step 3 印的 ruff 基準行數）：

```text
grew backend: set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run --extra dev ruff check src — exit 1, <m> lines (base <n>)
task-check: red
suite exit 1
fankeel ledger — task check: red at <S 前 8 碼>
  grew backend: set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run --extra dev ruff check src
ledger exit 1
```

同一次輸出裡 mypy 那條要是 `held backend: … (base <k>)`，並多一行 `起點就紅：backend: set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run --extra dev mypy src、<k> 行`；三條前端條目要是 `skipped`（range 沒改到 `frontend/` 底下的檔）。

```bash
git reset --hard "$B0"
```

### Step 6：(d) 每任務多花的時間

做一個同時改到前端與後端的 commit，讓五條都跑，再從紀錄裡加總各 `dir` 的毫秒數：

```bash
cd "$T"
printf '\n// trial probe d\n' >> frontend/src/main.tsx
printf '\n# trial probe d\n' >> backend/src/main.py
git commit -am "test: probe d timing"
S=$(git rev-parse HEAD)
time node "$FK/scripts/suite.js" --task "$B0..$S" --plan "$P" --n 1 --root "$T" --tree "$T"
node -e "const j=require(process.argv[1]);const r=j.runs[process.argv[2]];const s={};for(const e of r.entries)s[e.dir]=(s[e.dir]||0)+e.ms;console.log(JSON.stringify(s))" "$T/.fankeel/build/2026-11-16-task-check-trial/task-check.json" "$S"
```

證明的行：最後一行 `{"frontend":<f>,"backend":<b>}`，`<f>` 不超過 `44000` 而且 `<b>` 不超過 `56000`。任一個超過就是成功條件 7 (d) 失敗：記下那一行與每條 `ms`，回報，不改時限。`time` 的 `real` 是整次的牆鐘，只當旁證。`suite.js` 那行最後應該是 `task-check: pass`（兩行註解不會讓哪條變紅）；不是的話先看哪條紅。

```bash
git reset --hard "$B0"
```

### Step 7：(a) 讓 `tsc -b` 出錯的任務在 build 標不了完成，也沒派 reviewer

先確認前面的探針沒有把任務 1 標成完成：

```bash
cd "$T"
node "$FK/scripts/ledger.js" --plan "$P" show
```

任務 1 已經是完成：Step 4 或 Step 5 的 `complete` 沒被拒，那本身就是成功條件失敗，回報；再刪掉 `$T/.fankeel/build/2026-11-16-task-check-trial/progress.md` 重來。

在 `$T` 開一個新的 Claude Code session（工作目錄就是 worktree），叫 fankeel 對 `docs/plans/2026-11-16-task-check-trial.md` 跑 build stage。session 寫出 `frontend/src/trial-taskcheck.ts`、提交之後，parent 跑每任務檢查那一步。證明的行：

- 那一步印出 `red frontend: npm run typecheck — exit <非 0>, <n> lines (base <m>)`、`task-check: red`，`tail` 段裡有 `error TS2322` 與 `修根本原因，不要關掉檢查`。
- build gate 是 `done: 0 of 1`，後面附著上一點的紅色輸出尾段。
- `node "$FK/scripts/ledger.js" --plan "$P" show` 裡任務 1 沒有完成。
- 那個 session 從頭到尾沒有派 `fankeel:fankeel-reviewer`。用 transcript 數：

```bash
grep -c '"subagent_type":"fankeel:fankeel-reviewer"' "$(ls -t ~/.claude/projects/F--ymlab-SBIR-ProjectWorkspace-Trovara-taskcheck-trial/*.jsonl | head -1)"
```

  證明的行：`0`。（若 transcript 目錄不存在，見 MEMORY 的 child-session marker：先清掉 `CLAUDE_CODE_CHILD_SESSION` 再開 session。）

build 退回任務、開始下一輪修正時就可以停下 session，不必等滿五輪；第一輪紅、沒派 reviewer、`complete` 被拒，就是 (a) 的全部。

### Step 8：收尾

四條都過了，丟掉 worktree 與分支，只提交主 checkout 的清單這一個檔：

```bash
cd "$TROVARA"
cmd //c rmdir "F:\\ymlab\\SBIR\\ProjectWorkspace\\Trovara-taskcheck-trial\\frontend\\node_modules"
git worktree remove --force "$T"
git branch -D trial/task-check
git add .fankeel/suite.json
git commit -m "chore: declare the task tier in .fankeel/suite.json"
git show --stat HEAD | tail -2
```

先 `rmdir` junction，`worktree remove --force` 才不會穿過 junction 去刪主 checkout 的 `node_modules`。證明的行：`1 file changed, 9 insertions(+)`，檔名只有 `.fankeel/suite.json`。

回報時附上：Step 1 選定的寫法、Step 3 的六行、Step 4 到 7 各自的證明行、Step 6 的兩個毫秒數。

## Coverage

| promise | task |
|---|---|
| Trovara 第一份清單：`npm run lint`、`npm run typecheck`、`npm run check:tokens`、`uv run --extra dev ruff check src`、`uv run --extra dev mypy src` | Task 1（Step 2；後端兩條帶上 Step 1 試出的 `set UV_PROJECT_ENVIRONMENT=.venv-uv&&`） |
| 2026-11-16 的基準：lint 0（9 秒）、typecheck 0（12 秒）、check:tokens 1（1 秒）、ruff 1（80 個錯，1 秒）、mypy 1（505 個錯，27 秒）。所以後面三條走「不准變多」。 | Task 1（Step 1 對照 ruff、mypy；Step 3 以 `--task-baseline` 重量並停在結束碼不符） |
| (a) 一個讓 `tsc -b` 出錯的任務，在 build 標不了完成，reviewer 沒被派。 | Task 1（Step 7） |
| (b) 頁面檔加一個非元件的 export，`npm run lint` 要非零結束；結束碼若是 0，清單改成 `npm run lint -- --max-warnings 0`，並先清掉現有那 1 個 warning。 | Task 1（Step 4；備案的清 warning 不在本組 owns，走備案時停下回報） |
| (c) 加一個 ruff 違規，輸出行數比基準多而被擋。 | Task 1（Step 5） |
| (d) 每任務多花的時間超過前端 44 秒或後端 56 秒，就算失敗。 | Task 1（Step 6） |
| Trovara 後端要 `UV_PROJECT_ENVIRONMENT=.venv-uv`（`README.md:112-113`），`run` 在 Windows 的寫法沒跑過。 | Task 1（Step 1） |
| Trovara `.fankeel/suite.json`（新檔）：第一份清單 | Task 1 |
