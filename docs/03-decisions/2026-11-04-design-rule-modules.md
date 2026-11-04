---
status: decision
last_verified: 2026-11-04
---

# 設計規則模組：71 個設計 skill 提煉進 fankeel-design（11-04）

一句話：不安裝第三方設計 skill，而是把有用的規則改寫成 `skills/fankeel-design/rules/` 下五個模組，依專案特徵載入 mockup 的 prompt。mockup 畫完後，每個載入的模組各派一個 `fankeel:fankeel-reviewer` 照它的 `## Review` 清單審查。

起因是 [71 個前端設計 skill 的統整判決](../90-agent/judgements/2026-11-04-design-skills-survey.md)：逐一讀完每個 SKILL.md 後發現，內容大量重疊，各自又帶著西文排版數字，裝進來會蓋掉中文規則。設計與計畫見 [design](../99-archive/2026-11-04-design-rule-modules-design.md)、[plan](../99-archive/2026-11-04-design-rule-modules.md)。

## 決定

- 五個模組：`operate`、`mobile-web`、`motion`、`a11y`、`data-extremes`。每個模組分 `## Draw`（mockup 照做）和 `## Review`（審查者對著畫面答是或否）兩段，每條規則結尾標出來源 skill。
- `scripts/design-traits.js` 依專案決定載入哪些模組：`.fankeel/render.json` 宣告了手機就載入 `mobile-web`；surface 是 operate，或 docs 下有 `users.md`，就載入 `operate`；這次改到動畫時傳 `--motion`，載入 `motion`；`a11y` 與 `data-extremes` 每次都載入。
- 優先順序：design-guide 的中文字型規則（行高 1.3–1.4、1.7–1.8）勝過所有模組與 `design.skill` 指名的 skill；其他規則是越具體的越優先。
- 三個數字定案：一般 UI 動畫 150–250ms，modal、drawer、sheet 可到 200–500ms；點擊目標 24px 是硬下限，44px 是建議，未達只記一筆、不算失敗；間距以 4px 為基準。

## 為什麼

一頁 design-guide 塞不下 dashboard、手機 CSS 和動畫系統，否則每張 mockup 都得讀完用不到的規則。拆成模組依特徵載入，只讀需要的部分。審查也照模組拆開，每個審查者手上只有一張清單，比較能逐項判斷。

中文規則必須優先，因為來源 skill 寫的行高、字距和字級都是給西文用的，原樣套用，中文會擠在一起。

## 放棄了什麼

- 不安裝任何第三方 skill，`design.skill` 的意思也不變。
- 授權禁止再散布的 `jakubantalik/transitions.dev`、沒有 LICENSE 的 ceorkm，以及所有西文的行高、字距、字級都沒有收。
- 不偵測框架：mockup 是純 HTML，不需要框架建議。
- verify 階段還沒有對做好的頁面跑模組審查，等 design 階段的審查證明有用再說。
- 還沒做：`tests/design-traits.test.js` 沒有測 surface 為 `read`、`experience` 的覆寫，也沒有測只宣告手機時單獨載入 `mobile-web`。`lib/designtraits.js` 讀不到 docs 目錄時會直接當成沒有 user map，不留任何記錄。
- 每個模組審查者能不能只看清單就判斷是或否，要等第一次實際跑才知道。
