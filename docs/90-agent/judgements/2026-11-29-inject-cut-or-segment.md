---
judged: 2026-11-29T02:52:25.638Z
model: fable 5.2
agent: fankeel-judge
task: "TODO 全表盤點：逐條判定，再和使用者討論工作流相關條目"
session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
stage: survey
human: yes
---

# 注入要先縮減，還是先做分段注入，或兩個都做？

## Question

注入要先縮減，還是先做分段注入，或兩個都做？
related: docs/90-agent/judgements/2026-11-26-todo-skill-injection.md, docs/90-agent/judgements/2026-09-10-section-loading.md, docs/90-agent/judgements/2026-11-05-recent-optimizations-rejudge.md, docs/90-agent/judgements/2026-11-24-workflow-users-first.md

## Question

減少每輪注入有兩種做法：

- 縮減：照 reader 的逐條判定，把規則刪掉、縮短或改成腳本。三種砍法：
  1. 已由腳本擋的規則，文字縮成一句（PREANSWER_HOLD、AWAY_RULE 合計約 2000 字，但只在進站時印一次；gate 前寫 report、found 附 id、land 先跑 suite 每輪都在）。
  2. 固定動作改成腳本自動跑：survey 的 survey.js、map.js；plan 的 intends、lint；audit 的 docs-check、residue；commit.js 轉述；固定的 SendMessage 句。在 `task.js stage` 進出站時或 hook 裡自動做，規則只留「結果怎麼用」。
  3. 模糊的原則搬進 skill 或併入輸出模板（「砍掉沒要求的」「新文件最後手段」「每行 N 字」「進站讀 skill」等）。
- 分段注入（TODO「每輪注入依段落給」，docs/90-agent/todo/inject-10.md）：規則不刪，每輪只注入當下這一步要用的那段。

要先做哪個？兩個都做，還是只做一個？

## Options

- A：只做縮減，不做分段注入（分段注入的 TODO 結案）
- B：先縮減，量過之後再決定分段注入
- C：先做分段注入（先做 design 站）
- D：兩個同時做

## Background

- 判決 2026-11-26-todo-skill-injection 的結論：每站每輪全文 2523–2708 字元，約五成是固定開銷，分段注入每輪可省 47–339 字元（1.8–13%），省的錢有限。
- 使用者 11-24 原話（2026-11-24-workflow-users-first.md:33）：「SKILL 注入要縮短 不是每次都把長串規則弄進來 我希望拆的詳細 然後分段給 LLM 做判斷 但是又不能太多輪」。
- 使用者今天看了 reader 的逐條拆解後說「初步看起來是沒什麼問題」，並要判官判斷。
- 縮減的風險：刪錯一條，規則就沒了。分段注入的風險：判斷「現在在哪一步」錯了，該看的規則沒送到。
- 另一件事：「design 拆分」與「下一站拆分」兩條 TODO（inject-8、inject-9）拆的是 skill 檔（進站讀一次），不是每輪注入，不在本題範圍，但互相影響。
- inject-10 條目寫了判決邊界（不動、不重判的行），請照邊界，不要重開那些行。

## Paths to read

- F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/scratch/inject-breakdown.html
- docs/90-agent/todo/inject-10.md、docs/90-agent/todo/inject-8.md、docs/90-agent/todo/inject-9.md
- docs/90-agent/judgements/2026-11-26-todo-skill-injection.md
- docs/90-agent/judgements/2026-11-24-workflow-users-first.md
- docs/90-agent/judgements/2026-09-10-section-loading.md
- lib/stages.js、lib/render.js

## What counts as an answer

說縮減三種砍法各能省多少（字元，估計即可，附怎麼估），和分段注入的 47–339 字元比較；以及先後順序對風險的影響。

## Answer shape

pick: A／B／C／D 之一，附先做哪幾條、省多少、改哪些檔。

## Answer

