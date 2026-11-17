---
judged: 2026-11-17T06:47:08.484Z
model: fable 5.2
agent: fankeel-judge
task: "suite 測試盤點與加速研判"
session: 7a492bf1-bd9d-45c6-a211-c09aa79c78d9
stage: survey
human: yes
---

# Would swapping the test runtime or framework — Bun, Vitest, Deno, or a Rust-based runner — speed up fankeel's suite m…

## Question

record: docs/90-agent/judgements/2026-11-17-suite-speed.md

# Would swapping the test runtime or framework — Bun, Vitest, Deno, or a Rust-based runner — speed up fankeel's suite more than the filed pick, the way swapping pip/venv for uv sped up Python installs? And why does antivirus matter here at all?

## Question

The first judgement (record above) picked: stop whole-suite re-runs (re-run only red files at the same commit and at base; move docs-tree checks out of the per-change suite), then cut process starts per run (template git repo copied instead of built per test; bench shards out of the fast run), estimated 26 → 13 min suite wait per task, no new dependency. It put two questions to the user; the user answered both outside the options:

- To "may verify run only affected tests?": 「沒有其他框架測試更好嗎?」 — "Isn't there another test framework that would be better?"
- To "will you exclude dev folders from Windows Defender?": 「為甚麼會遇到 防毒軟體影響? 我是好奇這件事情 我們不能像是 PYTHON VENV 換成 UV 那種 透過替換框架提高驗證速度的方法嗎? 例如 RUST 或是 BUN 之類的?」 — "Why does antivirus affect this? I'm curious. Can't we do what swapping Python venv for uv did — raise verification speed by replacing the framework? For example Rust or Bun?"

The user added nothing else. Answer the user's actual question with evidence: does a runtime/framework swap buy real wall-clock on this suite, how much, at what cost, and does it change the pick or its order? And explain, plainly, why Defender shows up in a test-speed question.

This is closed between the options below; no cross-field borrowing needed beyond the uv analogy the user raised — but do say what *kind* of speed-up uv is (it rewrote the bottleneck work: resolution, download, install, linking — not just the shell around it) and which part of this suite is the analogue.

## Options

- A — **Keep the pick; no runtime swap.** The runner is ~1.4% of time; the cost is tens of thousands of `git.exe`/`node.exe` child processes, each paid to Windows CreateProcess and Defender's on-access scan. A faster runner (Bun, Vitest) leaves those untouched. The uv-equivalent move here is rewriting the bottleneck work itself (template repo copy; in-process calls instead of spawning `node scripts/*.js`; possibly an in-process git library instead of the git CLI).
- B — **Swap to Bun** (`bun test`): measure it. Bun starts faster than node and runs files in one process; but fankeel is a Claude Code plugin whose scripts and hooks run under node, so tests would exercise a different runtime than production, and child spawns of node/git stay. Say whether `bun test` can run `node:test` files unchanged, what share of files it would break, and what one sample batch measures.
- C — **Swap to Vitest (or Jest)**: worker pools, `isolate: false`, changed-file mode, sharding. Breaks zero-dependency; name the gain on this suite's profile, not in general.
- D — **Rewrite the hot path in Rust / a native helper** (e.g. a native fixture builder, or replacing git CLI calls with a library — `isomorphic-git` in JS, `gitoxide`/`libgit2` natively). Name where it would pay and whether it is the same lever as A's template copy taken further.
- E — **Add the swap as a later step** in the roadmap behind the pick, with the condition that would justify it.

## Background, read by the controller on 2026-11-17

