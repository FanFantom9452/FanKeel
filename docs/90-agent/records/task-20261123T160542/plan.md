# plan — 換手點清單與冷讀對照檢查

docs/90-agent/plans/2026-11-24-handoff-upstream-index.md — 8 tasks（4 組，commit 2632dd561）

1. A core：fixture、lib/upstream.js 與測試 — lib/upstream.js, tests/upstream.test.js, tests/fixtures/upstream/ask-4-draft.md
2. A core：scripts/upstream.js CLI — scripts/upstream.js, tests/upstream.test.js
3. B：todo.js new --from 跑 negations — scripts/todo.js, tests/todo-from.test.js
4. C：三站離開時的上游檢查 — scripts/task.js:1017-1067, tests/task-upstream.test.js
5. C：第一站 read first 列判決與原話 — lib/render.js, tests/task-upstream.test.js
6. D：ask 開 TODO 帶 --from 與冷讀、todo-writer — skills/fankeel-ask/SKILL.md, agents/fankeel-todo-writer.md
7. D：design 第 8 步加上游冷讀 — skills/fankeel-design/SKILL.md
8. D：verify 對判決與原話、adversary 讀上游 — skills/fankeel-verify/SKILL.md

build order: A 先；B、C、D 接著同時跑。

constraints: 7–11 lines per group plan, from map.js
lint: index clean；各組只剩別組的 promise
reviewer: 4 位，共 9 gaps，fixed（A 的 Coverage 舊文字與 §1 的 none 條件、B 的「四處」、C 的兩條 Files、D 的三處：冷讀沒傳原話、design 冷讀只認判決、ask 沒有開 TODO 的那一步）
neighbours: intends 各組都是 none（intends 每次呼叫會蓋掉上一次，最後登記的是 D 組）

plan 站做的判斷：
- `--upstream` 多收 `<file>:<from>-<to>`，原話才傳得進冷讀，而不必傳整份 TODO。
- §2 的範圍引用收窄成「從該行起頭」：草稿引 `108:127-144` 卻漏了 138 行。
- §1：只有 TODO、沒有判決也沒有原話時才印 `upstream: none`。

待你決定：D 組的 skill 文字會讓 fankeel-ask（9795/9800）、fankeel-design（20697/20700）、fankeel-verify（19315/19500）超過 `tests/skill-size.test.js` 的上限，各多 560–700 bytes 以上。

```json gate
{
  "plain": {
    "done": "我寫了 index，派四位 planner 各寫一組計畫，再派四位 reviewer 審，抓到的 9 處缺口都已改好並 commit。",
    "result": "共 8 個 task：A 組先做 upstream.js，B、C、D 三組接著同時做 todo.js、task.js 與 render.js、三份 skill。",
    "decide": "要不要照這份計畫開始 build，以及三份 skill 超過字數上限時要調高上限還是刪減別處。",
    "risk": "計畫裡的程式都還沒跑過；否定詞清單在判決 108 有 23 行命中，很多是說理不是規定，所以 todo.js --from 可能誤擋。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 換手點清單與冷讀對照檢查，照 8 個 task 開始 build？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准 index 與四組計畫，A 先、B C D 同時；之後每個 gate 自動選 Recommended，push 與合併留到收工清單。不刪任何檔。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准同一份計畫開始 build，但 verify、audit、land 的 gate 都照常停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "沒有懸而未決的選擇；只有你想改某組計畫或 build order 時才選。"
        },
        {
          "label": "暫停 Plan",
          "description": "停在 plan gate，next 記成「回來核准 handoff-upstream 計畫後進 build」。"
        }
      ]
    },
    {
      "header": "skill 上限",
      "question": "三份 skill 加了冷讀規則後會超過 tests/skill-size.test.js 的字數上限，怎麼處理？",
      "multiSelect": false,
      "options": [
        {
          "label": "調高三個上限 (Recommended)",
          "description": "D 組多擁有 tests/skill-size.test.js，把三個上限調到實測大小進位到百；這是該測試註解寫的做法。"
        },
        {
          "label": "刪減別處文字",
          "description": "上限不動，D 組在同一份 skill 裡刪掉等量的舊文字；每段刪什麼由 implementer 提出，review 時檢查。"
        }
      ]
    }
  ],
  "next": "回來核准 handoff-upstream 計畫後進 build。"
}
```
