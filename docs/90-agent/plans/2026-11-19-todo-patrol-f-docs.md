---
status: design-intent
---

# TODO 全表盤點 F 文件、測試、寫法 Implementation Plan

**Goal:** 關掉三條 TODO：station.md 的過期引用（docs-20）、兩條計時測試偶發紅（test-27）、報告寫法換成使用者挑的乙（prose-1）。
**Architecture:** 三件互不相干的文件與設定改動，各一個 task，Files 不重疊，可以同時派。station.md 的行號在 build 時用 docs-check 現讀，因為這組排在所有 station-ui 組之後（index 的 build order）。prose 設定只寫 `.fankeel/profile.json` 的一個 key，暫存時只放那一個 key。
**Tech Stack:** node >=22.13（package.json:8）；`scripts/docs-check.js`；`scripts/task.js profile set`；`lib/prose.js` 的 custom（`SUGGESTED` 550、`MAX` 1200 字）。
**Spec:** [../records/task-20261118T155556/design.md](../records/task-20261118T155556/design.md) — 這組的範圍是 index 列的三條 TODO：`docs/90-agent/todo/docs-20.md`、`docs/90-agent/todo/test-27.md`、`docs/90-agent/todo/prose-1.md`。
**Planned at:** 13ff4537a

## Global Constraints

