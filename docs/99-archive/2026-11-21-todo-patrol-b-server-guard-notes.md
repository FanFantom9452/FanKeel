# B server-guard — notes for the index

## B 的 owns 要多一個檔：`tests/serve-fingerprint.test.js`

station-114 讓 `lib/station.js` 的 `PAGE` 從三個檔變六個，`modulesOf()` 的輸出跟著變長；指紋要涵蓋 editor.js、review.js、review.css，只能經 `modulesOf`（`lib/serve.js:68-70` 的 `diskFingerprint` 讀它）。`tests/serve-fingerprint.test.js:25-28` 把 `modulesOf('')` `deepEqual` 成三個名字，所以 Task 3 一落地它就紅。這個檔沒有別組 own，請把它加進索引 B 列的 owns；加了之後 Task 3 的 Files 把它從 `Read:` 改成 `Modify:`。

改法（兩行）：

- `tests/serve-fingerprint.test.js:14` → `const V2 = ['index.html', 'app.js', 'app.css', 'editor.js', 'review.js', 'review.css'];`
- `tests/serve-fingerprint.test.js:25` 的 test 名 → `'modulesOf names the six v2 files under assets/station/, whatever it is handed'`；:2-3 的檔頭註解「three built files」改成「six built files」。

`tests/station.test.js` 不用改：:302、:585、:621 只檢查原本三個名字還在，:610 比對 `EMITTED` 與實際寫出的檔，兩邊一起長。

計畫已改：Task 3 的 Files 把它列為 `Modify:`，步驟 7 帶這兩處改法，原本「owns 沒有就停下」那一步已刪。索引 B 列的 owns 要真的列上這個檔，lint 才不會報它。
