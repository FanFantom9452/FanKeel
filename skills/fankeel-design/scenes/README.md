# scenes — 流程走到那一步才帶上的規則卡

設計流程表（`## Use` 底下那張）的最後一欄是 `scenes`：每條流程填逗號分隔的詞，只能填下表的詞，或 `none`。session 把這些詞用 `--scene a,b` 傳給 `scripts/design-traits.js`，和傳 `--phone`、`--motion` 同一個做法；每個詞若有 `scenes/<詞>.md` 這張卡，就多印一行路徑，沒有卡就什麼都不載入。詞表只寫在 `lib/designtraits.js` 的 `SCENES`，這份檔案和它一致。

## 詞表

沒有卡片的詞照樣可以填，填的次數拿來決定下一張寫哪張。

| 詞 | 流程步驟出現什麼就填 | 由 `kind:` 推得 |
|---|---|---|
| first-run | 第一次進來、清單是空的、要系統權限 | onboarding |
| auth | 登入、註冊、驗證碼、重設密碼 | sign-in、sign-up |
| form-entry | 填 3 個以上欄位、選日期或範圍、分步精靈 | — |
| search-filter | 在很多項目裡找一個 | integrations |
| browse-data | 掃描或比較多列資料、看圖表 | dashboard |
| edit-save | 就地改值、拖放、靠自動儲存 | — |
| destructive | 刪除、取消方案、批次處理、送出後收不回 | — |
| wait-feedback | 動作要等伺服器、流程以成功或失敗收尾 | — |
| checkout-billing | 收錢、顯示將扣多少、帳單 | — |
| settings | 改偏好、開關、主題、密度 | — |
| upload | 選檔或拖檔上傳 | — |
| ai-stream | 畫面有模型即時生成的文字 | — |
| collab | 兩人以上同時看或改同一份東西 | — |
| overlay | 要開第二層容器 | — |
| none | 這條流程沒有以上任何時刻 | — |

觸發條件照抄判決 2026-11-26-designmotionhq-extract。`overlay` 是唯一長得像元件的詞；第二題若選零件規則它才搬走，使用者沒選，所以留著。pricing 與 phone-home 不推任何場景，screen-jobs 已經管它們。

## 和 `nature:`、`kind:`、`## Use` 並存

三者並存，詞表不合併，因為粒度與寫的時機不同。`nature:` 寫在 users.md、講整個產品、survey 時寫一次。`kind:` 寫在 `## Screens`、講一張畫面是什麼，只多一條單向推導（上表最右欄）。`## Use` 維持自由文字，不新增區塊，也不多問使用者；`scenes` 只是流程表的最後一欄。

## 卡片規則

- 每張 `## Draw` 最多 12 行、`## Review` 最多 8 行。一條流程碰 4 個場景最多多 80 行。
- 每一行結尾有來源標籤，例如 `[designmotionhq]`。
- 超過上限的留在索引，標「參考：超出上限」。
- 挑選順序：兩個以上來源都講的、可驗證的、現有模組沒有的。
- 禁止句保留否定。
- Review 行只收可驗證的。
- 畫完後，所有載入的場景卡合派一位 reviewer，不是一張派一位。
- 卡片內容由使用者在來源去向表上逐類選定，再由 `tests/design-scenes.test.js` 釘住行數與來源標籤。

## 使用者的答案

- 規則依「什麼時候用得到」分四類：場景卡，流程走到那一步才帶上；每張畫面都適用的，只把確實缺的補進現有規則檔（畫設計稿時自動讀到的那 10 份）；留參考檔；排除，只用在不是設計規則的和已決定不收的。
- 這批規則主要是幫忙畫設計稿；只講單一零件的規則留在參考檔。
- 先寫 4 張卡：搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。design-24 寫成 `search-filter.md`、`edit-save.md`、`wait-feedback.md`、`destructive.md`；超出上限的條目和還待決的新說法不進卡，記在來源去向表 `docs/90-agent/reference/design-sources.md`。
- 和現有規則相反的 9 條，先照現有規則做，在來源去向表標「待決」，之後逐條定（design-26）。
