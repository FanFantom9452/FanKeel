# gate 圖真實測試四問題 · design 報告

## Situation

角色：guest（docs/02-architecture/users.md:50）——站台唯一的使用者，也就是你。
情境：一個 session 停在 gate 等你決定；你從聊天連結或站台的 gate 頁（1440×900）打開，或在手機 `/m`（390 寬）點進那一關。你要在按下選項之前，用一張圖看懂這一關。圖由程式從任務紀錄自動生成，不是 agent 手畫。

每一關的圖要回答的問題，最常遇到、最急的排在前面：

Q1. plan 關卡：這件事拆成幾組、每組幾個 task、誰要等誰？（拆解樹，fankeel 自有排版）
Q2. verify／design／ask 關卡：我現在在哪一站，每個選項選了會走到哪？（流程圖，Mermaid＋pele）
Q3. build／audit 關卡：這一輪動了哪裡、哪些沒做或留給 land？（變更分區，fankeel 自有排版）
Q4. 手機 390 寬：同一張圖不用橫向捲動也看得出重點。

volume: now 26 · year 40 · payload 35 KB — now：task-20261126T085711 的 plan.md 有 26 個 task 列（最大的一份實測 plan）；year：估計一年內單一 plan 最多約 40 個 task，沒量過；payload：那份 plan 全展開由 renderBoard 畫出的 SVG 是 35,536 B（.fankeel/build/2026-11-26-gate-diagrams-real/out.json），只畫組的版本 10,999 B。
budget: 一關一張圖，SVG 不超過 40 KB，寬度不超過 760px，手機 390 寬縮放後字仍讀得出。

confirmed: 對，照這樣——Q1 拆解樹、Q2 流程圖、Q3 變更分區都由程式自動生成，手機 390 寬也要看得懂。
mockup: sketches 4 detail · phone no — 使用者：「先看四個方向；只畫桌面；多一個主要操作畫面」
direction: D 維持現狀 — 使用者：「D 維持現狀 (Recommended)」（sketch-D.html）

## Sketches

A 站序為主 — 繞著任務走過的站（survey→…→land）組織；進出：點上方站序條的任一站，下面換成那一站的關卡圖；第一眼最大：站序條加這一站的關卡圖
B 組卡片 — 繞著 plan 的組（物件）組織；進出：點一張組卡展開它的 task 與「等誰」；第一眼最大：3～4 欄折行的組卡格
C 選項去向 — 繞著要你按的選項（動作）組織；進出：滑過或點一個選項，旁邊畫出選了之後走到哪；第一眼最大：選項卡，每張帶一小張去向圖
D 維持現狀 — 照現在 gate 頁的版面：報告上方一塊關卡圖（程式自動生成、組會折行、菱形短句），下面照舊是報告與選項


## Use

- When 一個 session 停在 plan 關卡，guest wants to 看懂拆成幾組、誰等誰，so that 按 Go to Build 前知道開工順序對不對。
- When 一個 session 停在 verify／design／ask 關卡，guest wants to 看每個選項會走到哪，so that 不必讀完報告也知道按下去的後果。
- When 一個 session 停在 build／audit 關卡，guest wants to 看這一輪動了哪裡、哪些沒做，so that 決定要不要往下一站。

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | guest | 在 plan 關卡看拆解 | 打開 gate 頁 → 看白板總覽 → 點一組看它的 task | `work-gate` 站台 gate 頁 | gate 頁（不變） | 白板（報告上方） | 白板顯示 11 組、每排最多 4 組、等誰的箭頭由上往下；點一組（`data-action="open-group"`）後白板換成那一組的 task 與它等的別組 task |
| F2 | guest | 在 verify 關卡看選項去向 | 打開 gate 頁 → 看白板流程圖 | `work-gate` 站台 gate 頁 | gate 頁（不變） | 白板（報告上方） | 白板是由上往下的流程圖，菱形是 20 字內短句，每個選項一條線連到它的去處，Recommended 粗線 |
| F3 | guest | 在 build 關卡看變更範圍 | 打開 gate 頁 → 看白板分區 | `work-gate` 站台 gate 頁 | gate 頁（不變） | 白板（報告上方） | 白板分成「程式／文件／沒做或留給 land」三區，改過的項目粗橘框加「～」 |

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| 組（plan） | 11 組、26 task（task-20261126T085711） | 組名「E1 Web Push 程式庫」，task 名「F3 Slimmer memory-vs-plugin step, pairs judged」 | 0 組：不畫白板，只寫「這份 plan 沒有分組」；1 組：直接畫 task；20 組以上：每排 4 組照排 |
| 選項（verify） | 4 個，Recommended 1 個 | 標籤「Back to Build (Recommended)」，題目 60 字以上 | 3 個是下限；4 個是上限 |
| 變更（build） | 8 條檔案列、2 件你的手、1 件留給 land | 檔名「docs/90-agent/reports/2026-11-26-trovara-trial.md」 | 0 條：只畫「沒做／留給 land」；30 條以上：每區最多 8 條，其餘寫「另 N 條」 |

## Approach

一份做法：§1 index 撞名改用空號並由 lint 擋；§2 parseIndex 讀出組名、依賴與 build order；§3 TB view 每排 4 個折行、往下的線底進頂出；§4 新檔 lib/gateboard.js 在 gate 報告每次寫入時產生 `gate.board`，gate 頁優先畫它。照 D：gate 頁版面不動，只換報告上方白板的內容。

