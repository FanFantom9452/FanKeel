---
status: design-intent
---

# TODO 全表盤點（第二輪） — E 組：七條等待改期 Implementation Plan

**Goal:** 七條還在等的條目移到 Blocked 或留在 Blocked，各記下今天查到的事實並重蓋 2026-11-19 的日期。
**Architecture:** 只改 `docs/90-agent/todo/` 下七個條目檔，不碰程式。`scripts/todo.js` 只有 `list`、`new`、`done`、`migrate` 四個指令（`scripts/todo.js:59`），改 state、timing、stamp 與加一段內文只能手改 frontmatter 與內文；每個任務最後用 `scripts/todo-check.js` 驗格式。三個任務各改不同檔，可以同時做。
**Tech Stack:** Node（`node --test` 的 repo）；`lib/todo.js` 讀寫條目 frontmatter。
**Spec:** [../records/task-20261119T011018/survey.md](../records/task-20261119T011018/survey.md) — 本組的範圍是 survey 的 cache-2、cache-3、prose-1、test-19、station-103、chartroom-1、audit-1 七條等待。
**Planned at:** 7242569bf

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md:18-29`。`.fankeel/map.md` 在 HEAD 7242569bf 產生：`docs/90-agent/todo` 是 todo bucket，`docs/90-agent/plans` 是 plan。
- 條目格式的合約是 `docs/90-agent/reference/todo.md`：`state` 只能是 `ready`、`decision`、`blocked`、`watch`、`done`；`blocked` 必須有 `group`、`timing`、`stamp`，`timing` 是 `on: MM-DD`、`after: <work>` 或 `upstream: <release>`；`stamp` 寫 `YYYY-MM-DD`。
- `title` 是 `對象｜狀態`，正好一個全形 ｜（U+FF5C），最多 28 欄，CJK 字算兩欄。
- `description` 必須依序各出現一次 `現在：`、`缺什麼：`、`不補會怎樣：`（`docs/90-agent/reference/todo.md:30`）。
- 內文不得少於 200 字（`thin body` 警告）；內文裡用反引號標的路徑必須存在——還沒寫出來的檔不加反引號（`docs/90-agent/reference/todo.md:100`）。
- 同 `group` 同 `timing` 的條目在清單裡併成一段：cache-2 與 cache-3 的 `group`、`timing` 兩格要一字不差。
- 不加依賴。
- commit 標題 `type: what changed, under 60 characters`，類型限 `chore|docs|feat|fix|merge|test`（`.fankeel/profile.json` 的 `commit.format`）；升版不在本組，land 時在 main 做。
- `.fankeel/profile.json` 有別人沒 commit 的改動：本組的 commit 一律只 `git add` 自己的條目檔，不用 `git commit -a`。
- 驗證指令：`node scripts/todo-check.js`（失敗會非零退出）與 `node scripts/todo.js list`；本組不跑整套 suite。D 組同時改別的條目，todo-check 第一行的條目分類數會跟著動，各任務只比對自己那幾條。

## Risks

- survey 之後局勢變了（b0efa8a07 不在、prose.style 不是 custom、node.exe 降到 9 以下、registry 出現版面重新設計任務、Chartroom 上游 HEAD 動了） — Task 1、2、3 — 各任務第 1 步重查自己那幾條的事實，任何一條不符就照實寫進那條的內文，不照抄本計畫的句子。
- cache-2 與 cache-3 的 timing 文字差一個字就分成兩段 — Task 1 — 第 5 步用 grep 比對兩檔的 `timing:` 行。
- node.exe 已降到個位數 — Task 2 — 那時 test-19 該量整套而不是改期，整套不在本組：第 1 步停下回報，只做 station-103。

## Task 1: cache-2、cache-3、prose-1 移到 Blocked

cache-2（ready）、cache-3（decision）、prose-1（ready）改成 blocked，`stamp` 改 `2026-11-19`。

**Files:**
- Modify: `docs/90-agent/todo/cache-2.md` — ready → blocked，title、description、group、timing、stamp，內文一段
- Modify: `docs/90-agent/todo/cache-3.md` — decision → blocked，同上
- Modify: `docs/90-agent/todo/prose-1.md` — ready → blocked，同上
- Read: `lib/children.js` — :55-66 `heldReason` 已叫 stage agent 把下一次扇出交給主控（b0efa8a07）
- Read: `lib/stages.js` — cache-3 內文提到主控區塊沒加規則文字，只確認不動
- Read: `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` — 檔尾「並排比較的挑選」：使用者選了乙
- Read: `.fankeel/profile.json` — `"prose.style": "custom"`（未 commit 的改動，不動它）
- Read: `.fankeel/prose.md` — 乙版草稿已在，prose-1 內文提到它

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 重查兩個事實，記下結果；與下面句子不符的，照實改那一句。

```
cd F:/ymlab/fankeel
git log --oneline -1 b0efa8a07                 # feat: stage agent hands its fan-out over instead of waiting
grep -n "heldReason" lib/children.js           # :55-66 一帶
grep -n '"prose.style"' .fankeel/profile.json  # "prose.style": "custom"
ls .fankeel/prose.md                           # 檔在
```

2. Write the change：cache-2。在 `docs/90-agent/todo/cache-2.md`，frontmatter 的 `title`、`description`、`state` 三行換成下面六行（`link: scripts/await.js` 留著）：

```md
title: 閒置 agent｜等改版後重量
description: 現在：等關卡答案的續派過 5 分鐘就新派，b0efa8a07 又讓 stage agent 把下一次扇出交給主控，不再自己等子 agent 一個個回來。 缺什麼：還沒在改版後的 session 上用 `scripts/conversation.js` --rewrites（數快取被重寫幾次的指令）重量，不知道兩種重寫是否真的歸零。 不補會怎樣：改了也不知道有沒有用，快取若照樣被重寫，每次等待都多花一整份重讀的錢。
state: blocked
group: 快取重寫等重量
timing: after: b0efa8a07 之後跑過扇出的一個 session，用 conversation.js --rewrites 重量
stamp: 2026-11-19
```

在 `docs/90-agent/todo/cache-2.md` 檔尾空一行加：

```md
2026-11-19 TODO 全表盤點（第二輪）survey：子 agent 回來的那一半已由 b0efa8a07（stage agent 把扇出交回主控，`lib/children.js` 的 heldReason 跟著改）落地，剩下的只是量。條目由 ready 改為 blocked，等一個在 b0efa8a07 之後跑過扇出的 session，用 node scripts/conversation.js --session <那個 session> --rewrites 數等子 agent 與等背景指令造成的重寫；為 0 就照完成條件關檔，不為 0 就把數字記在這裡改回 ready。
```

3. Write the change：cache-3。在 `docs/90-agent/todo/cache-3.md`，frontmatter 的 `title`、`description`、`state` 三行換成下面六行：

```md
title: stage 等子｜逐個喚醒等重量
description: 現在：stage agent 不再結束回合等自己的子 agent 逐個喚醒，b0efa8a07 讓 `lib/children.js` 的擋下訊息叫它把下一次扇出交給主控，由主控一次收回。 缺什麼：還沒在改版後的 session 上重量，不知道等子 agent 造成的重寫是不是真的歸零。 不補會怎樣：「等子 agent」原是量到最大的重寫原因（5/7 bundle），沒量就不知道這條路有沒有走通，cache-2 也關不了。
state: blocked
group: 快取重寫等重量
timing: after: b0efa8a07 之後跑過扇出的一個 session，用 conversation.js --rewrites 重量
stamp: 2026-11-19
```

在 `docs/90-agent/todo/cache-3.md` 檔尾空一行加：

```md
2026-11-19 TODO 全表盤點（第二輪）survey：要決定的那條路已經選了——把扇出交給主控（b0efa8a07，`lib/children.js` 的 heldReason），規則文字沒進 `lib/stages.js` 的主控區塊。條目由 decision 改為 blocked，和 cache-2 等同一次重量：等子 agent 造成的重寫為 0 就照完成條件關檔。
```

4. Write the change：prose-1。在 `docs/90-agent/todo/prose-1.md`，frontmatter 的 `title`、`description`、`state` 三行換成下面六行（`link` 留著）：

```md
title: 報告寫法｜乙版試用兩個任務
description: 現在：並排比較已做完，使用者選了乙版「白話文加第一句講結論」，草稿已存進 `.fankeel/prose.md`，prose.style（選報告寫法的設定）是 custom。 缺什麼：要再跑兩個任務，讓使用者讀過兩份用乙版寫的報告，再問一次要不要留。 不補會怎樣：試用沒有收尾，乙版可能一直留著卻沒人確認它真的比較好懂，或者早該換回預設寫法卻沒人問。
state: blocked
group: 報告寫法試用
timing: after: prose.style 設成 custom 之後再跑完兩個任務
stamp: 2026-11-19
```

在 `docs/90-agent/todo/prose-1.md` 檔尾空一行加：

```md
2026-11-19 TODO 全表盤點（第二輪）survey：判決檔末尾的「並排比較的挑選」記著使用者在 task-20261118T155556 的 survey 選了乙，草稿已存進 `.fankeel/prose.md`，.fankeel/profile.json 的 prose.style 已是 custom（這個改動當天還沒 commit）。條目由 ready 改為 blocked，等再跑完兩個任務後問使用者要不要留：留就把結果補在判決檔末尾並關檔，不留就跑 node scripts/task.js profile set prose.style writer 再補記。
```

5. Run the check and watch it pass.

```
cd F:/ymlab/fankeel
node scripts/todo-check.js          # 退出 0；沒有 no gap、no bar title、long title、thin body；cache-2 與 cache-3 併在「快取重寫等重量」一段
grep -h "^timing:" docs/90-agent/todo/cache-2.md docs/90-agent/todo/cache-3.md | sort -u | wc -l   # 1
grep -l "^stamp: 2026-11-19" docs/90-agent/todo/{cache-2,cache-3,prose-1}.md | wc -l   # 3
node scripts/todo.js list | grep -E "cache-2|cache-3|prose-1"   # 三條都印 blocked
```

6. Commit：`git add docs/90-agent/todo/cache-2.md docs/90-agent/todo/cache-3.md docs/90-agent/todo/prose-1.md` 後 `git commit -m "docs: cache-2, cache-3, prose-1 move to blocked"`。

## Task 2: test-19、station-103 重蓋日期

兩條已是 blocked，只重蓋日期並記下今天查到的事實。

**Files:**
- Modify: `docs/90-agent/todo/test-19.md` — stamp，內文一行
- Modify: `docs/90-agent/todo/station-103.md` — stamp，內文一行
- Read: `scripts/task.js` — :2231 `show --all` 印 registry 裡全部的任務（沒有 `list` 指令）

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 重查兩個事實，記下結果；與下面句子不符的，照實改那一句。

```
cd F:/ymlab/fankeel
tasklist //FI "IMAGENAME eq node.exe" //NH | grep -c node.exe   # survey 時是 9；test-19 要降到 9 以下
node scripts/task.js show --all 2>/dev/null | grep -i "版面\|layout"   # survey 時沒有；station-103 等它
```

若 node.exe 已是個位數，test-19 不改期，停下回報（那時該量整套，不在本組），只做 station-103。若 registry 已有版面重新設計的任務，station-103 的那一行改寫成記下該任務 id，不寫「仍沒有」。

2. Write the change。在 `docs/90-agent/todo/test-19.md`、`docs/90-agent/todo/station-103.md` 各自的 frontmatter，把 `stamp:` 那一行換成：

```md
stamp: 2026-11-19
```

在 `docs/90-agent/todo/test-19.md` 檔尾空一行加（數字照第 1 步查到的寫）：

```md
2026-11-19 第二輪盤點：開跑前 node.exe 9 個，條目要降到 9 以下，機器不閒，沒有量；重蓋日期，等機器閒時在主目錄跑 npm test 三次。
```

在 `docs/90-agent/todo/station-103.md` 檔尾空一行加：

```md
2026-11-19 第二輪盤點：registry 裡仍沒有 station 版面重新設計的任務，這條繼續等它開出；重蓋日期。使用者 11-19 原話「station mobile 版本非常難用」。判決 [2026-11-19-patrol-user-feedback](../judgements/2026-11-19-patrol-user-feedback.md) 第 3 條找到兩個原因：UX 規則只在 design 畫 mockup 時載入，build 與 render reviewer 都不讀；`app.md` 要 users.md 有 `nature: app` 才載入（lib/designtraits.js:67），fankeel 的 users.md 沒有這一行。重新設計從手機 /m 開始，要走 design 站，survey 時問使用者 `nature:` 要不要含 app。
```

3. Run the check and watch it pass.

```
cd F:/ymlab/fankeel
node scripts/todo-check.js          # 退出 0；test-19、station-103 沒有警告
grep -l "^stamp: 2026-11-19" docs/90-agent/todo/{test-19,station-103}.md | wc -l   # 2
```

4. Commit：`git add docs/90-agent/todo/test-19.md docs/90-agent/todo/station-103.md` 後 `git commit -m "docs: test-19, station-103 re-dated 11-19"`。

## Task 3: chartroom-1、audit-1 重蓋日期

兩條已是 blocked，只重蓋日期並記下今天查到的事實。

**Files:**
- Modify: `docs/90-agent/todo/chartroom-1.md` — stamp，內文一行
- Modify: `docs/90-agent/todo/audit-1.md` — stamp，內文一行

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 重查兩個事實，記下結果；與下面句子不符的，照實改那一句。

```
cd F:/ymlab/fankeel
git -C F:/ymlab/Latex/production/Chartroom rev-parse --short HEAD   # survey 時是 77bef70；chartroom-1
ls F:/ymlab/SBIR/ProjectWorkspace/Trovara/.fankeel/audit.json      # audit-1：Trovara 仍在這台機器上
```

HEAD 不是 77bef70 時，chartroom-1 那一行改寫成印出的 HEAD 並加「上游有新 commit，下次盤點看是否要補回」。

2. Write the change。在 `docs/90-agent/todo/chartroom-1.md`、`docs/90-agent/todo/audit-1.md` 各自的 frontmatter，把 `stamp:` 那一行換成：

```md
stamp: 2026-11-19
```

在 `docs/90-agent/todo/chartroom-1.md` 檔尾空一行加：

```md
2026-11-19 第二輪盤點：上游 Chartroom 的 HEAD 仍是 77bef70，使用者還沒說要把 chartroom 獨立拉出去；重蓋日期。
```

在 `docs/90-agent/todo/audit-1.md` 檔尾空一行加：

```md
2026-11-19 第二輪盤點：沒有換機器的紀錄，Trovara 的文件搬移仍等新機器；重蓋日期。
```

3. Run the check and watch it pass.

```
cd F:/ymlab/fankeel
node scripts/todo-check.js          # 退出 0；chartroom-1、audit-1 沒有警告
grep -l "^stamp: 2026-11-19" docs/90-agent/todo/{chartroom-1,audit-1}.md | wc -l   # 2
```

4. Commit：`git add docs/90-agent/todo/chartroom-1.md docs/90-agent/todo/audit-1.md` 後 `git commit -m "docs: chartroom-1, audit-1 re-dated 11-19"`。

## Coverage

| promise | task |
|---|---|
| cache-2 閒置 agent｜子代理回來仍重寫 — waiting on 一個改版後的 session 重量，移到 Blocked | Task 1 |
| cache-3 stage 等子｜逐個喚醒無檢查 — waiting on 同 cache-2 的重量，移到 Blocked | Task 1 |
| prose-1 報告寫法｜白話版待並排比較 — waiting on 再跑兩個任務後問要不要留，移到 Blocked | Task 1 |
| test-19 測試｜整套太慢，等閒時重量 — waiting on 機器更閒，重蓋日期 | Task 2 |
| station-103 station｜等版面重新設計任務 — waiting on 那個任務開出，重蓋日期 | Task 2 |
| chartroom-1 chartroom｜改動還沒補回上游 — waiting on 要獨立拉出去時，重蓋日期 | Task 3 |
| audit-1 Trovara 文件｜等新機器再搬 — waiting on 新機器，重蓋日期 | Task 3 |
