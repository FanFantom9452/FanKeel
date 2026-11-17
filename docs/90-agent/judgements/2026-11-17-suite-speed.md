---
judged: 2026-11-17T05:48:04.857Z
model: fable 5.2
agent: fankeel-judge
task: "suite 測試盤點與加速研判"
session: 7a492bf1-bd9d-45c6-a211-c09aa79c78d9
stage: survey
human: yes
---

# What do the suite's ~9000 tests actually check, and what is the next lever to make `suite.js` markedly faster — drawi…

## Question

# What do the suite's ~9000 tests actually check, and what is the next lever to make `suite.js` markedly faster — drawing on how other projects speed up large Node test suites?

## Question

The user asked (2026-11-17, translated): "fankeel always runs suite.js for these tests. Review what these tests do. I want them to run faster and more efficiently. Search GitHub and the web — there should be suitable methods. If anything is unclear up front, discuss with me."

Two parts, one judgement:

1. **Inventory** — what the suite is made of: group the 1076 test files by what they exercise (pure-function unit tests, tests that spawn `node`/`bash`/`git` subprocesses, tests that build temp git repos, station/HTTP server tests, real-browser render tests, stub-`claude` end-to-end runs, benches, text/doc-pinning tests). For each group: rough file count, test count, and share of the suite's CPU time. Name the groups that are mostly cost and little protection (e.g. tests that only pin prose, duplicated end-to-end paths).
2. **Speed** — pick the lever (or ordered pair of levers) that would cut the wall-clock of the run a land or verify actually waits on, with a number.