| file | change | dispatch |
|---|---|---|
| lib/planindex.js | parseIndex 加 name、dependsOn、buildOrder | implementer, opus |
| scripts/ledger.js | lint：index 的 task 不符、未知依賴 | implementer, opus |
| skills/fankeel-plan/SKILL.md、agents/fankeel-planner.md | index 空號規則 | implementer, opus |
| lib/chartroom/geometry/layout.js、route.js | 每排 4 個折行、TB 底進頂出 | implementer, opus |
| lib/gateboard.js（新）、hooks/gate-write.js | 三種關卡圖、寫入時觸發 | implementer, opus |
| lib/board.js | 流程 view 轉 Mermaid、Node 端 pele、失敗退回 | implementer, opus |
| lib/handoff.js、lib/stages.js | `short` 欄與 20 字檢查、題目說明 | implementer, opus |
| station-ui/src/components/GatePage.tsx | 先找名為 gate 的板子 | implementer, opus |
| lib/chartroom/README.md、2026-11-25-board-mermaid-design.md | 文件跟上、舊設計標 superseded | implementer, opus |

proves it done: `tests/fixtures/plan-11-groups.board` 目前畫出 1266px 寬、E1→E2 與 E1→G 箭頭相撞；改完後 ≤760px、`checkBoard` 0 問題；對 task-20261126T085711 的紀錄跑 gateboard，plan 圖 11 組名與兩條依賴全由紀錄讀出（不手寫），verify 菱形 ≤20 字；同名 index 第二次寫入時 lint exit 1。
against the map: lib/chartroom/README.md 是現行頁，要跟著改；2026-11-25-board-mermaid-design.md 是 design-intent，本設計取代它的 pele 全面化。
unverified: pele.js 在 Node 用 vm 載入、沒有 DOM 時能不能出 SVG——沒試過，所以留了 renderBoard 退回。
spec: docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md
mockup page: http://127.0.0.1:7843/.fankeel/build/2026-11-27-gate-diagram-fix/mockup.html
quality: ship — .fankeel/build/task-20261126T160536/mockup-review.md

read at design: lib/board.js
read at design: lib/planindex.js
read at design: station-ui/src/components/GatePage.tsx
read at design: lib/station.js
read at design: hooks/gate-write.js
read at design: docs/90-agent/plans/2026-11-25-board-mermaid-design.md

## Design review

1. gate 頁畫哪張板（listBoards 照名排序、GatePage 取第一張）→ fixed：檔名 `gate.board`，GatePage 先找它
2. 沒寫 gateboard 何時觸發 → fixed：hooks/gate-write.js 每次寫 handoff 檔時
3. pele 在 Node 還是瀏覽器、11-25 設計留下什麼 → fixed：Node vm 載入、失敗退回 renderBoard；§5 寫明取代關係
4. 「先做／等 X／最後」與橘點沒定義 → fixed：用 dependsOn、buildOrder、`**Dispatch:** user` 定義
5. task 數從哪來 → fixed：組 plan 的 `## Task N:`，用 lib/plantasks.js
6. 流程圖的來源欄位沒指名 → fixed：route 前一站、options 的 label 對應去處
7. short 退回規則的邊界、作者怎麼知道 → fixed：無「，」取 `|` 後、截 19 字加「…」；寫進 lib/stages.js 說明
8. build 「改過」的來源、分區規則、另 N 條 → fixed：build 報告檔案列分 docs/ 與否，done:/deferred: 進第三區，每區 8 列
9. 折行與分層的語意、LR view → fixed：子排屬同一層，LR 不變
10. 同排、往上回頭的線怎麼接 → fixed：維持左右接法
11. 760px 沒測資 → fixed：tests/fixtures/plan-11-groups.board
12. 舊 index 沒有 task: 欄、下一個空號怎麼算 → fixed：沒有 task: 也當別人的，從 -2 起取第一個不存在的
13. plan 結束 commit index 超出範圍 → fixed：移到 Not in this design
14. build order 讀了沒用 → fixed：用在「先做」「最後」
15. 標題選 D 卻引 pick C → fixed：開頭一段說明 C 是判決、D 是版面

- design-review: 15 items, 15 fixed
upstream: none

```json gate
{
  "plain": {
    "done": "我照你選的 D 畫了 mockup，寫了 spec，再請 reviewer 讀過，15 個問題都改進 spec 了。",
    "result": "做法是：index 撞名改用空號、程式讀得到組名與依賴、白板每排最多 4 組、菱形 20 字內短句，gate 頁版面不動，只換白板內容。",
    "decide": "你要決定是照這份做法進 plan，還是留在 design 再改。",
    "risk": "pele 在 Node 沒有瀏覽器時能不能出圖還沒試過，所以留了 renderBoard 當退路；手機版這次不做。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : gate 圖真實測試四問題，照 D 的 mockup 與這份做法進 plan 嗎？",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核准 D 的 mockup 與 spec 2026-11-27-gate-diagram-fix-design.md：index 用空號、依賴讀得到、每排 4 組、三種關卡圖自動生成。"
        },
        {
          "label": "Stay in Design",
          "description": "留在 design 改 spec 或 mockup。目前 reviewer 的 15 條都已改完，沒有還沒決定的事。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，next 設成「design 完成，回來決定是否進 plan」。"
        }
      ]
    }
  ],
  "next": "design 完成，spec 在 2026-11-27-gate-diagram-fix-design.md，回來決定是否進 plan"
}
```