- 沒有 CLAUDE.md；`CONTRIBUTING.md` 代替它（`.fankeel/map.md:90`）。報告只寫真的跑過的檢查，沒跑的寫在 `Not run:` 並寫原因（CONTRIBUTING.md:60-68）。
- commit 訊息要符合 profile 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（`.fankeel/profile.json:22`）。這組全部用 `docs:`。
- 共用 checkout：只 `git add <明確路徑>`，不用 `git add -A`、`git add .`、`git stash`、`git checkout`、`git reset`。工作區裡有別人的未追蹤檔（`station-ui/src/render-main.tsx` 等）。
- `.fankeel/profile.json` 在這個任務開始前就有未 commit 的改動（`stage.agents` 少了 plan、audit；加了 `dispatch.workflow`、`branch.limit`）。這組只能暫存 `prose.style` 一個 key，不能暫存也不能還原其他改動。
- `docs/90-agent/reference` 是 reference 角色（`.fankeel/map.md:25`）：docs-check 對它檢查 `path:line` 與引文；`docs/90-agent/judgements` 是 report（`.fankeel/map.md:24`）。
- reference 頁的引用格式是 `` (`path:line`, `引文`) ``，引文必須在那一行逐字出現（station.md:225 是例子）。
- `.fankeel/prose.md` 超過 1200 字（`[...text].length`）會退回 writer，建議 550 字以內（lib/prose.js:28-29、:50）。
- 測試用 `npm test`（package.json:11：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`）。一次只跑一套；兩套同時跑會互搶 CPU（docs/01-guide/troubleshooting.md:42）。render 測試要瀏覽器：`FANKEEL_BROWSER` 設成 chrome.exe 的完整路徑。
- 文件與聊天寫繁體中文；網址自己一行。

## Risks

- station-ui 其他組（B2、C、D、E）改動後，station.md 的引用位置又變 — Task 1 — 先確認 index 的 B1、B2、C、D、E、G 都已 commit（`git log --oneline -15`），再跑 docs-check；不要用 plan 寫的行號。
- C 組不刪 `List.tsx`、`Weekly.tsx`，只刪匯出（`List.tsx` 的 helper 拿掉 `export`、`Weekly.tsx` 的 `Weekly`）；station.md 指向被刪名字的句子沒有新家 — Task 1 — 引文在 `station-ui/src` 找不到時刪掉那個子句，不硬指一個不相干的行。
- 兩條測試在三次整套裡都沒紅，原因無法重現 — Task 2 — 完成條件的第二條路（原因寫進 troubleshooting.md）照樣走；報告寫明三次都綠。
- 紅的訊息不是計時（例如沒有 `EADDRINUSE`、留下瀏覽器）— Task 2 — 那是程式問題，不在這組改；停下、回報 BLOCKED 並附 TAP 片段。
- `task.js profile set` 寫檔時把整個 profile 重寫，暫存時連帶放進前一個任務的改動 — Task 3 — 用 `git update-index --cacheinfo` 只暫存「HEAD 版加 prose.style」，再用 `git diff --cached` 確認只有一行。
- TODO 條目的關閉（刪 `docs/90-agent/todo/*.md`）不在這組的 owns — 三個 task — 不刪；由 land 的收工清單用 todo.js 關。

## Task 1: station.md 的引用改指現在的檔案與行號

**Files:**
- Modify: `docs/90-agent/reference/station.md` — 每一筆 moved／gone 的引用改成現在的 `path:line`，或刪掉已無對應的子句；frontmatter `last_verified` 改成 build 當天
- Read: `scripts/docs-check.js` — 用它列出 station.md 的 moved／gone
- Read: `station-ui/src` — 用 git grep 找每一筆引文現在在哪裡
- Read: `station-ui/src/components/List.tsx` — 清單頁的引用（C 組只拿掉 helper 的 `export`，檔還在）
- Read: `station-ui/src/components/Now.tsx` — 舊 Live.tsx 的內容大多搬到這裡，用來找新行號
- Read: `station-ui/src/components/Session.tsx` — 搬動過的 Session 引用
- Read: `station-ui/src/components/Sessions.tsx` — 搬動過的 Sessions 引用
- Read: `station-ui/src/components/Shell.tsx` — station.md:710-711 引的 `Shell.tsx:28`、`:131`
- Read: `station-ui/src/lib/sessions.ts` — 步驟 3 例子引的 `costOf`（B1 改過的版本）

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none

**Dispatch:** implementer, sonnet — 每一筆都要讀現在的程式找新位置，或判斷該刪；不是照抄。

1. 確認其他組都已落地，再列出這一頁的發現（基準：2026-11-19 plan 時是 56 行，37 moved、9 gone，第一筆 gone 在 :228 指向 Live.tsx）：

```sh
cd F:/ymlab/fankeel
git log --oneline -15
mkdir -p .fankeel/build/task-20261118T155556/scratch
node scripts/docs-check.js --role reference 2>&1 | grep "reference/station.md" | grep -E "^  (moved|gone):" > .fankeel/build/task-20261118T155556/scratch/station-dc.txt
wc -l < .fankeel/build/task-20261118T155556/scratch/station-dc.txt
```

2. 對每一筆 moved，拿引文去 `station-ui/src` 找現在的位置。下面這段把每筆的引文找出來並印出候選的 `path:line`：

```sh
cd F:/ymlab/fankeel
node -e '
const fs=require("fs"),cp=require("child_process");
for (const l of fs.readFileSync(".fankeel/build/task-20261118T155556/scratch/station-dc.txt","utf8").split(/\r?\n/)) {
  const m=/^  moved: (\S+)  (\S+?):\d+ does not hold `(.*)`/.exec(l); if(!m) { if(l.trim()) console.log("GONE  "+l.trim()); continue; }
  let hit=""; try { hit=cp.execFileSync("git",["grep","-n","-F","--",m[3],"station-ui/src"],{encoding:"utf8"}).trim(); } catch(e) { hit="(nowhere)"; }
  console.log(m[1]+"  was "+m[2]+"\n    "+hit.split("\n").join("\n    "));
}'
```

3. 改 station.md。規則一共三條：
   - 引文找到唯一一處：只換 `path:line`，引文不動。
   - 引文找到多處：挑和那句話描述的元件同名的檔；還分不出來，就把引文加長到唯一。
   - 引文哪裡都找不到（包括 gone 的 `Live.tsx`、被刪的檔）：刪掉那個子句或那一句，句子其他部分讀起來要通順，不換成別的引用。

   例如 station.md:227-228，`usdText(k.main)` 在 2026-11-19 的 `station-ui/src` 裡已經找不到。那就刪掉 進行中 那一個子句。在 `docs/90-agent/reference/station.md`，第 224-229 行改成這樣（若 Live 的子句之外其他行號在 build 時也變了，照步驟 2 的結果填）：

```md
How a page shows them is its own choice, and the old page's single `cost(s)` total is gone:
全部 sessions adds the two (`costOf`, `station-ui/src/lib/sessions.ts:48`, `export const costOf = (s: Sess) => (s.usd || 0) + (s.agentUsd || 0);`),
the session hero adds them too (`station-ui/src/components/Session.tsx:199`, `const cost = (s.usd ?? 0) + (s.agentUsd ?? 0);`), and the
清單 cost column prints `usd` alone (`station-ui/src/components/List.tsx:235`, `{money(r.usd)}`), which leaves the agents out.
```

   frontmatter 的 `last_verified` 在 `docs/90-agent/reference/station.md` 第 3 行改成 build 當天：

```md
last_verified: 2026-11-19
```

4. 重跑 docs-check，對 station.md 要零筆 moved／gone：

```sh
cd F:/ymlab/fankeel
node scripts/docs-check.js --role reference 2>&1 | grep "reference/station.md" | grep -cE "^  (moved|gone):"
```

   期望輸出 `0`。

5. Commit：

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/reference/station.md
git commit -m "docs: station.md citations follow station-ui as it is after the patrol round"
```

## Task 2: 兩條計時測試的原因查清，寫進疑難排解

**Files:**
- Modify: `docs/01-guide/troubleshooting.md` — 加一節「兩條計時測試偶爾紅」，`last_verified` 改成 build 當天
- Read: `tests/render-max.test.js` — 3000 ms 的門檻在第 40 行，訊息 `took <n> ms`
- Read: `tests/fixture-start.test.js` — 20000 ms 的門檻在第 15 行，訊息 `rejected after <n>ms`
- Read: `tests/fixtures/start-fixture.js` — 子行程在服務前結束就帶 stderr 拒絕（第 25 行），60 秒是另一個上限（第 18 行）

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none

**Dispatch:** implementer, sonnet, high — 要從三次整套的 TAP 判斷紅的是計時還是程式，判斷錯就把真錯寫成「負載」，sonnet 在 high 比 opus 便宜。

1. 在整套負載下跑三次，每次只留這兩條的結果。這是這個 task 唯一要跑整套的地方（TODO 的完成條件要求在整套負載下看）。一次只跑一套，不要和別的 `npm test` 重疊：

```sh
cd F:/ymlab/fankeel
mkdir -p .fankeel/build/task-20261118T155556/scratch
for i in 1 2 3; do
  npm test > .fankeel/build/task-20261118T155556/scratch/suite-$i.tap 2>&1
  echo "run $i:"
  grep -nE "(not ok|ok) [0-9]+ - (@slow --max 1 stops|a held port rejects)" .fankeel/build/task-20261118T155556/scratch/suite-$i.tap
  grep -nE "took [0-9]+ ms|rejected after [0-9]+ms|EADDRINUSE|did not serve within" .fankeel/build/task-20261118T155556/scratch/suite-$i.tap | head -5
done
```

2. 單獨各跑一次，作為不忙時的對照：

```sh
cd F:/ymlab/fankeel
node --test tests/render-max.test.js tests/fixture-start.test.js
```

3. 判斷：
   - 紅在 `took <n> ms`（render-max:40）或 `rejected after <n>ms`（fixture-start:15），單獨跑是綠：負載造成，走步驟 4。
   - 三次都綠：也走步驟 4，報告寫明三次都綠與各自的 duration_ms。
   - 紅在其他斷言（render-max:37-38 的 exit code 或 `stopped after 1 s (--max)`、:42 留下瀏覽器；fixture-start:14 沒有 `EADDRINUSE`）：停下，回報 BLOCKED，附那一段 TAP。不改門檻。

4. 在 `docs/01-guide/troubleshooting.md` 檔尾，「測試套件莫名失敗」那一節之後，加上：

```md

## 兩條計時測試偶爾紅

整套跑的時候，下面兩條偶爾會紅，單獨重跑又是綠的：

- `tests/render-max.test.js` 的「--max 1 stops a single-page screenshot」要在 3 秒內結束。這 3 秒包含啟動 node、開瀏覽器和收掉瀏覽器，機器忙時會超過，失敗訊息是 `took <毫秒> ms`。
- `tests/fixture-start.test.js` 的「a held port rejects well inside 60s」要在 20 秒內被拒絕。這段時間是啟動一個 node 子行程，機器忙時會拖長，失敗訊息是 `rejected after <毫秒>ms`。

看到這兩種訊息，先單獨重跑那一個檔，例如 `node --test tests/render-max.test.js`。單獨跑是綠的，就是負載造成，不是程式錯。訊息不是這兩種，才要當成真的錯來查：例如 render-max 的 exit code 不是 1、沒有 `stopped after 1 s (--max)`、測完還留著瀏覽器，或 fixture-start 的錯誤訊息裡沒有 `EADDRINUSE`。
```

   在 `docs/01-guide/troubleshooting.md`，第 3 行改成：

```md
last_verified: 2026-11-19
```

   在 `docs/01-guide/troubleshooting.md`，第 4 行的 `source_of_truth` 末尾加上兩個測試檔：

```md
source_of_truth: lib/badge.js, hooks/guard.js, lib/guard.js, scripts/suite.js, docs/01-guide/development.md, tests/render-max.test.js, tests/fixture-start.test.js
```

5. 檢查這頁的引用還能解析：

```sh
cd F:/ymlab/fankeel
node scripts/docs-check.js --role reference 2>&1 | grep "01-guide/troubleshooting.md" | grep -cE "^  (moved|gone):"
```

   期望輸出 `0`。

6. Commit：

```sh
cd F:/ymlab/fankeel
git add docs/01-guide/troubleshooting.md
git commit -m "docs: troubleshooting names the two timed tests that go red under load"
```

## Task 3: 報告寫法換成乙（候選白話寫法）

**Files:**
- Modify: `.fankeel/prose.md` — 整檔換成判決第六節的 145 字候選草稿（覆蓋丙，也就是原本的英文草稿）
- Modify: `.fankeel/profile.json` — 只加 `prose.style: custom`；暫存時只放這一個 key
- Modify: `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` — 檔尾補挑選結果
- Read: `lib/prose.js` — custom 怎麼讀檔、上限 1200 字
- Read: `.fankeel/build/task-20261118T051205/prose-compare.html` — 第 155 行的對照註記：乙 = candidate

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries every text and command; the one care is staging a single key of profile.json.

1. 寫 `.fankeel/prose.md`，整檔內容換成下面這段（判決檔第 507 行的草稿原文，不加引號標記）。在 `.fankeel/prose.md`：

```md
先講結論：第一句就是結果或要讀者做的事，原因放後面。用讀者平常說的詞；檔名、設定名、指令這類正式名稱第一次出現時，用一句日常話說它是什麼。一句只講一件事，主詞寫出是誰做的。要讀者照做的步驟用編號，一步一個動作。比喻最多一個，後面要接原本的名稱，不拿比喻取代事實。不寫客套開頭，不在結尾重述。
```

2. 設定寫法，並確認讀得到草稿：

```sh
cd F:/ymlab/fankeel
node scripts/task.js profile set prose.style custom
node scripts/task.js profile show 2>&1 | grep "prose.style"
```

   第一條要印 `fankeel — profile: prose.style = custom` 開頭的一行，下面不能有 `using writer`；第二條那一行的值要是 `custom`。

3. 只暫存 `prose.style` 一個 key：拿 HEAD 版的 profile.json，加上這個 key，寫成 blob 放進 index。工作區的檔不動，前一個任務的改動仍留在工作區、不進 commit：

```sh
cd F:/ymlab/fankeel
blob=$(git show HEAD:.fankeel/profile.json | node -e '
let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const o=JSON.parse(s);o["prose.style"]="custom";process.stdout.write(JSON.stringify(o,null,2)+"\n");});' | git hash-object -w --stdin)
git update-index --cacheinfo 100644,$blob,.fankeel/profile.json
git diff --cached -- .fankeel/profile.json
git diff -- .fankeel/profile.json
```

   `git diff --cached` 只能有一行 `+  "prose.style": "custom"`（加上前一行補的逗號）；`git diff`（工作區對 index）要仍然顯示 `stage.agents`、`dispatch.workflow`、`branch.limit` 那些舊改動。多了別的，`git restore --staged .fankeel/profile.json` 後重做這一步。

4. 在 `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` 檔尾補上：

```md

## 並排比較的挑選

picked: 2026-11-19（task-20261118T155556 的 survey）
你選了 乙。
- 並排頁：`.fankeel/build/task-20261118T051205/prose-compare.html`，三欄不標寫法。甲是預設的 writer，乙是第六節的候選草稿「白話文加第一句講結論」，丙是 `.fankeel/prose.md` 原本的英文草稿；對照註記在那一頁第 155 行。
- 你的回答記在 `docs/90-agent/records/task-20261118T155556/survey-answer.md`。
- 做了什麼：第六節的 145 字草稿原文存進 `.fankeel/prose.md`（取代丙），`task.js profile set prose.style custom`。
- 之後：再跑兩個任務後問一次要不要留。不留就 `task.js profile set prose.style writer`。
```

5. Commit。profile.json 已在步驟 3 暫存好，不要再 `git add` 它：

```sh
cd F:/ymlab/fankeel
git add .fankeel/prose.md docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md
git diff --cached --stat
git commit -m "docs: prose.style custom with the candidate plain-language draft the user picked"
git diff -- .fankeel/profile.json
```

   `--stat` 只能有三個檔；commit 之後 `git diff` 仍要顯示 profile.json 的舊改動。

## Coverage

| promise | task |
|---|---|
| docs-20 完成條件：docs-check 對 station.md 不再報 moved 或 gone。 | Task 1 |
| docs-20 要做成：把 station.md 中指向 Live.tsx、List.tsx 與搬動後 Session/Shell/Sessions 的引用，改成現在的檔案與行號，或刪掉已無對應的句子。 | Task 1 |
| test-27 要做成：在整套負載下重現這兩條，查出紅的原因（逾時門檻、port 競爭或瀏覽器啟動），調整門檻或修正，或記錄為負載造成。 | Task 2 |
| test-27 完成條件：整套連跑數次這兩條皆綠，或原因寫進 docs/01-guide/troubleshooting.md。 | Task 2 |
| prose-1 使用者挑候選：把草稿存進 `.fankeel/prose.md`，跑 `scripts/task.js` 的 profile set prose.style custom | Task 3 |
| prose-1 兩種結果都把挑選結果補在判決檔末尾。 | Task 3 |
| prose-1 再跑兩個任務後問一次要不要留。 | Task 3（記進判決檔的「之後」一行；問的那一次在兩個任務之後，不在這輪） |
| prose-1 完成條件：使用者在並排頁上挑了一邊，挑選結果寫進判決檔；profile show 印出的 prose.style 是 custom、`.fankeel/prose.md` 的內容是候選草稿。 | Task 3 |
