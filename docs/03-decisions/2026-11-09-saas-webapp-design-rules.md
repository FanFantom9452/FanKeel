---
status: decision
last_verified: 2026-11-09
---

# SaaS 與網頁版 App 的設計規則（11-09）

一句話：桌面 SaaS 的頁型規則做成獨立模組 `saas`，由 `--saas` 載入；可安裝網頁版 App 的規則併進 `mobile-web`；原生 iOS/Android 不做（11-10 起以畫圖規則收進 app.md），也不裝 @janm_ux 影片裡的三個 skill。

設計與計畫見 [design](../99-archive/2026-11-09-saas-webapp-design-rules-design.md)、[plan](../99-archive/2026-11-09-saas-webapp-design-rules.md)，判決見 [janm-ux-design-skills](../90-agent/judgements/2026-11-08-janm-ux-design-skills.md)。

## 決定

- `skills/fankeel-design/rules/saas.md` 有 84 條 Draw 與 84 條 Review，每條標來源，涵蓋表格、表單、登入、設定與帳務、導覽外殼、通知、主題與密度、斷點。
- `design-traits.js --saas` 把 `saas` 排在 `operate` 之後載入，是否帶旗標由 approach 決定，地圖的 `nature:` 含 saas 且在 operate 畫面時不帶旗標也會載入；reviewer 流程不變，每個模組一位。
- `rules/mobile-web.md` 新增 `Installable web app` 小節，涵蓋 manifest、standalone、安裝提示、離線與更新提示。
- 導覽超過五項在桌面用側欄；到了 `compact`，底部列放最常用的四項，第五格 `More` 開面板列出其餘。
- 帶動作的安裝 snackbar 停留到使用者關閉，與 `a11y.md` 的 toast 規則一致。
- 媒體查詢的寬度只用 600、840、1200、1600，高度只用 480 與 900。

## 為什麼

使用者要的是之後做 SaaS 與網頁版 App 時，mockup 有規則可循、reviewer 有題目可查。`operate` 也載入給 Station 這類內部工具，登入與帳務規則對它們是雜訊，所以分開成模組。Draw 區的規則本來就是 mockup agent 的輸入，加範本反而會和專案自己的 CSS 衝突。

驗證時連續抓到模組之間的數字與結構矛盾，所以 build 的審查多了一項：每條生成或編修的規則，都要和 `rules/` 下的兄弟模組對讀。

## 放棄了什麼

- 併進 `operate.md`：少一個旗標，但內部工具會多讀一堆用不到的規則。
- mockup 範本：mockup 必須用專案自己的樣式。
- 原生 iOS/Android 規則：使用者把範圍限定在桌面 SaaS 與網頁版 App。
  - 11-10 改了：原生慣例以畫圖規則收進 `rules/app.md`，見 [2026-11-10-design-rules-by-nature.md](2026-11-10-design-rules-by-nature.md)。
- 安裝或合併 figma-use-motion、design-handoff、design-critique：判決認為不需要。
