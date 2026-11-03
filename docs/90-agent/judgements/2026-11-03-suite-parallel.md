---
judged: 2026-11-03T18:40:15.239Z
model: fable
agent: fankeel-judge
task: "判官：suite 能否依 CPU 數並行，記成 TODO"
session: 57c8d90b-d851-471a-a16a-8f7f0eecfa58
stage: survey
human: no
---

# Can the suite run faster by parallelising to the user's CPU count — and what TODO entry should record it?

## Question

# Can the suite run faster by parallelising to the user's CPU count — and what TODO entry should record it?

## Question

The user asked (2026-11-04): 這個 SUITE 是不是可以並行? 6000 個測試如果沒有相依關係，可以根據使用者 CPU 數量來決定怎麼設計 — and asked for the answer to be recorded as a TODO entry.

Decide what the TODO entry should say: whether parallelising by CPU count is the right lever at all, and if not, what is.

## Options

- A — The suite is already parallel at file level (see background); the CPU-count idea is already in effect. The real lever is something else (the slow tail, the `@slow` tests, subprocess/browser tests contending under load, timeouts). Name it; the TODO entry targets that.
- B — Make concurrency explicit and tuned: pass `--test-concurrency` from `os.availableParallelism()` (or a fraction of it, or a profile key), because the default over-subscribes this kind of suite (tests that spawn `claude` stubs, bash, Chrome, git). Say the number and why.
- C — Split the suite further (shard files, isolate tests that share state such as the temp suite lock, `.fankeel/` fixtures, ports, Chrome) so more of it can run concurrently; name what currently forces serialisation.
- D — Nothing worth a TODO entry: say why.

More than one may combine; pick the one the TODO entry should lead with.

## Background, read by the controller on 2026-11-04

- Node is v24.21.0. `node --test` runs test **files** in parallel by default, with `--test-concurrency` defaulting to `os.availableParallelism() - 1`; tests inside one file run serially unless the file opts in. This machine reports `availableParallelism()` = 64.
- `package.json` scripts: `test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `test:fast` adds `--test-skip-pattern=@slow`. No `--test-concurrency` flag anywhere in `package.json`, `lib/suite.js` or `scripts/suite.js` (grep).
- `tests/` holds 638 entries. The last full run (`.fankeel/build/task-20261103T162024/suite.json`): 6410 pass, 0 fail, `ms: 424415` (about 7 minutes) at a62499b2.
- In that same land, one full run went red on `tests/ab-build-verify.test.js` "a non-DRY run under a stub claude pins both arms and reaches every stage @slow" with `spawnSync bash ETIMEDOUT`; run alone it passed 3/3 in ~25 s. Earlier runs in the `runs` history in that suite.json also went red on station tests ("a process that probes a station exits on its own within 3 seconds", "a board added after the first read is seen on the next") — look at whether these are load-induced.
- The user's memory says six-minute suite runs for docs-only commits were a pain point (2026-10-19), and `docs/90-agent/judgements/2026-10-21-land-slow.md` exists.
- The suite takes a machine-wide lock (`fankeel-suite.lock` in the temp dir) so two sessions do not run it at once.
- The TODO folder `docs/90-agent/todo/` already has entries with prefixes `test` (18), `tests` (7), `flaky` (7) — one of them may already cover this; check before proposing a new one.

## Read

- `package.json`, `lib/suite.js`, `scripts/suite.js`, `tests/subprocess-timeout.js` — how the suite is launched, timeouts, the lock
- `.fankeel/build/task-20261103T162024/suite.json` — `ms`, `runs`, which tests went red when
- `docs/90-agent/judgements/2026-10-21-land-slow.md` — what was decided about slow lands
- `docs/90-agent/todo/test-*.md`, `tests-*.md`, `flaky-*.md` — any open entry on suite speed, concurrency or load-induced flakes
- a sample of the slowest test files if you can find them cheaply (e.g. `@slow` tags via `scripts/slow-tag.js`, or durations in a TAP file: `.fankeel/build/task-20261103T162024/suite.tap` is from a red run and carries `duration_ms` per test)

## What counts as an answer

A pick, the evidence for it (where the 7 minutes actually goes, if you can tell), and the TODO entry itself: a title of at most 28 columns (CJK counts two), which existing entry it duplicates or extends if any, and a body that says what to measure or change and what done looks like.

## Answer shape

The seven fields, `ask human:` last; `## 白話` in Traditional Chinese, at most 600 characters; then `## Summary`, which carries the proposed TODO entry text.

