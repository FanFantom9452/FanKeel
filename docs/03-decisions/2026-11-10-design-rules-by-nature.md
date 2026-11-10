---
status: decision
last_verified: 2026-11-10
---

# 設計規則依專案性質載入（11-10）

一句話：使用者地圖 `users.md` 宣告一行 `nature:`（tool、saas、app、landing，可多個），mockup 一律載 `universal.md`，再依畫面用途載 `operate.md` 或 `landing.md`，依性質載 `saas.md` 或 `app.md`。

設計與計畫見 [design](../90-agent/plans/2026-11-10-design-rules-by-nature-design.md)、[plan](../90-agent/plans/2026-11-10-design-rules-by-nature.md)，判決見 [tiktok-ux-by-project-type](../90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md)。

## 決定

- `rules/universal.md` 收 @ux_snacks、@ux_dose、@uxerflow 三個帳號共同的規則，每條標帳號，一律載入；和既有模組衝突時既有模組優先。
- `rules/landing.md` 在 surface 是 persuade 時載入；只有 `nature: landing`、沒給 `--surface` 時預設就是 persuade。
- `rules/app.md` 在 `nature:` 含 app、surface 不是 persuade 時載入，含 `### Native conventions` 一節（iOS 44pt、Android 48dp、系統返回、平台控制項）。這一節只當畫圖規則，截圖審查拍不到原生畫面，由人看。
- `saas.md` 在 surface 是 operate 且 `nature:` 含 saas 時載入；`--saas` 無論 `nature:` 寫什麼都會載入 saas.md。
- 沒有 `nature:` 行的專案，載入清單和以前相同，只多一個 `universal`。

## 為什麼

一個 SaaS 產品同時有後台和定價頁，只貼「SaaS」一張標籤，定價頁就拿不到行銷頁規則；所以用途（surface）和性質（nature）分開判，再取聯集。三個帳號約六成的規則不分專案，所以通用檔最大。性質寫進地圖，因為每次由 session 現場判斷會前後不一。

## 放棄了什麼

- 純依專案形態分檔：定價頁會拿到表格規則。
- 性質乘用途的交叉格：中性規則要複製多份，會漂移。
- 另開閱讀類、電商結帳類：三個帳號的語料太少。
- impeccable 的生圖比稿、comp 與下載的偵測器：要生圖能力和外部二進位。
