---
label: ask
title: ask 截圖｜事後查不回
description: 現在：/fankeel-ask 貼的截圖只以 base64 存在 Claude Code 的 transcript，判官看不到，判決、判決頁、retro 都沒有圖。 缺什麼：判決 108 定的 judge.images 設定（ask／local／git，預設每張問）、judge.js 抽圖與複製、判決頁與手機頁顯示圖、brief 的文字描述規則。 不補會怎樣：transcript 被清或換電腦後，帶圖提問的判決就失去它判斷時依據的畫面。
state: watch
group: ask 截圖實機驗收
timing: if: 使用者用 /fankeel-ask 貼真截圖，judge.images 的 ask、local、git 三種值各試一次
stamp: 2026-11-26
accept: d1236202304acd0732045df0a78665b6928630109c64693bd4162ff36204d9dd
---

**這條是索引，不是規格。** 規格是兩份判決的原文，實作前兩份都要整份讀完；這裡的清單和判決有出入時，以判決為準，並回頭改這條。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- 現行：[2026-11-23-ask-image-retention-rejudge](../judgements/2026-11-23-ask-image-retention-rejudge.md)（判決 108，`## Summary` 第二節是完整規格，下面寫 `108:<行>`）。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- 被取代：[2026-11-23-ask-image-retention](../judgements/2026-11-23-ask-image-retention.md)（判決 107，下面寫 `107:<行>`）。108 只對「不進 git 的圖」寫「照上一份判決」（108:69、108:178）；107 第二節的抽圖、文字描述、敏感資訊三段沒有被 108 改寫，所以仍照做。**107 已失效的一句**：107:146「圖預設不進 git」被 108 的預設 `ask` 取代。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]

使用者原話（2026-11-23）：
- 提問：「如果今天我在使用這個 skill 的 ask question 我如果今天是帶上附上截圖的提問 你雖然說當下有辦法去做理解但是事後如果要去做回查 這些事情你有辦法做到嗎 如果做不到的話 使用者如果貼上 image 這種檔案的話 你要怎麼做留存還是說在 ask 的時候多一個 gate 問使用者要不要留存到」
- 回答判官 107 的 `ask human:`：「最好都是問 或是可以設定 因為有時候有些截圖可能不能進入 GIT 但是可以儲存在本地」
- 開這條時：「每次和 LLM 對話 他可能漏掉一個細節 然後 他在撰寫 又漏掉細節 下個 AI 讀取 又漏掉 再實作 又漏掉 就和原本的差距十萬八千里」。這條的第一版草稿就被冷讀抓出 16 處漏寫、7 處走樣，所以 verify 要逐條對下面的編號，而且要回頭對判決原文，不能只對這條。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]

已查證的現況（107 第一節）：
- 貼圖只以 base64 image block 存在 parent transcript 的使用者訊息裡；這台電腦沒有 `image-cache`，`uploads` 只存一部分。
- transcript 可能被清：最舊的 transcript 是 2026-10-11，但 2026-09 的 brief 還在。這是間接證據，不是清理紀錄（107:110）。
- 判官 subagent 只收純字串 prompt，看不到貼圖（107:115 量的是全部 subagent transcript 的第一則訊息）。
- `lib/conversation.js:117` 丟掉 image block；`scripts/judge.js:249` 只抄 brief 文字；`lib/judgepage.js` 沒有圖片規則，今天 `![..](..)` 會畫成一個驚嘆號加文字連結（108:175）；`lib/sensitive.js:96` 跳過二進位檔。

**第 0 步，先實測再動手**（107:67、107:179、108:76）：在 `/fankeel-ask` 的第一個指令執行時，帶圖的那則使用者訊息是否已寫進 transcript jsonl。測不過（或該 session 沒有 transcript）時，判決的退路是「只寫文字描述加 session 與訊息位置」，這一題不問；其餘項目要不要做，回頭問使用者。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]

