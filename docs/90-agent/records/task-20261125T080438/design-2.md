# design — 流程表入口綁 render.json 頁名＋Pane 顯示 survey

依據：判決 docs/90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md

## Situation

budget: Pane 每 250 ms 重畫一次，讀 survey 報告靠修改時間加大小快取，不重讀；survey 塊不得讓一次重畫超過 5 ms。
誰會打開：你（guest）。在 Claude Code 旁邊的 Pane，任務開著、survey 在跑或剛跑完，等你回答 survey 的 gate；或在 design 寫流程表、plan lint 擋下時看訊息。
情境：開一個任務（例如 TODO 全表盤點）後，你想在回答 survey gate 之前，不打開站台就知道它讀了什麼、判斷是什麼、接下來往哪一站。

Q1. 這個任務這輪要做什麼（哪幾條 TODO、結論一句）？
Q2. survey 讀了哪些檔、有沒有讀不到或沒讀的？
Q3. 接下來往哪一站（design、plan 或 build），分類是什麼？
Q4. 流程表的入口沒寫成已登記的頁名時，lint 怎麼告訴我是哪一條、該怎麼改？

volume: now 8 · year 8 · payload 0 B — survey 報告的 reads: 最多 8 行（lib/render.js:758）；Pane 只讀本機檔、不走網路（docs/02-architecture/users.md:122 Scale 表 Pane overview 一列）
confirmed: 對，就這樣——tasks 分頁的 survey 塊答 Q1–Q3，總覽 task 塊一行給結論與下一站，lint 訊息點名流程列答 Q4。
mockup: sketches 4 layout · phone 412 — 使用者：「先看四個方向；加畫手機版；只看排版」
direction: 四張都不採，照使用者自訂 — 畫完整的 Pane，放在 tasks 分頁；survey 挑出這輪要做的任務為主，讀了什麼檔其次 — 使用者：「都不對 請你先繪製完整的 PANE 然後 我是希望設計在 TASKS 這樣 因為我要知道當下 SURVEY 拿了那些任務要出來做 然後讀取甚麼檔案這些是其次」（sketch-A..D.html 皆不採）

## Use

- When survey 剛跑完、等你回答 survey gate，你（guest）wants to 在 Pane 的 tasks 分頁看 survey 挑出這輪要做哪幾條 TODO、每條為什麼挑，so that 不打開站台就能決定進哪一站。
- When survey 還在跑，你 wants to 在同一塊看到它還沒結束，so that 不會把上一輪的清單當成這一輪。
- When plan lint 擋下流程表入口，你 wants to 從那一行看出是哪條 F、該改成哪個頁名，so that 一次改對（終端文字，不畫）。

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | 你 | 回答 survey gate 前看這輪要做哪些任務 | 切到 tasks 分頁 → 看 survey 塊 | `new:pane-todo` | Pane TODO 分頁（取代 notes 分頁） | survey 挑出的本輪任務清單 | 每條 do now 列出 id、標題、挑它的理由；其下一行結論、class、下一站；讀檔清單預設折起，按 `data-action="fold-survey"` 展開看到 8 行與 讀不到／不確定／略過 計數 |
| F2 | 你 | survey 還在跑時確認不是舊清單 | 切到 tasks 分頁 | `new:pane-todo` | 同上 | survey 塊佔位 | survey 塊只顯示「survey 讀取中…」，不顯示上一輪清單 |

總覽分頁這次不加行：使用者說設計放在 tasks。

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| 本輪任務（do now） | todo-12 盤點已做完未關 — 12 條 done 未關 | 標題 60 字、理由 80 字 | 0：「這輪沒挑 TODO」；1；12 條：列 8 條加「還有 4 條」 |
| 其他分組計數 | 要你決定 2 · 等 5 · 保留 37 | 三位數 | 全 0 時不顯示 |
| 結論 | 47 條 TODO 裡 12 條已做完未關、3 條互相重複，先在 design 決定合併規則 | 120 字，折兩行 | — |
| class · 下一站 | bounded → design | architectural → design | — |
| reads | 8 行，檔名 — 原因 | 8（上限，lib/render.js:758） | 0：讀檔那行不顯示 |
| 讀不到／不確定／略過 | 1 · 2 · 0 | 2 位數 | 全 0：只寫「都讀到了」 |

mockup: .fankeel/build/2026-11-25-pane-survey/mockup.html
quality: polish — .fankeel/build/task-20261125T080438/mockup-review.md（answer Q1 survey-picks · Q2 survey-reads · Q3 survey-verdict · missing Q4 終端文字，照預期）


