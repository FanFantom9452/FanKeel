# L bundle — notes for the plan session

舊 notes 的第 1 點（回顧頁根 data-block）與第 3 點（D 的 plan 不在）已解決：index 寫明 `Review.tsx` 根 `data-block="review"` 與六個 `rv-*`，D 的 `hrefOf('review', undefined, tab)` 是 `#/review/<tab>`。還開著的：

1. **`Modify:` 上限三個，build 卻寫五到七個檔。** Task 1 的 `Modify:` 列 `app.js`、`editor.js`、`review.js`（預算與 classic script 測試量的三支），`app.css`、`index.html`、`editor.css`、`review.css` 寫在 `app.js` 那一列的說明裡；`git add assets/station-v2` 一次收整個資料夾。`lib/plantasks.js:792-794` 不收資料夾，所以不能寫成一列 `assets/station-v2/`。
2. **`#/review/dashboard` 的 tab 鍵不在 index。** H 的 `TABS`（h-review.md:236-241）只有 overview、explore、spend、weekly、health；`rv-dashboard` 在 index 列了，但沒說它的 hash。L 先用 `#/review/dashboard`；鍵若不同，implementer 照 Task 2 第 4 步改那格的 url 與 `REVIEW_TABS`。建議 index 那一列補上六個子分頁的 tab 鍵。
3. **拿掉的舊格少了覆蓋。** `docs-flow`、`docs-flow-drill`、`docs-flow-drill-412`（`#/docs` 閱讀器裡的流程圖鑽取）與 `v2-answer`（送出→可復原 toast 的點擊流程）沒有新家：G 的 `mode=doc` 已算繪檢視（g-files-ui.md:752 `Rendered`）不帶閱讀器的 dialog、搜尋框、拖曳鑽取圖。`spend` 由 `review-spend`、`weekly*` 由 `review-weekly` 接手。要補回鑽取，G 得在 index 寫出已算繪檢視裡流程圖的選擇器，L 再加格。
4. **主題鈕與讀不到 station 的訊息搬家。** D 把主題切換移進偏好頁（d-shell.md:679 `PrefsNav`），E 版 `Now.tsx` 沒有 `now-card-blocked`；所以 `now-light` 從 `#/prefs` 按切換再經 `top-tabs` 回現在，`now-error` 等外框的 `[role="alert"]`（d-shell.md:730）。這兩個形狀不在 `## 共用介面` 的 Shell 列，建議補上 `theme`（PrefsNav）與 `[role="alert"]`。
5. **`m-*` 格的選擇器可能已失效。** J1 plan 沒畫 `now-overdue`、`attach`、`m-gate-sheet`、`answer`、`undo`、`button.m-row`、`.m-away-sum`；Task 2 的名字檢查會列出 data-block／data-action 那幾個，`button.m-row`、`.m-away-sum` 只會在重拍時逾時。這輪照原樣保留，由 implementer 對著 `Mobile.tsx` 改。