驗收清單（括號是判決行號，實作與 verify 都逐條對）： [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- A1 抽圖：`judge.js`（`open` 的旗標或新 verb，判決沒定，design 定）拿 `--session`，用現成的 transcriptOf（`lib/detail.js:842` `function transcriptOf`）找 transcript，只挑使用者訊息裡不是 `tool_result`、不是 `isMeta` 的 image block，解碼寫成 `.fankeel/build/ask/<n>-<slug>-img-<k>.<ext>`，每張印一行路徑；沒有圖就什麼都不印、不問。偵測交給 script，不交給模型的眼睛（107:137）。`.fankeel/build/ask/` 日後若被清理流程清掉，圖要改存另一個 git 忽略的資料夾（107:68）。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- A2 設定鍵：`lib/profile.js` 在 `judge.model`（`:43`）旁加
  `'judge.images': { values: ['ask', 'local', 'git'], builtin: 'ask', desc: '提問帶截圖時圖要不要進 git：ask 每張問、local 只存本機、git 一律進 git（敏感字檢查讀不了圖）' }`
  叫 `judge.images` 不叫 `ask.images`：profile 沒有 `ask` 組，`/fankeel-ask` 的設定已住在 `judge.*`。`ask` 是明寫的值、不用 `builtin: null`，前例是 `guard`（`:33`），因為設過 `local` 後要回到每次問不必 unset。profile 有專案層與機器層，可一個專案一個值。這個鍵會不會自動進 station 的設定精靈，判決沒查證（108:108-118）。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- A3 抽圖那一步多印一行 `images: <值>`，由 script 讀 profile，主對話不自己判斷；`local` 不問，`git` 不問並印出每張圖的追蹤路徑，`ask` 主對話立刻問（108:119-126）。
- A4 問的時間點：`/fankeel-ask` 第一步（`SKILL.md:49`）裡，`open` 抽完圖之後、寫 brief 之前。理由：使用者剛送出訊息、人一定在；判官讀本機那份圖，答案不影響 brief；`record` 寫追蹤檔時必須已知答案（108:119、108:125）。
- A5 問法：一張圖一題單選，一次最多四題，超過四張再呼叫一次（108:127-144）。
  - header `圖 k`；question `圖 k（<一句描述>）要不要跟答案紀錄一起存進 git？`
  - 選項一 `只存這台電腦 (Recommended)`，說明「圖留在這台電腦的 fankeel 暫存資料夾，不會被 push；別台電腦只看得到文字描述；之後還能補進 git」。
  - 選項二 `存進 git`，說明「圖複製到答案紀錄旁邊，一起 commit、一起 push；敏感字檢查讀不了圖，進了歷史很難拿掉」。
  - Recommended 給只存本機，因為可以反悔：本機的圖之後能補進 git，推出去的收不回來（108:136）。
  - 問題上方先印每張圖的網址，一行一個，用 `scripts/judge.js:183-189` 的 `stationUrl` 組；`.fankeel/build/` 下的 png 手機頁今天就供應（108:134）。
  - **不要**用「一題多選、每張圖一個選項」：單張圖只有一個選項而選項要 2 到 4 個（`lib/handoff.js:688`）；五張以上放不下；離開時多選題不會被代答（`hooks/gate.js:233`）；一張不勾能不能送出查不到（108:138-143）。
- A6 和 `ask human:` 不合併：圖的題在前，`ask human:` 照舊在 `record` 之後的 3b；決定跟著圖走，一張圖只問一次，重問判官的第二份 brief 不再問同一張圖（108:145-153）。**不要**為了省一次呼叫而合併：`ask human:` 的題目由 `record` 印出、主對話要逐字照問；它最多四題，正好是一次呼叫的上限（`lib/askhuman.js:26`）；離開時判官的題會等人（`hooks/gate.js:290-291`），圖的題卻要自動走預設（108:147-149）。SKILL.md:44「It never opens the gate」不受影響，這是階段中的提問不是 gate。
- A7 離開模式（108:154-161）：
  - 一張圖：`hooks/gate.js` 的 `handoverFor`（`:230-238`）代答 Recommended。
  - 兩張以上：呼叫被 `awayMiss` 拒絕。
  - **被拒或被代答都代表使用者不在**：每張圖只存本機，記一筆 `task.js note "later: <題目> → <選的選項>"`，寫上圖檔路徑，不要重問。主對話分不出「hook 代答」和「使用者親手點」（判決沒讀到 gate.js 裡的標記），保守做法是只要 hook 出聲就記 `later:`。SKILL.md 寫明這條。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- A8 補進 git 的入口：`judge.js images --record <判決.md> --git <k,...>`，和 `record` 共用複製函式，複製後補圖片行並重畫頁面。要這個 verb 是因為主對話在受控階段自己 `cp` 會被 `hooks/guard.js:265` 擋（108:161）。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- A9 `judge.js record --git-images <k,...>`：沒給就一張都不進；profile 是 `git` 時 `record` 自己全部複製、是 `local` 時一張都不複製。複製到判決旁平鋪 `docs/90-agent/judgements/<實際判決檔名>-img-<k>.<ext>`（檔名照 `freePath` 實際寫出的，可能帶 -2，見 `scripts/judge.js:100` `freePath`）。每張進 git 的圖印一行，**主對話 commit 判決時一起加**；`judge.js` 自己不跑 git（108:163）。平鋪不用 `img/` 子資料夾：手機頁規則認的是父資料夾名叫 judgements（`lib/gatepage.js:62`），圖和判決排在一起搬檔時看得到是一組（108:165-169）。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- A10 判決 md：`record` 在 `## Question` 抄完 brief 之後、`## Answer` 之前加圖片清單；進 git 的寫成 markdown 圖片語法，alt 是「圖 k」、src 是 `<判決檔名>-img-<k>.<ext>`，只存本機的寫相對於判決資料夾的一般連結（`../../../.fankeel/build/ask/...`）並標「只存這台電腦」；brief 原文不動（`scripts/judge.js:247-253`，108:172-174）。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- A11 judgepage：`lib/judgepage.js:40-45` 的 `inline()` 加一條規則，路徑是不含斜線的單純檔名才畫成 `<img>`，其他照舊是連結。**不要**內嵌 data URI：judgements 的 html 是追蹤檔，內嵌等於把圖送進 git（108:175、107:129）。
- A12 手機頁：`lib/gatepage.js:62` 的 `judged` 除了 `.html`，再放行檔名符合 `-img-<數字>.<png|jpg|jpeg|webp|gif>` 的圖；本機那份圖走既有的 build 路由，從判決頁的相對連結點得到（108:176）。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- A13 不進 git 的圖留在 `.fankeel/build/ask/`；判決 md 只帶三樣：每張圖的文字描述、相對路徑、來源位置（session 與 transcript 行號）（108:178、107:126）。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- A14 SKILL.md 的文字描述規則（107:128、107:140-148）：
  - 主對話在 brief 為每張圖寫一段：畫面是什麼、和問題有關的字照抄（例如錯誤訊息）、使用者指的是哪裡。這是 transcript 不見、換電腦時唯一留得住的東西。
  - 圖片段落**不放** brief 第一行，`judge.js:105-110` 會拿第一個非標頭行當判決標題。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
  - 圖上的金鑰或密碼**不抄**，只寫「畫面上有一組金鑰（未抄錄）」。敏感字檢查只在 `git commit` 掃文字（`scripts/commit.js:482`），沒有機械方式掃像素；文字描述在追蹤檔裡，照常被掃。
  - brief 的 Paths to read 列出圖檔，判官派 reader 用 Read 開，再拿 reader 的描述對主對話的描述（107:141-142）。

判決留下的未查證點（108:194-201），build 前要先確認： [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- `node judge.js …` 能不能通過受控階段的寫入檢查，沒實跑。
- 判決由誰 commit 沒有規則；`land.js` 會不會依路徑規則加檔沒查。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]
- `lib/seen.js:101`、`lib/taskcard.js:36` 遇到 judgements 資料夾的 png 會不會出錯，沒讀。
- docs 檢查只看 md 檔、todo-check 跳過圖檔，是 reader 回報、沒抽查（108:169）。
- `tests/judge-page.test.js:71` 允許相對路徑的 `src`，出自 107，108 沒重查。
- 多選題一張不勾能不能送出沒查；若能，而且使用者常貼三四張，兩張以上改一題多選（108 would flip if）。

開這條時加的、不出自判決（可以改）：第 0 步放最前、測不過回頭問使用者；每項要有測試；下面的完成條件；`lib/conversation.js` 為 image block 留佔位字（107:183 只說不在這次 pick）另開一條。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]


