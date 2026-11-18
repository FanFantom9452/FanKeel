---
status: design-intent
last_verified: 2026-11-18
---

# 報告寫法並排比較（prose-1）Implementation Plan

**Goal:** 把這個任務的 survey 報告與它的關卡問題，用預設寫法（`writer`）與白話候選（白話文加第一句講結論）各寫一版，左右並排成一頁，讓使用者在 verify 挑一邊，照他挑的設定 `prose.style`，並把挑選結果補進判決檔末尾。
**Architecture:** 一個靜態 HTML 頁（不進 git，放在 task 的 build 目錄），兩欄只標「甲」「乙」，不寫哪邊是哪種寫法；對照表只記在本計畫。挑選與設定是使用者在 verify 親手做的一步：挑候選才寫 `.fankeel/prose.md`、跑 `task.js profile set prose.style custom` 並開一條「兩個任務後再問」的 TODO，挑預設什麼設定都不動；兩種結果都在判決檔末尾加一節。
**Tech Stack:** 純 HTML／CSS，沒有 script、沒有外部資源；Node >=22.13（`package.json` `engines`）只用來跑檢查指令。
**Spec:** [../../../.fankeel/build/task-20261117T232931/design.md](../../../.fankeel/build/task-20261117T232931/design.md)；本組的 spec 是 `docs/90-agent/todo/prose-1.md` 與 survey 記錄 `docs/90-agent/records/task-20261117T232931/survey.md:26`（design.md 的編號段落都是 H、I 組的）。
**Planned at:** f537ba8e8

## Global Constraints

- 這一組能寫的路徑是索引 `G prose` 列的 owns：`.fankeel/build/task-20261117T232931/prose-compare.html`、`.fankeel/prose.md`、`.fankeel/profile.json`（只在選了候選時由 `profile set prose.style` 改，只 stage 這一段）、`docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md`（文末加挑選結果）。另外 Task 2 挑甲時用 `scripts/todo.js new` 開一條 TODO，那個檔由指令寫出，見 notes 檔第 1 條。
- `.fankeel/profile.json` 在 f537ba8e8 已有不屬於本組的未 commit 改動（`stage.agents` 拿掉 `plan`、`audit`，加了 `dispatch.workflow`、`branch.limit`）。`git add -p` 是互動指令，不准用；所以 Task 2 在 `profile set` 前先存下 `git diff .fankeel/profile.json`，非空就不 commit profile.json，回報裡寫出來留給 land。
- 鄰居 session 正在改 `hooks/gate.js`、`scripts/sessions.js`、`tests/sessions-intercepts.test.js`、`lib/handoff.js`；本組一個都不碰（索引第 13 行）。
- `.fankeel/build/` 被 `.fankeel/.gitignore:3` 忽略，所以 `prose-compare.html` 不會、也不要 `git add -f`；`.fankeel/prose.md` 與判決檔是 git 追蹤的檔，改了要 commit。
- commit 訊息要符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- `prose.style` 的可用值只有 `writer`、`plain`、`sepia`、`custom`，內建是 `writer`（`lib/profile.js:888`）；這個專案的 `.fankeel/profile.json` 沒設這個鍵，所以現在跑的是 `writer`。
- `custom` 讀 `.fankeel/prose.md`；空白或超過 1200 字退回 `writer`，建議 550 字以內（`lib/prose.js:28-29`、`:47-51`）。候選草稿 145 字，在範圍內。
- 設定指令是 `node scripts/task.js profile set prose.style custom`，它會在標頭下印出字數與 token 成本（`scripts/task.js:1409-1413`）；用法 `profile show|set <key> <value>|unset <key>`（`scripts/task.js:2186`）。
- 這個設定只管非 build 階段 stage agent 的報告與關卡文字、以及 fankeel-writer 寫的頁面（判決檔第 511 行引 `lib/render.js:734`、`:992`）；主對話的聊天回覆不在內，頁面上要寫出這一點。
- TODO 的形狀照 `docs/90-agent/reference/todo.md`：title 是 `對象｜狀態`、最多 28 欄；description 依序各一次 現在：缺什麼：不補會怎樣：；ready 的 body 要有「完成條件：」一行；用法 `todo.js new --label --title --description --state --body [--link --group --timing --stamp --id]`（`scripts/todo.js:58`）。在 worktree 裡跑要用 worktree 自己的 `scripts/todo.js`，不加 `--root` 指向 main（使用者記憶）。
- 回使用者的話用繁體中文；網址自己一行，網址後面不接中文或全形標點（使用者記憶）；頁面連結印在 AskUserQuestion 上方，不放進選項裡。
- 選項的推薦寫在 label 的 `(Recommended)`，不在 description 寫「建議」。這一題是讓使用者盲選，所以兩邊都不標 `(Recommended)`。
- `dispatch.floor` 內建 `sonnet`（`lib/profile.js:34`），專案沒有改。

