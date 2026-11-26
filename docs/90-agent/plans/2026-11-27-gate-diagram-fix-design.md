---
status: design-intent
task: task-20261126T160536
mockup: .fankeel/build/2026-11-27-gate-diagram-fix/mockup.html
upstream: `docs/90-agent/judgements/2026-11-26-gate-diagram-explain-rejudge.md`（pick C：每關由程式自動配一張圖）
---

# gate 關卡圖：從紀錄自動生成，放在 gate 頁報告上方（design）

使用者是站台唯一的 guest（docs/02-architecture/users.md:50）。關卡停下來時，gate 頁報告上方的白板由程式從任務紀錄畫一張圖：plan 關卡畫拆解樹，verify／design／ask 關卡畫選項去向流程圖，build／audit 關卡畫變更分區。

判決選的是「每關一張、由程式配圖」（pick C）。design 關卡 B 使用者在四張草圖裡選了 D「維持現狀」：gate 頁的導覽、分頁、報告與右欄選項都不動，只換掉報告上方那塊白板的內容。mockup 畫的就是這個樣子。

真實任務 task-20261126T085711 實測找到四個擋路的問題，§1–§3 修它們，§4 接上自動生成。

## 1. plan index 不再被同名的新任務覆蓋

- planner 寫 index 前，若 `<stem>-index.md` 已存在，而且它的 frontmatter `task:` 不是本任務，或沒有 `task:` 欄，就改用最小的空號 `<stem>-2`、`<stem>-3`……（從 2 起，第一個不存在的檔）；規則寫進 skills/fankeel-plan/SKILL.md 與 agents/fankeel-planner.md。
- `ledger.js lint` 讀到 index frontmatter 的 `task:` 和目前 session 的任務不同時，印一行 `lint: index <path> belongs to <task>, use <下一個空號>` 並 exit 1。

## 2. 組名、依賴與順序讓程式讀得到

- `lib/planindex.js` 的 `parseIndex` 每組多回傳 `name`（Groups 表 `group` 欄的整格，例：`E1 Web Push 程式庫`）與 `dependsOn: string[]`（`depends on` 欄，`none` 為空陣列，否則以逗號分隔的組代號）。
- `parseIndex` 另回傳 `buildOrder: string[][]`，從 `build order:` 行讀出依序的批次（`A, C, D at once; then B ...; I last` → `[[A,C,D],[B,…],[I]]`）。
- `dependsOn` 指到 Groups 表裡沒有的組時，`ledger.js lint` 在 `fankeel ledger — lint: <n> findings` 底下列一條 `group <X> depends on unknown <Y>` 並 exit 1。

## 3. 上層的組會折行，箭頭不相撞

- `lib/chartroom/geometry/layout.js`：TB view 裡同一層超過 4 個節點，就依序折成每排 4 個的子排；子排屬於同一層，下一層排在最後一個子排之下。沒有連線的節點照每排 4 個排（取代 `LOOSE_ROWS`=6）。LR view 不變。
- `lib/chartroom/geometry/route.js` 的 `ports()`：TB view 裡目標在來源下方的線，一律從來源底部出、從目標頂部進；同一個來源有 n 條這種線時，出口沿底邊等距分成 n 點。其他線（同一子排、往上回頭）維持現在的左右接法。
- 固定測資 `tests/fixtures/plan-11-groups.board`（task-20261126T085711 的 11 組與 E2、G 等 E1）用 `renderBoard` 畫出來寬度不超過 760px（目前 1266px），而且 `checkBoard` 0 個問題。

## 4. 自動生成三種關卡圖

- 新檔 `lib/gateboard.js` 的 `write(taskDir, stage, report)`：產生 `gate.board` 放在任務的 build 目錄。`hooks/gate-write.js` 在本 session 當前 stage 的 handoff 檔每次寫入時呼叫它，所以報告改寫時圖也跟著重畫。
- `station-ui/src/components/GatePage.tsx:552` 選板子時先找名為 `gate` 的，沒有才照舊用第一個；其他 `.board`（例如 design 畫的架構圖）不受影響。
- plan 關卡：總覽 view 一組一節點，標籤是 `name`、task 數（組 plan 檔裡 `## Task N:` 標題的數量，用 lib/plantasks.js 現有的讀法）與順序標記：沒有 `dependsOn` 且排在 `buildOrder` 第一批的寫「先做」，有 `dependsOn` 的寫「等 X」，排在 `buildOrder` 最後一批的寫「最後」。組裡有 `**Dispatch:** user` 的 task 時，節點帶橘點，圖例寫「含你親手做的 task」。組之間照 `dependsOn` 連線。每組一個子 view 放它的 task；那組等的別組，用灰框節點放進來，並以虛線連到那組的第一個 task（chartroom 的節點沒有虛線欄，只有連線有）。
- verify／design／ask 關卡：流程 view，由上往下：上一站（session 的 route 裡這一站的前一站）→ 這一站（粗框）→ 菱形（短句）→ 每個選項一條線。選項標籤 `Go to X`、`Back to X` 的線連到節點 X，`Stay in X` 連回這一站，暫停連到「暫停」節點；標籤含 `(Recommended)` 的線用粗線。
- 流程 view 由 Mermaid 加 vendored pele 出圖：`lib/board.js` 把它轉成 Mermaid 文字，在 Node 用 vm 載入 assets/station/vendor/pele.js 出 SVG。pele 在 Node 載入失敗時，退回 `renderBoard` 畫同一份 board。
- 菱形的短句：gate json 的 question 帶 `short` 就用它，`lib/handoff.js` 的 `readGate` 拒絕超過 20 字的 `short`。沒有 `short` 時，取題目最後一個「，」到結尾的「？」之間；題目沒有「，」就取 `|` 之後的文字。超過 20 字就截成 19 字加「…」（「…」算在 20 字內）。`short` 欄與這條退回規則寫進 lib/stages.js 的 `gateReportRule`（`ALWAYS` 已到字數上限）：session 自己寫 gate 時讀得到；stage agent 寫的 gate 沒帶 `short`，就靠上面的退回規則。
- build／audit 關卡：三個 frame。「程式」放 build 報告開頭、路徑不在 `docs/` 的檔案列；「文件與報告」放路徑在 `docs/` 的檔案列；「沒做或留給 land」放 `done:` 行沒做完的 task 與 `deferred:` 行。前兩區的每一列都是這一輪改過的，所以都畫粗橘框加「～」。每區最多 8 列，其餘合成一個節點，寫「另 N 條」。

## 5. 和 11-25 board-mermaid 設計的關係

- 本設計取代 docs/90-agent/plans/2026-11-25-board-mermaid-design.md 的「所有 view 都走 Mermaid＋pele」：只有流程 view 走 pele，拆解樹與變更分區走 renderBoard。那份設計的 frontmatter 改成 `status: superseded-by docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md`（lib/docs.js:386 的用字）。

## Not in this design

- 手機 /m 的關卡圖：使用者在關卡 A 選了只畫桌面，Q4 留到下一個任務。
- 雲形手繪變更圈：判決提到過，這次用粗橘框加「～」代替。
- plan 站結束時自動 commit index：commit 是它自己的一步，不在這次範圍。
