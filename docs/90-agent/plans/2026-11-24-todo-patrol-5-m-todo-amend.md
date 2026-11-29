---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）M todo-amend Implementation Plan

**Goal:** 把 survey 報告 `## Blocked` 裡等待條件未達成的四條重蓋日期（build-17 另記下 knip 6.48.0 的量測），並把 station-103 從「等手機版重做 land」改成只等使用者的手機三步實測。
**Architecture:** 只跑 `scripts/todo.js amend`：`--stamp` 重蓋日期、`--append` 加一段當天日期的紀錄、`--timing` 與 `--group` 換掉 station-103 已達成的條件。不手改 `docs/90-agent/todo/*.md`，不寫程式。
**Tech Stack:** Node >=22.13（package.json `engines.node`）；`scripts/todo.js`、`lib/todo.js`、`scripts/todo-check.js`。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)（本組的範圍是 survey 報告 `../records/task-20261124T130719/survey.md` 的 `## Blocked` 一節，見 index 的 M 列）
**Planned at:** bb829ffeb

## Global Constraints

- `docs/90-agent/todo/*.md` 一律透過 `scripts/todo.js` 改，不手改（index 第 15 行）。本組只用 `amend`，不用 `new`、`done`。
- `amend` 收的旗標只有 `--timing`、`--group`、`--stamp`、`--append`（`scripts/todo.js:11`）；沒有改 state 的旗標（`lib/todo.js:623` 只認這四個）。
- `--stamp` 寫 `YYYY-MM-DD`（`lib/todo.js:654`）；今天是 2026-11-24。
- blocked 條目的 `--timing` 只能是 `on:`、`after:`、`upstream:`（`lib/todo.js:600`）；`--group` 最多 28 欄，一個 CJK 字算兩欄（`lib/todo.js:647`）。
- `--append` 在 body 後加一段 `YYYY-MM-DD <text>`，日期由 todo.js 自己蓋今天，text 裡不要再寫日期開頭；不改既有內文（docs/90-agent/reference/todo.md:109）。
- `amend` 會拒絕帶進樹裡沒有的路徑、符號或引用行（`scripts/todo.js:184`）：append 的文字不用反引號包路徑，只寫 sha 與版本號。
- 條目寫白話，給當時不在場的人看（docs/90-agent/reference/todo.md:38）。
- 每改完一條跑 `node scripts/todo-check.js` 要通過（blocked 要有 stamp、group，timing 種類對）。
- 本組排在 F（todo-root，改 `scripts/todo.js`）之後；F 改完的 `--root` 檢查會比對寫入的檔在不在 root 底下，所以所有指令在要寫入的那個 checkout 的根目錄下跑，不帶別的 `--root`。
- foreign-1 等 11-26，不動；cache-2、cache-3 等本輪 session 收工後重量，不動。

## Risks

- build 時 knip 又出了新版，6.48.0 不再是最新 — Task 1 — 第 1 步先跑 `npm view knip version`；不是 6.48.0 就停下回報，不照本計畫的字寫。
- F 改了 `amend` 的輸出或旗標 — Task 1、Task 2 — 第 1 步先跑 `node scripts/todo.js amend` 看 usage 仍列 `--timing`、`--group`、`--stamp`、`--append`。
- station-103 要的是 Ready，但 `amend` 改不了 state — Task 2 — 本組只把條件換成「使用者做完手機三步實測」並重蓋日期，改 state 的缺口寫在 notes 檔，交給 plan session 決定。

## Task 1: 四條 Blocked 重蓋日期，build-17 記下 knip 6.48.0

**Files:**
- Modify: `docs/90-agent/todo/audit-1.md` — stamp 改 2026-11-24，加一段本輪紀錄
- Modify: `docs/90-agent/todo/build-17.md` — stamp 改 2026-11-24，加一段 knip 6.48.0 的量測
- Modify: `docs/90-agent/todo/chartroom-1.md` — stamp 改 2026-11-24，加一段本輪紀錄
- Read: `scripts/todo.js` — `amend` 的旗標與拒絕條件
- Read: `lib/todo.js` — `amend()` 的 stamp、timing 檢查
- Read: `docs/90-agent/records/task-20261124T130719/survey.md` — `## Blocked` 一節的事實

**Interfaces:**
- Consumes: `node scripts/todo.js amend <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>]`，成功印 `amended: <path>`（F 組改完後的 `scripts/todo.js`）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries every command; transcription plus todo-check.

