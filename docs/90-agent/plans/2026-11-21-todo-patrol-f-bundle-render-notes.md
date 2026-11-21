# F bundle-render — 給 index 的備註

1. **index 的 F 列 owns 格還沒有 `tests/station-v2-render-json.test.js`。** 計畫的 Task 2 已經把它列在 `Modify:` 底下（brief 說 F 現在擁有它）。index 第 20 行那一格裡有一段 `undefined, tests/station-v2-render-json.test.js`，看起來是想加進 F 的 owns，結果寫錯地方。第 19、23 行也有同樣的錯。

2. **index 的 `assets/station-v2/` 這一格寫成 `assets/station-v2/app.css` 和 `assets/station-v2/app.js`。** lint 不接受把整個目錄放在 `Modify:` 底下，而且 FILE_CAP 是 3。Task 1 假設 C、D、E、I 都沒改延後 bundle 的入口（`station-ui/src/lazy/*`、`FileViewer.tsx`、`Review.tsx`），所以 editor.js、editor.css、review.js、review.css、index.html 重建後要和原本逐位元組相同；不同時 Task 1 會停下來回報。

3. **render-10 的完成條件寫的測試檔是 `tests/render-json-cells.test.js`，index 給的是 `tests/render-json-portable.test.js`。** Task 2 照 index 放在 portable，擋的條件和 TODO 寫的一樣。

4. **render-10 比較穩的修法不在 F 的 owns 裡。** Task 2 是把 `project=` 整個拿掉，交給 `Files.tsx:102` 去選最近更新的 session 的專案。在 28888 上，最近更新的 session 不一定是 fankeel。比較穩的做法是 `lib/shots.js` 的 `cells()` 支援一個由 `render.js` 填入 repo 根目錄的佔位符，但這兩個檔都不歸 F。Task 3 Step 7 會檢查 files 格實際開到哪個專案，開錯就另開一條 TODO。

5. **28888 在 land 之前可能還在送 fankeel-dist 的舊 bundle。** 原因是 `station.js serve --port` 會被忽略，而 station-ui-12 的「要做成」也寫明要先 plugin update。所以 Task 3 Step 4–5 會先比對 28888 送出的 app.css 大小；如果不一樣，station-ui-12 先不關，寫明等 land 後再重拍。這樣 G 組（依賴 F）讀到的 station-ui-12 可能還開著。

6. **寫這份計畫的時候，group I 的計畫還不存在。** 所以 Task 1 沒辦法先知道 I 會不會自己關 station-ui-19。Step 7 用 `todo.js list` 檢查：這條還是 `ready` 就由 F 關，已經關了就跳過。I 的計畫如果要自己關它，就得在 I 自己的 commit 前跑 `npm --prefix station-ui run build` 量 app.js，但 `assets/station-v2/` 只歸 F。所以比較順的做法是 I 不關、交給 F。

7. **原本寫在 owns 外的兩個條目檔（`station-ui-10.md`、`station-ui-12.md`）不再列在 Modify 底下。** Task 3 改成把結果寫進空 commit 的訊息，再用 `todo.js done --record` 寫進條目。
