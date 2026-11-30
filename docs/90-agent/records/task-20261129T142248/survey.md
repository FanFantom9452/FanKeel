> fankeel map — 4138 markdown files, 74 planned, not built, 1063 retired, 1458 undeclared（HEAD 0cd6c629a）

> fankeel survey — 4917 files, matching: inject, task-card, stage-agents, redesign
> source: git
> skipped: 3 over the size cap, 1744 with no pattern for their extension

結論先講：五個主題裡，基礎程式大多已經進 main，但「有人實際用過、量過、看過」的證據多半缺。可以在你做完 8 個決定後交棒做完的有 15 項。剩下 13 項要你親手驗，例如看實機畫面、重開 station 重拍、在桌面版量格高，所以不能交棒。

分類用三個詞：「做完」是有程式也有驗收證據；「做一半」是程式在、驗收沒有或只做了一部分；「只有定義」是只有 TODO 或判決、沒有實作。

## 分段注入（把 skill 和每輪規則拆成段落，用到才讀）

- skills/fankeel-design/SKILL.md — 做一半。ba1f1fc92 把畫圖步驟搬到 mockup.md（SKILL.md 現在 12,657 bytes），但對話紀錄量測寫著 `result: split leaks`（docs/90-agent/reports/design-split-transcripts.md:24）：有畫面的任務 task-20261129T022603 根本沒讀 mockup.md。沒畫面的任務紀錄已經被清掉，所以完全沒量到。卡在你的決定：漏讀要怎麼補，另外要不要付約 4.35 美元跑 eval。
- 每輪注入縮減 — 做完。判決 docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md:65 選「先縮減」，縮減前後都跑了 eval（docs/90-agent/reports/eval-before-cut.json、eval-after-cut.json）。
- inject-10 每輪依段落給 — 只有定義。量測顯示能省 10.5%，剛好過一成門檻（docs/90-agent/reports/inject-segment-measure.md）。卡在你的決定：做或不做。
- inject-9 其他站（plan、verify、build、land）拆分 — 只有定義，在等 design 拆分的結論。卡在你的決定：design 拆分算不算過。
- inject-11 survey 讀文件那句改成模板格子 — 只有定義。卡在你的決定：現在就做。

## 完整工作流（survey 一路走到 land）

- docs/90-agent/records/ — 做一半。11-10 以後有 84 個任務，只有 15 個留下 land.md；11-23 以後停在 verify 的有 15 個，例如 task-20261127T143827、task-20261129T081904。卡在你的決定：這些算放棄，還是只是沒補紀錄。
- docs/90-agent/todo/stage-agents-*.md — 站 agent 那 19 條大多標 done，但只留一個 sha，沒有實跑紀錄。只有 stage-agents-10 引了任務編號。
- 判決 docs/90-agent/judgements/2026-11-24-workflow-users-first.md:144 起的各步：users.md 的 Scale、direction.md、entryProblem 已做完。plan lint 做一半（lib/plantasks.js:54-59 只有註解）。逐畫面載入預算和注入降到約 1,900 字都只有定義。

## 任務卡（任務收工時留下的那張 card.md）

- lib/taskcard.js — 做完。42e284339 建了卡片，tests/task-card-schema.test.js 會逐列比對。近三張卡（例如 docs/90-agent/records/task-20261129T022603/card.md）內容都是實料。
- 做一半：卡片在 land.md 寫好之前就產生了，task-20261129T081904 那張卡的 land 列還寫著「還沒寫」。
- 只有定義：「設計重來幾次」這一欄沒放上卡。2026-11-25 判決選了它，但 lib/taskcard.js 裡沒有。
- station 的 PM 頁 — station-122、station-123、station-124 和 station-ui-29 到 station-ui-32 都只有定義，狀態是 ready，不需要你決定就能做。station-ui-33 疑似已經做完但沒關：1065eb90b 加了計數，也有 station-ui/src/v3/pm/shell-counts.test.tsx。

## stage 與 gate（各站規則和站末的問題卡）

- 從 10-29 到現在，lib/stages.js 和 hooks/gate.js 共有 124 個 commit。gate-19、gate-20、gate-21 做完而且有實跑證據；gate-22 到 gate-29 只留 sha。
- survey-8、entry-4、suite-11 的程式已經進 main，還要你親手點一次才算驗收。
- land-24、hooks-4 只有定義，卡在你的決定。suite-12 是 ready，可以直接做。

## redesign 設計（設計提煉與畫面改版）

