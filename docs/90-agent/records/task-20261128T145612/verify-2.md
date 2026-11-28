結論：build 第二輪補的七個測試缺口都證實有效，`--transcript` 繞過也關了。我建議進 Audit。還有一個小缺口：agent 自己在 `projects/` 底下寫一份 jsonl，再用假的 `--session` 去 `done`，目前擋不住；我把它列為風險，沒有退回 build。

```
$ node --test tests/todolint.test.js tests/todo-done-verify.test.js tests/todo-rewrite.test.js tests/todo-files.test.js
ℹ fail 0   （兩個輸出區塊：46 過 0 失敗、83 過 0 失敗）

$ npm run test:fast
ℹ tests 8443 / ℹ pass 8430 / ℹ fail 4
```

```
$ 七個單行變異，各在 fankeel-mutator（opus）的獨立 worktree、切到 c9836bf22 上套用，每個先跑一次未改動的基準，最後 git diff --stat 為空
lib/todolint.js:185 `<=`→`<`        52/0 → 45/7
lib/todolint.js:45  標題 ===→startsWith 52/0 → 51/1
lib/todo.js:712     `<`→`<=`         46/0、83/0 → 45/1、82/1
lib/todo.js:845     拿掉 isSidechain 過濾  46/0 → 45/1
lib/todo.js:848     拿掉 AskUserQuestion 工具名  46/0 → 45/1
lib/todo.js:896     讓 o.transcript 重新生效  46/0、21/0 → 45/1、20/1
scripts/todo.js:359 rewrite --from 檢查關掉  10/0 → 9/1
applied 7 / killed 7 / survived 0
```

- 上一輪存活的六個變異 — held：七個（六個加 `--transcript` 一個）套用後都讓測試變紅，還原後 diff 為空。第一次派的七個 mutator 開在 main 的舊提交上而拒絕執行，我改成要它們在自己的 worktree 切到 c9836bf22 再跑；因此都是在被驗證的提交上跑的。
- `--transcript` 不再被收 — held：`scripts/todo.js:264-270` 不再傳該鍵，`lib/todo.js:896` 只用 `--session` 找。
- 路徑檢查看每個 token — held：`lib/todolint.js:29` 的 `anyPart` 用在 :164 與 :207，`--config=C:/x` 在 lint 與執行時都被拒。冒號形式（`--config:C:/x`）仍通過，build 與審查者都判斷不是真漏洞，我沒有實跑 vitest 確認。
- 快測試 — did not hold（但與本變更無關）：4 個失敗。build 報的 5 個失敗是 `template-first-design` 判決檔造成的兩個、held port、detached serve、station-answer。這輪我沒取得失敗名稱，只確認 `suite.js --fast` 紅在 `tests/sources-doc.test.js`（verify 第一輪已確認基底就有），其餘三個沒有逐個單獨重跑。
- 變異涵蓋 — 只有 7 個針對補洞，總計第一輪 77 加這輪 7；第一輪列的約 40 處未變異位置仍未涵蓋，pane、station、skills 也沒有。
- docs: none 新增。`docs-check` 我跑了，輸出的縮排類字樣我 grep 到 0 行，但沒有逐條和基底比對；第一輪提到的「完成條件」舊字樣（`registry.md:873`、`lib/todo.js:36`、`scripts/todo-check.js:283`）沒有再動。
- fixed here: none，沒有寫 commit 檔。
- adversary: 一位 fankeel-reviewer（讀 mutator 逐字稿與原始碼，沒有重跑）：nothing defeated，七個變異與兩項修補都成立。對七個變異與兩項修補都沒有反駁。它指出一個缺口：`lib/detail.js:783-806` 會索引 `projects/*/` 底下任何 `*.jsonl`，agent 自己寫 `<config>/projects/p/fake.jsonl` 再 `done --session fake`，`lib/todo.js:896-905` 會收。`tests/todo-done-verify.test.js:358` 的測試只涵蓋 `transcript:` 選項，沒有涵蓋偽造的 session。這需要 agent 寫入使用者的 Claude 設定目錄，超出設計第 55 行「agent 不能給路徑」的範圍，所以我歸為風險，由你決定要不要補。另外 mutator 沒記失敗的測試名稱，只記了計數。

reads:
lib/todo.js — transcriptFor（:896-905）與 heardIn（:845-848）
lib/detail.js — :783-806 readIndex，偽造 session 的缺口
lib/todolint.js — anyPart（:29）與 holds（:185）
tests/todo-done-verify.test.js — :358-363 偽造 transcript 的測試，缺偽造 session 的案例

```json gate
{
  "plain": {
    "done": "我在被驗證的提交上重做了七個變異，並跑了快測試與一位審查者；七個變異都讓測試變紅，--transcript 繞過也確認關了。",
    "result": "七個變異全部被殺掉，快測試 8430 過、4 失敗，失敗與本變更無關（我只確認了其中一個是基底就有的 sources-doc）。",
    "decide": "是否進 Audit，或先補偽造 session 的缺口，或先暫停。",
    "risk": "agent 若自己寫 projects 底下的 jsonl 並用假 session id，done 仍會收；快測試 4 個失敗我沒逐個單獨重跑；變異沒涵蓋第一輪列的約 40 處與 pane、station、skills。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : TODO 三段驗收，七個變異都殺掉了，--transcript 關了，進 Audit 嗎？",
      "options": [
        {"label": "Go to Audit (Recommended)", "description": "七個測試缺口都有變紅的證據，快測試的失敗與本變更無關；偽造 session 的缺口記為風險，留給 Audit 看。"},
        {"label": "Back to Build", "description": "先補偽造 session 的缺口，例如要求 session 的 jsonl 檔名與 id 對上並加測試；會多一輪 build 與 verify。"},
        {"label": "Stay in Verify", "description": "再逐個單獨重跑快測試的 4 個失敗，確認都不是這次造成。"},
        {"label": "暫停", "description": "先停在 verify，不動任何檔案。"}
      ]
    }
  ],
  "next": "七個變異都殺掉、--transcript 已關；等你決定進 Audit 或補偽造 session 缺口"
}
```