html: yes

## Answer

pick: A — the suite already runs one worker per CPU (Node's default 63 on this 64-thread box; nothing passes `--test-concurrency`), so "依 CPU 數並行" is in effect. The 7 minutes is the single longest test file (`tests/bench-projects.test.js` ≈ 364 s of a 407 s wall-clock), not total work ÷ workers (7032 s ÷ 63 = 112 s). The TODO leads with splitting the files over ~100 s (C's mechanism, tail only), then a measured `--test-concurrency` sweep (B) because in-suite times run ~5x alone-times.
why: `package.json:11` / `lib/suite.js:160` never set concurrency; `node --test --help` has `--test-concurrency`, `availableParallelism()` = 64 → 63 workers by default.
`task-20261102T093238/suite.tap`: 6291 tests sum 7032 s, ÷63 = 112 s, wall 407 s; bench-projects ≈ 364 s (its three bench tests 59.3/27.8/71.8 s at :1570/:1576/:1582), drift one test 157.8 s (:6782); average parallelism ≈ 17 of 63.
`suite.json` runs 0–9: fast (skip @slow) 324–550 s vs full 424–498 s — skipping @slow does not shorten the critical path; long files are stacks of 10–30 s tests.
Load inflation: ab-build-verify 143 s in-suite vs ~25 s alone; its `execFileSync('bash')` (:59) has no `timeout:`, so the shim's 120 s (`tests/subprocess-timeout.js:12`) gives the run-8 ETIMEDOUT.
No open TODO covers it: test-5/test-16/land-9/test-9 done; flaky-5/test-1/test-14 only watch the 3 s station bound.
would flip if: bench-projects run alone is ≥ 300 s (then only splitting/re-tiering helps; step 3 of the body drops); or `--test-concurrency=16` or `32` alone brings the wall-clock under the longest file's in-suite time (→ B leads).
unread: `.fankeel/build/task-20261103T162024/suite.tap` — does not exist (that run was green; TAP is kept only on red, `lib/suite.js:271`); the 2026-11-02 red run's TAP stood in. Bodies of `todo/test-1.md` and `todo/test-8.md` — titles/states only. `context.md` not written: no session id was given to me.
delegated: sonnet — `package.json`, `lib/suite.js`, `scripts/suite.js`, `lib/suitelock.js`, `tests/subprocess-timeout.js`, `node --test --help`, repo greps for `test-concurrency`/`availableParallelism`/`concurrency`. sonnet — `.fankeel/build/task-20261103T162024/suite.json` and its folder listing. opus — `.fankeel/build/task-20261102T093238/suite.tap` + its `suite.json`, `tests/**/*.test.js` titles (for file attribution). sonnet — `docs/90-agent/judgements/2026-10-21-land-slow.md`, `docs/90-agent/todo/{test,tests,flaky}-*.md` + rg over `todo/`, `lib/todo.js`, `scripts/todo.js`. sonnet — `scripts/slow-tag.js`, `tests/ab-build-verify.test.js`, `tests/serve.test.js`, `tests/focus-board.test.js`, `tests/tmp.js`, `tests/suitelock.test.js`, `tests/gate-links.test.js`, greps over `tests/`.
checklist: 1 `package.json` test scripts, no `--test-concurrency` — answered. 2 `lib/suite.js`/`scripts/suite.js` launch, lock, retry, suite.json fields — answered. 3 `tests/subprocess-timeout.js` 120 s default — answered. 4 `suite.json` ms/runs/reds — answered. 5 per-file durations from TAP — answered (from the 11-02 TAP, per-file sums inferred by title match, 595/629 files). 6 `2026-10-21-land-slow.md` — answered. 7 todo entries + format — answered (test-1/test-8 bodies unread). 8 `slow-tag.js`/@slow — answered. 9 red tests' spawns and bounds — answered. 10 Node concurrency semantics / in-file opt-in — answered (none opts in).
ask human: nothing

## 白話

