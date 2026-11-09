# Design — 畫面任務配方（screen-jobs）

依據：`docs/90-agent/judgements/2026-11-09-uxerflow-frontend.md`。使用者已答：不指定 taste-skill 或未定、先做桌面 SaaS。

方式：新增一個規則模組，定義六種畫面任務；mockup 用 `data-job` 標出任務區塊，再由 `render --layout` 和 `design-lint` 機器檢查。

**這次不畫 mockup：** 改的是給其他專案用的規則與檢查，fankeel 自己沒有新畫面。

## 1. 規則模組

- 新增 `skills/fankeel-design/rules/screen-jobs.md`，格式同 `operate.md`：`## Draw`、`## Review`，每條結尾標來源 tag。
- Draw 定義六種任務：`first` 決定先看什麼、`spot` 發現異常、`compare` 比較、`decide` 下決定、`act` 完成一個動作、`find` 找到並接上。
- 模組內有種類對任務表：`dashboard`＝first＋spot；`pricing`＝compare＋decide；`sign-in`、`sign-up`、`onboarding`＝act；`integrations`＝find；`phone-home`＝first＋act。
- `phone-home` 那列註明規則借自 `rules/mobile-web.md`，不是來自 @uxerflow 語料。
- 每種任務在 `## Review` 至少有一題。
- 模組開頭寫明與 `saas.md` 計畫的分工：`screen-jobs` 只管畫面第一眼的任務與順序；登入流程的完整性、帳務、導覽外殼等頁型內容歸 `saas.md`。

## 2. 載入

- `lib/designtraits.js`：`docs/` 下的 `users.md` 含 `kind:` 行時，回傳 `{ name: 'screen-jobs', why: 'users.md declares kind:' }`。
- 沒有 `users.md` 或沒有 `kind:` 的專案，輸出與現在相同。
- `skills/fankeel-design/SKILL.md`：user map 每個畫面加一行 `kind:`，並列出可用的值。
- `skills/fankeel-design/SKILL.md` 的寬度段：沒有 `render.json`、但 user map 有 `kind: phone-home` 的專案，要畫手機框。
- `skills/fankeel-design/design-guide.md` 的 Operate 段末加一行指向此模組。

## 3. mockup 標記

- `agents/fankeel-mockup.md`：每個畫面的外框加 `data-kind`；任務區塊同一個元素同時帶 `data-job` 與 `data-block`。
- `compare` 區塊裡，切換控制項帶 `data-switch`，被比較的項目帶 `data-compared`。
- `decide` 區塊裡，恰好一個項目帶 `data-recommended`。

## 4. 機器檢查

- `lib/layout.js` 的 `collect` 收集每個 `[data-job]`，位置以所在 `[data-kind]` 外框的頂端為基準；沒有外框時以視窗為基準。一頁畫多個畫面時，後面的畫面才不會誤報。
- `classify` 只在頁面有 `data-job` 時多回傳 `jobBelow`，內容是不在第一屏的 `first`、`find` 區塊，格式 `<job>:<block>`。沒有 `data-job` 的頁面，輸出的鍵與現在相同。
- `agents/fankeel-render-reviewer.md`：`jobBelow` 非空時判 `fix`。
- `scripts/design-lint.js` 新增 `job-compare-order`：`data-job="compare"` 區段內，第一個 `data-switch` 在第一個 `data-compared` 之後就命中。
- `scripts/design-lint.js` 新增 `job-decide-one`：`data-job="decide"` 區段內，`data-recommended` 不是恰好一個就命中。
- 沒有 `data-job` 的頁面，lint 結果與現在相同。

## 5. 測試

- `tests/design-rules.test.js` 的 `MODULES` 加 `screen-jobs`，`TAGS` 加實際使用的來源。
- 新增測試：模組有 Draw、Review，六種任務都在兩段出現，種類對任務表的每個種類都在。
- `tests/design-traits.test.js`：`users.md` 有 `kind:` 時回傳 `screen-jobs`，沒有時不回傳。
- `tests/render-layout.test.js`：`first` 區塊在第一屏外時 `jobBelow` 有它；第二個外框裡相對位置在第一屏內時沒有；無 `data-job` 時沒有 `jobBelow` 鍵。
- design-lint 測試：切換在方案之後命中；兩個 `data-recommended` 命中；零個命中；切換在前且恰一個時乾淨。

## 取捨

- 判決列的 `sign-in 實心 CTA 恰一`（design-12 已有）和 `integrations 第一屏 ≥ N 項`（N 沒有可靠來源）不做成機器檢查，改放 `## Review`。
- 用獨立的 `jobBelow`，不把任務塞進 `firstScreen`：`firstScreen` 是動作清單，現有測試也鎖定它的形狀。
- lint 用既有的字串區段比對，不引入 HTML parser：區段從一個 `data-job=` 到下一個 `data-job=`，巢狀的 `data-job` 不支援，模組內會寫明。

## 對照 map

`docs/90-agent/plans/2026-11-09-saas-webapp-design-rules-design.md`（design-intent，另一個 session 在 plan 站）。不矛盾，分工見第 1 節；兩邊都會改 `lib/designtraits.js`、`skills/fankeel-design/SKILL.md`、`tests/design-rules.test.js`。

## 未驗證

`data-job` 標記會不會干擾 tune overlay 選取區塊；overlay 找的是 `data-block`，理論上不受影響，但還沒實測。

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 畫面任務配方，要照這個做法進 plan 嗎？","options":[{"label":"Go to Plan (Recommended)","description":"開始拆任務：新增 screen-jobs 模組、jobBelow 與兩條 lint；不畫 mockup。"},{"label":"Stay in Design","description":"先決定要不要把 integrations 第一屏數量、sign-in 單一主鈕也做成機器檢查；目前兩項只放 Review。"},{"label":"暫停","description":"停在 design，不進 plan，之後再接手。"}],"multiSelect":false}],"next":"design 完成，等你決定是否進 plan"}
```
