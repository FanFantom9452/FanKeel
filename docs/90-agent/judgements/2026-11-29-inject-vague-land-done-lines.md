---
judged: 2026-11-29T09:21:41.663Z
model: fable 5.2
agent: fankeel-judge
task: "第二批每輪注入縮減：刪改 reader 判為模糊原則的注入文字（站規則、ALWAYS、表頭），前後各跑 eval"
session: 728e91cb-db68-4771-a7ae-8ae037ccd3a0
stage: design
human: no
---

# land 站「做了什麼: one line per thing someone can now do.」刪、改寫或留？

## Question

land 站「做了什麼: one line per thing someone can now do.」刪、改寫或留？
related: docs/90-agent/judgements/2026-11-26-todo-skill-injection.md, docs/90-agent/judgements/2026-11-29-inject-verdicts.md, docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md, docs/90-agent/judgements/2026-11-29-inject-regression-eval.md

## Question

lib/stages.js:406，land 站本站規則。land 不是受控站，每輪注入主 session（land 本站 1685/1750 bytes，最接近上限）。約 52 bytes。

選項：刪／改寫（附新文字）／留。共通背景、語料、答案條件與格式在 F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md，先讀。

## Background

- 第二載體：同站輸出模板 lib/stages.js:423-424 `做了什麼:` / `  - <what someone can now do>`；skills/fankeel-land/SKILL.md:568（「做了什麼: is one line per thing someone can now do that…」）；SKILL.md:25 Not a defect 表引用 `lib/stages.js:414`。
- 釘它的測試：tests/stages.test.js:446。
- 要從語料查：land 回報的 `做了什麼:` 是一行一個能力，還是一行一個檔／一個 commit；使用者有沒有為這個糾正過。

## Paths to read

- F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/skills/fankeel-land/SKILL.md
- F:/ymlab/fankeel/.fankeel/build/ask/corpus-500.tsv

## Answer

pick: 刪 — 拿掉 lib/stages.js:406 的 `做了什麼: one line per thing someone can now do.`；同站模板 `  - <what someone can now do>`（:423-424）與 skills/fankeel-land/SKILL.md:568 原樣保留，同一個 commit 改 tests/stages.test.js:446 與三處文件引用。
why: 同一輪注入的模板已經帶同一句話（lib/stages.js:423-424，算在本站 bytes 內），刪後每輪仍讀得到，所以 11-26 判決「只寫在 skill 會漏」的顧慮不適用。
  語料只有 287 個主 session（不足 500）：規則在 context 的 121–122 個、471–474 次注入；land 回報 52 份／37 個 session，52 份全在規則在場時寫的，沒有對照組。
  280 條 bullet 中 82% 講能力、12% 講施工、3% 混合；22/52 份至少一條施工行，35/52 份有併行（粗估）——這句在場也沒擋住。
  使用者為這一段糾正 0 次；模型引用這句 0 次；沒有任何程式或 eval grader 檢查行內容，只有三處程式解析 `做了什麼` 這個標題。
  land skill 在 151 個 land session 只載入 52 次，沒載入的回報並沒有更差（含施工行 4/13 對 18/39）；刪後 land 本站 1685 → 1628 bytes。
would flip if: 使用者表示在意「有測試守住／檔案改放哪裡」這類施工行或一行擠多件事 → 改寫模板那一格並加腳本檢查行內容。
  或刪後幾次 land 回報開始變成檔案／commit 清單 → 把這句放回去。
unread: nothing（brief 點名的四個路徑都讀了；另外 corpus-subagents.tsv 只做計數沒分類內容，11-06 那份「21 次探測」判決原文沒開）
delegated: worktrees/728e91cb 的 lib/stages.js、lib/render.js、hooks/inject.js、tests/stages.test.js、skills/fankeel-land/SKILL.md、docs/90-agent/reference/enforcement.md — sonnet；docs/90-agent/judgements/ 四份 related 判決、.fankeel/build/task-20261129T081904/design.md、git log、scripts/record.js、lib/gatereport.js、hooks/pane-survey.ts、使用者記憶檔 — sonnet；corpus-500.tsv 計數與 corpus-subagents.tsv 計數 — sonnet；corpus-500.tsv 的 52 份回報逐條分類 — sonnet；corpus-500.tsv 使用者糾正 — opus
checklist: 1 stages.js :406 逐字、bytes、:414 — answered；2 模板同輪注入且算進 1750 — answered（reader 用 node 實算，我沒自己開 render.js）；3 測試釘了什麼 — answered；4 enforcement.md 那一列 — answered；5 SKILL.md :568、:25 — answered；6 四份判決 — answered（inject-verdicts 沒有這句的列）；7 design.md 候選列 — answered；8 來歷與檢查程式 — answered（首次加入的 commit 我驗過，10-19 改字那個 commit 我沒驗）；9 語料計數 — answered（我重數：122／474／152，reader 是 121／471／151）；10 bullet 分類 — answered（一位 reader 手判，不是三位）；11 使用者糾正 — answered（0 次）；12 子 agent 語料 — 只有計數，brain 寫的 land 回報內容 not answered；cold read: 不適用（ask human 為 nothing）
ask human: nothing

