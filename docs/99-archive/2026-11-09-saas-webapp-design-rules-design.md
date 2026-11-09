---
status: current
last_verified: 2026-11-09
---

# SaaS 與網頁版 App 的設計規則

讓 fankeel 的 mockup 在畫桌面 SaaS 或可安裝的網頁版 App 時，有頁型規則可循，並由既有的
reviewer 逐條檢查。不做原生 iOS/Android，不改 render，不裝 skill。

依據：survey 報告 `.fankeel/build/task-20261108T232717/survey.md`；判決
`docs/90-agent/judgements/2026-11-08-janm-ux-design-skills.md`。

## 1. saas 規則模組

- 新增 `skills/fankeel-design/rules/saas.md`，格式與 `operate.md` 相同：`## Draw`、`## Review`，每條結尾標來源 tag。
- 涵蓋資料表格：排序、篩選、分頁、欄位顯示、批次操作，以及篩選狀態寫進 URL。
- 涵蓋表單：欄位分組、多步驟、驗證時機。
- 涵蓋登入流程：登入、註冊、重設密碼、MFA、session 過期。
- 涵蓋設定與帳務：設定頁結構、方案、發票、席次、取消訂閱、危險操作區。
- 涵蓋導覽外殼：側欄、頂欄、麵包屑、全域搜尋、指令面板。
- 涵蓋通知：通知中心與 toast 的分工。
- 涵蓋主題與密度：深色模式 token 與切換、密度切換。
- 涵蓋桌面優先的命名斷點表。
- 每個涵蓋項目在 `## Review` 至少有一條可檢查的題目。
- 模組不設定 line-height、letter-spacing，CJK 字體規則仍以 guide 為準。

## 2. 載入 saas 模組

- `lib/designtraits.js` 的 `traits` 接受 `opts.saas`，回傳 `{ name: 'saas', why: '--saas' }`，排在 `operate` 之後。
- `scripts/design-traits.js` 新增 `--saas` 旗標，與 `--motion` 同樣由 approach 決定。
- `skills/fankeel-design/SKILL.md` 的 design-traits 指令說明加上 `--saas` 及使用時機。
- 既有的「每個模組派一位 reviewer」流程不改，saas 模組自動納入。

## 3. 網頁版 App

- `skills/fankeel-design/rules/mobile-web.md` 增加 installable web app 規則：manifest 與圖示、`display: standalone` 下的返回與 safe area、安裝提示時機、離線頁、新版本更新提示。
- 每條新規則在 `## Review` 有對應題目。
- 載入條件不變，仍由 `.fankeel/render.json` 宣告手機決定。

## 4. 測試

- `tests/design-rules.test.js` 的 `MODULES` 加入 `saas`，`TAGS` 加入實際採用的來源。
- 新增 `tests/design-rules-saas.test.js`：有 Draw 與 Review，每條有 tag，第 1 節每個涵蓋項目的關鍵字在 Draw 與 Review 都出現。
- `tests/design-traits.test.js` 增加：帶 `saas: true` 時回傳 `saas`，不帶時不回傳。
- `tests/design-rules-mobile-web.test.js` 增加：manifest、standalone、離線、更新提示都在 Draw 與 Review 出現。

## 取捨

- 用獨立模組而不併進 `operate.md`：`operate` 也載入給 Station 這類內部工具，登入、帳務規則對它們是雜訊。代價是多一個要帶的旗標。
- 只寫規則，不做 mockup 範本：Draw 區的頁型規則已是 mockup agent 的輸入，範本會與專案自己的 CSS 衝突（mockup 必須用專案自己的樣式）。

## 未確認

- 規則內容的來源：plan 站要先選定並讀過來源，再決定 tag；`taste-skill` 的 `references/app-screens.md` 在已安裝的 2.5.1 找不到。