pick: B：先縮減，量過之後再決定分段注入。先做「腳本已擋」與「固定動作改腳本」兩類（每輪約省 40–325 字元，另每次進站省 576–2,820），「模糊原則」排最後且跟著 eval（紙面每輪 478–928）；改 lib/stages.js、scripts/task.js、tests/render.test.js、tests/profile.test.js、tests/pipeline-doc.test.js、docs/pipeline.md。
why: 11-26 判決量的「分段每輪省 47–339」，組成是「進站讀 skill」句加分支專用句（該判決 :194、:197），正是縮減要動的行（lib/stages.js:321、:325），兩邊省的字不能相加，縮減後分段還剩多少要重量。
  縮減每輪估計：已由腳本擋 0–158（另每次進站省 576–2,820）；固定動作改腳本紙面 136–462、第一批能自動跑的約 40–170；模糊原則紙面 478–928。三類紙面合計 649–1,283，是分段的 2–15 倍；只算前兩類實做約 40–325，與分段同量級。
  分段沒有現成的「站內第幾步」紀錄，條件開關只看 profile（lib/stages.js:654），要新蓋或用猜的；縮減前兩類有腳本拒絕或自動跑墊底。
  同時做會改同一批行與測試（tests/render.test.js、tests/profile.test.js、tests/pipeline-doc.test.js:48-52），eval 變差時分不出原因；先分段則要替即將被砍的句子畫段落，之後重畫。
  brief 有一處與檔案不符：「gate 前寫 report」「found 附 id」是進站印一次（lib/stages.js:664），每輪都在的只有 land 先跑 suite 65 字元；另 11-26 判決 :207 記「21 次探測 20 次漏掉只寫在 skill 的規則」，所以模糊原則不能只搬進 skill。
would flip if: 另一題（逐條判定可不可信）判成整類要重做，或前兩類縮減後 eval 變差 → 改成先在 design 站做分段（分段不刪規則）。
  查出 registry 其實已記錄站內步驟（reader 沒列完所有欄位）→ 分段的成本與風險下降，可改成兩個同時做。
unread: docs/90-agent/judgements/2026-11-05-recent-optimizations-rejudge.md 的 :112-120、:156-192（reader 沒讀）；lib/render.js 只讀了組裝與上限段落；inject-breakdown.html 引用的 hook 行號沒有逐一複查。其餘 brief 點名的路徑都由 reader 讀過。
delegated: .fankeel/build/task-20261129T020731/scratch/inject-breakdown.html（opus，並自行量 lib/stages.js 字串長度）；lib/render.js、lib/stages.js、hooks/inject.js（sonnet）；lib/stages.js、hooks/gate.js、scripts/task.js 的拒絕點（sonnet）；lib/stages.js、scripts/task.js 與各腳本是否可自動跑（sonnet）；lib/stages.js、skills/fankeel-*/SKILL.md（sonnet）；docs/90-agent/todo/inject-10.md、inject-8.md、inject-9.md（sonnet）；docs/90-agent/judgements/2026-11-26-todo-skill-injection.md（sonnet）；2026-11-24-workflow-users-first.md、2026-09-10-section-loading.md、2026-11-05-recent-optimizations-rejudge.md（sonnet）；judgements 資料夾 grep、.fankeel/build/ask/ 另三份 brief、git log lib/stages.js（sonnet）；tests/、scripts/input-check.js、docs/pipeline.md（sonnet）；冷讀 ask human（sonnet，不開檔）。
checklist: 1 逐條判定頁的列數與字元 — answered；2 每輪注入怎麼組、各站幾字、有無站內步驟狀態 — answered；3 已由腳本擋的規則 — answered（AWAY、PREANSWER 的擋法只查到一部分）；4 固定動作改腳本 — answered；5 模糊原則 — answered（兩位 reader 分類不一致）；6 三條待辦與判決邊界 — answered；7 11-26 判決的數字與量法 — answered；8 使用者原話、分段載入舊判、刪規則出過事沒 — answered；9 漏掉的相關判決、平行題目、刪了又加回的規則 — answered；10 兩種做法各改哪些檔、量字數的腳本 — answered（斷言規則字串的測試數沒數）；11 每站幾輪、注入成本、快取 — 沒有自己的 reader，只從 11-26 判決拿到一筆舊數字；12 回覆格式檢查 — 只自己查了白話上限 600 與白話五條規則，chartroom 格式沒讀，所以沒附圖板；cold read: 重寫一次。
ask human:
  - q: 縮減做完、重新量過字數之後，「分段注入」（你每送出一句話算一輪；分段注入是每一輪只送當下這一步要用的那段規則，不是整站規則一起送）要用什麼標準決定做不做？
    option: 不看省多少字，縮減完就在 design 站做分段注入 → 先縮減，量完後直接在 design 站做分段注入
      pro: 你會看到 design 站每一輪只出現當下那一段的規則，內容變短、變聚焦。
      con: 要多蓋一個「記住現在做到哪一步」的機制；它記錯的那一輪，該出現的規則不會出現。
    option: 看數字：縮減後的 design 站每輪規則若還能靠分段再少一成以上（以縮減後的字數為準，約兩百字）才做，否則把這條待辦關掉 (assumed)
      pro: 你會先拿到一張縮減前後的字數對照表，再決定要不要多花一個任務做分段。
      con: 量出來不到一成的話，這條待辦會關掉（之後想做要重新開一條），你原本要的「分段給」暫時不會出現。
    option: 現在就決定不做分段注入 → 只做縮減，分段注入的待辦現在就關掉
      pro: 少做一個任務，也不會多出「記錯步驟、規則沒送到」的新問題。
      con: 每一輪仍然是整站規則一起送，只是變短，不會依步驟切換。
    reason: 之前的判決只量了能省幾個字；你 11-24 說「分段給 LLM 做判斷」，是只為了省字，還是省不到字也要讓它每一步只看該看的，檔案裡沒寫，只有你知道。