## Risks

- `.fankeel/prose.md` 已有一份 681 字的英文草稿（六百多字，TODO `prose-1.md:11` 說覆蓋前要先問）— Task 2 — Task 2 的問題第三個選項就是「把舊草稿當第三版一起比」，使用者沒回答前不覆蓋。
- 寫候選欄的人看過原文，可能不自覺把候選寫得比較好或比較差 — Task 1 — 候選欄只准用原文已有的事實，Task 1 的檢查指令逐一比對兩欄都出現的數字與名稱（56、20、12、10、2、5、`fankeel-reader`、`spend.ts`、`週四 12:00 重置的帳號`）。
- 頁面若露出「白話」「writer」「候選」「plain」等字（「預設」不列：乙欄原文本來就有「帳號預設名」），盲選就失效 — Task 1 — 檢查指令確定 `<body>` 裡沒有這幾個字。
- `profile set` 會把 `.fankeel/profile.json` 裡別人的未 commit 改動一起帶進 commit — Task 2 — 設定前先存 diff，非空就不 stage profile.json，回報留給 land。
- 判決檔末尾補錯一邊（甲乙對照記反）— Task 3 — 補的那一節寫 `picked:` 行時同時寫出風格名，與 Task 2 的對照表同一處來源。

## Task 1: 並排頁

把 survey 報告的兩段結論（`docs/90-agent/records/task-20261117T232931/survey.md:10` 與 `:14`）和 survey 關卡（`.fankeel/build/task-20261117T232931/survey.md:136-161` 的 `plain` 四欄、問題與三個選項）各放一版：

- **甲＝白話候選**：照判決檔第 507 行的 145 字規則重寫，下方 fence 裡的文字就是這一版，寫的人是本計畫的寫手，手上只有原文的事實與候選規則。
- **乙＝預設 `writer`**：原文逐字照抄，因為這份 survey 是在 `prose.style` 未設（即 `writer`）時寫的，也是使用者讀過的那一版。

對照表（甲＝候選、乙＝writer）只記在這裡，頁面與 HTML 註解都不寫。

**Files:**
- Modify: `.fankeel/build/task-20261117T232931/prose-compare.html` — 新檔（建立，不是改舊檔；本專案計畫格式沒有 `Create:` 欄，新檔也列在 `Modify:`，見 `lib/plantasks.js:380-382`），兩欄並排頁
- Read: `docs/90-agent/records/task-20261117T232931/survey.md` — 乙欄的兩段原文（第 10、14 行）
- Read: `.fankeel/build/task-20261117T232931/survey.md` — 乙欄的關卡原文（第 136-161 行）
- Read: `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` — 候選規則（第 507 行）

**Interfaces:**
- Consumes: none
- Produces: `.fankeel/build/task-20261117T232931/prose-compare.html` — 兩欄 `<section class="col" id="a">`（甲）與 `<section class="col" id="b">`（乙）；Task 2 讀它，必要時加第三欄 `id="c"`

**Dispatch:** implementer, sonnet — 頁面全文都在計畫裡，照抄加跑檢查。

**Flows:** none

1. 先跑檢查，看它失敗（檔案還不存在）：

```sh
node -e "
const fs=require('fs');const f='F:/ymlab/fankeel/.fankeel/build/task-20261117T232931/prose-compare.html';
const h=fs.readFileSync(f,'utf8');const body=h.slice(h.indexOf('<body'));
const a=body.slice(body.indexOf('id=\"a\"'),body.indexOf('id=\"b\"'));const b=body.slice(body.indexOf('id=\"b\"'));
const must=['56','20','12 條','10 條','5 個','fankeel-reader','spend.ts','週四 12:00 重置的帳號','Trovara','login','Go to Design','Stay in Survey','暫停'];
const miss=[];for(const m of must){if(!a.includes(m))miss.push('甲 '+m);if(!b.includes(m))miss.push('乙 '+m);}
for(const w of ['白話','writer','候選','candidate','plain'])if(body.includes(w))miss.push('body 露出 '+w);
if(!b.includes('結論先講：56 條未關的 TODO 全部查過'))miss.push('乙不是逐字原文');
if(miss.length){console.log(miss.join('\n'));process.exit(1)}console.log('ok');"
```