整套測試其實早就依 CPU 數並行了：Node 預設一個測試檔一個工人，這台機器開 63 個；真正讓它跑 7 分鐘的是幾個特別長的測試檔，不是工人不夠。
像一群人搬家：62 個人半小時就搬完，但有一個人獨自負責一整間倉庫要搬一小時，搬家時間就是一小時，再多叫人也沒用。所有測試加起來 7032 秒，分給 63 個工人只要 112 秒，可是最長的那一檔自己就要 364 秒，整套牆鐘就是 407 秒，平均只有 17 個工人在忙。
所以 TODO 要寫的是：先量六個最長的檔單跑多久、整套裡多久，再把它們拆成小檔讓工人分得到；順便試 16 或 32 個工人會不會反而更快，因為開頭 63 個檔同時開 git、bash 會互相拖慢（有條測試單跑 25 秒、整套裡 143 秒，才會撞到 120 秒逾時）。跳過慢測試的快速模式也沒比較快，原因一樣。

## Summary

```chartroom
{"chartroom":1,"title":"整套 7 分鐘花在哪","root":"main"}
{"view":"main","title":"牆鐘等於最長檔，不是總量÷worker","dir":"LR"}
{"node":"sum","in":"main","label":"6291 條測試合計 7032 秒"}
{"node":"div","in":"main","label":"÷ 63 個 worker = 112 秒","shape":"round"}
{"node":"max","in":"main","label":"最長檔 bench-projects ≈ 364 秒"}
{"node":"wall","in":"main","label":"牆鐘 407 秒（平均只用 17 個 worker）","shape":"round"}
{"node":"lever","in":"main","label":"槓桿：拆超過 100 秒的檔；再量 16/32 個 worker"}
{"edge":"e1","in":"main","from":"sum","to":"div","arrow":"end","dash":true}
{"edge":"e2","in":"main","from":"div","to":"wall","label":"不是這個","arrow":"end","dash":true}
{"edge":"e3","in":"main","from":"max","to":"wall","label":"是這個","arrow":"end"}
{"edge":"e4","in":"main","from":"wall","to":"lever","arrow":"end"}
```

### What each reader found

**How the suite is launched (sonnet).** `F:/ymlab/fankeel/package.json:11` `test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `:12` `test:fast` adds `--test-skip-pattern=@slow`. `lib/suite.js:160` rewrites that to `node --test --test-reporter=tap …` and `:171` runs it through `spawnSync(cmd, {shell:true})` (or the `--relay` child at `:170` when holding the lock). No `--test-concurrency`, `--test-isolation`, `NODE_OPTIONS` or `UV_THREADPOOL_SIZE` anywhere in `lib/`, `scripts/`, `hooks/`, `package.json`; the only code hit for `--test-concurrency` is the 2026-10-16 evidence script `docs/90-agent/reports/evidence/2026-10-16-inflight-4-6-8/suites.js:21`. `node --test --help` lists `--test-concurrency=…`; `node -e` prints `v24.21.0 64`. No test file sets `concurrency` (the only hits are comments in `lib/tracked.js:323`, `lib/fanout.js:10`), so Node's default — one process per file, 63 at a time — applies. Lock: `lib/suitelock.js:24` `fankeel-suite.lock` in `os.tmpdir()`, poll 2 s, stale after 1 h. Retry: `lib/suite.js:202-208` re-runs one file when every failure sits in it (test-16). `suite.json` fields `lib/suite.js:178`; `runs` kept to 20 (`:254`, `:269`); red TAP written at `:271`. Shim: `tests/subprocess-timeout.js:12` `120000` ms unless the call sets its own `timeout:` (`:13`).

**suite.json (sonnet).** `.fankeel/build/task-20261103T162024/suite.json`: top-level `ms` 424415, 6410 pass, full run at a62499b2. Runs 0–7 are `fast` (324–550 s), runs 8–9 full (498 s red, 424 s green). Red tests: "every docs/ page that cites a sources.md report…" in 5 of 10 runs (a real docs state, flips green at the same sha once the row is written — not load); "a non-DRY run under a stub claude… @slow" once (run 8); "a process that probes a station exits on its own within 3 seconds" and "a board added after the first read…" once each (run 0); "tally: a haiku role…" once (run 1). The JSON stores names only — no reason text, no per-test timing. No `suite.tap` in that folder.

**Where the time goes (opus).** The named TAP does not exist; the reader parsed `.fankeel/build/task-20261102T093238/suite.tap` (38962 lines, red run, 6291 tests, wall 406874 ms). Node's top-level TAP has no per-file grouping (`# suites 0`), so per-file sums were built by matching test titles to `test('…')` strings in `tests/` — 595 of 629 files matched; 258 tests (436 s) unmatched, mostly dynamic titles. Sum of all tests 7032 s; max single test 157.8 s; median 0.01 s; 149 tests > 10 s, 4880 < 1 s. By file: bench-projects ≈ 363.6 s, commit 281.8, sensitive 237.2, ledger 197.7, orient 181.1, drift 161.7, residue 142.9, ab-build-verify 142.9, land 135.9, task-control 134.4, weekly 133.6, suite 128.4, survey 128.1, station-serve-docs-settings 126.5, todo-check 121.1 … 37 files > 60 s, 124 > 10 s. Sum ÷ 63 = 111.6 s versus the longest file ≈ 364 s versus wall 407 s: the critical path sets the wall-clock; average parallelism 7032/407 ≈ 17 workers. bench-projects is long because of three bench runs (71.8 / 59.3 / 27.8 s, all `@slow`) plus 48 smaller tests; drift is one 157.8 s test; commit and sensitive are long because of many tests (largest 30.2 s and 34.1 s). ab-build-verify in-suite: 91.8 + 26.6 + 24.5 s = 143 s, against the brief's ~25 s alone.