## 白話

先縮減，量過字數後再決定要不要做分段注入。
這像搬家前先丟東西再買收納箱：東西少了，才知道還要幾個箱子。
之前的判決算出分段每輪省 47–339 字，但省的正是縮減要動的那幾句，兩邊不能相加。
縮減的每輪估計分三類。腳本已經在擋的規則省 0–158 字，另外每次進站少 576–2,820 字。固定動作改由腳本自動跑，第一批約省 40–170 字。模糊原則紙面上省 478–928 字，但要放最後，因為以前量過只寫在 skill 的規則 21 次有 20 次被漏掉。
分段還缺一個「現在做到第幾步」的紀錄。兩個同時做的話，測試變差時分不出是哪個改動造成的。
有一題要你決定：量完之後，用什麼標準決定做不做分段。

## Summary

### 一、結論怎麼來的

決定這題的是一個重疊：分段注入的「47–339 字元」和縮減要砍的，是同一批句子。

- 11-26 判決的表把每站可省的字拆開寫了。survey 是「進站讀 skill 101＋fankeel 專用 52＝153」（docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:194），build 是「進站讀 skill 158＋From a plan 181＝339」（同檔 :197）。我開了這兩行，內容與 reader 回報一致。
- 這兩種句子在程式裡的位置：build 的「From a plan…」是 lib/stages.js:321，「Read the fankeel-build skill on entry…At close: suite, then docs-check.」是 lib/stages.js:325。前者屬於 brief 的砍法 2（固定動作改腳本），後者屬於砍法 3（「進站讀 skill」）。
- 同判決 :203 也寫了「進站讀 skill 那七句有現成的搬法」，就是進站只印一次的那條路（scripts/task.js:907 的 openingLines）。
- 所以那個 47–339 量的其實不是「依步驟切換」的機制，而是「把只需要看一次的句子和只有某條路線才用的句子搬出每輪」。縮減做完，這筆省下的字大半已經拿走。真正依步驟切換還能省多少，目前沒有任何數字。

這直接排除了兩個選項。同時做（D）會把同一筆節省算兩次，還要兩個任務改同一批行。先分段（C）則是替即將被砍的句子畫段落。只做縮減並結案（A）也不成立，因為「依步驟切換」的效果根本沒量過，而且使用者 11-24 明講要「分段給」（docs/90-agent/judgements/2026-11-24-workflow-users-first.md:33）。

### 二、三種砍法各省多少，和分段比較

估法：現值是 lib/stages.js 原字串的 String.length，範本代號（例如 {{SUITE}}）沒有展開，展開後每個代號約多 60 字元。縮後值是 reader 假設「每條留一句 30–80 字元」的目標，不是量測。下表單位是每輪字元。