預期：`ENOENT` 例外，exit 1。

2. 寫頁面。在 `.fankeel/build/task-20261117T232931/prose-compare.html` 寫入整份：

```html
<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>同一份報告的兩種寫法</title>
<style>
  :root { color-scheme: light dark; --line: #8884; }
  body { margin: 0; padding: 24px; font: 16px/1.75 "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif; }
  header { max-width: 1200px; margin: 0 auto 20px; }
  header p { margin: 4px 0; }
  .pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 24px; max-width: 1200px; margin: 0 auto; }
  .col { border: 1px solid var(--line); border-radius: 8px; padding: 16px 20px; }
  .col h2 { margin: 0 0 12px; font-size: 22px; }
  .col h3 { margin: 20px 0 6px; font-size: 15px; opacity: .7; }
  .col p { margin: 0 0 12px; }
  .gate dl { margin: 0; }
  .gate dt { font-weight: 600; }
  .gate dd { margin: 0 0 8px; }
  .gate ol { padding-left: 20px; margin: 6px 0 0; }
  .gate li { margin-bottom: 6px; }
  code { font-size: 14px; }
  @media (prefers-reduced-motion: reduce) { * { transition: none; } }
</style>
</head>
<body>
<header>
  <h1>同一份報告的兩種寫法</h1>
  <p>這是這個任務 survey 階段寫給你的報告和關卡問題。兩邊講的是同一批事實，只有寫法不同。</p>
  <p>請挑讀起來比較輕鬆的一邊。挑完以後，fankeel 之後的階段報告、關卡文字和它寫的說明頁面都照那一邊的寫法；我們在主對話裡的聊天不受影響。</p>
</header>
<main class="pair">
<section class="col" id="a">
  <h2>甲</h2>
  <h3>報告</h3>
  <p>這個任務要動手做 20 條待辦，另外要重畫 Pane 底部和花費頁的帳號名。我查完了全部 56 條還沒關的待辦（TODO，專案裡記「之後要做的事」的清單）。20 條裡有 5 條只是把待辦關掉，有 1 條是把「到別的專案試跑」改成在本機的 Trovara 試跑。上一輪你看了 12 條，留下 10 條，關掉 2 條。這一輪我再問你 12 條 Watch，也就是先觀察、還不動手的待辦。最後一輪會剩 2 條 Watch 和兩題要你決定的事：login 欄位，和進行中帳號。5 個讀檔用的 agent（<code>fankeel-reader</code>，用 sonnet 模型）分組做了檢查。它們引用的每一個檔案位置（path:line，檔名加行號），我都親手打開確認過。</p>
  <p>另外有一件事不在待辦清單裡：花費頁的帳號名要改成寫出星期幾、幾點重置。現在沒取名的帳號叫做「12:00 帳號」，只寫了幾點。這個名字是 <code>station-ui/src/lib/spend.ts</code> 第 75 行的 <code>accountsOf</code> 產生的；<code>accountsOf</code> 是把帳號資料整理成畫面用的函式。同一行的 <code>reset</code> 欄位已經算出「週四 12:00 重置」，所以新名字「週四 12:00 重置的帳號」直接用現成的星期就好。現有的待辦沒有一條管這件事。「進行中帳號｜與花費頁不同」講的是畫面顯示哪一個帳號。「limits login 欄位｜沒人讀」講的是 login 欄位。這是畫面上的字，會跟 Pane 底部一起在 design 階段畫給你看。</p>
  <h3>關卡</h3>
  <div class="gate">
    <dl>
      <dt>做了什麼</dt><dd>我照你勾的，留下 10 條 Watch，關掉 Agent Teams 和外部事件叫醒這 2 條。</dd>
      <dt>結果</dt><dd>現在要動手的有 20 條。另外有兩件畫面上的改動：Pane 底部和帳號名。這一輪我再問 12 條 Watch。</dd>
      <dt>要你決定</dt><dd>請你在三題裡勾出要留的 Watch，或直接進 design（畫畫面的階段）。</dd>
      <dt>風險</dt><dd>Watch 我只查了版本紀錄（git）和程式，沒有真的試過這些事件。現在的分支是 main。</dd>
    </dl>
    <p><strong>Survey -&gt; Design | fankeel : TODO 全表盤點，第三批 12 條 Watch 問完就進 design，可以嗎？</strong></p>
    <ol>
      <li><strong>Go to Design (Recommended)</strong>：進 design，先畫 Pane 底部和帳號名，再到 plan 排 20 條。沒問到的 2 條 Watch 和兩題決定題先照舊留著。</li>
      <li><strong>Stay in Survey</strong>：留在 survey 問最後一輪：2 條 Watch，加上 login 欄位和進行中帳號兩題。</li>
      <li><strong>暫停</strong>：清單和你的回答都存著，什麼都不做。你回來時從 design 接著走。</li>
    </ol>
  </div>
</section>
<section class="col" id="b">
  <h2>乙</h2>
  <h3>報告</h3>
  <p>結論先講：56 條未關的 TODO 全部查過，照你五輪的回答，要在這個任務裡動手的現在有 20 條（其中 5 條是關掉 entry，1 條是把別專案試跑改成本地 Trovara），另外 Pane 底部那幾列與花費頁的帳號名要重新設計。上一輪 12 條你保留 10 條、關掉 2 條。這一輪再問 12 條 Watch，最後一輪剩 2 條 Watch 與兩條決定題（login 欄位、進行中帳號）。檢查由 5 個 <code>fankeel-reader</code>（sonnet）分組完成，我親手打開了引用的每一個 path:line 再收下。</p>
  <p>新增（不在 TODO 裡）：花費頁的帳號預設名只寫幾點，要改成寫星期幾幾點重置。<code>station-ui/src/lib/spend.ts:75</code> 的 <code>accountsOf</code> 把沒取名的帳號叫成 <code>a.hm + ' 帳號'</code>（例如「12:00 帳號」），同一行的 <code>reset</code> 其實已經算出 <code>週${WD[a.wd]} ${a.hm} 重置</code>，所以改成「週四 12:00 重置的帳號」這種寫法只要用現成的星期。現有 TODO 沒有一條管這件事：進行中帳號｜與花費頁不同講的是顯示哪一個帳號，limits login 欄位｜沒人讀講的是 login 欄位。這是前端字樣，跟 Pane 底部一起進 design 畫給你看。</p>
  <h3>關卡</h3>
  <div class="gate">
    <dl>
      <dt>做了什麼</dt><dd>我照你的勾選保留 10 條 Watch，關掉 Agent Teams 與外部事件叫醒兩條。</dd>
      <dt>結果</dt><dd>要動手的現在有 20 條，加上 Pane 底部與帳號名兩件前端改動；這一輪再問 12 條 Watch。</dd>
      <dt>要你決定</dt><dd>你要在三題裡勾出要保留的 Watch，或直接進 design。</dd>
      <dt>風險</dt><dd>Watch 只查了 git 與程式，沒有實際試這些事件；分支是 main。</dd>
    </dl>
    <p><strong>Survey -&gt; Design | fankeel : TODO 全表盤點，討論完第三批 12 條 Watch 就進 design 嗎？</strong></p>
    <ol>
      <li><strong>Go to Design (Recommended)</strong>：design 先畫 Pane 底部與帳號名，之後 plan 排 20 條；沒問到的 2 條 Watch 與兩條決定題照舊保留。</li>
      <li><strong>Stay in Survey</strong>：留在 survey 問最後一輪：2 條 Watch，以及 login 欄位、進行中帳號兩條決定題。</li>
      <li><strong>暫停</strong>：清單和你的回答先存著，什麼都不做；之後回來從 design 接著走。</li>
    </ol>
  </div>
</section>
</main>
</body>
</html>
```

