> fankeel map — 4072 markdown files, 51 planned, not built, 1063 retired, 1419 undeclared（HEAD 6046601d6，worktree fk/728e91cb）

> fankeel survey — 4905 files, matching: inject, always, stationrules, capheader
> source: git
> skipped: 3 over the size cap, 1739 with no pattern for their extension
> declarations: lib/render.js:894 `ALWAYS_CAP = 880`; lib/stages.js:123 `ALWAYS = [`（其餘是 bench、tests 與無關的同名函式）

- .fankeel/build/task-20261129T020731/ — 逐條判定頁 inject-breakdown.html 已不存在：上一輪 land 時整個 scratch/ 被清掉，所以「哪些列判為模糊」要重建。
- docs/90-agent/judgements/2026-11-29-inject-verdicts.md:130 — 判官把 always.3（中文直接寫）與主控 C10 從模糊改判為必要；plan、verify、audit、land 的「進站讀 skill」句必須留（lib/stage-registry.js:94 沒有它會 throw）。
- docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md:147 — 只在每輪規則、skill 裡沒有的句子不能直接刪：always.2「Say what you actually did」、build 的「A new document is the last resort」、verify 一句、audit 一句。
- docs/90-agent/reference/enforcement.md:9 — 對照表有 53 列寫 `none — prose only`（只靠文字、沒有程式擋）。這是模糊候選的母體，但「只靠文字」不等於「模糊」。
- docs/99-archive/2026-11-29-todo-patrol-design.md:61 — 第一批明寫模糊原則不砍，等 eval。
- lib/render.js:911 — `blockParts` 量出三段都在上限內（bytes，表頭/ALWAYS/本站）：survey 333/818/1700、land 331/800/1685、其餘更低。這次縮減不是被上限逼的。
- lib/render.js:893 — 表頭（每輪注入的前三行）只有任務名、路線與一句 `class:` 說明；可縮的文字只有那句說明。
- docs/90-agent/reports/eval-zero-cases.md:12 — eval 指令：`node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary <檔>`，每次約 4.3 美元；`compare` 要印 `same-or-better`。
- 9cd20bfa2 之後只有 74e1edf60（表頭名稱上限）動過 lib/stages.js 或 lib/render.js，但仍照指示在縮減前重跑一次。

- modules: hooks/brief.js — not checked
- modules: hooks/gate-write.js — not touched — 檢查 gate 格式，不讀規則文字
- modules: hooks/gate.js — not touched — 同上
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not touched — 只組裝 render 的輸出
- modules: hooks/resume.js — not checked
- modules: hooks/agent-end.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/carry.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/flows.js — not checked
- modules: lib/profile.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/stage-registry.js — not touched — 只要求進站讀 skill 句存在，這句會留
- modules: lib/stagegate.js — not checked
- modules: lib/station.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/flows.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/await.js — not checked
- modules: scripts/input-check.js — not touched — 只讀量測結果
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-fixer.md — not checked
- modules: agents/fankeel-judge.md — not checked
- modules: agents/fankeel-mover.md — not checked
- modules: agents/fankeel-mutator.md — not checked
- modules: agents/fankeel-reader.md — not checked
- modules: agents/fankeel-reviewer.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked

planned, not built: 沒有一頁談每輪注入
not found: `stationRules`、`capHeader`（只是我猜的名稱，程式裡叫 `STAGE_CAP`、`HEADER_CAP`）
unknown: 模糊列的清單（原頁已刪，design 要從 enforcement.md 的 53 列重判）；表頭那句 `class:` 說明算不算模糊
skipped: 1739 個沒有宣告樣式的檔（多是 md、json、html），注入文字都在 lib/stages.js 與 lib/render.js，不影響；3 個超過大小上限的檔沒開
users: none — 改的是 agent 讀的規則，沒有畫面
scale: none — no screen
considerations: stops=none; away=n; neighbours=docs/90-agent/reference/enforcement.md
branch: fk/728e91cb
class: bounded — 改的是現有注入流程的文字，不新增介面；結果是「每輪注入少掉沒有判準的句子，eval 不變差」
route: unchanged

reads:
docs/90-agent/reference/enforcement.md — 每條注入規則由誰擋，53 列 prose only 是重判母體
lib/stages.js — ALWAYS（:123）與各站 rules 原文
docs/90-agent/judgements/2026-11-29-inject-verdicts.md — 已改判的列，模糊類可信
docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md — :147 不能直接刪的句子
docs/90-agent/judgements/2026-11-29-inject-regression-eval.md — eval 前後怎麼比
tests/inject-caps.test.js — 三段上限
tests/pipeline-doc.test.js — 每站錨點句是規則子字串，砍到會紅
tests/enforcement.test.js — 規則與對照表要對齊

```json gate
{
  "plain": {
    "done": "我讀了上一輪的三份判決、注入規則原文和對照表，也量了現在每站三段的大小。",
    "result": "模糊判定的逐條頁已經被刪，所以 design 要從對照表的 53 列只靠文字的規則重判哪些算模糊。",
    "decide": "你要決定是否照 bounded 進 design，在 design 重建模糊清單、決定刪改哪幾句。",
    "risk": "刪錯一句規則就沒了，因為 eval 沒有逐條檢查這些句子，所以只能靠前後兩次 eval 比對。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 第二批每輪注入縮減，照 bounded 進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：design 先從對照表 53 列重判模糊清單，再定刪改哪幾句、前後各跑一次 eval（每次約 4.3 美元）。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，先派 reader 把 53 列逐條判成模糊或必要，清單做好再進 design。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後回來從 design 接著做。"
        }
      ]
    }
  ],
  "next": "回來後進 design：從 enforcement.md 的 53 列只靠文字的規則重判模糊清單。"
}
```