| 站 | 分段注入（11-26 量） | 砍法 1 腳本已擋 | 砍法 2 紙面 | 砍法 2 第一批可自動跑 | 砍法 3 紙面（含各站共用的 383） | 三類紙面合計 |
|---|---|---|---|---|---|---|
| survey | 153 | 0 | 198 | 約 40 | 767 | 965 |
| design | 207 | 70 | 152 | 0 | 610 | 832 |
| plan | 81 | 158 | 167 | 約 70–167 | 928 | 1,253 |
| build | 339 | 0 | 462 | 約 100 | 821 | 1,283 |
| verify | 79 | 0 | 242 | 約 40 | 800 | 1,042 |
| audit | 318 | 0 | 152 | 約 56 | 578 | 730 |
| land | 47 | 35 | 136 | 約 36 | 478 | 649 |

各欄的來源與但書：

- 砍法 1 每輪的部分很小。breakdown reader 量到屬於「已由腳本擋」的每輪句子只有 design 150、plan 218、land 65 字元，其他站是 0。land 那句是 lib/stages.js:420。plan 那句推測是 lib/stages.js:299（每個 Task 要有 Files、Interfaces、Dispatch），我看了該行文字但沒確認它就是那一列。
- 砍法 1 的大頭在進站只印一次的文字。AWAY_RULE 656→80（每站，scripts/task.js:922 印出）。GATE_REPORT_RULE 221→60 加 FOUND_RULE 227→60（只在非受控站，lib/stages.js:674）。PREANSWER_HOLD 2,066→150（只在預先作答的站）。合計每次進站省 576–2,820 字元。不同 reader 量到的長度略有出入（AWAY 639、656、677；PREANSWER 1,610、2,066、2,103），差在範本有沒有填值。
- 砍法 2 的「紙面」是 breakdown reader 的目標值，survey、build、verify 三站含受控站的 controller 規則。「第一批可自動跑」是我用另一位 reader 的可行性清單重估的：不需要 session 才知道的參數的只有 map.js、docs-check.js、residue.js，以及 plan 路徑可推得的 intends 與 lint。survey.js 要 session 給搜尋詞，commit.js 要 agent 回傳的檔案路徑，SendMessage 句是事件觸發，docs-audit 是「兩週一次」的時機判斷，todo-check 要排在 record.js 之後。design 那兩句（對照 map、判斷要不要走 plan）是判斷不是固定動作，所以第一批是 0。
- 砍法 3 紙面最大，但兩位 reader 的分類差很多。一位算 design 227、plan 545，另一位算 design 410、plan 168。「哪一句算模糊」本身就不穩，這是刪錯的主要來源。
- 合起來看：三類全做到目標，每輪省 649–1,283，是分段注入的 2–15 倍。只做前兩類實際做得到的部分，每輪約 40–325，與分段注入同一個量級，另外每次進站再省 576–2,820。

### 三、先後順序對風險的影響

- 先縮減。每一條是獨立的小改動，刪錯可以單獨還原。tests/pipeline-doc.test.js:48-52 要求每站一句錨點必須是該站規則的子字串，砍到錨點測試會直接紅。前兩類有腳本墊底：report 沒寫，hooks/gate.js:775 拒絕 gate；found 沒附 id，scripts/task.js:1062 拒絕離站。縮完後規則變少，之後若做分段，要分的段也少。
- 先分段。沒有站內步驟紀錄可讀。stages reader 查到 positionIn 只是「第幾站」，條件開關只比對 profile 的值（lib/stages.js:654，我開過）。要新蓋紀錄或用猜的，猜錯那輪規則不會送到，而且沒有腳本墊底。之後縮減又會改掉段落，tests/profile.test.js:559-561 的餘量斷言要改兩次。
- 同時做。兩個任務都改 lib/stages.js 的同一批行和 tests/render.test.js、tests/profile.test.js。eval 變差時分不出是「砍了規則」還是「該段沒送到」。
- 模糊原則是縮減裡風險最高的一類，要排最後並且跟著 eval。11-26 判決 :207 原文：「11-08 的判決要求搬走的規則必須有第二個載體；11-06 的判決記了『21 次探測有 20 次漏掉只寫在 skill 的規則』。所以不建議砍每輪規則本身。」11-05 的重判也把 stage rules 區塊列為保留，理由是重複是為了對抗遺忘（docs/90-agent/judgements/2026-11-05-recent-optimizations-rejudge.md:111）。這兩行都不在「每輪注入依段落給」那條待辦列的判決邊界內，所以沒有重開邊界；但這次的縮減如果包含模糊原則，等於推翻 :207 的建議，需要 eval 的數字才站得住。
- 砍法 3 還會撞到 skill 檔的大小上限。reader 回報 design、plan、verify 的 SKILL.md 只剩 55、91、98 bytes 餘量（來自 2026-11-24-workflow-users-first.md:74，我沒開該行）。所以「搬進 skill」在這三站放不進 SKILL.md，只能放步驟檔或輸出模板。這也是它和「design 拆分」「下一站拆分」兩條待辦互相影響的地方：那兩條在縮 skill 檔，砍法 3 在往 skill 檔加字。