3. 再跑第 1 步的檢查，看它印出 `ok`、exit 0。若印出「乙 5 個」之類的缺字行，是原文用字與清單不合：只能改檢查清單裡的字去對原文，不能改乙欄的原文。
4. 不 commit：這個檔在 `.fankeel/build/` 底下，被 `.fankeel/.gitignore:3` 忽略。回報時給出它的絕對路徑。

## Task 2: 使用者在 verify 挑一邊，照挑的設定

**Files:**
- Modify: `.fankeel/prose.md` — 只在使用者挑甲時，換成候選草稿
- Modify: `.fankeel/build/task-20261117T232931/prose-compare.html` — 只在使用者要第三版時，加 `id="c"` 一欄
- Modify: `.fankeel/profile.json` — 只在挑甲或丙時，由 `profile set prose.style custom` 寫；設定前已有別人的改動就不 commit
- Read: `lib/prose.js` — `styleFor` 的 1200 字上限與退回規則
- Read: `scripts/task.js` — `profile set prose.style` 印出的成本行（`:1409-1413`）
- Read: `docs/90-agent/reference/todo.md` — `todo.js new` 的欄位與拒收規則

**Interfaces:**
- Consumes: Task 1 的 `.fankeel/build/task-20261117T232931/prose-compare.html`
- Produces: 挑選結果 `picked: 甲 candidate` / `picked: 乙 writer` / `picked: 丙 old draft` 一行，Task 3 讀它；挑甲時的 TODO id `prose-2`

