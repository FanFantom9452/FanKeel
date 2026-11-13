# Survey：TODO 條目改寫（標題「對象｜狀態」，敘述三段式）

> fankeel map — 2278 markdown files, 5 planned, not built, 552 retired, 575 undeclared（snapshot of HEAD a85fd6073）

> fankeel survey — 4100 files, matching: max_title_width, description, todo-check
> source: git
> skipped: 1 over the size cap, 1552 with no pattern for their extension
> lib/todo.js:108  const MAX_TITLE_WIDTH = 28;
> documentation: docs/01-guide/development.md:188, docs/90-agent/reference/todo.md:120

結論：標題改成「對象｜狀態」不需要改任何程式，因為 28 欄的上限照舊，「｜」也不會讓任何檢查出錯。真正要決定的是三段式說明放在哪裡。說明有 80 到 150 字，而 `description` 欄位會被壓成一行，又直接拿來當索引的條目文字；`orient` 還會在 100 字的地方把它截斷。所以三段式很可能要另找位置，例如本文裡的一個段落或一個新的欄位。

- lib/todo.js:362-383：`serialize`（把條目寫回檔案）會把每個欄位壓成一行，而且只寫出八個固定欄位。新增的欄位會悄悄消失，除非這裡和 `parse`（349-360）一起改。
- lib/todo.js:504-526：`add()` 規定一定要有 `description`，標題超過 28 欄就拒絕（中文一個字算兩欄）。`description` 沒有長度上限。
- lib/todo.js:443-450：`bulletOf` 用 label、`description` 和連結組出 TODO.md 索引裡的那一行。
- scripts/todo.js:6-10：只有 `list`、`new`、`done`、`migrate` 四個指令，沒有修改指令。所以改寫 37 條要嘛加一個 `edit` 指令，要嘛直接改檔案。
- scripts/todo.js:46-61：`new` 一定要有 `--body`。ready 和 decision 條目的本文還要有一行以「完成條件：」開頭。
- scripts/orient.js:460,491-495,537-541：`todo:` 區塊（每次開新任務時列出的待辦摘要）把每行截在 100 字。Ready 那幾行顯示標題，「待決定」那幾行顯示 `description`。
- lib/station.js:431-436：監控站拿到的資料有標題、`description` 和整段本文。欄位是固定清單，新欄位不會自動跟著傳過去。
- assets/station/project-page.js:175-180：監控站的 TODO 面板顯示粗體標題、`description` 和等待條件，本文不顯示。
- scripts/todo-check.js:281-314：缺標題或缺 `description` 算錯誤，標題太長只是警告。`reasonChars` 會跳過範本段落和跟 `description` 一模一樣的段落。
- docs/90-agent/reference/todo.md:29-51：這份文件規定標題最多 28 欄、`description` 是「一行白話」，本文分三部分（來源、要做、「完成條件：」）。
- skills/fankeel/SKILL.md:300 和 skills/fankeel-land/SKILL.md:240 重複本文的規則；另外 audit、build、init、retro-all 的技能檔也寫了同一條。沒有任何技能要求標題寫成「對象｜狀態」。
- docs/90-agent/todo/：37 條未完成條目（`todo.js list` 的總數是 37 open），每一條都要重寫標題和三段式說明。

- modules: lib/handoff.js — not touched — 只在 424 行讀 `fromLine(...).title`
- modules: lib/plain.js — not touched — hooks 只從這裡匯入 `todoIds`
- modules: lib/station.js — touched — 如果新增欄位，固定欄位清單要加上它
- modules: lib/taskcard.js — not touched — 沒有 TODO 文字
- modules: scripts/orient.js — touched — 要決定「待決定」那幾行顯示哪個欄位，以及 100 字截斷
- modules: scripts/record.js — not touched — 只在 198 行印 `id：title`
- modules: scripts/station.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/upgrade.js — not checked
- modules: skills/fankeel-init/SKILL.md — touched — 重複本文規則
- modules: skills/fankeel-survey/SKILL.md — not touched — 巡查只核對條目數
- modules: skills/fankeel/SKILL.md — touched — 300 行的 Task memory 寫法規則
- modules: docs/01-guide/development.md — touched — todo-check 段落寫了 28 欄上限
- modules: docs/01-guide/scanners.md — not checked
- modules: skills/fankeel-audit/SKILL.md — touched — 217 行重複本文規則
- modules: skills/fankeel-land/SKILL.md — touched — 240 行寫了標題上限和本文規則
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: bench/station-gather.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/leave.js — not checked
- modules: lib/docsearch.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/serve.js — not checked
- modules: scripts/spend.js — not checked
- modules: scripts/weekly.js — not checked
- modules: docs/01-guide/station.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked

