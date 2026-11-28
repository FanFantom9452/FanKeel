# G surfaces — notes for the plan-stage session

1. **station 表單沒教三段**：Task 2 讓 POST /todo 先過 `lint`，但 station-ui 的「記成 TODO」表單（station-ui/src 下，不屬任何組）還是一格自由文字的 body。使用者照舊打一段話送出，會拿到 `entry lint — 缺標題 ## 要做的` 的 400。要有一組在表單上給三段的範本或提示，否則這條路在使用上等於關掉。本組沒碰 UI。
2. **Pane 的標籤還叫「完成條件：」**：hooks/pane-lang.ts:106 `'survey.done': '完成條件：'` 是 `done` 前面的字，Task 3 之後它前面接的是 `run: …`／`user: …` 項目。改成「驗收：」要動 pane-lang.ts（不屬任何組），連帶 tests/pane-todo.test.js（F 組）與 tests/pane-todo-press.test.js 的 `完成條件：` 斷言。本組照舊用這個字。
3. **hooks/pane-status.ts:769** 照舊濾掉 body 裡「完成條件：」開頭的行；三段條目的 `## 驗收` 段已在 `parseTodoEntry` 拿掉，所以那裡不用改。
4. **hooks/pane.ts 沒改**：它只在 :914 呼叫 `parseTodoEntry`，回傳形狀不變，所以列在 owns 但本計畫沒有它的 Modify。
5. **沒有驗到的**：在 259f4d72d 上 lib/todolint.js 還不存在、B 組 `add({ accept })` 也還沒落地；Task 2 第 1 步與 Task 3 的 `sections` 對照會在新程式上才跑得到。規則句長度（109 對 111）與 render.test.js 的尺寸是在舊 tree 實跑量的。