**Dispatch:** user — 只有使用者能說哪一邊讀起來比較輕鬆；這是持有 AskUserQuestion 的 session 在 verify 跟使用者一起做的一步，build 不派。

**Flows:** none

1. 在 verify，把頁面路徑印在問題上方，網址自己一行：

```text
並排頁（同一份 survey 報告的兩種寫法）：

file:///F:/ymlab/fankeel/.fankeel/build/task-20261117T232931/prose-compare.html
```

2. 問一題（AskUserQuestion 的參數，不寫進任何檔），兩邊都不標 `(Recommended)`：

```text
{
  "questions": [
    {
      "header": "寫法",
      "question": "Verify | fankeel : TODO 全表盤點，並排頁上哪一邊讀起來比較輕鬆？",
      "multiSelect": false,
      "options": [
        { "label": "甲", "description": "之後的階段報告、關卡文字和 writer 頁面都照甲的寫法；主對話的聊天不受影響。" },
        { "label": "乙", "description": "之後的階段報告、關卡文字和 writer 頁面都照乙的寫法；主對話的聊天不受影響。" },
        { "label": "加第三版再比", "description": ".fankeel/prose.md 裡有一份較早的英文規則草稿；照它再寫一欄丙放進同一頁，看完再挑。" }
      ]
    }
  ]
}
```

3. 挑甲或丙時，在 `profile set` 之前先存下 `.fankeel/profile.json` 現在的未 commit 改動，看它是不是空的：

```sh
mkdir -p F:/ymlab/fankeel/.fankeel/build/task-20261117T232931/scratch
git -C F:/ymlab/fankeel diff .fankeel/profile.json > F:/ymlab/fankeel/.fankeel/build/task-20261117T232931/scratch/profile-before.diff
if [ -s F:/ymlab/fankeel/.fankeel/build/task-20261117T232931/scratch/profile-before.diff ]; then echo "profile.json dirty: do not commit it"; else echo "profile.json clean: commit it"; fi
```

預期：f537ba8e8 的工作樹裡這份 diff 非空（`stage.agents`、`dispatch.workflow`、`branch.limit`），印 `profile.json dirty: do not commit it`。非空時這次不 commit profile.json，回報寫一行 `profile.json not committed: had unrelated edits before profile set; prose.style custom is in the working tree for land`；空的時候才把它加進下面的 commit。

4. 照回答做，對照表是 甲＝候選、乙＝writer（Task 1）：

   - **挑甲（候選）**：先把舊草稿的全文貼在回報裡留底，再把 `.fankeel/prose.md` 整份換成：

```md
先講結論：第一句就是結果或要讀者做的事，原因放後面。用讀者平常說的詞；檔名、設定名、指令這類正式名稱第一次出現時，用一句日常話說它是什麼。一句只講一件事，主詞寫出是誰做的。要讀者照做的步驟用編號，一步一個動作。比喻最多一個，後面要接原本的名稱，不拿比喻取代事實。不寫客套開頭，不在結尾重述。
```

     然後跑：

