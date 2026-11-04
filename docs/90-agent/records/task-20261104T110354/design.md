# design — 提煉 71 個設計 skill 進 fankeel-design

class: architectural（新目錄、新 lib、改 design 站流程）
frontend work: no — 改的是 skill、agent 和腳本，不改任何畫面，所以不畫 mockup。

## 做法

把判官挑出的規則改寫成 `skills/fankeel-design/rules/` 下五個模組，每個模組分 `## Draw` 和 `## Review` 兩段。新增 `design-traits.js`，依專案特徵（有沒有宣告手機、是不是 operate 介面、這次有沒有改動畫）決定 mockup prompt 要帶哪幾個模組。mockup 畫完後，每個載入的模組各派一個 `fankeel-reviewer`，用它的 `## Review` 清單審查。另外，中文的字體規則一律優先，避免被西文行高蓋掉。

| file | change | dispatch |
|---|---|---|
| skills/fankeel-design/rules/operate.md | 新增，提煉 interface-design、build-dashboard、better-layout、refactoring-ui | implementer, opus |
| skills/fankeel-design/rules/mobile-web.md | 新增，提煉 mobile-native、ios-hig-design | implementer, opus |
| skills/fankeel-design/rules/motion.md | 新增，提煉 emil animate、animation-performance | implementer, opus |
| skills/fankeel-design/rules/a11y.md | 新增，提煉 Addy accessibility、better-accessibility | implementer, opus |
| skills/fankeel-design/rules/data-extremes.md | 新增，提煉 break-ui | implementer, opus |
| lib/designtraits.js, scripts/design-traits.js, tests/design-traits.test.js | 新增：特徵 → 模組清單 | implementer, sonnet |
| tests/design-rules.test.js | 新增：結構、來源標記、CJK 不被覆寫、不含禁止散布的來源 | implementer, sonnet |
| skills/fankeel-design/SKILL.md, agents/fankeel-mockup.md, design-guide.md:9-11 | 步驟 3 跑 traits、帶模組、派 reviewer；改成中文規則優先 | implementer, sonnet |

proves it done: `tests/design-traits.test.js` 現在會失敗（`lib/designtraits.js` 不存在），完成後通過；`tests/design-rules.test.js` 檢查 guide 加上所有模組合起來，CJK 行高只出現 1.7–1.8 一種。
against the map: 會碰到 skills/、agents/、lib/ 三列，沒有衝突。另一個 live session（Open Design 比對，目前在 verify）正在改 design-guide.md 和 design-lint.js，build 要等它 land 後才能動 design-guide.md。
unverified: 每個 module reviewer 從 mockup 頁面能不能只靠清單判斷 yes/no，要等第一次實際跑才知道。
spec: docs/90-agent/plans/2026-11-04-design-rule-modules-design.md

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 提煉 71 個設計 skill 進 fankeel-design","options":[{"label":"Go to Plan (Recommended)","description":"照 spec docs/90-agent/plans/2026-11-04-design-rule-modules-design.md 拆任務。五個規則模組、traits 腳本，加上每模組一個 reviewer。"},{"label":"Stay in Design","description":"還沒定的是審查的形式：現在是重用 fankeel-reviewer 帶清單。若要做成專門的 design-reviewer agent，留在這站改。"},{"label":"Back to Survey","description":"想先補讀判官沒讀完的附檔（emil 的 STANDARDS、impeccable 的 references），再決定模組內容。"},{"label":"暫停","description":"先放著，不做任何改動，之後再回來。"}],"multiSelect":false}],"next":"plan：五個模組、traits、mockup 與 reviewer 接線"}
```
