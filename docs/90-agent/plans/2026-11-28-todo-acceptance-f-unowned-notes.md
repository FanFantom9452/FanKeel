# F unowned — notes for the plan-stage session

1. **tests/station-todo-files.test.js 與 tests/pane-todo-press.test.js 已移到 G 組**：本計畫不再點名、不再實跑這兩支。原本的觀察留給 G：scripts/station.js:408 `addTodoFile` 經 `todoFiles.add` 寫的 decision 條目沒有 `accept:` 也沒有三段，C 組的 `no accept` 落地後 todo-check 前後比對多一條，POST /todo 回 400（該測試第 92-93 行斷言 201）。
2. **land:196 本組接手了**：`in its 完成條件.` 改成 `` in its `## 要做的`. ``，tests/stages-archive-deferred.test.js:42 同步改斷言，並加一條「不再含 `in its 完成條件`」。選 `## 要做的` 不選 `## 驗收`：ready 條目在 new 時會實跑每條 `run:`，`node <plugin>/scripts/archive.js …` 放進驗收會在 new 當下就把 plan 搬進 archive。land 位元組：259f4d72d 量 34886，本計畫全部替換後 34895，上限 34900 不動（第 196 行這處 +2，用 node 量過）。仍不屬本組、還提「完成條件」的：lib/stages.js 的規則句（tests/stages.test.js:1190）與 Pane `parseTodoEntry`（tests/pane-survey.test.js:228-252），index 已劃給 G。
3. **init 的 `## 為什麼還開著`**：skills/fankeel-init/SKILL.md:183-188 要 `no reason` 的遷移條目加一段 `## 為什麼還開著`，等於第四個標題。A 組的 `lint` 要放行三段以外的標題，否則 init 這段要改寫。照本計畫改完，init 還有 19 位元組的空間（14481／14500）。
4. **registry.md 留著「完成條件：」字樣**：C 組 tests/todo-reference-wording.test.js 的 registry 測試仍斷言 registry.md 含 `「完成條件：」`，所以 registry.md:873 的新句寫成「not a 「完成條件：」 line, which `todo.js new` refuses」。C 組拿掉那條斷言以後，這半句可以刪。
5. **沒有驗到的**：在 259f4d72d 上 lib/todolint.js 還不存在，B、C 的改動也還沒落地。哪些測試會因 `no accept` 變紅，是讀程式碼判斷的（`folderProblems` 只在資料夾模式跑，warnings 不算進 `problems`）。Task 3 第 2 步與第 7 步會在新程式上實際跑過。land:196 的新字與 stages-archive-deferred 的新斷言沒有實跑過（只量了位元組）。
6. **index lint**：group lint 與 index lint（--session f04f976c-247d-43c8-8f1e-734688d69c3c）都是 clean。
