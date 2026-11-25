# A1 survey 讀法 — notes for the plan session

1. **盤點報告的結論是引文行。** `parseSurvey` 的 `conclusion` 照抄 lib/gatereport.js:143 `parseReport` 的規則並用測試釘住：取第一行散文。docs/90-agent/records/task-20261124T130719/survey.md 這種盤點報告第一行是 `> fankeel map — …` 引文，lib 與站台都把它當結論，所以 Pane 也一樣。要改的話，lib 與 hook 得一起改（這個 A1 範圍外）；要不要跳過 `> ` 引文，由 A2 或另開一條 TODO 決定。
2. **`groups[].name` 是報告裡的原字**（`Ready`、`Needs a decision`、`Blocked`、`Watch`），不是站台的 `待決定`／`卡住`。翻成畫面上的字由 A2 在 hooks/pane-lang.ts 做。共用介面只寫了 `name: string`；這裡把它定死。
3. **`counts` 的數法**（共用介面只寫了是數字）：`none`／`無`／`沒有`／破折號算 0；值的開頭是獨立的數字就取那個數（`skipped: 1584 個…` 是 1584，`69d3790a …` 不算）；其餘用 `；` 切開數項數，只有一項時改用 `、` 切；結尾的 （…） 是附註，不算項。對外函式是 `countOf(value)`。
4. **ledger lint 的 `**Spec:**`**：fankeel-dist 的 scripts/ledger.js:186 `paragraph` 會一路讀到空行，所以照 SKILL.md:115-117 的範本把 `**Planned at:**` 緊接在 `**Spec:**` 下一行時，Spec 路徑會把下一行也吃進去，結果是「No design at …」。本計畫在兩行中間加了空行；index 和 B、A2 的計畫可能碰到同樣的問題。
5. **design 的 budget 行**（每次重畫 5 ms）在 lint 裡沒有任何 task 認領。A1 的 Task 1 只量一次解析的時間（實測一次約 0.1 ms）；快取與重畫屬 A2，由 A2 帶 `**Budget:**`。