## 白話

建議把這句刪掉。它像表格上已經印了「請填現在能做的事」，旁邊又貼一張便條寫同一句話；便條拿掉，表格那一格還在，每一輪照樣看得到。

翻了這台機器上全部 287 個 session（不到 500，就這麼多）：收工回報共 52 份，每一份寫的時候這句都在場。280 行裡 82% 本來就在講「現在能做什麼」，12% 在講施工（例如「有測試守住」「檔案改放哪裡」），大約三分之二的回報有把幾件事擠在同一行。這句在場也沒擋住這些。

你從來沒有為這一段糾正過它，一次都沒有；也沒有任何腳本在檢查這一段寫得對不對。

刪掉後，最擠的收工站多出 57 bytes。要一起改的是一個測試和三處文件引用。

## Summary

**派工說明。** 原本排了十個 reader，但 fanout 指令太長被截斷兩次，改成樣板展開又被唯讀 hook 擋下，最後併成五個 reader（四個 sonnet、一個 opus）。五個都回來了，沒有 null。

**程式與第二載體（sonnet）**
- `lib/stages.js:406` 是 `'做了什麼: one line per thing someone can now do.',`，52 bytes；`:414` 是 `when: [`；模板在 `:423-424`（`'做了什麼:'`、`'  - <what someone can now do>'`）。我開了 :400-427，全部屬實。
- land 不是受控站，本站規則和輸出模板每輪一起注入主 session；模板算在本站 bytes 內（`lib/render.js:894` `STAGE_CAP = 1750`）。reader 用 node 照 `tests/inject-caps.test.js` 的量法算出 1685/1750，刪句後 1628。這個數字我沒重算。
- `tests/stages.test.js:446` 是 `assert.match(text, /做了什麼: one line per thing someone can now do/)`，刪或改字這一個測試會紅；`:448` 與 `:1284` 只釘模板。我開了 :441-450，屬實。reader 沒實跑測試，是從 assert 推的。
- `skills/fankeel-land/SKILL.md:568` 有較完整的判準：「one line per thing someone can now do that they could not, not a tour of the diff」。`:25` 的 Not a defect 列引用 `lib/stages.js:414`，那一行現在就指錯了（指到 `when: [`）。
- `docs/90-agent/reference/enforcement.md:78`：`| land.3 | 做了什麼: one line per thing | none — prose only | none | — |`。
- reader 有兩處小出入：它說 `docs/02-architecture/pipeline.md:1154`，我 grep 到這句在 `:1165`；它說 SKILL.md `:143` 與 `:424` 相同，實際 `:143` 是 `<what someone can now do that they could not>`，比程式裡的模板多半句。
- 我另外 grep 了 `tests/enforcement.test.js` 與 `tests/pipeline-doc.test.js`，沒有 `one line per thing` 的字面命中；它們是否用列數或 id 間接釘住，沒查。

**先前判決與來歷（sonnet）**
- `docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:207`：「21 次探測有 20 次漏掉只寫在 skill 的規則」，講的是只寫在 skill 的規則，沒說每輪模板算不算載體。這句刪後模板仍每輪注入，不屬於那種情況（這是推論）。
- `2026-11-29-inject-verdicts.md:126-148`：沒有這句的列。
- `2026-11-29-inject-cut-or-segment.md:147`：不能直接刪的名單裡沒有這句。
- `2026-11-29-inject-regression-eval.md:154`：沒有任何 grader 對應模糊原則；前後 eval 對這句只是骨架檢查，測不出退步。
- `design.md:18`：候選 E，第二載體寫同站模板與 SKILL.md:568，處理寫「刪」。我開了 :10-23，屬實。
- 來歷：29762e7ba（2026-08-28）首次加入，理由是「一個 commit 標題只裝得下一件事，出了四件事的任務沒地方說」。我跑 `git log -S` 確認了這個 commit。reader 說 a03114c02（2026-10-19）改成現在的字並刪掉「that they could not」，這個我沒驗。
- 事故、retro、TODO、記憶檔裡找不到任何說這一段寫成檔案清單或看不懂的紀錄；docs/todo 幾個含「做了什麼」的檔 reader 沒逐一讀。
- 解析標題的程式：`scripts/record.js:49`、`lib/gatereport.js:25`、`hooks/pane-survey.ts:101`。它們靠 `做了什麼` 這個標題，不靠行內容，所以模板標題不能動，這句規則可以動。

