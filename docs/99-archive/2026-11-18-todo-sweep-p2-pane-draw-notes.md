# P2 pane-draw — notes for the plan session

Plan: [2026-11-18-todo-sweep-p2-pane-draw.md](2026-11-18-todo-sweep-p2-pane-draw.md). Planned at 20fa06391.

## Where P2 departs from the index text

1. **「不明」**：Desktop 底部的遠端晶片在 `remote === null` 時畫虛線圈，`<title>` 寫 `遠端 ?`，用既有的 `band.remote` 加符號，沒有新字詞。P1 若加了「不明」的字詞，可以換掉 `?`，換的是 `footSvg` 裡的一行。

## What P2 assumes about P1's rows

2. 代理頁的列：仍有 `○`／`●` 狀態段，後面依序是標題段、以 ` · ` 開頭的 meta 段（meta 尾端若帶 ` · $x.xx`，P2 會去掉，因為花費改畫在右欄）。「還有 N 個」那一列的 `agent` 是空的（索引有寫）。
3. 總覽的可點塊：`jump` 至少放在該塊的一列上；P2 讀的是 `body.find((r) => r.jump)`。塊裡若還有摺疊標題列，P2 不畫它（只留在 alt），因為整塊按下去是跳頁。
4. 終端機畫 `remote === null` 的文字是 P1 的 `remoteSegs`；P2 的測試只要求它不是 `遠端 ✓`／`遠端 ✗`。