- skills/fankeel-design/scenes/ — 做一半。design-22 到 design-24、design-26 到 design-29、design-31、design-34 到 design-36 的檔案都在，但沒有任何真實 design 任務填過 `scenes:`，design-32 的試跑也沒做。卡在你的決定：要不要用一個樣本任務試跑。
- docs/90-agent/todo/design-21.md — 做一半。四項產出裡，分類決定和場景定義有了；HTML 總表只有來源去向表那一頁；場景卡的行數上限沒有人查過。
- docs/90-agent/todo/pane-37.md — 只有定義。新舊 Pane 並排的圖從來沒畫過，只有你看了圖才能定方向。
- pane-38 是 ready，可以直接做。pane-33 卡在你的決定。pane-34、pane-35、pane-40、station-ui-12、station-ui-24、station-ui-27 都要實機或重開 station 才能驗。design-30、design-33、design-37 要你看過才能判斷。

## 交棒判斷

- 你決定後就能交棒的（15 項）：design 拆分的漏讀修法和 eval（inject-8）、inject-9、inject-10、inject-11、卡片的 land 時機、卡片的設計重來欄、station-122 到 station-124、station-ui-29 到 station-ui-32、關掉 station-ui-33、pane-38、suite-12、land-24、hooks-4、design-32 試跑、pane-33、停在 verify 的任務怎麼收。
- 不能交棒的（要你親手驗）：pane-37、pane-40、pane-34、pane-35、survey-8、entry-4、suite-11、station-ui-12、station-ui-24、station-ui-27、design-30、design-33、design-37。

- modules: lib/stages.js — not touched — survey 只盤點，不改程式
- modules: hooks/brief.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/flows.js — not checked
- modules: lib/profile.js — not checked
- modules: lib/render.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/station.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/flows.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/task.js — not checked
- modules: agents/fankeel-mockup.md — not checked
- modules: skills/fankeel-design/mockup.md — not checked
- modules: lib/station-v3-card.js — not checked
- modules: scripts/record.js — not checked

planned, not built: 74 頁（map 的 planned 清單），這次沒有逐頁讀
not found: none
unknown: .fankeel/sessions/*.json 沒讀，所以 69 個沒 land.md 的任務是放棄還是紀錄在別處，還不確定；gate-22 到 gate-29 的測試沒重跑；station 卡片的實際樣子沒開來看
skipped: 1744 個檔沒有可解析的宣告格式，3 個檔超過大小上限；這次是盤點 TODO 和紀錄，由 6 個 reader 讀過，沒有逐檔開
users: docs/02-architecture/users.md（這次沒重新核對）
scale: none — survey 沒有畫畫面
considerations: stops=architectural; away=y; neighbours=none
branch: fk/75b346b5
class: architectural — 後續要改的東西分散在 lib/stages.js、任務卡、station、Pane 和 design skill
route: unchanged

reads:
.fankeel/build/task-20261129T142248/context.md — 這次記下的事實
docs/90-agent/reports/design-split-transcripts.md — design 拆分漏讀的證據
docs/90-agent/reports/inject-segment-measure.md — inject-10 能省多少
docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md — 先縮減再分段的判決
docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md — 任務卡沒做完的 pick
docs/90-agent/todo/design-21.md — 設計提煉總整還缺什麼
docs/90-agent/todo/pane-37.md — Pane 改版要先畫新舊並排

```json gate
{
  "plain": {
    "done": "survey 派了 6 個 sonnet reader，盤點了五個主題的 TODO、判決、紀錄和 commit。",
    "result": "大多數基礎已經做了，但驗收證據多半缺；15 項只差你一個決定，13 項要你親手驗。",
    "decide": "你要決定要不要照這份盤點進 design，在 design 裡把 8 個決定談完再交棒 build。",
    "risk": "sessions 登記檔沒讀，所以停在 verify 的任務是放棄還是漏紀錄還不確定；舊 gate 的測試也沒重跑。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 盤點分段注入、完整工作流、任務卡、stage、redesign 設計的完成度，挑出可交棒的，要接受這份盤點進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受這份盤點：三類分法、15 項可交棒、13 項要你親手驗，類別維持 architectural。design 會跟你談完 8 個決定，再交棒 build 自己做完。"
        },
        {
          "label": "Stay in Survey",
          "description": "某一項的分類你不同意，例如你認為某項已經做完或其實沒做；你說哪一項，survey 就改分類，再問你一次。"
        },
        {
          "label": "暫停",
          "description": "盤點留在這個檔案，任務停在 survey，下次從 design 的 8 個決定接著談。"
        }
      ]
    }
  ],
  "next": "回來時從 design 的 8 個決定接著談：design 拆分漏讀、eval、分段注入、卡片欄位等。"
}
```
