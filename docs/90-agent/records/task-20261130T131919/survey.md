> fankeel map — 4326 markdown files, 94 planned, not built, 1063 retired, 1608 undeclared（HEAD 45a1060c0）

> fankeel survey — 4956 files, matching: upgrade, onboard, rewrite
> source: git
> skipped: 3 over the size cap, 1744 with no pattern for their extension

- scripts/task.js:579 — `onboardLine()` 呼叫 `lib/onboard.js` 的 `cheap()`；通過、`init.skip` 或出錯時回 null，否則印 `onboard: <root> — <缺什麼>; Skill fankeel-init ...`。
- scripts/task.js:868 — `start` 在 profile 區塊之後推入這行；`upgrade:` 行照這個位置和樣式加就行。
- skills/fankeel/SKILL.md:430 — 規則是看到 `onboard:` 就先跑 fankeel-init 再 survey。
- skills/fankeel/SKILL.md:498 — `fankeel-upgrade` 設了 `disable-model-invocation`，這條規則禁止任何 skill 導向它。所以 `upgrade:` 行不能叫模型去跑那個 skill，只能叫它跑 `scripts/upgrade.js`。
- scripts/upgrade.js:81 — `steps()` 只偵測兩件事：`## Waiting` 段，以及 todo 資料夾空著但 TODO.md 有條目。這兩項都只讀檔，跑得快。
- scripts/todo-check.js:315 — 舊條目的三種缺口在這裡判：`no gap`、`no bar title`、`no accept`。`steps()` 可以重用 `gapOf`／`barTitle`／`e.accept`，不必跑整個 `check()`。
- scripts/todo.js:509 — `rewrite` 一次改一條，只換 body 並重鎖 `accept:`；標題和描述原樣保留，所以批次只能在外面迴圈呼叫。
- scripts/todo.js:13 — `amend` 沒有 `--title`／`--description`。沒有任何指令能改舊條目的標題或描述，`no gap`／`no bar title` 目前只能手改。
- tests/task-onboard.test.js:52、tests/upgrade.test.js:60 — 測試涵蓋 onboard 行與 `steps`／`--apply`／退出碼。
- modules: skills/fankeel-upgrade/SKILL.md — touched — 要寫明 start 會自動偵測
- modules: agents/fankeel-brain.md — not touched — 只把腳本當指令提到
- modules: agents/fankeel-judge.md — not touched — 只把腳本當指令提到
- modules: agents/fankeel-render-reviewer.md — not touched — 只把腳本當指令提到
- modules: agents/fankeel-todo-writer.md — not touched — 只用 todo.js new
- modules: docs/01-guide/concepts.md — touched — :76 描述 /fankeel-upgrade
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-design/direction.md — not checked
- modules: skills/fankeel-design/mockup.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-plan/split.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not checked
- modules: scripts/orient.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/sha-only.js — not checked

planned, not built: none（這個範圍裡沒有）
doc differs: none
not found: none
unknown: 我沒量過對 411 條跑 `steps()` 要多久。我也沒查另一台機器裝的外掛版本；外掛太舊這件事，在專案端看不出來。
skipped: 1744 個沒有宣告樣式的檔（大多是 md），這次用 grep 補讀了相關的；3 個超過大小上限，與本題無關
users: none — 這次不改畫面
scale: none — no screen
considerations: stops=none; away=n; neighbours=none
branch: none
class: bounded — 改的是 start 和 upgrade.js 這兩條既有流程；結果應該是「舊專案一開任務，就被告知要升級什麼」
route: unchanged

reads:
scripts/task.js:579 — `onboardLine` 的樣式，新的 `upgrade:` 行照抄
scripts/upgrade.js:81 — `steps()` 要加偵測的地方
scripts/todo-check.js:315 — 可以重用的三種缺口判斷
scripts/todo.js:475 — `rewrite` 能做與不能做的事
skills/fankeel/SKILL.md:430 — onboard 行的導向規則，以及 :498 的禁止導向
tests/task-onboard.test.js:52 — start 輸出的測試寫法
tests/upgrade.test.js:60 — upgrade 的測試寫法

```json gate
{
  "plain": {
    "done": "我讀了 task.js start 的 onboard 行、upgrade.js 的偵測和 todo.js 的改寫指令。",
    "result": "start 可以照 onboard 行的寫法加一行 upgrade:，但舊條目的標題和描述目前沒有指令能改。",
    "decide": "你要決定這個分類（bounded）對不對，以及要不要進入設計。",
    "risk": "我沒量 411 條的偵測耗時，也沒查另一台機器的外掛版本，所以開任務會不會變慢、外掛舊不舊都還不知道。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 開任務時自動檢查專案升級，分類為 bounded，可以進入設計嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：設計在對話裡決定 start 的 upgrade: 行要寫什麼、upgrade.js 要多偵測哪幾種舊格式，以及舊條目的標題和描述要不要開一個新的改寫指令。"
        },
        {
          "label": "Stay in Survey",
          "description": "改成 architectural，多走 plan 階段：理由是 fankeel-upgrade 目前禁止被自動導向，改這條規則等於改一個介面。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後從設計接著做。"
        }
      ]
    }
  ],
  "next": "從 design 接著做：決定 start 的 upgrade: 行，以及 upgrade.js 對舊 TODO 條目的偵測與改寫"
}
```