```sh
node F:/ymlab/fankeel/scripts/task.js profile set prose.style custom
node F:/ymlab/fankeel/scripts/task.js profile show
```

     預期：第一行標頭 `fankeel — profile: prose.style = custom`，下一行是 `145 characters, ~… tok in every stage agent's brief but build's, and every writer's; suggested 550, ceiling 1200`，沒有 `using writer` 的退回行；`profile show` 裡 `prose.style` 是 `custom`。

     再開一條「兩個任務後再問一次要不要留」的 TODO（prose-1.md:11 的要求），狀態 ready、帶完成條件：

```sh
cd F:/ymlab/fankeel && node scripts/todo.js new --id prose-2 --label prose --state ready \
  --link docs/90-agent/reference/plain-language.md \
  --title '寫法｜白話版用兩個任務後再問' \
  --description '現在：2026-11-18 並排比較後，prose.style 設成 custom，也就是階段報告和關卡文字改照 .fankeel/prose.md 裡的白話規則來寫。缺什麼：實際用過兩個任務以後，還沒有人回頭問使用者要不要繼續留著這個寫法。不補會怎樣：試用會默默變成定案，讀起來比較吃力也沒有機會換回原本的 writer。' \
  --body '來源：task-20261117T232931 的 verify 做了 prose-1 的並排比較。同一份 survey 報告和關卡問題用兩種寫法各寫一版，左右並排、不標風格，使用者挑了白話候選（白話文加第一句講結論）。挑選結果記在判決檔 `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` 的末尾。prose-1 要求挑候選以後，再跑兩個任務就問一次要不要留。

要變成：從這次以後再完成兩個任務，兩個都走到 land，在第三個任務的 survey 問使用者一題：留著 custom，或改回 writer。改回就跑 task.js 的 profile unset prose.style；留著就把這條關掉，並在同一份判決檔末尾補一行回答。

完成條件：使用者回答了留或不留，task.js profile show 印出的 prose.style 和他的回答一致（留是 custom，不留是 writer），回答補在判決檔末尾。'
node scripts/todo-check.js
```

     預期：`todo.js new` 印出新檔 `docs/90-agent/todo/prose-2.md`，沒有拒收行；`todo-check` exit 0（`thin body` 不會出現，body 超過 200 字）。若拒收，照它點名的欄位改字再跑，不加 `--root`。

     commit（第 3 步印 `dirty` 時把 `.fankeel/profile.json` 從這行拿掉）：

```sh
git -C F:/ymlab/fankeel add .fankeel/prose.md docs/90-agent/todo/prose-2.md .fankeel/profile.json
git -C F:/ymlab/fankeel commit -m "chore: prose.style custom - plain-language candidate picked in side-by-side"
```

   - **挑乙（writer）**：什麼都不改。跑 `node F:/ymlab/fankeel/scripts/task.js profile show`，確認 `prose.style` 是 `writer`（內建值）。`.fankeel/prose.md` 留著不動，不開 TODO，不跑第 3 步。
   - **加第三版再比**：在同一個 session 照 `.fankeel/prose.md` 現有的英文規則，用乙欄的同一批事實寫一欄 `<section class="col" id="c"><h2>丙</h2>…</section>`，結構與甲、乙相同（報告兩段、關卡四欄、問題、三個選項），加在 `id="b"` 那欄後面，跑 Task 1 第 1 步的檢查，再回到第 1 步，問題選項換成 甲／乙／丙。挑丙時 `.fankeel/prose.md` 不動，跑第 3 步再跑 `node F:/ymlab/fankeel/scripts/task.js profile set prose.style custom`，同樣開上面那條 TODO（把 body 裡的「白話候選（白話文加第一句講結論）」換成「較早的英文規則草稿」），commit 時不加 `.fankeel/prose.md`。

5. 回報裡寫一行挑選結果（`picked: 甲 candidate` / `picked: 乙 writer` / `picked: 丙 old draft`），Task 3 照它補判決檔。

## Task 3: 把挑選結果補在判決檔末尾

**Files:**
- Modify: `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` — 文末（第 572 行 `decision: 重問 — 寫第二份 brief` 之後）加一節
- Read: `.fankeel/build/task-20261117T232931/prose-compare.html` — 補的那一節引它的路徑與甲乙對照
- Read: `.fankeel/prose.md` — 補的那一節說它換了或沒動

**Interfaces:**
- Consumes: Task 2 的 `picked:` 行
- Produces: none

**Dispatch:** user — 同一個持有 verify 的 session 接著做；內容取決於使用者剛挑的那一邊。

**Flows:** none

1. 先確認還沒補過：