**Past decision and TODOs (sonnet).** `docs/90-agent/judgements/2026-10-21-land-slow.md:61-62` picked "ranked by minutes lost": three ~5.5–6 min full runs of which one was needed; its changes became `land-9` (report before the run) and `test-16` (retry one file) — both done. It never mentions concurrency or CPU. Todo folder: `test-5` (全套測試不能並行 — two full suites on one machine, done), `test-9` (120 s subprocess timeout, done), `test-10/11` (lock, done), `speed-2:13` (suite 3.3–5 min, run `--fast` in background), `tests-1` (整套測試偶發紅燈, done); open `watch`: `flaky-5` (serve 整套負載下偶發失敗), `test-1` (station-cli 逾時), `test-14` (全套才紅的兩個測試), `test-8` (並行測試撞 Windows 認可上限). None covers parallelising by CPU count or the longest-file critical path. Format: frontmatter `label/title/description/state/link/group/timing/stamp`, body `來源：… 要做：… 完成條件：…`; `lib/todo.js:106` `MAX_TITLE_WIDTH = 28` (CJK counts two, `:499`); `new` accepts state `ready|decision|blocked|watch` (`:493`), description required (`:496`).

**@slow and the red tests (sonnet).** `scripts/slow-tag.js:45` tags tests ≥ 10 s from a TAP file someone runs by hand — and the suite only keeps a TAP on red, so the tag lags. 162 `@slow` occurrences in `tests/`. `tests/ab-build-verify.test.js:52` has no `timeout:`; `:59` `execFileSync('bash', [AB], …)` with no `timeout:` → the shim's 120 s applies; `ab.sh` runs ~40 git/node/stub-claude processes in sequence per arm. `tests/serve.test.js:175-190`: spawns a node child (`:181`), 15 s watchdog (`:185`), asserts `took < 3000` (`:190`) — a node spawn + HTTP probe under 63-worker load on Windows plausibly exceeds 3 s (this is what flaky-5/test-1/test-14 already watch). `tests/focus-board.test.js:99` "a board added after the first read…" is synchronous with no timing, so its one red is not load-timing (flaky-6 may be it; not confirmed). Ports: real listeners bind port 0 (`serve.test.js:67`, `:289`); scratch dirs go through `tests/tmp.js`; the suite lock is overridden per file in the two tests that touch it. Shared-state candidates not examined: the two ab-build-verify tests run `git worktree add/remove` on the repo's own `.git`.

### Spot-checks

All held. `lib/suite.js:160` / `:171` / `:202-208` read as reported. `node -e` over `suite.json` reproduced the ten-run table exactly (fast 324–550 s, full 498/424 s, the named reds). `suite.tap:1570/:1576/:1582` carry `duration_ms` 59298 / 27835 / 71801 under the three `@slow` bench titles; `:6782` carries 157838 under `bench/drift`. `land-slow.md:61-62` matches. `lib/todo.js:106` is `28`. `serve.test.js:175-191` and `ab-build-verify.test.js:52-62` are as quoted (no `timeout:` on the `execFileSync`). One correction to the brief: the 11-03 folder holds no TAP; the per-file numbers are from the 11-02 red run (6291 tests then, 6410 now) and are title-matched, so treat the per-file figures as ±5 %, the per-test ones as exact.

### How this leads to the pick