### 四、建議的做法順序與要改的檔

1. 第一批，腳本已擋且確認有拒絕點的：GATE_REPORT_RULE（lib/stages.js:668）與 FOUND_RULE（lib/stages.js:643）各縮成一句，每次進非受控站省約 330。plan 與 design 那兩句每輪省約 158 與 70。land 先跑 suite 每輪省約 35，但它的拒絕點只在 `task.js land <動作>`（scripts/task.js:2165，reader 回報），不在 gate 上，算部分擋。
2. AWAY_RULE 與 PREANSWER_HOLD 先不動，等「逐條判定可不可信」那一題的結論。reader 只查到一部分擋法（hooks/gate.js:310、hooks/guard.js:228 沒追完）。本任務先前也記了離開模式的 hook 還差桌面版實測。這兩條合計每次進站省 576–2,500，是進站文字裡最大的一塊。
3. 第二批，固定動作改腳本：進站或離站時由 task.js 自動跑 map.js、docs-check.js、residue.js、intends 與 lint，規則只留「結果怎麼用」。reader 確認 task.js 目前一支都沒自動跑（scripts/task.js:907 的 openingLines 與 :1162–1329 的離站流程）。每輪約省 40–170。
4. 重量一次。scripts/input-check.js 是唯讀的，會印各站字數對上限 2,640（lib/render.js:850）。reader 今天跑出：survey 2,034、design 2,613、plan 2,619、build 2,308、verify 2,173、audit 2,617、land 2,661（已超過上限）。
5. 第三批，模糊原則。先只把「進站讀 skill」七句搬到進站一次性文字（每輪 47–158，已有現成的路）。其餘跟著 eval 做。只存在於每輪規則、skill 裡沒有的句子不能直接刪：「Say what you actually did」（lib/stages.js:127，190）、「A new document is the last resort」（lib/stages.js:324，91）、verify 的 :345、audit 的 :380。
6. 再決定分段。量的時候值得一起量的候選是「只在 gate 時才需要的兩條共用規則」，約 478 字元，每站都有。11-05 重判 :111 已點名可移到 gate 當下才送，前提是先量 gate 漏掉的次數。它的觸發點是已知事件，不必猜步驟，比依 design.md 寫到哪一段來切更穩。

要改的檔：

- 縮減：lib/stages.js（規則文字）；scripts/task.js（進出站自動跑與一次性文字）；tests/render.test.js、tests/profile.test.js（上限與餘量）；tests/pipeline-doc.test.js 與 docs/pipeline.md（錨點與對照）；搬動原則時的步驟檔或輸出模板。
- 分段若之後要做：lib/stages.js、lib/render.js、hooks/inject.js，一個新的步驟紀錄，以及上述測試。

### 五、抽查結果

我對每位 reader 各開了至少一行，全部用行號定點讀。

