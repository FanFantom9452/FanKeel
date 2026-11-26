# B 折行與接線 — notes

1. **方向旗標怎麼到 route.js。** `lib/chartroom/geometry/scene.js` 不在任何組的 owns 裡，它在 44-48 行呼叫 `routeAll(boxes, edges, { frames, fallbacks, maxExpand })`，沒有傳 view 的方向。B 不改 scene.js，改成 layout.js 在 `arrangeView` 回傳的 boxes Map 上掛一個不可列舉的 `dir`（`'TB' | 'LR'`），`routeAll` 的 `tb` 預設值讀它。這只在 B 自己的兩個檔案裡，不是跨組介面。如果之後想改成明確傳參，就是 scene.js 的一行 `tb: doc.recs[viewId]?.dir === 'TB'`，得先替 scene.js 找個負責的組。

2. **給 C 組：寬度看的是標籤。** 只有標籤夠短，每排 4 個才能壓到 760px。B 的固定測資用的是 §4 的兩行標籤：第一行 `name`，第二行 `N 個 task・先做／等 X／最後`。在 scratch 原型上量得 viewBox 寬 723.12，最寬的一排是 A–D 四節點加三個 24 的間距。若改用 make.js 那種單行長句（例 `A 發版：2 個（含你的手 1）`），同一排約 880px，就超過 760。C 的 `lib/gateboard.js` 產生 plan 總覽標籤時，把順序標記放到第二行，寬度就不會超過。這是建議，不是共用介面。

3. **已在 scratch 驗證。** 兩個 task 的程式碼套在 lib 的副本上（F:/ymlab/fankeel/.fankeel/build/task-20261126T160536/scratch/b/proto）。計畫裡的 7 個測試全過。board-*、erd*、chartroom-* 共 174 個測試裡 171 過；沒過的 3 個是讀 docs/ 與 skills/ 的文件測試，原因是副本裡沒有那兩個目錄，和這次的改動無關。
