**這條是索引，不是規格。** 規格是兩份判決的原文，實作前兩份都要整份讀完；這裡的清單和判決有出入時，以判決為準，並回頭改這條。
- 現行：[2026-11-23-ask-image-retention-rejudge](../judgements/2026-11-23-ask-image-retention-rejudge.md)（判決 108，`## Summary` 第二節是完整規格）。
- 被取代但仍有效的部分：[2026-11-23-ask-image-retention](../judgements/2026-11-23-ask-image-retention.md)（判決 107）。抽圖、文字描述、敏感資訊三件事 108 寫「照上一份判決」，所以 107 的第二節仍是規格。

使用者原話（2026-11-23）：
- 提問：「如果今天我在使用這個 skill 的 ask question 我如果今天是帶上附上截圖的提問 你雖然說當下有辦法去做理解但是事後如果要去做回查 這些事情你有辦法做到嗎 如果做不到的話 使用者如果貼上 image 這種檔案的話 你要怎麼做留存還是說在 ask 的時候多一個 gate 問使用者要不要留存到」
- 回答判官 107 的 `ask human:`：「最好都是問 或是可以設定 因為有時候有些截圖可能不能進入 GIT 但是可以儲存在本地」
- 開這條時：「每次和 LLM 對話 他可能漏掉一個細節 然後 他在撰寫 又漏掉細節 下個 AI 讀取 又漏掉 再實作 又漏掉 就和原本的差距十萬八千里」。所以 verify 要逐條對下面的編號，不是讀完摘要說「做完了」。

已查證的現況（判決 107 第一節）：
- 貼圖只以 base64 image block 存在 parent transcript 的使用者訊息裡；這台電腦沒有 `image-cache`，`uploads` 只存一部分。transcript 會被清，9 月的已經不在。
- 判官與 reader 只收純字串 prompt，看不到貼圖。
- `lib/conversation.js:117` 丟掉 image block；`scripts/judge.js:249` 只抄 brief 文字；`lib/judgepage.js` 沒有圖片規則；`lib/sensitive.js:96` 跳過二進位檔。

**第 0 步，先實測再動手**（107 would flip if、108 第四節）：在 `/fankeel-ask` 的第一個指令執行時，帶圖的那則使用者訊息是否已寫進 transcript jsonl。測不過就整套退回 A13 的文字描述，其餘項目不做，回頭改這條。

驗收清單（括號是判決行號，實作與 verify 都逐條對）：
- A1 抽圖：`judge.js`（`open` 的旗標或新 verb，二選一由 design 定）拿 `--session`，用 `transcriptOf`（`lib/detail.js:842`）找 transcript，只挑使用者訊息裡不是 `tool_result`、不是 `isMeta` 的 image block，解碼寫成 `.fankeel/build/ask/<n>-<slug>-img-<k>.<ext>`，每張印一行路徑；沒有圖就什麼都不印、不問（107:137）。
- A2 設定鍵：`lib/profile.js` 在 `judge.model` 旁加 `judge.images`，值 `ask`／`local`／`git`，內建 `ask`，desc 帶「敏感字檢查讀不了圖」的警告（108:108-118）。
- A3 抽圖那一步多印一行 `images: <值>`，由 script 讀 profile，主對話不自己判斷（108:119-126）。
- A4 `ask` 時的問法：在 `open` 抽完圖之後、寫 brief 之前問；一張圖一題單選，header `圖 k`，選項 `只存這台電腦 (Recommended)`／`存進 git`，說明照 108:127-144；一次最多四題，超過再呼叫一次；問題上方每張圖的網址各佔一行。
- A5 不併入 `ask human:`：圖的題在前，`ask human:` 照舊在 3b；重問判官的第二份 brief 不再問同一張圖（108:145-153）。
- A6 離開模式：一張圖由 `hooks/gate.js` 代答 Recommended；兩張以上被拒時，主對話全部只存本機，跑 `task.js note "later: …"` 寫上圖檔路徑，不重問。SKILL.md 寫明這條（108:154-162）。
- A7 補進 git 的入口：`judge.js images --record <判決.md> --git <k,...>`，和 `record` 共用複製函式，複製後補圖片行並重畫頁面（108 離開模式段）。
- A8 `judge.js record --git-images <k,...>`：沒給就一張都不進；profile 是 `git` 時全部、是 `local` 時一張都不複製；複製到判決旁平鋪 `<實際判決檔名>-img-<k>.<ext>`（檔名照 `freePath` 實際寫出的，可能有 `-2`）；每張進 git 的圖印一行；`judge.js` 自己不跑 git（108:163-171）。
- A9 判決 md：`record` 在 `## Question` 之後、`## Answer` 之前加圖片清單；進 git 的寫 `![圖 k](<檔名>)`，只存本機的寫相對於判決資料夾的連結並標「只存這台電腦」；brief 原文不動（108:172-177）。
- A10 judgepage：`inline()` 加一條規則，路徑是不含斜線的單純檔名才畫成 `<img>`，其他照舊是連結；不用 data URI（108:172-177、107:129）。
- A11 手機頁：`lib/gatepage.js:58` 在 judgements 資料夾除了 `.html`，再放行 `-img-<數字>.<png|jpg|jpeg|webp|gif>`（108:172-177）。
- A12 不進 git 的圖留在 `.fankeel/build/ask/`，判決只帶文字描述、相對連結與來源位置（session 與 transcript 行號）（108:178、107:125）。
- A13 SKILL.md 的文字描述規則：主對話在 brief 為每張圖寫一段，包含畫面是什麼、和問題有關的字照抄（例如錯誤訊息）、使用者指的是哪裡；圖片段落不放 brief 第一行（`judge.js:105-110` 會拿它當標題）；圖上的金鑰或密碼不抄，只寫「畫面上有一組金鑰（未抄錄）」；brief 的 Paths to read 列出圖檔讓 reader 用 Read 開（107:128、140-148）。
- A14 每一項有測試；`tests/judge-page.test.js:71` 仍要擋 `<script`、`<link`、`src="http`。

判決留下的未查證點（108 第四節），design 要先處理：`node judge.js …` 能不能通過受控階段的寫入檢查沒實跑；判決由誰 commit 沒有規則；`lib/seen.js:101`、`lib/taskcard.js:36` 遇到 judgements 資料夾的 png 會不會出錯沒讀；多選題一張不勾能不能送出沒查（這是 108 would flip if 的來源）。

不在這條：`lib/conversation.js` 為 image block 留佔位字，讓 retro 知道這裡貼過圖（107 第五節），另開一條。

完成條件：第 0 步有實測紀錄；A1-A14 每條在 verify 的證據表各有一列，寫出對應的測試或實跑輸出；用一張真的截圖跑一次 `/fankeel-ask`，三個值各跑一次，判決頁在電腦與手機上看得到進 git 的那張圖。