- From the filed judgement (`docs/90-agent/judgements/2026-11-17-suite-speed.md`): pure-unit + prose files (599 files) are 1.4% of fast-run seconds; temp-git files 59%, HTTP/station 15%, bench 14%, subprocess 10%. Static call sites in tests: `spawnSync` 411, `execFileSync` 981, `spawn` 79. Micro-measures: starting `node` 60 ms, `git` 58 ms, a script as a subprocess 76 ms vs in-process < 1 ms; building a repo 537 ms vs copying 23 ms; repo builds plateau near 5/s machine-wide from 4 to 48 workers. Defender real-time scanning is on; the exclusion list needs admin to read. Its researcher found git's own test suite ~8 min on Linux vs ~80 min on Windows, and nextest's Windows page noting slow process creation and antivirus. Worker-count tuning was measured with no gain (`docs/90-agent/todo/test-19.md:22`). Node's docs: `--test-isolation=none` drops concurrency to 1.
- Research table from the first judgement: `.fankeel/build/task-20261117T045332/scratch/research-suite-speed.md`.
- Root `package.json` has no dependencies; fankeel ships as a plugin whose hooks and scripts run under the user's `node` (engines `>=22.13`). `station-ui/` already uses Vitest for its own TS tests.
- Node v24.21.0 on Windows 11, 64 threads. Whether `bun` or `deno` is installed on this machine: unknown — check (`bun --version`, `deno --version`); do not install anything machine-wide without the user. A portable download into a scratch dir under `.fankeel/build/task-20261117T045332/scratch/` for a one-batch measurement is acceptable if it needs no admin and no PATH change.

## Read

- The filed judgement and its research table (paths above).
- `package.json`, `tests/tmp.js`, `tests/helpers/`, `tests/subprocess-timeout.js`, and 3–5 representative files from the temp-git, subprocess and pure-unit groups (e.g. `tests/commit-worktree.test.js`, `tests/task.test.js`, one pure lib test) — to judge what a Bun/Vitest swap would and would not change.
- Outside, through a `fankeel:fankeel-researcher`: Bun's `node:test` compatibility status and `bun test` on Windows; Bun/Vitest/node:test benchmark write-ups that separate runner overhead from child-process cost; Windows CreateProcess cost vs Linux fork/exec and Defender on-access scanning of new processes and files (Microsoft docs, Dev Drive performance mode, git-for-windows notes); how uv got its speed (Astral's own write-ups); isomorphic-git / libgit2 / gitoxide performance vs git CLI for init/commit-sized operations. Grade sources; count only pages opened.
- Measure if cheap: one batch of ~20 files from the temp-git group under `node --test` vs `bun test` (if bun is available or portable), and the same for ~20 pure-unit files, to show where a runtime swap does and does not move the number.

## What counts as an answer

- A plain explanation of why Defender and Windows process creation dominate (what is scanned, when, per process and per file write), at the level a curious non-specialist follows.
- For each of Bun, Vitest, Rust/native, a row: expected wall-clock change on this suite (measured or computed from the group shares), cost (dependency, production-runtime mismatch, rewrite size), verdict.
- Whether the pick or its order changes; if a swap enters the roadmap, where and on what condition.
- `ask human:` only for a preference only the user holds (e.g. accepting a dev dependency, or a machine setting) — with options.

## Answer shape

The seven fields (`pick:`, `why:`, `would flip if:`, `unread:`, `delegated:`, `checklist:`, `ask human:` last), then `## 白話` (≤ 600 characters, 繁體中文), then `## Summary` in 繁體中文.

## Answer

