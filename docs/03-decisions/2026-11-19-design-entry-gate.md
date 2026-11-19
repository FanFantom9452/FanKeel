---
status: decision
last_verified: 2026-11-19
---

# design 畫面入口關卡：畫之前問三題、四張草圖、挑方向（11-19）

一句話：每件會動到畫面的工作，design 在情境確認後、寫做法前固定問關卡 A 三題（畫面草圖、手機版、草圖粗細）；選了發散就先畫四張只排版的草圖，再問關卡 B 挑方向。答案寫成 `mockup:` 與 `direction:` 兩行，由 guard 把關。

設計見 [design](../90-agent/plans/2026-11-19-design-entry-gate-design.md)，計畫索引見 [index](../90-agent/plans/2026-11-19-design-entry-gate-index.md)。三份判決依序是 [先發散](../90-agent/judgements/2026-11-19-design-diverge-first.md)、[入口關卡](../90-agent/judgements/2026-11-19-design-entry-gate.md)、[關卡定稿](../90-agent/judgements/2026-11-19-design-gate-wording.md)。

## 決定

- 關卡 A：每個任務的 design 站問一次，在 `confirmed:` 寫下之後、寫做法之前，一次 AskUserQuestion 問三題。情境確認那一問還沒送出時，可以一起送。
- 題 1 `畫面草圖`：先看四個方向（約 31 萬 token）、直接畫一張（約 18 到 29 萬 token）、這次不畫。
- 題 2 `手機版`：只畫桌面、加畫手機版。任務本身就是手機畫面時不問這一題。
- 題 3 `草圖粗細`：只看排版（每張約 7 到 8 萬 token）、多一個主要操作畫面。題 1 沒選發散時，這一題的答案不採用。
- AI 只決定哪一項排第一、標 `(Recommended)`。新畫面、增刪或搬動區塊、改導覽、分不清時，建議先看四個方向。
- 只改既有區塊內部時建議直接畫一張；只改文字、顏色、數值時建議這次不畫。
- 四張草圖：最後一張 `維持現狀`（新畫面則 `照既有畫面`），另外三張各繞著不同一類東西組織。
- 草圖只排版、靜態、不派 review、不進 tune，只讀版面層的規則；清單在 `skills/fankeel-design/direction.md` 的 `## Sketch reading`。
- 關卡 B：一題 `挑方向`，四個選項就是四張草圖。都不對、混搭、加畫，寫在 Other（自由答案）。
- 都不對就回情境重新確認，並重問題 1，最多再畫一輪。挑定後照那一張畫完整一張 mockup，review 與 tune 照舊。
- 答案寫在 design.md 最後一個 `## Situation` 的 `confirmed:` 之後：`mockup: <none|one|sketches 4 <layout|detail>> · phone <no|寬度> — 使用者：「…」`。
- 挑定方向後再寫一行：`direction: <字母> <名字> — 使用者：「…」（<草圖檔名>）`。
- guard 擋四種派工：沒有 `mockup:` 一行、`mockup: none`、選了草圖卻派一般 mockup 又沒有 `direction:`、`phone no` 卻要畫手機框。
- 手機一律由題 2 決定；任務本身是手機畫面時不問，直接寫 `phone <寬度>`。`.fankeel/render.json` 的窄頁只提供手機框的寬度：最窄且不超過 480 的那一頁，沒有就 390。
- mobile-web 規則只在 `mockup:` 行寫 `phone <寬度>` 時載入（選了加畫手機版，或任務本身是手機畫面），由 session 對 `scripts/design-traits.js` 傳 `--phone`。`design.phone` 只決定題 2 哪一項排第一。
- 這一點取代 [設計規則模組](2026-11-04-design-rule-modules.md) 的決定與「還沒做」兩處寫的「render.json 宣告了手機就載入 mobile-web」。那份記錄不改，以這一份為準。
- `design.mockup: auto` 照樣問關卡，只保留「答完不再多問、畫完自動開頁面」。`false` 不問也不畫。不加新的 profile 鍵。
- 關卡的字句、建議規則與花費數字放在 `skills/fankeel-design/direction.md`；`skills/fankeel-design/SKILL.md` 只留一句指過去。

## 為什麼

- 11-19 桌面監控站重設計（session `271dac13`）的情境已經確認，畫面仍一路只畫一種排法。
- 那一次在方向被整張否定之前，十次 mockup 派工用了約 207 萬 token。11-18 加的情境擋點擋不住方向畫錯。
- 第一份判決建議由 AI 判斷方向沒定才問，小改不問。使用者否決了這一點：只要動到畫面就先問，要不要發散由自己選，並提醒 token 花費。
- 一個使用者專案在 render.json 加了 412 寬的頁，只是為了檢查跑版；fankeel 卻當成專案宣告了手機，沒問就畫了手機框。
- 同樣的窄頁在 fankeel 自己的 render.json 是真的手機頁。同一個訊號在不同專案意思不同，所以手機只能每次問。
- 張數：第二份判決問幾張，使用者選了四張、其中一張保留現狀，和他看過的那一輪四張草圖一樣多。
- 粗細：第三份判決建議看完草圖再問夠不夠細。使用者選了畫之前另開一題，所以關卡 A 是三題，關卡 B 只問挑哪一張。
- 花費數字只來自 session `271dac13` 一次，所以一律寫「約」；照新流程第一次跑完後重量。

## 放棄了什麼

- 由 AI 判斷方向沒定才問、小改不問（第一份判決的建議）：使用者不要 AI 替他決定問不問。
- 小改時把關卡縮成一題：等於把「AI 判斷要不要問」放回來。
- 三張草圖：使用者選了四張。
- 看完草圖才問粗細（第三份判決的建議）：使用者選了畫之前就問。
- 把細的草圖併進題 1 的選項：還沒看到圖，就得在四個選項裡決定粗細。
- 在 render.json 的頁上加標記，分辨手機頁與檢查頁：每個專案都得回頭標舊頁，不如直接問。
- 替設計指南與十個規則模組的每條規則標階段：沒有量測依據，這次只分草圖與完整圖兩層。
- guard 確認真的問過：`mockup:` 一行由 AI 寫，guard 驗不到。接下來十件前端任務若有一份 design.md 沒有這一行，再改由 hook 記錄答案。
- 由 `.fankeel/render.json` 的窄頁決定載入 mobile-web（11-04 的做法）：412 寬的檢查頁會被當成手機宣告。
