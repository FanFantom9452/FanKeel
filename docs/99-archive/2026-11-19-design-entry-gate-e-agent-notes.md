# E agent — notes for the index

1. `## 共用介面` 缺一列：草圖粗細在 prompt 裡怎麼寫。只有第一行前綴 `direction sketch: <字母> <名字> — <繞著什麼組織>` 是固定的，沒有字樣告訴 agent 這張是 `layout` 還是 `detail`，也沒有固定說法表示「替已畫好的 <路徑> 加一個主要操作畫面」（§4 的加畫）。E 的 agent 文字目前以 `layout` 為預設，prompt 文字提到 `detail`／主要操作畫面時才多畫一框；一張既有草圖的路徑加上主要操作畫面的要求，就在那一頁補框。建議由 D 產出、E 使用，新增一列：`grain: <layout|detail>` 是 prompt 第二行；加畫的 prompt 另有一行 `add to: <既有草圖路徑>`。index 補上之後，E 的 `## Direction sketch` 那兩點改成直接引用這兩行（Task 1 步驟 4b 的第 5 點，測試字串不變）。

2. 「只跑一張 render shot」和 `維持現狀`／`照既有畫面` 那張要從現行頁面的 DOM 起手有衝突：取 DOM 本身就要跑一次 `render.js`。E 的文字把取 DOM 那次算在檢查之外（不是檢查用的那張 shot）。如果 D 的 direction.md 或 Figures 表的 token 數假設每張只跑一次 `render.js`，這一點要對齊。
