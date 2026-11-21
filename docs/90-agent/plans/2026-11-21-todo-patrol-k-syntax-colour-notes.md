# K syntax-colour — notes for the plan session

1. 偏離 mockup 原值一處：mockup opt-a 的記號欄把 `+` 塗 `--sd-ok`、`−` 塗 `--destructive`（`mockup-syntax.html:54-55`）。照 `index.css` 色票算，淺色頁上 `+` 在它的綠底只有 4.43:1、`−` 在紅底 3.57:1，低於 brief 要的 4.5:1（深色是 6.03 與 4.96，過）。K 的 Task 2 把記號字改成 `var(--foreground)`（淺 15.7／14.8:1），綠紅只留在底上。語法色、行底色、深色一般字 `oklch(0.93 0 0)`、行號欄 `--sd-muted-ink` 都照 mockup 原值。若使用者要記號保留綠紅字，得另調淺色的 `--sd-ok`／`--destructive` 深一階，那會動到 `index.css`（歸 F），不在 K 裡。
2. station-ui-17 的完成條件是「render 截圖在深色與淺色主題下程式碼都讀得清楚」。K 不重建 bundle，Task 2 關 TODO 時只驗了原始碼與 vitest 對比。F 的 render 格（`.fankeel/render.json` 的 files 格，F plan 裡看到 `html:not(.dark)`）看起來只拍淺色；要真的照完成條件驗，F 重拍時需要一張深色的檔案頁（最好是 diff 模式，能看到綠底與 `+`／`−`）。這是 F 的 owns，K 沒改；請 plan session 決定要不要加進 F。
3. `@lezer/highlight`（1.2.5）只是 `@codemirror/language` 帶進來的套件，沒列在 `station-ui/package.json`。K 只 import 它的 `tags`，照 brief「不加新依賴」沒改 `package.json`；npm 平鋪下解得到。若之後換成 pnpm 之類不平鋪的裝法，要把它列成直接依賴。