```sh
grep -c "## 並排比較（2026-11-18" F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md
```

預期：`0`。不是 0 就停，回報已補過。

2. 照 Task 2 的 `picked:` 行，在 `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` 檔尾加下面三段中的一段（前面空一行；日期換成 verify 當天）：

   - 挑甲，加在 `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` 檔尾：

```md

## 並排比較（2026-11-18，task-20261117T232931）

picked: 甲 candidate

拿這個任務 survey 階段的報告和關卡問題，用第六節的候選規則與預設的 writer 各寫一版，左右並排、不標風格（`.fankeel/build/task-20261117T232931/prose-compare.html`，甲＝候選、乙＝writer）。使用者挑了甲。`.fankeel/prose.md` 換成第六節的 145 字草稿，`prose.style` 設成 `custom`；兩個任務後再問一次要不要留，記在 TODO `prose-2`。
```

   - 挑乙，加在 `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` 檔尾：

```md

## 並排比較（2026-11-18，task-20261117T232931）

picked: 乙 writer

拿這個任務 survey 階段的報告和關卡問題，用第六節的候選規則與預設的 writer 各寫一版，左右並排、不標風格（`.fankeel/build/task-20261117T232931/prose-compare.html`，甲＝候選、乙＝writer）。使用者挑了乙，設定不動，`prose.style` 仍是內建的 `writer`。
```

   - 挑丙，加在 `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` 檔尾：

```md

## 並排比較（2026-11-18，task-20261117T232931）

picked: 丙 old draft

拿這個任務 survey 階段的報告和關卡問題，用第六節的候選規則、預設的 writer 和 `.fankeel/prose.md` 裡較早的英文規則各寫一版，並排、不標風格（甲＝候選、乙＝writer、丙＝舊草稿）。使用者挑了丙，`.fankeel/prose.md` 不動，`prose.style` 設成 `custom`；兩個任務後再問一次要不要留，記在 TODO `prose-2`。
```

3. 檢查並 commit：

```sh
grep -c "^picked: " F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md
node F:/ymlab/fankeel/scripts/task.js profile show
git -C F:/ymlab/fankeel add docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md
git -C F:/ymlab/fankeel commit -m "docs: plain-output judgement records the side-by-side pick"
```

預期：`grep` 印 `1`；`profile show` 的 `prose.style` 與 `picked:` 那一邊一致（甲、丙是 `custom`，乙是 `writer`），這就是 prose-1 的完成條件。

## Coverage

| promise | task |
|---|---|
| 從這個專案最近的任務挑一份使用者讀過的階段報告，連同它的關卡問題，這是預設寫法的那一版 | Task 1（乙欄＝survey 記錄第 10、14 行與 survey 關卡原文） |
| 再派一個代理，給它同一批事實，只把寫作規則換成候選草稿，重寫一次 | Task 1（甲欄的全文由本計畫的寫手照候選規則寫成，實作者照抄；檢查指令比對兩欄事實） |
| 兩版放進同一頁左右並排，不標哪邊是哪種寫法，請使用者挑讀起來比較輕鬆的一邊 | Task 1（甲／乙，`body` 不得出現風格名）、Task 2 第 2 步 |
| 使用者挑候選：把草稿存進 `.fankeel/prose.md`，跑 `scripts/task.js` 的 profile set prose.style custom | Task 2 第 3、4 步（profile.json 已有別人的改動時不 commit，留給 land） |
| 再跑兩個任務後問一次要不要留 | Task 2 第 4 步（挑甲或丙時 `todo.js new` 開 ready 的 `prose-2`，帶完成條件） |
| 使用者挑預設：設定不動 | Task 2 第 4 步 |
| 兩種結果都把挑選結果補在判決檔末尾 | Task 3 |
| `.fankeel/prose.md` 已經有一份較早的英文草稿，六百多字，覆蓋前先問使用者要不要把它當第三版一起比 | Task 2 第 2 步的第三個選項 |
| 這個設定只管代跑階段的報告、關卡文字和 fankeel-writer 寫的頁面，主對話的聊天回覆不在內 | Task 1（頁首第二段）、Task 2 選項說明 |
| 完成條件：使用者在並排頁上挑了一邊，挑選結果寫進判決檔；而且 profile show 印出的 prose.style 和他挑的一致 | Task 2 第 4 步、Task 3 第 3 步 |
