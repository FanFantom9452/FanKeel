fankeel map：1574 份 markdown，6 份 planned not built，433 份 retired，224 份 undeclared。這任務與 repo 無關，故未讀程式碼。

scanner：`survey.js tiktok ux_snacks` 在 36158 個檔案中沒有任何宣告命中；skipped 為 1 個過大檔案與 34164 個無對應副檔名檔案，其中可開啟的只是 `.fankeel/tmp/` 下的瀏覽器暫存，與任務無關，不派 reader。

- 主 session 實測：@ux_snacks 的貼文全是 /photo/ 圖片輪播，不是影片；已載出 48 則，總數未知。
- 每則 caption 都是同一句廣告，沒有資訊量，內容全在圖裡（Before / After 對照）。
- 單則 8 張圖，網址未登入即可從 DOM img src 取得，但帶 x-expires 簽名，會過期，需當場下載。

結論：回答「抓得了嗎」是可以抓圖，但沒有可抓的文字敘述，只能讀圖萃取。估計 400 到 800 張圖。守則用自己的話寫，不轉載原圖。

planned, not built: 與本任務無關
not found: tiktok、ux_snacks（repo 內無相關程式碼，符合預期）
unknown: 貼文總數；簽名網址過期後是否需重新捲動取得；TikTok 是否在大量下載時限流
skipped: `.fankeel/tmp/` 瀏覽器暫存檔，與任務無關
users: none — 無前端變更，本任務不改產品
class: spike — 目標是回答「能否提煉守則」，產出是一份守則文件，下載的圖是用完即丟
route: survey,build（已設定，now: survey → build）

reads:
（無，下一階段不需讀 repo 檔案；從主 session 實測結果開始）

```json gate
{"questions":[{"header":"Survey→Build","question":"Survey -> Build | fankeel : 提煉 @ux_snacks 的 APP UI 設計守則","options":[{"label":"Go to Build (Recommended)","description":"選此即同意下載。捲到底收集全部貼文 id 與圖網址，下載約 400 到 800 張圖到 .fankeel/tmp/ux_snacks/。分批派 sonnet 讀圖，每則整理一條「問題→改法」，歸納成分類守則並附來源連結。分類為 spike，下載的圖屬用完即丟。"},{"label":"Stay in Survey","description":"先不進 build，改為只做最新 48 則當樣本（約 380 張圖），或調整守則的分類與輸出格式，再回來確認。"},{"label":"暫停","description":"不下載任何檔案，停在這裡；已知結論是貼文為圖片輪播而非影片，caption 無文字資訊。"}],"multiSelect":false}],"next":"確認後進 build：下載圖片、讀圖萃取、歸納 UI 設計守則"}
```