1. 確認前提：knip 最新版與 amend 的旗標。

```sh
cd F:/ymlab/fankeel
npm view knip version
node scripts/todo.js amend 2>&1 | grep amend
```

預期第一行是 `6.48.0`，第二段列出 `amend <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>]`。knip 不是 6.48.0 就停下，回報實際版本，不往下做。

2. 先看改之前的 stamp，作為失敗的基準（三條都應是 2026-11-19）。

```sh
cd F:/ymlab/fankeel
grep -H '^stamp:' docs/90-agent/todo/audit-1.md docs/90-agent/todo/build-17.md docs/90-agent/todo/chartroom-1.md
```

3. audit-1 重蓋日期。

```sh
cd F:/ymlab/fankeel
node scripts/todo.js amend audit-1 --stamp 2026-11-24 --append "第五輪盤點：仍沒有換機器的紀錄，Trovara 的文件搬移照使用者的決定繼續等新機器；條件沒變，重蓋日期。"
```

預期印 `amended: docs/90-agent/todo/audit-1.md`。

4. build-17 重蓋日期並記下 6.48.0。

```sh
cd F:/ymlab/fankeel
node scripts/todo.js amend build-17 --stamp 2026-11-24 --append "第五輪盤點查 npm view knip version 為 6.48.0，用 npx -y knip@6.48.0 重量：--trace-export clearBadge 仍是 (no imports found)，--include exports 輸出 Unused exports (642)，比 6.46.1 的 622 個又多，CJS namespace 取用仍追不到，因此 exports 這一格仍關著；重蓋日期。"
```

預期印 `amended: docs/90-agent/todo/build-17.md`。

5. chartroom-1 重蓋日期。

```sh
cd F:/ymlab/fankeel
node scripts/todo.js amend chartroom-1 --stamp 2026-11-24 --append "第五輪盤點：上游 Chartroom 的 HEAD 仍是 77bef70（2026-10-08），使用者還沒說要把 chartroom 獨立拉出去；條件沒變，重蓋日期。"
```

預期印 `amended: docs/90-agent/todo/chartroom-1.md`。

6. 驗證：三條的 stamp 都是 2026-11-24，最後一段以 `2026-11-24 第五輪盤點` 開頭，todo-check 通過。

```sh
cd F:/ymlab/fankeel
grep -H '^stamp: 2026-11-24$' docs/90-agent/todo/audit-1.md docs/90-agent/todo/build-17.md docs/90-agent/todo/chartroom-1.md | wc -l
grep -c '^2026-11-24 第五輪盤點' docs/90-agent/todo/audit-1.md docs/90-agent/todo/build-17.md docs/90-agent/todo/chartroom-1.md
grep -c 'knip@6.48.0' docs/90-agent/todo/build-17.md
node scripts/todo-check.js
```

預期第一行 `3`，第二段每檔 `1`，第三行 `1`，todo-check 結束碼 0。

7. Commit。

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/todo/audit-1.md docs/90-agent/todo/build-17.md docs/90-agent/todo/chartroom-1.md
git commit -m "docs: TODO audit-1 build-17 chartroom-1 restamped, knip 6.48.0 recorded"
```

## Task 2: test-19 重蓋日期，station-103 改等手機三步實測

**Files:**
- Modify: `docs/90-agent/todo/test-19.md` — stamp 改 2026-11-24，加一段 node.exe 的計數
- Modify: `docs/90-agent/todo/station-103.md` — timing 與 group 換成手機三步實測，stamp 改 2026-11-24，加一段說明手機版重做已 merge
- Read: `scripts/todo.js` — `amend` 的旗標
- Read: `lib/todo.js` — timing 種類與 group 欄寬檢查
- Read: `docs/90-agent/records/task-20261124T130719/survey.md` — test-19 與 station-103 兩行

**Interfaces:**
- Consumes: `node scripts/todo.js amend <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>]`，成功印 `amended: <path>`（F 組改完後的 `scripts/todo.js`）
- Produces: station-103 的 timing 是 `after: 使用者在手機上透過 tailnet 做完三步實測（讀對話、打字回覆、回答 AskUserQuestion）`；N 組的手機實測拿它當條件，做完就照它的完成條件關檔

**Dispatch:** implementer, sonnet — the plan carries every command; transcription plus todo-check.

1. 確認前提與改之前的值（test-19 stamp 2026-11-19；station-103 timing 仍是 `after: 手機版重做 session mobile-station…`、group `手機版重做`），並確認手機版重做的 merge commit 在。

```sh
cd F:/ymlab/fankeel
node scripts/todo.js amend 2>&1 | grep amend
grep -H -E '^(stamp|timing|group):' docs/90-agent/todo/test-19.md docs/90-agent/todo/station-103.md
git log -1 --format='%h %s' 146991d1d
```

預期最後一行以 `146991d1d merge: 重新設計 station 手機版 /m` 開頭；沒有這個 commit 就停下回報。

2. test-19 重蓋日期。

```sh
cd F:/ymlab/fankeel
node scripts/todo.js amend test-19 --stamp 2026-11-24 --append "第五輪盤點：tasklist 數到 node.exe 9 個，條目要降到 9 以下，機器不閒，沒有量；重蓋日期，等機器閒時在主目錄跑 npm test 三次。"
```

預期印 `amended: docs/90-agent/todo/test-19.md`。

3. station-103 換掉已達成的條件。`amend` 改不了 state（見 Global Constraints），所以條目仍是 blocked，等待的事改成使用者的手機三步實測。

```sh
cd F:/ymlab/fankeel
node scripts/todo.js amend station-103 --timing "after: 使用者在手機上透過 tailnet 做完三步實測（讀對話、打字回覆、回答 AskUserQuestion）" --group "手機三步實測" --stamp 2026-11-24 --append "第五輪盤點：這條等的手機版重做已經 merge 進 main（146991d1d，重新設計 station 手機版 /m：讀 session 對話、回覆、回答 gate），原本的等待條件達成。剩下的是 11-22 記下的三步，要使用者在手機上親手做：開一個 session 讀它的對話、打字回覆、回答 AskUserQuestion。等待條件因此改成這三步實測；三步各通過，就照完成條件關檔。"
```

預期印 `amended: docs/90-agent/todo/station-103.md`。

4. 驗證。

```sh
cd F:/ymlab/fankeel
grep -H '^stamp: 2026-11-24$' docs/90-agent/todo/test-19.md docs/90-agent/todo/station-103.md | wc -l
grep -c '^timing: after: 使用者在手機上透過 tailnet 做完三步實測' docs/90-agent/todo/station-103.md
grep -c '^group: 手機三步實測$' docs/90-agent/todo/station-103.md
grep -c '^2026-11-24 第五輪盤點' docs/90-agent/todo/test-19.md docs/90-agent/todo/station-103.md
node scripts/todo-check.js
```

預期第一行 `2`，接著 `1`、`1`，每檔 `1`，todo-check 結束碼 0。

5. Commit。

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/todo/test-19.md docs/90-agent/todo/station-103.md
git commit -m "docs: TODO test-19 restamped, station-103 waits on the phone test"
```

## Coverage

| promise | task |
|---|---|
| audit-1 Trovara 文件｜等新機器再搬 — 沒有換機器的紀錄 — waiting on 使用者換新機器（重蓋日期） | Task 1 |
| build-17 knip｜未用 export 檢查關著 — npm 最新 6.48.0，reader 實跑 trace-export clearBadge 仍是 no imports found，未用 export 642 個 — waiting on knip 認得 CJS namespace（重蓋日期，記下 6.48.0） | Task 1 |
| chartroom-1 chartroom｜改動還沒補回上游 — 上游 Chartroom HEAD 仍是 77bef70（2026-10-08） — waiting on 你決定把 chartroom 獨立拉出去（重蓋日期） | Task 1 |
| test-19 測試｜整套太慢，等閒時重量 — tasklist 數到 node.exe 9 個，門檻是 9 以下 — waiting on 機器閒下來（重蓋日期） | Task 2 |
| station-103 station｜等版面重新設計任務 — 等的手機版重做已 merge（146991d1d），條件達成 — needs the user（改回 Ready：要你在手機上做三步實測） | Task 2 — 條件換成三步實測；改回 Ready 需要 `amend` 沒有的 state 旗標，見 notes |
| foreign-1 別專案試跑｜Trovara 試跑中 — 今天 11-24，還沒到 11-26 — waiting on 11-26 | struck — 還沒到期，不改 |
| cache-2 閒置 agent｜等改版後重量 | struck — 等本輪 session 收工後重量，不在 build 改 |
| cache-3 stage 等子｜逐個喚醒等重量 | struck — 和 cache-2 同一次重量，不在 build 改 |
