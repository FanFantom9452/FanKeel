---
status: current
last_verified: 2026-11-26
---

# TODO 全表盤點（11-25）：做了什麼、沒做什麼

一句話：這輪排了 33 條 TODO，分成 12 組、32 個 task。ledger 記完成 22 個，其中 15 條條目關掉（一條以「被取代」關）。有 7 個頁面 task 等 render 判 ship，3 個要使用者親手做，所以它們的條目都還開著。發版 0.256.0。

一份設計檔、12 組計畫，全部直接在 main 上落地。從 plan gate 起交棒，之後每站自動選 Recommended。verify 只跑一輪就進 land，沒解決的缺口照列。

## 做了什麼

- 「判決 HTML 頁｜打開看不懂」：`lib/judgepage.js` 只把白話和結論放在摺線上面，判決紀錄收在關著的 `<details>` 裡。
- 「docs｜一次研究很多題沒有說明」：getting-started.md 加了「一次研究很多題」一節；`/fankeel-ask` 一則訊息可以收好幾題，每題開一份判決（ask skill 的 `Several questions at once`）。
- 「外部模型傳輸｜沒有逾時」「外部模型開關｜還沒有」：新的 `lib/foreign.js` 傳輸會逾時，送出前先遮蔽、先確認；`foreign.*` 五把 profile 鍵預設 off；網址不是本機時，`profile set` 要帶 `--confirm`。
- 「週額度快滿｜派工前沒提醒」「連線被改道｜沒有檢查」：派工時 7 天額度超過門檻會多一行提醒；改道變數存在時，`task.js away` 的預檢會多一行說明。
- 「發版檢查｜漏認 release」：`version.js --changes` 把 `chore: release` 認作發版，land skill 寫明發版 commit 的標題格式。
- 「回顧｜證據引句沒人核對」：`cite-check.js --retro` 會核對回顧引的原句。
- 「stall 報告｜漏看孤兒程序」：stall 快照與報告把 parent 已不在、跑很久的程序列進可疑區。
- 「巡檢｜不記上次找到什麼」：`docs-audit.js` 記住上次的 findings，下次報告開頭分成新出現、還在、已消失三類；`memory-check.js` 會列出相似的規則段落。
- 「build review｜漏兩項檢查」：build 的 review 多了重跑 `stage-registry` 與檢查切字後的文字有沒有留 title 這兩項。
- 「截圖｜不能放大局部」：`render.js --clip` 可以只拍一塊區域，render reviewer 點名區塊時改引局部圖。
- 「design-2｜F1 F2 寫錯分頁」：design-2 的 F1、F2 改寫 TODO 分頁。
- 「檔案頁語法色｜深色看不清」：深淺兩套調色盤早已落地（`8fdcc775d`），這輪補上關閉紀錄。
- 「遠端桌面｜卡頓三因待處理」：以「被取代」關閉。真正拖慢機器的是孤兒的全碟搜尋程序，已拆成 guard、stall、land 三條處理。
- 沒有條目可關、但已落地：guard 對從根目錄起跑、沒帶 `-maxdepth` 的 `find` 一律拒絕（含 `-L`、`-H`、`-P`）；`land.js clean` 會收掉這個 session 的子孫程序；`scripts/ban-check.js` 與禁用寫法表；`scripts/mockup-match.js`；eval 每案收一段 `<feedback>`；survey 第一行每項都以條目 id 開頭；Pane 遠端 chip 說明被拒的原因；Pane TODO 分頁的其餘狀態；Shell 在大字下會換行。

## 沒做什麼

- 頁面 task 沒記完成：A Task 1、B Task 1 和 2、C Task 1 和 2、K Task 2 和 3。程式已寫完、審過，具名測試也通過，但 28889 到 28897 的 fixture 沒起來，render reviewer 回的是 recapture，不是 ship。所以「Pane TODO｜…」系列、「`Shell.tsx`｜大字溢出」「通知｜gate 開出時手機收不到」「station 新 bundle｜沒重拍」「盤點五頁面｜render 沒到 ship」「盤點 gate｜只給 md 無頁」都還開著。
- 要使用者親手做：B Task 3（Desktop 實按遠端 chip）、J Task 3（判一對依賴規則）、C Task 3（重啟 28888、手機響聲、真 gate）。
- 要實機或付費才算數：「ask｜一次只收一題」要實跑一則三個網址的訊息；「land｜自己開的程序沒收」要在 tasklist 裡看到程序真的被收掉；「guard｜find -name 放行全碟」要等 plugin 更新後的下一次 stall 快照；「評測｜不問哪裡難用」要付費跑一次 eval。
- 「濃縮｜不保留使用者糾正」的量測紀錄檔不在磁碟上，只剩 ledger 一行字，所以不關。
- 「規則文字去重｜只比整份記憶檔」要等 J Task 3 判完那對規則；「禁用寫法表｜自己先開 task 層」有六條完成條件，這輪只做了表和檢查程式。
- 「ask 截圖｜事後查不回」「ask｜一批判決沒有對照頁」「外部模型量測｜只認 Claude」不在 12 組計畫裡，這輪沒碰。

## 中途改了什麼

- build 的快速套件在 a6f99d755 跑出 227 個紅。分類後約 190 個是主工作樹沒進 git 的舊 station 測試檔；這輪造成的紅（沒人 import 的 export、搬動的行號引用、audit skill 輸出區塊與模板不一致）都已修掉並 commit。
- verify 的快速套件是 7871 過、217 紅；只確認了 `contract` 那一個是這輪之前就紅的，其餘約 178 個沒逐個查。沒有人做 mutation 或 red-green，所以沒證明哪支新測試在壞的程式上會失敗。
- 11-25 晚上整機卡頓：一支孤兒的 `find /`（Git 的 find.exe）跑了好幾小時，使用者同意後結束了它。新的 guard 規則要等發版並更新 plugin 才生效；搜尋指令強制時限另開「全樹搜尋指令｜沒有時限」等使用者決定。