pick: Keep the filed pick and its order; no runtime or framework swap (Bun, Deno, Vitest, Rust-built runner). The uv-style move is already the pick's second half — build a test repo once and copy it — and that half is widened with three git/node items: start the real git binary instead of its wrapper, fewer git starts per repo, and in-process calls where a spawned script is only setup. A runner swap or an in-process git library stays a later, conditional step.
why: Measured on 20 temp-git files (234 tests): 98.7–99.4% of each file's wall time is spent waiting on 1,117 child processes; a faster runner works on the remaining 1%, and on the 1.4% of suite seconds held by child-free files. Computed ceiling for any runner swap: about 3–4% of a fast run, roughly 10–15 s of 348 s.
  The single-process mode a non-isolated runner resembles (`node --test --test-isolation=none`) made that batch 2.4–2.8 times slower (36–40 s to 96–100 s); on 13 child-free files both modes took 1.7–1.8 s, so the runner has nothing to give there either.
  Swap cost is large: lib/suite.js:260 drives node's TAP plus a custom reporter; 684 spawn sites pass process.execPath (tests/task.test.js:43), so under Bun or Deno the scripts under test would run on a runtime no user has; Bun's docs list node's --test runner mode, reporters and several options as not implemented; Vitest means a root dependency and about 1,074 files rewritten.
  Git and node can be made cheaper without a swap: this machine's system PATH resolves git to the cmd\git.exe wrapper (57–59 ms, two processes) while the real binary takes 42 ms; a repo build is 7 git starts where 2–4 suffice; 60–65% of sampled spawns are setup or read-back.
  Spot-checks: six cited lines opened, all matched; three corrections. The researcher's mingw64\bin\git.exe is ucrt64\bin\git.exe here. The measuring reader's "no child_process" batch held station and bench files, so its 20–30 s is not a pure-unit figure (re-measured). One reader cited package.json:10-11 for the test scripts; they are at :11-12. Bun was not measured (the download was refused), and Defender is the suspect for the machine-wide ceiling, not proven.
would flip if: a Bun or Deno run of the same 20 temp-git files beats node by more than a fifth — then that runtime enters as a measured step (not expected while 99% of the time is outside the runner).
  After the template-repo and in-process steps land, child processes fall under half of file time — then the runner's share is large enough to measure a swap.
