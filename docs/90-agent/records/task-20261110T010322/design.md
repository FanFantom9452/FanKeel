# Design — 依專案性質分流 fankeel-design 規則

依判官 `docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md`（pick D 混用制）＋使用者答「app 收原生慣例，只當畫圖規則」。

做法：使用者地圖 `users.md` 宣告 `nature:`（tool／saas／app／landing，可多個），`lib/designtraits.js` 讀它；載入＝`universal.md`（一律）＋ surface 檔（operate→`operate.md`、persuade→`landing.md`）＋性質檔（saas→`saas.md`、app→`app.md`，含「原生慣例」一節）。

| file | change | dispatch |
|---|---|---|
| skills/fankeel-design/rules/universal.md | 新增：三帳號通用主題（判決 §3），帶來源標記 | implementer, sonnet |
| skills/fankeel-design/rules/landing.md | 新增：首屏、證明、定價節等 | implementer, sonnet |
| skills/fankeel-design/rules/app.md | 新增：分頁導覽、sheet、onboarding、權限、原生慣例（iOS↔Android） | implementer, sonnet |
| lib/designtraits.js、scripts/design-traits.js | 讀 `nature:`、`--nature` 覆寫、載入規則 | implementer, sonnet |
| skills/fankeel-survey/SKILL.md、fankeel-design/SKILL.md、design-guide.md | 地圖多 `nature:`；SKILL.md 換句（上限各剩 81／63 bytes） | implementer, sonnet |
| tests/design-*.test.js（新 4、改 3） | 釘死載入清單與模組 | 同上 |
| docs/03-decisions/2026-11-10-design-rules-by-nature.md | 新決定頁；改寫 11-09「原生不做」那行 | in-session |

proves it done: 夾具 `nature: landing` 跑 `design-traits.js`，含 `universal`、`landing`，不含 `saas`、`operate`、`app` — 今天必失敗（沒有 landing 模組，有 users.md 就載 operate，`lib/designtraits.js:35`）。
against the map: `.fankeel/map.md` 沒有規則分流的頁，no conflict。
unverified: survey 對純 landing 專案會不會產生 `users.md`（判決的翻盤條件）。
mockup: 不畫 — 這次改的是規則檔與載入程式，沒有畫面。
spec: docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md（§6 檔案清單、§7 判準）

```json gate
{"plain":{"done":"判官讀完三個 TikTok 帳號的萃取、fankeel-design 與 impeccable，答案已歸檔；你選了 app 收原生慣例","result":"建議一份通用規則一律載入，再依畫面用途載 landing 或 operate，依專案性質載 saas 或 app","decide":"要不要照這個做法進 plan","risk":"survey 對純行銷頁專案會不會寫出 users.md 還沒查；三帳號的佔比是估計"},"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 依專案性質分流設計規則，核准做法？","multiSelect":false,"options":[{"label":"Go to Plan (Recommended)","description":"拆成 plan 任務：新增 universal／landing／app 三檔，designtraits.js 讀 nature:（判決 2026-11-10 tiktok-ux）"},{"label":"Stay in Design","description":"沒有未決的決定；要另開分類或改借 impeccable 的範圍時選這個"},{"label":"暫停","description":"停在 design，next 設為「核准依性質分流做法後進 plan」"}]}],"next":"核准依性質分流做法後進 plan"}
```