This is an open-ended question: first restate the problem as verbs (what the suite *does* each run — spawns, inits repos, writes temp dirs, waits on timers, launches Chrome — rather than nouns like "tests" or "files"), then add one or two candidates borrowed from another field, naming the practice borrowed (e.g. build systems' content-addressed caching as in Bazel/Nx/Turborepo affected-only runs; CI test-impact analysis / predictive test selection as at Meta or Launchable; database fixture snapshotting; game-engine "golden" asset caches). Borrow a practice, not a role-play. Converge to one `pick:`.

## Options

- A — **Run less per change**: test-impact selection. Map each test file to the source files it requires/spawns (static import graph, or recorded from node's coverage/`--experimental-test-module-mocks`/require hooks), and have verify/land run only affected files plus a small always-on core; full suite moves to nightly/`.fankeel/suite.json` tiers. (Compare Jest `--changedSince`/`--findRelatedTests`, Vitest `--changed`, Nx/Turborepo affected, Bazel test caching.)
- B — **Make each test cheaper**: replace the dominant per-test costs — subprocess spawns of `node scripts/*.js` (call the exported function in-process instead), `git init` + commits per test (one template repo copied, or `git worktree`/bare-clone fixtures, or a tmpfs/RAM disk), fixed `setTimeout` waits (fake timers / `mock.timers`), Chrome launches (one shared browser per file). Name which of these dominates by measurement.
- C — **Schedule better**: the critical path is the longest files (`tests/bench-judge.js`, `commit-worktree`, `commit`, `station-post`, `land`, `task-control`…); split the long files, order longest-first, tune `--test-concurrency` (the box has 64 threads; in-suite times inflate ~5× over alone-times, so 63 workers may be over-subscribed by subprocess-heavy tests), or move to a runner with better scheduling/isolation control (Vitest `pool: 'threads'|'forks'`, `isolate: false`; Jest `--shard`; node `--test-isolation=none`, available in Node 22.8+/24).
- D — **Kill the reruns**: the suite is routinely red with 5–15 failures that pass alone (see background), and red runs are re-run whole; making flakes deterministic or retrying only the red files (open TODO 「suite｜紅了整套重跑」) saves more wall-clock than any speed-up of a single run.
- E — Something else, named.

More than one may combine; the pick says which leads and in what order.

## Background, read by the controller on 2026-11-17

- Node v24.21.0; `os.availableParallelism()` = 64. `package.json` `test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `test:fast` adds `--test-skip-pattern=@slow`. Root `package.json` has no dependencies (zero-dependency plugin — any outside runner like Vitest is a real cost; say so if you pick one).
- `tests/` holds 1076 `*.test.js` files plus `tests/fixtures/`, `tests/helpers/`, `tests/nightly/`. ~391 test files call `spawnSync`/`execFileSync`/`spawn(`.
- `.fankeel/suite.json` declares only a `nightly` tier (`tests/nightly/drift-check.js`, `tests/nightly/ab-build-verify-run.js`); no `concurrency` key. `scripts/suite.js` already supports `--concurrency <n|share>`, `--fast`, `--nightly`, `--coverage`, `--baseline`, halving workers when other sessions run (`lib/suite.js:79`, TODO 「別人在跑時 suite 減半 worker」 done), and writes `slowest` (ten longest files by `lib/filetimes.js`) into each run.
- Recent runs (`.fankeel/build/<task>/suite.json`, `runs[]`):
  - task-20261116T163417: fast 447 s (8907 pass / 15 fail), fast 348 s (8909 / 14).
  - task-20261116T194526: fast 335 s (8905 / 5), fast 340 s (8905 / 5), **full 1082 s** (9178 / 11).
  - task-20261116T045731: fast 313 s, 310 s, full 463 s.
  - task-20261116T002344: full 423 / 429 / 428 s (7–12 fail each).
  - task-20261116T014749: fast 411 s, full 410 s, full 698 s.
  - Every recent run is red with 5–15 failures; verify records note 「halved for 1 other active session」 and workers 31.
- `slowest` in the 348 s fast run (per-file summed ms, so can exceed wall-clock): `tests/bench-judge.js` 1025 s, `commit-worktree.test.js` 261 s, `commit.test.js` 197 s, `station-post.test.js` 193 s, `cite-check.test.js` 183 s, `sensitive-path.test.js` 180 s, `branchgap.test.js` 170 s, `ledger-render.test.js` 166 s, `commit-mode.test.js` 149 s, `task-control.test.js` 132 s. In the 1082 s full run: bench-judge 1281 s, land 838 s, task-control 696 s, task-land-stay 645 s, sensitive-path 613 s, weekly 586 s, todo-check 578 s, task 550 s, suite 507 s, weekly-git 485 s — i.e. under load everything inflates.
- Prior judgement `docs/90-agent/judgements/2026-11-03-suite-parallel.md` (pick A then): the suite already ran one worker per CPU; wall-clock was set by the longest file (`bench-projects.test.js` ≈ 364 s of 407 s); total work 7032 s ÷ 63 = 112 s ideal; average parallelism ≈ 17 of 63; in-suite times ~5× alone-times. It recommended splitting files over ~100 s, then a measured `--test-concurrency` sweep. Check what was done since (TODO test-19 added `--concurrency`; did anyone sweep it? was bench-projects split? is bench-judge.js now the new tail, and why is a bench in the per-change suite at all?).
- Open TODO 「suite｜紅了整套重跑」 (state: decision): land re-runs the whole suite when reds are only in untouched files that pass alone; proposes re-running only the red file at the same sha before calling it red. 5 bundles each lost 6–27 minutes.
- Other done TODOs worth knowing: 「抽樣突變檢驗測試是否有意義」 (test-22: sampled mutation testing, kill rate, classified text-pinning tests — its findings feed the inventory), 「測試｜整套 git 逾時成片紅」 (flaky-8), 「node 內建覆蓋率試跑」 (suite-2: `--coverage` exists, so a per-test coverage map may already be cheap to get).
- Memory: full suite only when code/skill/agent changed; docs-only commits run `version.js` + `todo-check.js`. Parallel sessions share one checkout, and several sessions often run the suite at once.

## Read

- `package.json`, `scripts/suite.js`, `lib/suite.js`, `lib/filetimes.js`, `lib/suitelock.js`, `tests/subprocess-timeout.js`, `.fankeel/suite.json`
- `.fankeel/build/task-20261116T163417/suite.json`, `.fankeel/build/task-20261116T194526/suite.json` (and any `suite.tap` beside them — kept on red) for per-test `duration_ms` and which tests went red
- `tests/helpers/` — shared fixtures (temp repo builders, stub claude, browser helpers): where per-test setup cost lives
- The ten slowest files above, and a random sample of ~30 test files across the tree, to classify the inventory
- `docs/90-agent/judgements/2026-11-03-suite-parallel.md`, `docs/90-agent/todo/suite-*.md`, `test-*.md`, `tests-*.md`, `flaky-*.md` (what is open, what was done), and the test-22 mutation findings wherever they were filed
- Outside, **through a `fankeel:fankeel-researcher`** (readers have no web): how large Node/JS suites cut wall-clock — node:test `--test-isolation=none` / `--test-shard` / `--experimental-test-coverage` per-test maps; Vitest/Jest changed-file selection and sharding; Nx/Turborepo/Bazel affected-test caching; test-impact analysis write-ups (Meta predictive test selection, Launchable, Datadog TIA, Microsoft TIA); git-heavy test suites' fixture tricks (template repo copy, `git clone --shared`, tmpfs on Windows/RAM disk, `GIT_*` env to skip hooks/gc); and Windows-specific process-spawn cost (CreateProcess is much slower than fork — matters because ~391 files spawn). Grade sources; count only pages opened.

## What counts as an answer

- The inventory as a table: group, files, tests, share of CPU time, what it protects, and a keep / slim / move-to-nightly verdict per group.
- A pick: which lever leads, the expected wall-clock for the per-change run after it (from measurement or arithmetic you show), and what it costs (code, risk of missing a regression, any new dependency).
- A short ordered roadmap (at most 5 steps), each step a TODO-sized item with a title of at most 28 columns (CJK counts two), noting which existing TODO it extends.
- Where the right answer depends on a preference only the user has — e.g. whether verify may run only affected tests and leave the full suite to land/nightly, or whether adding a dev dependency (Vitest) is acceptable — put it in `ask human:` with options, rather than assuming.

## Answer shape

The seven fields (`pick:`, `why:`, `would flip if:`, `unread:`, `delegated:`, `checklist:`, `ask human:` last), then `## 白話` (≤ 600 characters, 繁體中文), then `## Summary` holding the inventory table, the arithmetic, the researched sources with grades, and the roadmap. Write `## 白話` and `## Summary` in 繁體中文.

## Answer

pick: Stop the whole-suite re-runs first (re-run only the red files at the same commit and at base; move docs-tree checks out of the per-change suite), then cut process starts per run (copy a template git repo instead of building one per test; bench shards out of the fast run). Estimate: suite wait per task about 26 → 13 min; one fast run 4.4 → about 3 min. No new dependency.
why: 753 of 1,317 recorded runs are red (all of the last 40); first runs are 837 of 5,893 suite minutes, and 289 re-runs at an unchanged commit alone cost 1,243 min, 5.6 min per task.
  The standing reds are mostly docs-tree checks living in the code suite (sources.md rows red in 203 runs, frontmatter path 143, TODO index 117); they read the shared working tree (tests/sources-doc.test.js:13). Few are load flakes.
  One run's time is process starts, not test count: 140 temp-git files hold 59% of fast-run seconds and bench shards 14%, while 599 unit and prose files hold 1.4%. Repo builds level off near 5 per second machine-wide from 4 to 48 workers; a copied repo costs 23 ms against 537 ms built.
  Tuning workers was measured with no gain (docs/90-agent/todo/test-19.md:22) and a new runner would attack the 1.4%. Affected-only selection replays bimodal (code commits: median 3.6% of seconds, p75 73%), so it is a risk preference and sits in ask human.
  Spot-checks: 10 of 11 cited lines matched. The slow-files reader put the auto-scan comment at tests/station-post.test.js:49; it is at :40-42 and says the fixture avoids that scan, so that file's 4-26 s per test stays unexplained and outside the pick.
would flip if: most of the 289 same-commit re-runs prove to be the planned verify-then-land pair rather than repeats after red — then the template-repo step leads.
  Profiling shows fixture building is under a fifth of the git process starts in the temp-git files — then the copy step yields under 10% and affected-only selection is the only large lever left.
unread: tests/cite-check.test.js, branchgap, ledger-render, commit-mode, task-land-stay, weekly, todo-check, task, suite, weekly-git (six of the slowest were run alone, these were not); the bench test files and tests/bench-judge.js body (known only through lib, the 2026-11-08 notes and timings); docs/90-agent/reports/2026-11-10-test-mutation-sample.md (the reader used the TODO's summary of it); bodies of the 30 sampled files (the reader read titles and requires only); station-ui's runner settings. Not measured: --test-isolation=none on a batch; a recorded (coverage-based) input map; the contention curve with antivirus scanning excluded. Cause: the Bash tool here truncates commands near 8,000 characters, so the fan-out was cut from 23 readers to 11 short prompts.
delegated: opus reader — package.json, scripts/suite.js, lib/suite.js, lib/filetimes.js, every tests file by script, .fankeel/build/task-20261116T163417/suite.json and suite.tap, .fankeel/build/task-20261116T194526/suite.json and suite.tap. opus reader — static require and spawn graph over tests, lib, scripts, hooks; git log of 80 commits. opus reader — 222 .fankeel/build/*/suite.json, 31 suite.tap, three test files run alone. sonnet reader — scripts/suite.js, lib/suite.js, lib/filetimes.js, lib/suitelock.js, tests/subprocess-timeout.js, package.json, the plan, build, verify and land SKILL.md. sonnet reader — timing script, scripts/profile-table.js. sonnet reader — tests/commit-worktree.test.js, commit, station-post, sensitive-path, land, task-control, scripts/station.js. sonnet reader — docs/90-agent/judgements/2026-11-03-suite-parallel.md, docs/90-agent/todo/suite-*, test-*, tests-*, flaky-*. sonnet reader — 30 sampled test files. sonnet reader — 12 prose-pinning test files and their git log. sonnet reader — tests/helpers/station-flow.js, tests/tmp.js, tests/survey.test.js, tests/nightly/ab-build-verify-run.js, hooks. opus researcher — 23 web pages, table in .fankeel/build/task-20261117T045332/scratch/research-suite-speed.md.
checklist: suite mechanics — answered. Per-file time by group — answered (fast run of 348 s; the 1,082 s full run is load-inflated). Run history, red share, re-run cost — answered (error classes only for the 31 runs that kept a TAP). Helpers and fixtures — answered. Slowest files — partly (6 of 17 run alone; bench files not opened). Sample of 30 — partly (titles and requires only). Low-protection groups — prose answered, duplicated end-to-end answered, browser and station partly. Prior judgement and TODOs — answered. Mutation sampling — answered from the TODO, report not opened. Who runs the suite — answered. Affected-only figure — answered by static replay; recorded map not tried. Per-operation cost and contention — answered; isolation probe not run. Web — answered, one row checked locally (node --help lists --test-rerun-failures). cold read: 通過 (afterwards two glosses were added, for 快版 and 量一次; not re-read).
ask human:
  - q: 驗收（verify，你按核可前的那次檢查）可以只跑「這次改動碰得到的測試」，整套測試留到合併前（land）才跑嗎？
    option: 驗收照舊跑整套快版（快版是跳過標成「慢」的那些測試的版本） (assumed)
      pro: 驗收綠了，合併前那次整套幾乎不會再冒出新的紅。
      con: 每次驗收照樣要等約 3 到 4 分鐘。
    option: 只有純畫面改動（只動到 station-ui 這個畫面資料夾）時，驗收才只跑相關測試 → 先做「紅了只重跑紅的那幾個檔」，再做「測試用的臨時 git 倉庫改成複製樣板」，之後加一步「純畫面改動的驗收只跑相關測試」
      pro: 最近 80 個 commit 有 51 個屬於這類，這類驗收的等待會從約 4 分鐘降到 1 分鐘內。
      con: 如果「哪個改動對應哪些測試」的對照表漏了某個測試，要到合併前那次整套才會看到紅，比現在晚一步。
    option: 所有改動的驗收都只跑相關測試 → 改由「只跑受影響的測試」領頭，「紅了只重跑紅的檔」與「臨時 git 倉庫改複製樣板」排第二、第三
      pro: 大約一半的程式改動，驗收只要等幾十秒。
      con: 另一半改到共用模組的改動仍幾乎跑整套；而且你會比現在更常在合併前才看到紅。
    reason: 省多少時間量得出來，但「晚一步才看到紅」你能接受到什麼程度，只有你能決定。
  - q: 你願意讓這台機器的防毒軟體（Windows Defender，每次開程式、寫檔案都會先檢查一遍）少掃一些開發用的資料夾，換取測試變快嗎？
    option: 防毒設定完全不動 (assumed)
      pro: 機器的防護和現在一模一樣。
      con: 測試同時開很多小程式時互相排隊的情況不會變，只能靠改測試、少開程式來繞過。
    option: 你用系統管理員身分，把暫存資料夾和 node、git 兩個程式加進防毒的「不掃清單」，先試跑量一次（同一批測試在改設定前後各跑一次，比秒數） → 先量這一步；如果整套快一倍以上，它排到最前面，其餘順序不變
      pro: 不用改任何程式，整套測試有機會直接快上好幾倍。
      con: 那些資料夾裡的檔案不再被即時檢查，防護少一層，而且要你親手操作。
    option: 把專案和暫存資料夾搬到 Dev Drive（微軟給開發者用的磁碟，防毒改成先放行、事後再掃） → 先量這一步；如果整套快一倍以上，它排到最前面，其餘順序不變
      pro: 比「不掃清單」安全，是微軟官方建議的做法。
      con: 要系統管理員權限、至少 50 GB 空間，搬家時所有進行中的工作都得先停。
    reason: 這是你機器的安全設定；現有的不掃清單要管理員才看得到，agent 讀不到，也不該替你改。

## 白話

先做「紅了只重跑紅的那幾個檔」，再把測試裡現做的 git 倉庫改成複製現成樣板。
這像考卷錯三題只重寫那三題，不必整張重寫。紀錄裡 1,317 次測試有 753 次是紅的，每個任務等測試約 26 分鐘，第一次跑只佔 4 分鐘多。
常紅的多半不是程式壞了，是「報告有沒有登記到清單」這類文件檢查混在測試裡。
單次慢也不是因為有九千條測試。一半以上的測試檔加起來只花 1% 多的時間，六成時間花在 140 個要現開 git 倉庫的檔。
這台機器每秒只做得出約 5 個倉庫，加再多工人也一樣；複製一個只要 23 毫秒，現做要半秒。
估計全部做完後，每個任務等測試從 26 分鐘降到約 13 分鐘。另有兩件事要你決定，寫在提問裡。

## Summary

### 一、把問題改寫成動詞：每跑一次，suite 做了什麼

- 啟動約 1,087 個 node 行程，一個測試檔一個。
- 再開出數以萬計的 node 與 git 子行程。靜態呼叫點是 spawnSync 411 處、execFileSync 981 處、spawn 79 處；81 個檔自己跑 git init，約 100 個檔用子行程跑 hooks 底下的腳本，一個斷言開一次。
- 替 1,744 條測試中的多數各蓋一個臨時 git 倉庫。單獨蓋一個約 0.5 秒、七次 git 行程；32 路同時蓋時一個要 6 秒。
- 在 80 個檔裡替每條測試開一個行程內的 HTTP 伺服器。
- 讀「現在這份文件樹」並檢查它的狀態（報告有沒有登記、TODO 索引、frontmatter 路徑）。
- 排隊：全機一把鎖，一次只跑一套（lib/suitelock.js）；別的 session 活著時工人數減半（lib/suite.js:83）。
- 紅了（57% 的次數）就整套再來。

### 二、盤點表

快版取 task-20261116T163417 那次（牆鐘 348 秒、31 個工人、各檔秒數加總 8,202 秒）。全套取 task-20261116T194526 那次（牆鐘 1,082 秒、加總 22,066 秒），那次機器很忙，秒數偏高。各檔秒數是「每個檔頂層測試的 duration 加總」，不是牆鐘，也沒有重複計算（lib/filetimes.js:13）。

| 群組 | 檔數 | 測試數 | 快版秒數（占比） | 全套秒數（占比） | 保護什麼 | 判定 |
|---|---|---|---|---|---|---|
| 臨時 git 倉庫 | 140 | 1,744 | 4,856（59.2%） | 15,584（70.6%） | commit、land、task、ledger 等腳本對真 git 的行為 | 留；夾具改便宜 |
| HTTP／station 伺服器 | 80 | 1,050 | 1,216（14.8%） | 2,468（11.2%） | station 各端點 | 留；serve 啟動成本待剖析 |
| bench | 14 | 152 | 1,160（14.1%） | 1,564（7.1%） | bench 工具自己的角色自測 | 移出快版，留在 land 的全套 |
| 子行程（不蓋倉庫） | 217 | 1,799 | 808（9.9%） | 1,545（7.0%） | CLI 與 hook 的輸入輸出約定 | 留；有函式可呼叫的改行程內 |
| 純函式單元 | 476 | 3,834 | 110（1.3%） | 163（0.7%） | lib 函式 | 留 |
| 真瀏覽器 | 25 | 140 | 48（0.6%） | 729（3.3%） | 實際畫面 | 留；多數已標慢 |
| 只釘文字 | 123 | 477 | 3（約 0%） | 12（0.1%） | skill 與文件的字句 | 瘦身；成本是維護不是時間 |
| stub claude 端到端 | 0（僅 nightly 一檔） | – | 0 | 0 | – | 維持 nightly |

合計 1,075 檔有秒數，另 12 檔沒有對到（station-ui 的 ts 檔與 bench 分片）。

「花費多、保護少」的三群：

1. bench 角色分片：占快版 14%。它們保護的是 bench 工具本身。這一點我沒有開檔確認，判定依據是 2026-11-08 的拆檔紀錄（docs/90-agent/todo/test-19.md:17）。
2. 混在測試裡的文件狀態檢查：幾乎不花 CPU，卻是最常紅的。sources.md 的登記在 203 次跑裡紅、frontmatter 路徑 143 次、TODO 索引 117 次、SKILL 位元組上限 59 次。它們讀共用工作目錄的現況（tests/sources-doc.test.js:13），別的 session 文件寫到一半，所有人的 suite 都紅。
3. 只釘文字的測試：約 100 到 130 檔。抽樣突變檢驗裡 6 條釘文字的測試全數存活，等於沒抓到任何突變。五個檔一起跑只要 0.24 秒，所以它不是速度槓桿。精確句子、帶日期的引文、數量（例如 tests/design-rules-saas.test.js:17 釘死 168 條）這三種最脆。

重複的端到端路徑：stub claude 只有 nightly 一檔，沒有重複。真正重複付費的是 hook 測試，約 100 個檔每個斷言各開一次 node；gate、guard、inject、resume、brief 五支 hook 都沒有匯出函式，現在無法行程內呼叫。

### 三、各 reader 找到什麼，抽查結果

- 盤點（opus）：上表；前 40 檔占全套秒數 62%、快版 54%；標慢的測試共 282 條、100 檔。抽查 lib/filetimes.js:13 相符。
- 影響範圍（opus）：1,087 檔中 1,038 檔對得到輸入、21 檔掃整棵樹、28 檔對不到。最近 80 個 commit 有 51 個只動 station-ui，選到的秒數中位數 1.4%。其餘 29 個程式 commit：中位數 3.6%、第 75 百分位 73.1%、第 90 百分位 96.8%。改到 handoff、registry、profile、guard、task 任一個就拉進 400 到 650 個測試檔。抽查 tests/docs-audit-flows.test.js:98 相符，那一行正是靜態對照表會漏的「執行時才組出腳本名」。
- 歷史（opus）：222 個任務、57% 紅、最近 40 次全紅；每任務 suite 牆鐘中位數 26.4 分鐘；第一次跑共 837 分鐘，之後的跑共 5,056 分鐘，其中 677 次（3,496 分鐘）緊跟在紅跑之後、289 次（1,243 分鐘）重跑同一個 commit、101 次紅得一模一樣。239 次紅跑沒有任何新的紅。快版中位數 4.4 分鐘、全套 6.2 分鐘；只用 4 個工人時全套 13.2 分鐘。我自己重數：222 檔、1,317 次、753 次紅、812 次快版，只有次數差 5。
- 機制（sonnet）：沒有檔案清單、沒有分片、沒有結果快取。只有 retryOnce 在「所有紅都在同一個檔」時單跑那個檔一次（lib/suite.js:330，相符）。land 遇到只紅在沒改過的檔，是整套再跑一次並把工人降到 8（skills/fankeel-land/SKILL.md:95，相符）；原本就紅的要另跑一次 base（同檔 :100）。一個任務約等 2 到 3 次快版加 1 次全套。
- 微量測（sonnet）：開一個 node 60 毫秒、git 58 毫秒；腳本用子行程跑 76 毫秒，行程內呼叫不到 1 毫秒（scripts/profile-table.js:37 相符）。蓋一個倉庫 537 毫秒，複製一個 23 毫秒。同時 1、4、16、32、48 路蓋倉庫，每秒完成 2.2、4.8、5.4、5.0、4.9 個。Defender 即時掃描開著，排除清單要管理員才看得到。量測當時別的 reader 也在跑測試，數字有雜訊，但「4 路以後不再變快」的形狀很明顯。
- 慢檔（sonnet）：單跑秒數 commit-worktree 36.6、commit 96、station-post 168、sensitive-path 60.6、land 54.5、task-control 87。commit-worktree 每條測試 8 到 12 次 git 都在擺場景。抽查不符一處，見 why 第五行。
- TODO（sonnet）：並行數量過沒有收穫（docs/90-agent/todo/test-19.md:22 相符）。「suite｜紅了整套重跑」狀態是 decision，提案與本判決第一步同向。git 逾時成片紅那一條的元兇沒找到。
- 抽樣 30 檔（sonnet，只讀標題與 require）：純單元 14、釘文字 6、子行程 3、git 3、伺服器 3、混合 1；留 23、瘦身 7、移 nightly 0。
- 外部研究（opus）：開了 23 頁，官方 17、一手 5、二手 1，另 3 頁沒開成。

### 四、算術

- 現況：每任務等 suite 約 26.4 分鐘，約 6 次跑。
- 不再整套重跑：同一個 commit 的重跑平均每任務 5.6 分鐘，改成只跑紅的檔後幾乎歸零，這是下限。緊跟紅跑的那些平均每任務 15.7 分鐘，是上限，裡面有修完再跑的正當重跑。取中間約 7 分鐘，剩約 19 分鐘。
- 單次變便宜：牆鐘 348 秒對加總除以 31 的 265 秒，機器在飽和狀態，牆鐘大致跟著總行程量走。bench 移出快版少 14%。git 倉庫改複製：59% × 擺場景約一半 × 省 95% ≈ 28%。348 × (1 − 0.14 − 0.28) ≈ 202 秒，快版約 3 分鐘；全套約 6.2 → 4.2 分鐘。
- 合計：19 × 約 0.68 ≈ 13 分鐘。「擺場景占一半」只在 commit-worktree 一個檔看過，是這個估計最弱的一環。

### 五、借來的做法，與各選項的下場

- 借自資料庫測試的「快照還原」：不重放建表步驟，直接還原一份快照。對應到這裡是樣板倉庫複製。採用。
- 借自建置系統 Bazel 的兩件事。「單元層級重試、過了就標成 flaky」採用，就是第一步。「依輸入雜湊快取測試結果」暫不採用：29 個檔讀環境變數、21 個檔掃整棵樹、多個 session 共用一個沒提交乾淨的工作目錄，快取會給出錯的綠。
- 「少跑」：重播結果兩極，一半幾乎不跑、一半幾乎全跑，而且靜態對照表有八種漏法。它是風險取捨，放進提問。
- 「排程與換 runner」：不採用。工人數量過沒用。node 官方文件寫明 --test-isolation=none 會把並行降成 1。換 Vitest 要破零依賴，而一個檔一個行程的那群只占 1.4% 的時間。

### 六、外部資料與分級

官方文件：

https://nodejs.org/api/cli.html
（--test-rerun-failures 自 24.7.0 起可用，只重跑沒過的測試；本機 node --help 確認有這個旗標。）

https://nodejs.org/api/test.html
（重跑狀態以檔名、行、欄為鍵，要求執行順序固定。）

https://vitest.dev/config/forcereruntriggers
（會呼叫 CLI 的測試沒有模組圖，要列「強制全跑」的檔。）

https://bazel.build/docs/user-manual
（結果快取只在輸入變了或上次失敗時重跑；重試後通過記為 FLAKY。）

https://learn.microsoft.com/en-us/azure/devops/pipelines/test/test-impact-analysis
（選測試之外仍建議定期全跑。）

https://learn.microsoft.com/en-us/windows/dev-drive/
（建議專案與暫存放 Dev Drive；頁面沒有給加速數字。）

https://git-scm.com/docs/git-clone
（本機路徑 clone 用硬連結；--shared 在來源被清理時會壞。）

一手資料：

https://engineering.fb.com/2018/11/21/developer-tools/predictive-test-selection/
（只跑約三分之一的測試，仍抓到 99.9% 以上的壞改動。）

https://code.googlesource.com/git/+/b819f1d2cec91e8c81b4d92ec787979ab2721aa6
（git 自己的測試在 Linux 約 8 分鐘、Windows 約 80 分鐘。）

https://nexte.st/docs/installation/windows/
（Windows 開行程慢，防毒會讓一測試一行程的跑法更慢。）

缺口：Nx 文件全部 404；沒有任何開過的頁面量過 Dev Drive 對大量開行程的加速；git-config 頁在 gc 與 fsync 之前被截斷。

### 七、路線圖

1. 「suite｜紅檔單跑再判紅」：延伸「suite｜紅了整套重跑」。把 retryOnce 從一個紅檔放寬到多個紅檔；紅了先在同一個 commit 單跑紅的檔，過了記 flaky；要比對 base 時也只在 base 跑那幾個檔。
2. 「suite｜文件狀態測試分層」：新條目。把讀文件樹現況的檢查放進 .fankeel/suite.json 的獨立一層，由 docs-check 與 land 的乾淨 checkout 跑，不進每次改動的快版。
3. 「測試｜bench 分片移出快版」：延伸「依 CPU 數並行」那條的拆檔工作。bench 角色分片標成慢，land 的全套照跑。
4. 「測試｜git 倉庫改複製樣板」：新條目。做一個共用的倉庫夾具，每檔蓋一次樣板，每條測試用 fs.cpSync 複製；git init 用空樣板目錄、不讀全域設定。先改最貴的 15 個檔。
5. 「測試｜hook 改行程內呼叫」：新條目。五支 hook 匯出一個可呼叫的函式，測試改行程內呼叫，每支只留少數幾條走真正的標準輸入。

兩個提問若選了非預設項，各多一步，位置寫在選項的箭頭後面。

### 八、限制

- 這個環境的 Bash 工具會把約 8,000 字元以上的指令截斷，所以原定 23 個 reader 縮成 11 個短題，bench、隔離模式、抽樣讀全文三項因此變弱或沒做。
- station-post 每條測試 4 到 26 秒的原因沒人剖析過；HTTP 群占快版 15%，值得另開一條量測。
- hook 在收尾時提示本 agent 已超過 30 萬 token 的軟上限並要求寫交接檔。判決已在這一步完成，而且判官是唯讀角色、不能寫檔，所以沒有寫 relay 檔。
- 已寫入 context.md 的四條事實在 F:/ymlab/fankeel/.fankeel/build/task-20261117T045332/context.md。

相關檔案：
F:/ymlab/fankeel/lib/suite.js
F:/ymlab/fankeel/lib/filetimes.js
F:/ymlab/fankeel/docs/90-agent/todo/suite-6.md
F:/ymlab/fankeel/docs/90-agent/todo/test-19.md
F:/ymlab/fankeel/skills/fankeel-land/SKILL.md
F:/ymlab/fankeel/tests/sources-doc.test.js
F:/ymlab/fankeel/.fankeel/build/task-20261117T045332/scratch/research-suite-speed.md

## 人類的回答

answered: 2026-11-17T05:50:26.051Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 驗收（verify，你按核可前的那次檢查）可以只跑「這次改動碰得到的測試」，整套測試留到合併前（land）才跑嗎？ | 驗收照舊跑整套快版（快版是跳過標成「慢」的那些測試的版本） | 沒有其他框架測試更好嗎? | 分支外 |
| 你願意讓這台機器的防毒軟體（Windows Defender，每次開程式、寫檔案都會先檢查一遍）少掃一些開發用的資料夾，換取測試變快嗎？ | 防毒設定完全不動 | 為甚麼會遇到 防毒軟體影響? 我是好奇這件事情 我們不能像是 PYTHON VENV 換成 UV 那種 透過替換框架提高驗證速度的方法嗎? 例如 RUST 或是 BUN 之類的? | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-17T05:50:59.500Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