planned, not built: none（「planned, not built」的 5 頁沒有一頁跟 TODO 格式有關）
not found: 「對象｜狀態」和「現在／缺什麼／不補會怎樣」，哪裡都沒寫到
unknown: assets/station-v2/app.js 是壓縮檔，沒讀；面板有沒有用 CSS 截斷 `description` 也沒查；tests/todo-files、todo-check-folder 等測試裡有沒有固定一行 `description` 的測試資料，也沒打開
skipped: 1552 個檔案的副檔名沒有掃描規則，交給三位 reader 依主題 grep 補讀；1 個超過大小上限的檔案只回報數量
users: none — 這次改的是 TODO 條目的資料格式，不改畫面上的角色或流程
considerations: stops=none; away=n; neighbours=上面的 modules 行
class: architectural — 你在上一次 gate 選了 Stay in Survey，那個選項唯一寫出的改法就是改走 architectural，所以我照它把分類往上提。這也符合 architectural 的定義：TODO 條目的欄位格式是一個介面，orient、監控站、todo-check 和六份技能檔都讀它。要達成的是「人讀任何一條 TODO，不用翻 git 就知道缺什麼、為什麼要緊」。
route: fankeel — route: survey → design → build → verify → land / now: survey → design → plan → build → verify → audit → land

歷史（architectural 要多派一位讀 git 歷史的 reader，下面是它找到、我核對過 commit 的部分）：

- 3ea9b4b44（2026-09-19，Direct）：28 欄原本是 Waiting 時機標題的上限，算法跟 AskUserQuestion 的 header 一樣；2855626f4（09-29）把它沿用到條目標題。
- 2855626f4（09-29，Supported）：條目從 TODO.md 的一行搬成檔案，所以 description 一直是那一行，commit 訊息沒寫理由。
- a8b434693（09-17，Supported）：orient 的 todo: 區塊一開始就截在 100 字，沒寫理由。
- 5e4c1d6b6（11-10，Direct）：todo-8 拿掉了 200 字的條目上限，docs/90-agent/reference/todo.md:30 現在寫明沒有長度上限。所以長說明在規則上已經允許，擋住它的只剩壓成一行和 orient 的 100 字截斷。
- 另開新欄位：git 裡沒有人試過或否決過（Unknown）；也沒有任何決策頁規定 TODO 的寫法。
- git cannot show: 100 字為什麼是 100；TODO.md 拿掉後 description 為什麼還是一行；聊天裡有沒有討論過摘要欄位。

本階段派了四位 fankeel-reader（sonnet），分別讀腳本與測試、顯示的地方、技能與文件，最後一位讀 git 歷史。它們引用的關鍵行我都自己打開確認過了。

reads:
docs/90-agent/reference/todo.md:29-51 — 欄位與本文規則的定義，要改的權威文件
lib/todo.js:349-526 — parse、serialize、bulletOf、add：三段式放哪裡就在這裡定
scripts/orient.js:460-541 — todo: 區塊顯示哪個欄位、在哪裡截斷
assets/station/project-page.js:175-180 — 監控站 TODO 面板顯示什麼
scripts/todo-check.js:281-314 — 標題、description、本文的檢查
scripts/todo.js:6-61 — 目前的指令，沒有 edit

```json gate
{
  "plain": {
    "done": "我照你選的 Stay in Survey 把分類改成 architectural，所以後面多了 plan 和 audit 兩個階段；我也查了 git 歷史。",
    "result": "TODO 的長度上限 11-10 已經拿掉，長說明在規則上允許。擋住它的只剩 description 會被壓成一行，以及 orient 截在 100 字。",
    "decide": "要不要照 architectural 進設計，在設計階段決定三段式說明放本文段落還是新欄位。",
    "risk": "監控站壓縮檔和 TODO 測試的測試資料我沒打開；100 字截斷的理由 git 裡查不到。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 條目改寫，改走 architectural 七個階段，進設計決定三段式說明放在哪裡？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 和七個階段。設計階段決定三段式放哪裡、orient 和監控站顯示哪段；plan 再把 37 條改寫分批。"
        },
        {
          "label": "Stay in Survey",
          "description": "改目標或補查，例如只改標題、先不動說明，或先打開監控站的壓縮檔和 TODO 測試資料。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡。分類和盤點都已寫進 context.md，下次從設計接著做，不用重讀。"
        }
      ]
    }
  ],
  "next": "回來後從設計開始：分類已改成 architectural，先決定三段式說明放本文段落還是新欄位。"
}
```