direction: Pane 的 notes 分頁改成專門的 TODO 分頁；survey 挑的本輪任務在最上面，每條點進去顯示那條 TODO 全文，看完返回清單；notes 移到 tasks 分頁最下方 — 使用者：「PANE 改成 我們把 NOTES 畫面改掉 改成 TODO LIST 如何 專門的?」＋ tune r-0093「每個東西 點進去 可以顯示 完整的這個任務 可以嗎? 然後看完返回這樣的概念」

mockup: .fankeel/build/2026-11-25-pane-survey/mockup.html
quality: polish — .fankeel/build/task-20261125T080438/mockup-review.md（answer Q1 survey-picks · Q2 survey-reads · Q3 survey-verdict · missing Q4 終端文字，照預期）

## Approach

Pane 的 notes 分頁換成 TODO 分頁：最上面是 survey 挑出的本輪任務（id、標題、理由），按一條換成那條 TODO 的全文，「‹ 回到 TODO 清單」或 Esc 回原處；其下是其他分組計數、一行結論 · class → 下一站，讀檔清單折起；notes 搬到 tasks 分頁最下方。另外 plan lint 要求流程表 `entry screen` 以反引號的 render.json 頁名或 `new:<name>` 開頭。

| file | change | dispatch |
|---|---|---|
| hooks/pane-gate.ts | 讀最新 survey-<n>.md（do now、TODO 列、結論、class、route、reads、計數）與按下那條的 docs/90-agent/todo/<id>.md；修改時間＋大小快取 | implementer, sonnet |
| hooks/pane-status.ts | TABS 的 'notes' 換 'todo'；`todoBlock`（清單、分組、結論、讀檔折疊、全文檢視）；notes 搬進 tasks 分頁（:938-940、:949、:973、:1005） | implementer, sonnet |
| hooks/pane-svg.ts | 'todo' 分頁的圖示與字、survey 折疊列的字（:277、:285、:447-470 的 notes 卡改指 tasks） | 同上 |
| hooks/pane.ts | 新按法 open-todo、back-todo、open-group、Esc 返回 | 同上 |
| tests/pane-survey.test.js | 新測試，照 tests/pane-picks.test.js | 同上 |
| lib/plantasks.js | flowRows 留下 entry 欄；lint 檢查入口是 render.json 頁名或 `new:<name>`，`new:` 要有 task modify `.fankeel/render.json`；沒有 render.json 不查 | implementer, sonnet |
| tests/plantasks-flow-budget.test.js | 入口三條測試（已登記、new:、自由文字被擋） | 同上 |

Pane 與 plan lint 兩組不共用檔案，plan 拆兩組。總覽分頁不加行。

proves it done: tests/pane-survey.test.js 拿一份 do now 三條的 survey-2.md，TODO 分頁畫出三條標題與 `bounded → design`，按第一條後畫出那條 TODO 的標題與完成條件、再按返回回到清單，沒有報告時只畫「survey 讀取中…」——現在沒有 TODO 分頁，所以失敗；tests/plantasks-flow-budget.test.js 拿入口寫「站台 gate 頁」的流程表，lint 點名 F1——現在 flowRows 丟掉 entry 欄，所以不擋。
against the map: .fankeel/map.md:74 lib/plantasks.js（plan lint）；hooks/pane-* 不在地圖上，沒有衝突。
unverified: Pane 不是網頁，`new:pane-todo` 要在 render.json 登記成什麼樣的頁、render reviewer 能不能拍到它，還沒查。
spec: .fankeel/build/task-20261125T080438/design-2.md

```json gate
{
  "plain": {
    "done": "我照你說的把 notes 分頁換成 TODO 分頁重畫了 Pane，每條任務按下去看全文、再按返回回清單。",
    "result": "review 判 polish，Q1 到 Q3 都在稿上找得到；notes 搬到任務分頁最下面。",
    "decide": "照這張稿進 plan，還是留在 design 再改。",
    "risk": "Pane 不是網頁，入口 new:pane-todo 怎麼登記到 render.json、能不能被截圖，還沒查。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : Pane 的 TODO 分頁，照這張稿進 plan 嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "照 mockup.html：notes 換成 TODO 分頁，按一條看全文再返回；plan lint 查入口頁名。依判決 2026-11-25-flow-entry-route-pane-survey"},
        {"label": "Stay in Design", "description": "沒有待決的事；要改哪一塊，在稿上用修改項點那一塊留話，或直接在這裡說。"},
        {"label": "暫停", "description": "任務停在 design，next 設成「照 mockup.html 進 plan」；稿和做法留在 design-2.md。"}
      ]
    }
  ],
  "next": "照 mockup.html 進 plan，拆成 Pane TODO 分頁與 plan lint 入口兩組。"
}
```
