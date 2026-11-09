新增一個 `saas` 規則模組（表格、表單、登入、設定帳務、導覽外殼、通知、深色與密度、斷點），用 `--saas` 載入，並在 `mobile-web.md` 補可安裝網頁 App 的規則。

| file | change | dispatch |
|---|---|---|
| skills/fankeel-design/rules/saas.md | 新增模組，Draw 與 Review | implementer, sonnet |
| skills/fankeel-design/rules/mobile-web.md | 補 manifest、standalone、離線、更新提示 | implementer, sonnet |
| lib/designtraits.js、scripts/design-traits.js | 新增 `saas` trait 與 `--saas` | implementer, sonnet |
| skills/fankeel-design/SKILL.md | 說明 `--saas` 與使用時機 | implementer, sonnet |
| tests/design-rules*.test.js、tests/design-traits.test.js | 模組清單、tag、涵蓋項目、trait | implementer, sonnet |

proves it done: `design-traits.test.js` 帶 `saas: true` 回傳 `saas`，新增的 `design-rules-saas.test.js` 檢查每個涵蓋項目在 Draw 與 Review 都出現；兩者現在失敗，完成後通過。
against the map: 無衝突；`operate.md` 與 `mobile-web.md` 都是 current，只新增不改寫。
unverified: 規則內容的來源尚未選定，`taste-skill` 的 `references/app-screens.md` 在已安裝版本找不到。
spec: docs/90-agent/plans/2026-11-09-saas-webapp-design-rules-design.md

這次改的是給 agent 看的規則，不會出現在使用者畫面上，判定不是前端工作，所以沒有 mockup。

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 強化 SaaS 與網頁版 App 設計規則，這個做法可以嗎？","options":[{"label":"Go to Plan (Recommended)","description":"進 plan 站，先選定規則來源再拆任務；依據 docs/90-agent/plans/2026-11-09-saas-webapp-design-rules-design.md。"},{"label":"Stay in Design","description":"留在 design 站調整範圍，例如增減涵蓋的頁型，或要求先畫一份 SaaS mockup 看效果。"},{"label":"暫停","description":"先停在這裡，spec 保留，之後再決定。"}],"multiSelect":false}],"next":"暫停：design 完成，待決定進 plan"}
```