The user's premise — "design by CPU count" — is already the runtime's behaviour: 63 file-workers on 64 threads. What the numbers show is that the workers are mostly idle (17 of 63 busy on average) because a handful of files each hold one worker for 2–6 minutes; the wall-clock equals the longest file. Adding workers cannot help; reducing them might, because the head of the run over-subscribes the machine (each worker spawns git/bash/node, and ab-build-verify runs ~5x slower in-suite than alone — which is also why its untimed `bash` call hit the 120 s ETIMEDOUT). Skipping `@slow` does not shorten the path (fast runs are no faster than full), because the long files are stacks of 10–30 s tests and the tag is applied by hand. So the TODO leads with the critical path (split the long files so Node can spread them) and pairs it with a measurement of concurrency 16/32/63, rather than asserting a number. D is wrong because nothing on file records this; B alone is wrong because the floor is the longest file, not contention; C alone over-reaches — the only serialisation found is per-file test order, not shared ports or locks.

### Proposed TODO entry

Create with `node scripts/todo.js new --label test --state ready …` (title is 26 columns under `lib/todo.js:106`). New entry — extends `speed-2` (suite duration) and sits beside `test-16` (retry one file), `test-9` (120 s subprocess timeout), `flaky-5`/`test-1`/`test-14` (load-induced station reds); duplicates none.

```
---
label: test
title: 整套：拆最長檔，再量並行數
description: 整套已照 CPU 數並行（Node 預設 63 個 worker）；7 分鐘是被最長的單一測試檔卡住，不是 worker 不夠
state: ready
link: tests/bench-projects.test.js
group: 整套變快
timing: if: 下次 land 前，或有人再抱怨整套太慢
stamp: 2026-11-04
---
來源：2026-11-04 使用者問整套能不能依 CPU 數並行。查過 package.json:11、lib/suite.js:160、scripts/suite.js：沒有人傳 --test-concurrency，Node 24 預設就是 availableParallelism()-1 = 63 個 worker、一個測試檔一個行程，所以「依 CPU 數並行」已經在跑。拿 2026-11-02 的紅跑 TAP（.fankeel/build/task-20261102T093238/suite.tap）算：6291 條測試合計 7032 秒，除以 63 只要 112 秒，牆鐘卻 407 秒；最長的檔 tests/bench-projects.test.js 約 364 秒（三個 bench 各 72/59/28 秒）、commit 282、sensitive 237、ledger 198、orient 181、drift 162（單一測試 158 秒），超過 60 秒的檔有 37 個，平均只用到 17 個 worker。牆鐘等於最長檔，不是總量除以 worker。第二條線索：ab-build-verify 三條測試單跑約 25 秒、整套裡 143 秒（約 5 倍），整套開頭 63 個檔同時 spawn git/node/bash 互相拖慢，它那條沒給 timeout 的 execFileSync('bash') 就撞到 tests/subprocess-timeout.js:12 的 120 秒 ETIMEDOUT（11-03 run 8）。test:fast 跳過 @slow 也沒比較快（324–550 秒 vs 全套 424–498 秒）：長檔是很多 10–30 秒的測試堆出來的，而且 @slow 只有人拿 TAP 跑 scripts/slow-tag.js 才會補上，suite.js 綠的時候又不留 TAP。
要做：(1) 量：bench-projects、commit、sensitive、ledger、orient、drift 六檔各自單跑幾秒，對照整套裡的秒數，算出負載膨脹倍數；再用 --test-concurrency=16、32、63 各跑一次整套記牆鐘（suite.js 加一個 --concurrency 參數或讀 profile key 傳下去，預設不變）。(2) 改：超過 100 秒的檔拆成數個檔（bench-projects 一個 bench 一檔；commit、sensitive 按主題拆），讓 worker 分得到；drift 那條 158 秒的單一測試考慮改成只在 land 跑的 tier。(3) 若 (1) 顯示 16 或 32 個 worker 牆鐘更短，就在 package.json 的 test 腳本或 suite.js 固定那個數，寫成 availableParallelism() 的比例，不寫死。(4) 順手：suite.js 綠的時候也留一份 TAP，slow-tag.js 才有料可標。
完成條件：整套全跑牆鐘從約 7 分鐘降到 4 分鐘以下，連續三次綠；suite.json 的 ms 看得出來；沒有單一測試檔超過 90 秒；ab-build-verify 在整套裡不再超過 60 秒。
```

Not checked: alone-times of the six long files (nothing on file records them — the TODO's step 1 produces them); whether Node honours the order of explicit file arguments (a cheap "longest first" trick, if it does — worth one line in step 1); the 258 title-unmatched tests' file attribution; `context.md` was not updated (no session id in my dispatch).