**語料計數（sonnet，我重數過）**
- 287 個主 session，不足 500。含這句字面的 125 個檔；在每輪 hook 注入裡的 121 個、471 次。我用 node 重數得到 122 個、474 次，差一個 session，應該是語料檔在 reader 跑完後又長了。
- 到過 land 的 session 151 個（我數到 152）。其中載入 fankeel-land skill 的 52 個，沒載入 99 個。
- 模型在自己的文字或思考裡引用這句：0 次（只比對字面片語，改寫過的抓不到）。
- 子 agent 語料：105 個檔含這句；reader 說有 27 個 stage agent 標在 land 站。這和 brief 的「land 不是受控站」對不上，可能是過去 profile 點過 land。這個數字我沒驗，brain 寫的 land 回報內容也沒人分類。

**回報逐條分類（sonnet）**
- 52 份回報、37 個 session、280 條 bullet，沒有抽樣；同一 session 重貼的各算一份，唯一內容約 37 份。
- 能力行 229（82%）、施工行 33（12%）、混合 9（3%）、其他 1、拿不準 8。至少含一條施工行的回報 22/52。
- 52 份全在規則出現之後寫的，所以「沒有這句會怎樣」沒有資料。
- skill 有載入 39 份（含施工行 18），沒載入 13 份（含施工行 4）；樣本小，但看不出 skill 的完整判準有幫助。
- 35/52 份至少一條 bullet 併了幾件事，這是用分號、頓號的粗略字串規則，有誤判。
- 我開了 a4375540 的 :3813 與 48329a6a 的 :2823：前者確實有「守門測試不再留例外」「api.ts 已重產」這類施工行，後者是典型能力行，也有一條把 44x44 與 412 直排併在一起。
- 分類是一位 reader 的手判，邊界主觀（例如「X 不再 Y」算能力行）。
- 這位 reader 自述在任務 scratch 目錄留了 reps.json、reps2.json 兩個中間檔，違反唯讀指示；要不要刪由你決定。

**使用者糾正（opus）**
- 針對「做了什麼」這一段：0 次。搜過的字串在使用者訊息中的命中：做了什麼 1、看不懂 1、白話 1、收工 9、回報 3，其餘（所以現在、能做什麼、講人話、太技術、不要列、列檔案、改了什麼）各 0；沒有一則緊接在 land 回報之後。
- 52 份回報之後的第一則使用者訊息：沒有後續 31、只選 gate 選項 17、新指令 3、糾正 0。
- 最接近的是 6ff5bdb2 的 :1663「現在沒有 5H 了 我們 ULTRA 方案 還抓的到嘛」，質疑的是內容前提，不是寫法。我開了 :1659 與 :1663，屬實。
- d2a48637 的 :1103 要求「白話說明」的是「還剩什麼」那段，而且當時回報還是英文舊格式。
- 沒追到的：使用者隔幾輪才回頭糾正、或用了清單外的說法。

**怎麼得出 pick**
這句和模板那一格說的是同一件事，兩者同一輪一起注入，刪掉後每輪載體還在。語料裡看不到這句額外做了什麼：它在場時仍有 12% 施工行和大量併行，沒人引用它，沒有東西檢查它，使用者也從沒為這段開口。改寫成「可檢查」的句子需要一支檢查行內容的腳本，那是新功能，沒有任何糾正紀錄支持現在去做。留著則每輪多付 57 bytes，而 land 是離上限最近的站。

**刪的時候要一起改的**
- `tests/stages.test.js:446`：把字面 assert 換成對模板那一格的 assert，測試原意（land 說出交付了什麼）要保住。
- `skills/fankeel-land/SKILL.md:25`：`lib/stages.js:414` 的引用改指模板行（刪後是 `:423`）或 SKILL.md:568。
- `docs/90-agent/reference/enforcement.md:78`：land.3 這一列拿掉或改寫成由模板承載；後面 land 各列的編號會不會跟著位移、有沒有測試釘列數，沒查。
- `docs/02-architecture/pipeline.md:1165`：有一段散文引用這句。

**其他**
- 已寫進 context.md 兩條（19/40、20/40）：`tests/stages.test.js:446` 釘字面；SKILL.md:25 的行號引用已錯位。
- 沒有發現 brief 的 `related:` 之外談過這個題目的判決頁。
