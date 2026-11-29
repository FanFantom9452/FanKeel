# B ui-css — notes for the index

## Test files the B row does not own

B 列的 owns 只有四份 CSS 和 `Projects.tsx`，沒有任何測試檔，但每個任務都要自己的測試迴圈。plan 裡寫了下面三個 `Test:`，請在索引 B 列的 owns 補上（別組都沒有列它們，不會撞）：

- `station-ui/src/components/Mobile.test.tsx` — Task 1（既有的檔，`block()` helper 在 :572-580）
- `station-ui/src/components/PageTaps.test.ts` — Task 2，新檔。Sessions.css 的斷言不放進 `Sessions.test.tsx`，因為那個檔是 C 的
- `station-ui/src/components/Docs.test.tsx` — Task 3（既有的檔）

`ledger.js --plan <index> lint` 沒有把它們報成問題（沒有任何一列 owns 它們）。

## The render check needs the bundle rebuilt

station-ui-8 與 station-ui-9 的完成條件是 `render --a11y` 沒有小於 44px 的點擊目標。render 看的是提交進 repo 的 `assets/station-v2/app.css`，任何一組都沒有 owns 它，B 也不跑 `npm run build`。plan 的 Coverage 把 render 那一行記成 struck。建議：A–D 的 station-ui 改動都落地後 build 一次，verify 再對 `projects`、`sessions`（`.fankeel/render.json` 裡有這兩頁）跑 `render.js <url> --a11y`；m-ask-sheet 那一頁由 C 的 Mobile 重判處理。共用介面「手機頁 CSS 改動已落地」只保證 Mobile.css 已 commit，不保證 bundle 已重建。C 拍照前要先 build，否則看到的是舊的 CSS。

## Not touched

`Projects.tsx` 在 B 的 owns 裡，但不用改：`.pj-period button` 已選得到區間按鈕。Sessions.tsx 與 TodoPanel.tsx（C 的檔）裡的 Tailwind `h-8`／`gap-1`，改用 Projects.css／Sessions.css 裡不在 layer 裡的 `[data-slot="button"]`、`.ss-foot nav > div` 規則蓋過去，所以 B 和 C 不會改到同一個檔。