2026-11-26 2026-11-26 TODO 全表盤點：還在等，條件不變。

2026-11-26 TODO 全表盤點（task-20261126T144538）：判決 107、108 的 A1 到 A14 都已落地，只剩實機驗收，從 Ready 移到 Watch。碰到的人照完成條件記下三種值的實測結果後關掉這條。 [docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md docs/90-agent/judgements/2026-11-23-ask-image-retention.md]

判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:72 docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:74 docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:94 docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:184 docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:189 docs/90-agent/judgements/2026-11-23-ask-image-retention.md:34 docs/90-agent/judgements/2026-11-23-ask-image-retention.md:36 docs/90-agent/judgements/2026-11-23-ask-image-retention.md:77 docs/90-agent/judgements/2026-11-23-ask-image-retention.md:81 docs/90-agent/judgements/2026-11-23-ask-image-retention.md:155 docs/90-agent/judgements/2026-11-23-ask-image-retention.md:185

## 要做的
- scripts/judge.js — A1 抽圖、A3 印 images: 行、A8 images verb、A9 record --git-images、A10 圖片清單：實機驗收時行為和 108 規格不符就改這裡
- lib/profile.js — judge.images 的 ask、local、git 三種值實機各試一次，行為不符就改
- lib/judgepage.js — A11 答案頁把進 git 的那張圖畫成 img
- lib/gatepage.js — A12 手機頁放行 -img-<k> 圖檔
- skills/fankeel-ask/SKILL.md — 第 0 步實測結果、A4 到 A7 問法、A14 文字描述規則，實測不符就改

## 驗收
- user: docs/90-agent/todo/ask-4.md 「第 0 步有實測紀錄，A1 到 A14 在 verify 的證據表各有一列，寫出對應的測試或實跑輸出並對回行號」
- user: docs/90-agent/todo/ask-4.md 「用一張真的截圖跑過 /fankeel-ask，judge.images 的 ask、local、git 各跑一次，答案頁在電腦與手機上都看得到進 git 的那張圖」

## 不算完成
- skip: tests/judge-images.test.js
- skip: tests/judge-page-images.test.js
- skip: tests/gatepage-images.test.js
- skip: tests/profile-judge-images.test.js
- touch: lib/conversation.js

驗收改過：2026-11-29 改成三段驗收