- 一致：inject-10.md :9、:10、:12、:15；11-26 判決 :194、:197、:203、:207；2026-11-24 的 :33；2026-11-06-hook-volume.md:70；2026-09-10-section-loading.md:69；2026-11-05 重判 :111；lib/stages.js 的 :266、:298、:321、:324、:325、:420、:643、:664、:668、:674、:651–659；scripts/task.js 的 :907、:920、:922、:1062；hooks/inject.js:381；hooks/gate.js:775；lib/render.js:850；tests/pipeline-doc.test.js:48-52。
- 不一致之一：查固定動作的 reader 把 survey 的行號寫錯一行。lib/stages.js:227 才是「Run node {{MAP}}」，:228 是「fankeel itself: run its scripts」。字數不受影響。
- 不一致之二：brief 寫「gate 前寫 report、found 附 id、land 先跑 suite 每輪都在」。lib/stages.js:664 的註解寫的是「Printed once at stage entry (scripts/task.js openingLines)」。前兩條是進站印一次，只有 land 先跑 suite 每輪都在。
- 判決邊界：我開了待辦列的 17 行（11-26 判決 :54、:63、:90、:91、:122、:135、:162、:228、:238、:271，與 11-24 判決 :19、:23、:34、:35、:121、:150、:209）。內容是外部待辦、push、桌面版與使用者故事，沒有一行在講縮減與分段的先後。本判決沒有重開其中任何一行。

### 六、沒查到、沒量到的

- 縮後字數全是目標值，沒有實際改寫後量過。
- 每站實際有幾輪完整注入，沒有新數字。唯一的一筆是 11-26 判決轉述的 11-06 數字：build 站 55 次注入、169,926 字元、約八成由機器事件觸發（該判決 :205，reader 回報，我沒開）。照這筆推，完整注入每站約 11 輪，那麼進站省的 900 字元大約等於每輪省 80 字元。這是推算。
- 沒有任何檔案量過 token 或快取後的實際花費，只有字元。
- 受控站交給 stage agent 的那份簡報（renderBrief）沒人量。
- 斷言規則字串的測試有幾個沒數。reader 只知道 70 個測試檔提到 lib/stages。
- 發行用的那份 lib/stages.js 怎麼同步過去沒追到，只確認兩邊目前位元組相同。
- 判決頁的圖板格式沒讀，所以沒附圖板。

### 七、相關但 brief 沒列的判決

brief 的 related 列了四頁。reader 另外找到三頁談同一題，供之後引用：

- docs/90-agent/judgements/2026-11-06-hook-volume.md（依觸發來源分流注入，機器事件只送短版，:70）。這其實已經是一種「依事件分段」。
- docs/90-agent/judgements/2026-11-06-controller-vs-brain.md（機器事件送短版、stage agent 不做中途注入）。
- docs/90-agent/judgements/2026-09-10-total-budget.md（沒有 pick 行）。

git log 最近 25 筆動到 lib/stages.js 的 commit 裡，有四筆是為了壓進上限而縮句子（94a2eaf40、9ceace75a、5aab4eec4、d97e04715），reader 沒找到砍掉後又加回來的。

平行的另外三題（逐條判定可不可信、上限怎麼訂、砍完怎麼確認沒變差）都還沒有判決。本判決有兩處等它們：AWAY 與 PREANSWER 等第一題，模糊原則等第三題的 eval。

### 八、過程中遇到的問題

- 第一輪派 reader 時，寫 workflow 的指令兩次失敗，Bash 回「unexpected EOF while looking for matching」。短的 heredoc 與含中文的 heredoc 都正常，整段縮到約 6,600 字元後成功。我的推論是指令超過約 8,000 字元會被截斷，沒有進一步驗證。
- 因此 12 位 reader 併成 10 位、提示縮短，「每站幾輪」與「回覆格式」兩條沒有自己的 reader。這個限制值得開一條待辦，我沒有權限開。
- 寫成的腳本是 F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/workflow-ask-2.js。
- 我往 F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/context.md 加了四條已複查的事實（第 14–17 條），分別指向 lib/stages.js:664、lib/stages.js:654、11-26 判決 :197 與 :207。

## 人類的回答

answered: 2026-11-29T02:58:22.789Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 縮減做完、重新量過字數之後，「分段注入」（你每送出一句話算一輪；分段注入是每一輪只送當下這一步要用的那段規則，不是整站規則一起送）要用什麼標準決定做不做？ | 看數字：縮減後的 design 站每輪規則若還能靠分段再少一成以上（以縮減後的字數為準，約兩百字）才做，否則把這條待辦關掉 | 看數字：縮減後的 design 站每輪規則若還能靠分段再少一成以上（以縮減後的字數為準，約兩百字）才做，否則把這條待辦關掉 | 照 pick: |
decision: 照 pick:

