---
status: design-intent
---

# TODO 全表盤點（第二輪） — D 組：條目改期與關檔 Implementation Plan

**Goal:** 用 knip 6.46.1 重量 build-17 並記下結果，關掉已做完的 station-ui-7，把 foreign-1 改成等到 11-26。
**Architecture:** 只改 `docs/90-agent/todo/` 下三個條目檔，不碰程式。`scripts/todo.js` 只有 `list`、`new`、`done`、`migrate` 四個指令（`scripts/todo.js:59`），所以關檔走 `todo.js done`，改 state、timing、stamp 與加一段內文只能手改 frontmatter 與內文；每個任務最後用 `scripts/todo-check.js` 驗格式。
**Tech Stack:** Node（`node --test` 的 repo），knip 6.46.1 以 `npx` 臨時抓，不加進依賴；`lib/todo.js` 讀寫條目 frontmatter。
**Spec:** [../records/task-20261119T011018/survey.md](../records/task-20261119T011018/survey.md) — 本組的範圍是 survey 的 build-17、station-ui-7、foreign-1；七條等待改期在 E 組（`2026-11-19-todo-patrol-2-e-todo-wait.md`）。
**Planned at:** 7242569bf

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md:18-29`。`.fankeel/map.md` 在 HEAD 7242569bf 產生：`docs/90-agent/todo` 是 todo bucket，`docs/90-agent/plans` 是 plan。
- 條目格式的合約是 `docs/90-agent/reference/todo.md`：`state` 只能是 `ready`、`decision`、`blocked`、`watch`、`done`；`blocked` 必須有 `group`、`timing`、`stamp`，`timing` 是 `on: MM-DD`、`after: <work>` 或 `upstream: <release>`；`stamp` 寫 `YYYY-MM-DD`。
- `title` 是 `對象｜狀態`，正好一個全形 ｜（U+FF5C），最多 28 欄，CJK 字算兩欄。
- `description` 必須依序各出現一次 `現在：`、`缺什麼：`、`不補會怎樣：`（`docs/90-agent/reference/todo.md:30`）。
- 內文不得少於 200 字（`thin body` 警告）；內文裡用反引號標的路徑必須存在——還沒寫出來的檔不加反引號（`docs/90-agent/reference/todo.md:100`）。
- `CONTRIBUTING.md:26`：條目檔由 `scripts/todo.js` 寫；有指令的動作（關檔）一律走指令，不手改 `state: done`。
- 不加依賴；knip 只用 `npx -y knip@6.46.1` 臨時跑。
- commit 標題 `type: what changed, under 60 characters`，類型限 `chore|docs|feat|fix|merge|test`（`.fankeel/profile.json` 的 `commit.format`）；升版不在本組，land 時在 main 做。
- `.fankeel/profile.json` 有別人沒 commit 的改動：本組的 commit 一律只 `git add` 自己的條目檔，不用 `git commit -a`。
- 驗證指令：`node scripts/todo-check.js`（失敗會非零退出）與 `node scripts/todo.js list`；本組不跑整套 suite。

## Risks

- knip 6.46.1 真的認得 CJS namespace 了 — Task 1 — 那時完成條件要改 `knip.json` 與 `docs/01-guide/development.md`，兩檔都不在本組 owns；Task 1 第 3 步分兩路，認得時停下回報，不關檔（見 notes）。
- `todo.js done` 的 `--record` 句子裡放了不存在的反引號路徑，todo-check 報 stale citation — Task 2 — 句子只連到已提交的 survey.md，跑完 todo-check 再 commit。

## Task 1: knip 6.46.1 重量 build-17

**Files:**
- Read: `docs/01-guide/development.md` — 第 3 步停下分支要指出的檔（不改）
- Modify: `docs/90-agent/todo/build-17.md` — 內文加一句 11-19 的量測結果，`stamp` 改 2026-11-19

knip 6.46.1 若已認得 CJS namespace，本 task 停下回報；重開 `knip.json` 的 exports 檢查與改 `docs/01-guide/development.md` 不在本輪任何一組，由主 session 派 `fankeel:fankeel-todo-writer` 開一條新 TODO，build-17 在 land 時照新條目關掉。

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 先看現況，記下 todo-check 的條目數（應為 `48 entries — 12 ready, 3 needs a decision, 5 blocked, 28 watch`，若 D 組 Task 2 或 E 組先做了，數字會不同）。

```
cd F:/ymlab/fankeel
node scripts/todo-check.js | head -1
npm view knip version          # 應印 6.46.1；若更新，用印出的版本取代下面兩行的 6.46.1
```

2. 重量兩條，原樣存下輸出（臨時檔放 scratch）。

```
cd F:/ymlab/fankeel
mkdir -p .fankeel/build/task-20261119T011018/scratch
npx -y knip@6.46.1 --trace-export clearBadge --no-progress > .fankeel/build/task-20261119T011018/scratch/knip-trace.txt 2>&1
npx -y knip@6.46.1 --include exports --no-progress > .fankeel/build/task-20261119T011018/scratch/knip-exports.txt 2>&1
grep -c "no imports found" .fankeel/build/task-20261119T011018/scratch/knip-trace.txt
grep -m1 "Unused exports" .fankeel/build/task-20261119T011018/scratch/knip-exports.txt
grep -n "clearBadge" .fankeel/build/task-20261119T011018/scratch/knip-exports.txt
```

3. 分兩路。
   - trace 仍是 `(no imports found)`，或 `clearBadge` 仍在 Unused exports 清單裡：照第 4 步改期。
   - trace 找到 import，且 `clearBadge` 不在清單裡：knip 已認得。**停下，不改 build-17.md**，把兩個 scratch 檔的路徑與 `Unused exports (<n>)` 的數字回報給主控——打開 `knip.json` 那一格與改 `docs/01-guide/development.md` 不在本組（見 `2026-11-19-todo-patrol-2-d-todo-notes.md`）。

4. Write the change. 在 `docs/90-agent/todo/build-17.md`，frontmatter 的 `stamp: 2026-11-13` 換成：

```md
stamp: 2026-11-19
```

在 `docs/90-agent/todo/build-17.md` 第一段（`來源：3dc97182` 開頭那段）末尾，`因此仍關著。` 之後接著加一句（`<n>` 換成第 2 步 grep 印出的數字，`<位置>` 換成 clearBadge 那行印出的檔名、行與欄）：

```md
2026-11-19 第二輪盤點查 npm view knip version 為 6.46.1，用 npx -y knip@6.46.1 重量：--trace-export clearBadge 仍是 (no imports found)，--include exports 輸出 Unused exports (<n>)，clearBadge 仍列在 <位置>（誤報），CJS namespace 取用仍追不到，因此仍關著並重蓋日期。
```

5. Run the check and watch it pass.

```
cd F:/ymlab/fankeel
node scripts/todo-check.js          # 退出 0；第一行的條目數與第 1 步相同
grep -n "^stamp:" docs/90-agent/todo/build-17.md   # stamp: 2026-11-19
```

6. Commit：`git add docs/90-agent/todo/build-17.md` 後 `git commit -m "docs: build-17 re-measured with knip 6.46.1"`。

## Task 2: 關 station-ui-7，foreign-1 等到 11-26

station-ui-7 的兩行 re-export 已由 245d69055（`chore: drop unused dur and median re-export shims`）刪掉，station-ui 的 sessions.ts 第 5 行改從 format 匯入（C 組這輪會改那個檔，本任務只用 git 與 grep 確認，不列 Read）；只剩關檔。foreign-1：使用者在 survey 關卡選了 11-19 開始在 Trovara 跑一週（`docs/90-agent/records/task-20261119T011018/survey-answer.md`），條目改成 blocked、`on: 11-26`。

**Files:**
- Modify: `docs/90-agent/todo/station-ui-7.md` — 由 `todo.js done` 改成 `state: done` 並附完成段落
- Modify: `docs/90-agent/todo/foreign-1.md` — state、title、description、timing、stamp，內文加 11-19 一段
- Read: `station-ui/src/lib/live.ts` — 確認沒有 `export { dur }`
- Read: `scripts/todo.js` — :129-134 的 `done` 指令與參數
- Read: `scripts/sessions.js` — :206 `--project <slug>` 是 `.claude/projects` 下的資料夾名

第 1 步另外讀兩處、都不改：Trovara 的 `F:/ymlab/SBIR/ProjectWorkspace/Trovara/.fankeel/audit.json`（在 repo 外，只 `ls`），以及 C 組擁有的 `station-ui/src/lib/sessions.ts`（只 `git log`/`grep`，不開檔，所以不列 Read 以免與 C 組串行）。

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 確認 station-ui-7 的完成條件已成立。

```
cd F:/ymlab/fankeel
git log --oneline -1 245d69055        # chore: drop unused dur and median re-export shims
grep -n "export {" station-ui/src/lib/live.ts station-ui/src/lib/sessions.ts   # 沒有 dur、median 的 re-export
grep -rn "dur.*from '@/lib/live'\|median.*from '@/lib/sessions'" station-ui/src   # 沒有輸出
ls F:/ymlab/SBIR/ProjectWorkspace/Trovara/.fankeel/audit.json   # Trovara 的 .fankeel 在
```

任何一條不符就停下回報，不關檔。

2. 關 station-ui-7。

```
cd F:/ymlab/fankeel
node scripts/todo.js done station-ui-7 --sha 245d69055 --disposition done --commits 245d69055 --record "兩行過渡用的 re-export（live.ts 的 dur、sessions.ts 的 median）在 245d69055 已經刪掉，sessions.ts 改成直接從 format 匯入，station-ui 裡沒有檔案再從舊位置匯入這兩個名字。這次盤點只是確認後把條目關掉，見 docs/90-agent/records/task-20261119T011018/survey.md。"
```

3. Write the change. 在 `docs/90-agent/todo/foreign-1.md`，frontmatter 的 `title`、`description`、`state`、`group` 四行換成下面六行（`link: scripts/sessions.js` 留著不動）：

```md
title: 別專案試跑｜Trovara 試跑中
description: 現在：2026-11-19 起本機的 Trovara 一週內的任務都走 fankeel，數崩壞的量具 `scripts/sessions.js` --breakdowns 已經有了，會數 verify 退回 build、沒到 land 就停下、hook 拒絕的操作、hook 逾時或出錯各幾次。 缺什麼：要等 11-26 一週跑滿，跑一次 --breakdowns，把四個數字寫成報告。 不補會怎樣：不知道這套設計在別的 repo 上會崩幾次、哪一種最多，fankeel 好不好用的證據仍幾乎全來自這一個 repo。
state: blocked
group: 在別的專案跑一週
timing: on: 11-26
stamp: 2026-11-19
```

在 `docs/90-agent/todo/foreign-1.md` 檔尾（`寫出四個數字的報告。` 之後）空一行加：

```md
2026-11-19 TODO 全表盤點（第二輪）survey：使用者選了「今天開始」，一週試跑從 2026-11-19 起算，條目由 ready 改為 blocked，等到 11-26。那天在這個 repo 跑 node scripts/sessions.js --breakdowns --project F--ymlab-SBIR-ProjectWorkspace-Trovara --since 2026-11-19（--project 是 .claude/projects 底下的資料夾名），把 verify 退回 build、沒到 land 就停下、hook 拒絕、hook 逾時或出錯四個數字與每筆的 session id 寫進 docs/90-agent/reports/2026-11-26-foreign-week.md，再看 hookErrors 陣列裡一項長什麼樣。

完成條件：docs/90-agent/reports/2026-11-26-foreign-week.md 寫出四個數字與每筆的 session id，結論一句說這套設計在 Trovara 上崩了幾次、哪一種最多。
```

4. Run the check and watch it pass.

```
cd F:/ymlab/fankeel
node scripts/todo-check.js          # 退出 0；相對第 1 步記下的數字（E 組同時改動時把它算進去）ready 少 2（station-ui-7 關、foreign-1 改 blocked），blocked 多 1
node scripts/todo.js list | grep -n "foreign-1\|station-ui-7"   # 只剩 blocked foreign-1 — 別專案試跑｜Trovara 試跑中
grep -n "^state:\|^  sha:" docs/90-agent/todo/station-ui-7.md   # state: done、sha: 245d69055
```

5. Commit：`git add docs/90-agent/todo/station-ui-7.md docs/90-agent/todo/foreign-1.md` 後 `git commit -m "docs: close station-ui-7, foreign-1 waits on 11-26"`。

## Coverage

| promise | task |
|---|---|
| build-17 knip｜未用 export 檢查關著 — `npm view knip version` 是 6.46.1，比上次量的 6.45.1 新 — do now：build 用新版重量一次 | Task 1（knip 認得時停下回報，見 notes） |
| station-ui-7 過渡 re-export｜沒人刪 — 已由 commit 245d69055 刪掉，只剩關檔 | Task 2 |
| foreign-1 別專案試跑｜本地 Trovara — 使用者選今天開始，條目改成等到 11-26 | Task 2 |