unread: `bun test` and `deno test` batches — neither is installed, and the portable Bun download was refused by the permission system. The measuring reader was stopped before handing back; its figures were taken from its transcript's command outputs and re-derived. Of the 57-source table (research-spawn-speed.md) only the Analysis section (lines 76–111) and six source rows were opened; of the first research table, three rows. No web page was opened by me (no web tool), so every outside claim rests on the researchers' rows. Not measured: the HTTP/station group's split between runner and children; NODE_COMPILE_CACHE; which shell launches real suite runs. context.md: the hook refused the judge's `context.js add`, so no fact was added (listed in the summary).
delegated: sonnet reader — docs/90-agent/judgements/2026-11-17-suite-speed.md, .fankeel/build/task-20261117T045332/scratch/research-suite-speed.md. sonnet reader — package.json, scripts/suite.js, lib/suite.js, tests/tmp.js, tests/subprocess-timeout.js, tests/helpers/station-flow.js, tests/ab-pin.test.js. sonnet reader — grep counts over tests/, lib/, scripts/, hooks/; .gitignore, .claude-plugin/plugin.json, package.json, tests/await.test.js. sonnet reader — tests/commit-worktree.test.js, tests/task.test.js, tests/survey.test.js, tests/ledger-ranges.test.js, tests/argv.test.js, tests/blame.test.js. opus reader (stopped before hand-back) — two 20-file batches timed, child-time preload, spawn timings, Defender counter and status. sonnet researcher — about 22 pages, table in .fankeel/build/task-20261117T045332/scratch/research-suite-speed-runtime.md. opus researcher (sent by the controller after the user's follow-up) — 57 pages, table in .fankeel/build/task-20261117T045332/scratch/research-spawn-speed.md.
checklist: filed pick, order and numbers — answered. Earlier research rows on Windows and antivirus — answered. package.json engines, dependencies, scripts — answered. Suite launch flags and ties to node's runner — answered. Temp repo building and how node is spawned — answered. Sample files, setup versus under test — answered (five files; split by call-site count, not time). node:test feature census and execPath sites — answered (grep counts, upper bounds). Production git call sites and whether a dependency can ship — answered. Bun or Deno installed — answered (neither). Batch timings under node and node without isolation — answered. Batch under Bun — not answered (download refused). Share of time in child processes — answered. Spawn cost, and wrapper versus real git — answered (measured locally). Defender counter, status, file systems — answered; Defender's share of the wait — not answered (needs admin). Web: Bun and Deno node:test support, benchmarks, Windows process cost, uv, git libraries — answered with gaps (no page measures a spawn-bound suite on Bun, Deno or Vitest; no page measures Defender's cost per process start). User's follow-up, can git and node be made faster — answered. cold read: 通過 (afterwards glosses were added for 占比, 樣板 and where the two commands are; not re-read).
ask human:
  - q: 要不要由你用系統管理員身分，錄一次「防毒軟體（Windows Defender）在跑一小批測試的那幾分鐘裡，掃描花了幾秒、占那批測試總秒數的幾成」？這只是量，不會改任何防護設定。
    option: 先不量，只做改程式的那幾步 (assumed)
      pro: 你什麼都不用操作，電腦的防護和現在一模一樣。
      con: 測試的等待裡到底有幾成是防毒造成的，仍然只能用猜的；之後要不要搬磁碟也沒有數字可以依據。
    option: 量一次：你開一個系統管理員的 PowerShell（Windows 的指令視窗），貼下方摘要第五節列的兩行指令，中間跑一小批測試，約五分鐘 → 建議的步驟和順序都不變，只在最前面多一步「先量防毒占比」：掃描秒數超過那批測試總秒數的三成，才把「專案和暫存資料夾搬到 Dev Drive（微軟給開發者用的磁碟區，防毒改成先放行、事後再掃）」排進來；不到三成就把搬磁碟這件事劃掉
      pro: 你會拿到一張表，寫明防毒在哪些程式、哪些資料夾上花了幾秒，之後不必再猜。
      con: 要你親手操作一次，而且那五分鐘裡最好別同時跑其他工作，數字才準。
    option: 不量，直接建 Dev Drive 並把專案和暫存資料夾搬過去 → 建議的步驟和順序都不變，只在「測試用的 git 倉庫不再每次現做、改成複製一份做好的樣板」之後多一步「搬到 Dev Drive」
      pro: 微軟公布的數字是編譯類工作快 25% 到 30%，而且那個磁碟區仍然會被防毒掃描，只是改成事後掃。
      con: 要系統管理員權限、至少 50 GB 的空間，搬家時所有進行中的工作都得停；而且沒有任何公開資料量過它對「大量開小程式」有沒有用，可能搬了卻沒變快。
    reason: 這幾件事都要系統管理員權限，也關係到你願意讓這台電腦的防護放寬多少；防毒開著「防竄改」保護，agent 看不到防毒目前略過哪些資料夾、也改不了設定，只能由你決定和操作。

## 白話

不換 Bun、Vitest 或 Rust，照原本的做法走，另外加三個讓 git 和 node 少開、開得便宜的小步驟。
這像餐廳出菜慢，慢在每道菜都要跑去隔壁借鍋子；換一個手腳更快的廚師沒用，要改成鍋子先備好。實測 20 個測試檔，99% 的時間都在等它們另外開出來的小程式（git、node），測試工具本身只占 1%。換工具最多省 3% 到 4%；把檔案擠進同一個程式跑，反而慢了約 2.5 倍。
uv 快有兩層：把真正花時間的工作重寫，再把做過的留著重用。這裡花時間的工作在 git 和 Windows 手上，不在我們的測試工具裡，所以能學的是第二層：測試用的 git 倉庫做一次，之後用複製的（537 毫秒變 23 毫秒）。
防毒會出現，是因為 Windows 每開一個程式、每寫一個新檔，防毒都要先檢查才放行，而一輪測試要開上萬個小程式。它是頭號嫌疑，還沒被量測證實。
Bun 沒有實測：下載被權限系統擋下。

## Summary

### 一、三個問題的直接回答

- 「沒有更好的測試框架嗎？」對這套測試沒有。慢的不是框架，框架只占約 1%。
- 「為什麼會扯到防毒？」因為時間幾乎全花在「開小程式」和「寫新檔」，這兩件事在 Windows 上每一次都要先過防毒。見第二節。
- 「git、node 這些沒辦法加快嗎？」程式本身我們改不了，但有三件事能改：開幾個、每次開要經過幾層、開在什麼環境裡。見第五節。

### 二、為什麼防毒和「開程式」會主導

- 一條測試不只是跑一段 JavaScript。它會另外開 git 和 node 來擺場景、跑被測的腳本。實測 20 個檔、234 條測試共開了 1,117 個小程式，平均每條約 5 個。
- 這 20 個檔的時間，98.7% 到 99.4% 都在等這些小程式跑完（兩次量測：365.1 秒對 369.9 秒、907.2 秒對 912.4 秒）。
- Windows 開一個程式本來就貴。Linux 可以把現有程式「分身」一份，Windows 沒有這個做法，每次都要從頭建。外部資料：git 自己的測試在 Linux 約 8 分鐘、Windows 約 80 分鐘；一篇維護者文章估 Windows 每個新程式 10 到 30 毫秒，Linux 是個位數毫秒。
- 防毒的即時保護掛在檔案系統上。微軟文件寫明它在開檔、寫檔、讀檔、改檔時掃描。蓋一個 git 倉庫會產生幾十個全新的小檔，每個都是防毒沒看過的，都要掃；每次啟動 git.exe 也要過它。
- 防毒引擎是整台機器共用的一個服務，所有 session 的測試都排同一個隊。本機量到：它在跑那批測試前用掉 1.0 到 1.7 顆核心（當時別的 session 也在跑），跑的時候 2.0 到 2.2 顆。
- 排隊的證據：這台機器有 64 條執行緒，20 個檔同時跑只比一個一個跑快 2.4 到 2.8 倍（36 到 40 秒對 96 到 100 秒）。單獨開一個 git 是 42 到 58 毫秒；20 個檔同時跑時，每個小程式平均要 327 到 812 毫秒。上一份判決量到的「4 路以後每秒只蓋得出約 5 個倉庫」是同一件事。
- 必須講清楚：防毒是頭號嫌疑，不是定案。沒有任何打開過的資料量過「防毒在每次開程式時花多久、會不會讓大家排隊」。要定案得用管理員權限錄一次，所以放進提問。
- 本機現況：即時保護、存取時掃描、行為監控都開著，防竄改也開著，排除清單要管理員才看得到。專案所在磁碟與暫存資料夾所在磁碟都是 NTFS，都不是 Dev Drive。

### 三、uv 是哪一種加速，這裡對應到什麼

- Astral 自己的說法：uv 用 Rust 重寫、有全域快取、用硬連結或寫入時複製把套件放進環境、本身是單一執行檔。沒有快取時比 pip 快 8 到 10 倍，有快取時快 80 到 115 倍。
- 所以 uv 有兩層。第一層是把瓶頸工作本身（解析、下載、安裝）用更快的語言重寫。第二層是做過的不再重做，直接連一份過來。大倍數來自第二層。
- 這套測試的瓶頸工作不在我們的 JavaScript 裡，在 git.exe、node.exe 和 Windows 開程式這三者手上。換測試工具等於只換了外殼，第一層沒有對應物。
- 第二層有對應物，而且就是原判決的第四步：倉庫做一次、每條測試複製一份。量到 537 毫秒變 23 毫秒，約 23 倍，和 uv 有快取時的倍數是同一種來源。

### 四、換 runtime 或框架：逐項的帳

上限怎麼算：純運算與釘文字的檔占快版秒數 1.4%；會開小程式的檔裡，測試工具自己最多占 1.3%，折合全體約 1.1%；每個檔一個 node 行程的啟動約 1%（1,077 個檔，各 51 到 73 毫秒）。合計約 3% 到 4%，是算出來的，不是量出來的。HTTP 與 station 那一群（15%）的內部比例沒量。

| 換法 | 這套測試的牆鐘預期 | 代價 | 結論 |
|---|---|---|---|
| Bun（bun test） | 沒實測。上限省 3% 到 4%，快版 348 秒裡約 10 到 15 秒。若所有檔擠在同一個行程，node 的同類模式實測慢 2.4 到 2.8 倍 | suite 的啟動指令、TAP 解析、自訂計時 reporter 要重寫。Bun 官方文件把 node 的 --test 執行模式、reporters、shard、coverage 列為未實作。684 處用 process.execPath 開腳本的地方會改由 bun 執行，測到的不再是使用者實際跑的 node | 不採用 |
| Deno（deno test） | 沒實測，未安裝。上限同上 | 官方文件說 node:test 的檔可以原樣跑，是最便宜的實驗。但被測腳本同樣改由 deno 執行，suite 的旗標與 reporter 同樣要重接 | 不採用；哪天真要試別的 runtime，先試它 |
| Vitest 或 Jest | 上限同上。它能省的只有每檔一個 node 行程的啟動（約占全部行程的 5% 上下，估算）和 1.4% 的純運算；小程式原封不動 | 根目錄要加開發依賴，破零依賴。約 1,074 個檔的 import 要改，另有 15 個用 mock、5 個用 diagnostic、1 個用 mock.timers 的檔要移植。@slow 跳過、逾時補丁、每檔一個行程的清理都要重接 | 不採用 |
| Rust 或原生：做倉庫的小工具 | 和「複製樣板」是同一根槓桿。複製已是 23 毫秒，原生程式不會再快出看得見的差距 | 外掛是整包原始碼複製、沒有安裝步驟，也沒有 node_modules；原生執行檔得為每個平台預先編好 | 不採用，用複製 |
| Rust 或原生：產品裡的 git 改用函式庫 | 廠商數字：macOS 上讀取類操作比開子行程快 72 到 97 倍。Windows 與 init、add、commit 沒有任何數字 | lib 與 scripts 約 183 處 git 呼叫，散在 50 個檔，沒有共用入口。worktree、hook、設定的行為會和使用者機器上的 git 不一致 | 現在不做，列為有條件的後續 |

兩個本機量測支持這張表。

- 20 個會蓋 git 倉庫的檔：一般模式 36.2 與 39.9 秒；不隔離模式 100.0 與 96.3 秒。234 條全過。
- 13 個完全不開小程式的檔、108 條測試：一般模式 1.76 與 1.67 秒；不隔離模式 1.85 與 1.77 秒。換跑法沒有差別。

### 五、git 和 node 本身能不能加快

第二位研究員開了 57 個來源，排出九根槓桿。底下是我對照本機後的排序與修正。

1. 樣板倉庫：做一次、複製給每條測試。537 毫秒變 23 毫秒，每個倉庫少開 7 個 git。這是原判決第四步，仍是最大的一根。gitoxide 的測試工具就是這樣做。
2. 開真正的 git，不經過包裝程式。Git for Windows 的 `cmd\git.exe` 只是一個包裝，它再開真正的 git 並等它結束，所以每次是兩個程式。本機查到三件事：
   - 系統 PATH 裡只有 `C:\Program Files\Git\cmd`，所以從 PowerShell 或一般 Windows 程式開出來的 git 都走包裝。
   - 真正的執行檔在 `C:\Program Files\Git\ucrt64\bin\git.exe`。研究員寫的 `mingw64` 資料夾在這台機器不存在。
   - 我各跑 40 次、兩輪：包裝 57.2 與 58.9 毫秒，真正的 42.4 與 41.5 毫秒。單次省約 28%，行程數少一半。
   - 從 Git Bash 啟動的 suite 已經走真正的 git，這一項對它沒有收穫。實際的 suite 是從哪個 shell 啟動的，這次沒查；上一份判決量到的「git 58 毫秒」正好是包裝的數字，這次 reader 量到的 39 到 44 毫秒是真正的，兩條路都有人在走。
   - 風險：包裝會設好幾個環境變數，用到 sh 的 git 功能（例如 hook）要驗過仍能跑。
3. 每個倉庫少開幾次 git。現在是 init、三次 config、add、commit、worktree add 共 7 次。身分和簽章設定可以改用環境變數或 `-c` 帶進去，7 次變 4 次；用不上樣板的測試也受益。
4. node 腳本改成行程內呼叫。抽樣五個檔，60% 到 65% 的小程式只是擺場景或讀回結果。例如 task 測試裡先呼叫的 started、ledger 測試裡的 init 與 complete，都能改成直接呼叫 lib 的函式。每支指令保留少數幾條真的開行程，因為結束代碼是合約的一半。
5. 量防毒。指令出自微軟文件，我沒有跑過，要管理員權限：
   - `New-MpPerformanceRecording -RecordTo defender.etl`，開始後跑一小批測試，再按 Enter 停止。
   - `Get-MpPerformanceReport -Path defender.etl -TopProcesses 10 -TopPaths 10 -TopExtensions 10`
6. Dev Drive。微軟公布編譯類工作快 25% 到 30%，沒有任何來源量過它對大量開程式的效果。提問裡的三成門檻由此而來：防毒占比若不到三成，全部拿掉也追不上搬家的成本（50 GB、全部工作停下）。
7. 乾淨的 git 環境：不讀系統與全域設定、關掉自動 gc 與維護、關掉簽章與提示。單次省得少，主要是避免偶發的額外行程，讓結果穩定。併入第 3 項一起做。
8. NODE_COMPILE_CACHE：開 node 的 51 毫秒大多是 runtime 自己起床的時間，快取只省編譯那一小段，估計每次幾毫秒。沒量，不列入估計。
9. WSL2 另開一條線：倍數可能最大，但測到的是 Linux 上的行為，而這個工具是在 Windows 上被使用。不列入。

為什麼「少開」比「開快一點」重要：在排隊的狀態下，總時間大致等於行程數除以機器每秒放行的數量。少一個行程就少一份時間；單次快幾毫秒，只有在它能提高放行數量時才有用。

### 六、路線圖怎麼改

原判決的五步與順序不變。變動如下。

- 第四步「git 倉庫改複製樣板」加兩個小項：先解析出真正的 git 執行檔並放在測試子行程 PATH 的最前面（一行查核就知道有沒有收穫）；身分與簽章設定改由環境帶入。
- 第五步「hook 改行程內呼叫」放寬成「只為擺場景而開的腳本改行程內呼叫」，每支指令保留真的開行程的合約測試。
- 新增第六步，有條件：使用者選了「量一次」才做，量出防毒占比超過三成才排 Dev Drive。
- 新增第七步，有條件、最後才看：前面做完後重量一次「小程式占比」。跌到一半以下，才值得量 Deno 或 Bun；產品自己的 git 呼叫仍是大宗，才先把 183 處收斂成一個共用入口，再評估函式庫。
- 26 分鐘到 13 分鐘的估計不改。「擺場景占一半」原本只在一個檔看過，這次在四個檔的抽樣裡是 60% 到 65%（含讀回，讀回不能用樣板取代），方向一致，沒有更精確。
- 上一份判決的另一個提問（驗收可否只跑受影響的測試）使用者還沒選，預設項照舊。

### 七、各 reader 找到的，與抽查

- 原判決（sonnet）：步驟、分群表、微量測都對得上。抽查原判決第 165、183 行相符。
- 測試骨架（sonnet）：suite 把 `node --test` 改寫成帶 TAP 與自訂計時 reporter 的指令，並解析 TAP；每條測試自己蓋倉庫，7 次 git；逾時補丁靠 --require 載入。抽查 lib/suite.js:260-261 相符；package.json 的 test 在第 11、12 行相符。
- 普查（sonnet）：1,077 個測試檔，1,074 個用 node:test；process.execPath 684 處、329 個檔；697 個檔不直接用 child_process；外掛不帶 node_modules、沒有打包步驟。抽查 tests/await.test.js:183 相符。它把 package.json 的行號寫成 10 到 11，差一行。它與骨架 reader 對 execPath 檔數的數字差 2（329 對 331），是 grep 範圍不同。
- 樣本（sonnet）：commit-worktree 約 150 次 git、九成是擺場景或讀回；task 全是開 node 跑腳本，約 55% 到 60% 是被測對象。抽查 tests/task.test.js:43 相符。
- 量測（opus，被停止、沒交回）：數字取自它的指令輸出，我重新加總過。兩處要說明：它的「不開小程式」那批其實混進 station 與 bench 的檔，20 到 30 秒不是純單元的數字，那批的兩條紅來自另一個 session 當時正在改的 station 檔；所以我另挑 13 個檔重量。它的第一輪占比量測（平均每個小程式 812 毫秒）是在機器更忙的時候跑的。
- 第一位研究員（sonnet）：約 22 頁。我開了它的表，Bun 與 Deno 兩列和它的結論一致。
- 第二位研究員（opus，使用者追問後由主 session 派出）：57 頁。我讀了分析段與六列來源，內容一致；用本機量測補上它列為缺口的「包裝程式到底慢多少」，並更正資料夾名稱。

### 八、沒做到的事

- Bun 與 Deno 都沒有實測。兩者都沒安裝，Bun 的免安裝版下載被權限系統擋下。上限是用占比算的。
- 防毒占多少沒有量，需要管理員。
- 外部頁面我一頁都沒有親自打開，全部依賴兩位研究員的表。
- 該寫進 context.md 的事實沒寫成，hook 不讓 judge 寫入。請主 session 代為加入：
  - suite 把 `node --test` 改寫成 TAP 加自訂計時 reporter，並解析 TAP — lib/suite.js:260
  - 測試用 process.execPath 開被測腳本，全套 684 處 — tests/task.test.js:43
  - 測試指令帶 --test-force-exit、--test-timeout 與 --require 逾時補丁 — package.json:11
  - 系統 PATH 的 git 是 cmd 包裝（57 到 59 毫秒），真正的在 ucrt64\bin（42 毫秒）；20 個 git 測試檔 98.7% 到 99.4% 的時間在子行程（本機量測，無檔案行號）

相關檔案：

- F:\ymlab\fankeel\.fankeel\build\ask\102-suite-speed-runtime-brief.md
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-17-suite-speed.md
- F:\ymlab\fankeel\.fankeel\build\task-20261117T045332\scratch\research-suite-speed-runtime.md
- F:\ymlab\fankeel\.fankeel\build\task-20261117T045332\scratch\research-spawn-speed.md
- C:\Users\user\.claude\projects\F--ymlab-fankeel\7a492bf1-bd9d-45c6-a211-c09aa79c78d9\subagents\workflows\wf_162067ef-1a8\agent-a9c178d643168cf61.jsonl

## 人類的回答

answered: 2026-11-17T06:49:45.265Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 要不要由你用系統管理員身分，錄一次「防毒軟體（Windows Defender）在跑一小批測試的那幾分鐘裡，掃描花了幾秒、占那批測試總秒數的幾成」？這只是量，不會改任何防護設定。 | 先不量，只做改程式的那幾步 | 量一次：你開一個系統管理員的 PowerShell（Windows 的指令視窗），貼下方摘要第五節列的兩行指令，中間跑一小批測試，約五分鐘 | 建議的步驟和順序都不變，只在最前面多一步「先量防毒占比」：掃描秒數超過那批測試總秒數的三成，才把「專案和暫存資料夾搬到 Dev Drive（微軟給開發者用的磁碟區，防毒改成先放行、事後再掃）」排進來；不到三成就把搬磁碟這件事劃掉 |
decision: 照 量一次：你開一個系統管理員的 PowerShell（Windows 的指令視窗），貼下方摘要第五節列的兩行指令，中間跑一小批測試，約五分鐘 → 建議的步驟和順序都不變，只在最前面多一步「先量防毒占比」：掃描秒數超過那批測試總秒數的三成，才把「專案和暫存資料夾搬到 Dev Drive（微軟給開發者用的磁碟區，防毒改成先放行、事後再掃）」排進來；不到三成就把搬磁碟這件事劃掉

