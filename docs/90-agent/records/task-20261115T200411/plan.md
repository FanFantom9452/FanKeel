docs/90-agent/plans/2026-11-16-task-check-index.md — 12 tasks（六組）

A. 每任務檢查與紀錄（2 個 task）— lib/suite.js, scripts/suite.js, lib/ledger.js, tests/suite-task.test.js, tests/suite-task-cli.test.js
B. 跳過檢查註解分級（2）— lib/lenses.js, scripts/lenses.js, tests/lenses-suppress.test.js
C. ledger 拒絕與 brief（2）— scripts/ledger.js, tests/ledger-task-check.test.js, tests/ledger-brief-task.test.js
D. build、verify 與兩個 agent 的規則（2）— skills/fankeel-build/SKILL.md, skills/fankeel-verify/SKILL.md, agents/fankeel-implementer.md, agents/fankeel-reviewer.md, tests/skill-size.test.js, tests/skill-task-check.test.js
E. 文件與決定紀錄（3）— docs/01-guide/development.md, docs/90-agent/reference/enforcement.md, docs/03-decisions/2026-11-16-task-check.md, docs/90-agent/todo/verify-10.md, docs/README.md
F. Trovara 第一份清單與實地驗收（1，`Dispatch: user`）— Trovara/.fankeel/suite.json

build 順序是 B → A → C → D、E 同時 → F。所有實作 task 都派 implementer, sonnet（floor），沒有一個抬模型或 effort。

constraints: 每組計畫各自從 map.js 與 CLAUDE.md 產生
lint: 索引與六份組計畫都是 `fankeel ledger — lint: clean`
reviewer: 6 位 fankeel-reviewer，各審一組，共 14 條；修了 11 條，3 條判定不是缺口

計畫拆成六組，因為改動超過單一計畫三個 task、800 行的上限。檢查紀錄放在 ledger 旁邊（`.fankeel/build/<計畫檔名>/task-check.json`），因為 `ledger.js complete` 拿不到 session（`scripts/ledger.js:72`）。

reviewer 擊中後修掉的有這幾項。A 組的 `git diff` 沒帶 `core.quotepath=false` 與 `a/`、`b/` 前綴，使用者設了 `diff.noprefix` 或路徑是中文時會判錯，現在補了，也加了測試。C 組在沒有計畫檔的小任務上會誤擋 `complete`，現在檔案不在就不擋。D、E 兩組漏了「沒有要跑的」與「任務前 N 行、現在 M 行」兩種情況，現在補上了。

沒有修的三條如下。新檔標成 `Modify:` 不算錯，因為計畫格式只有 Modify、Read、Test、Delete 四種。F 組在拋棄式 worktree 裡寫的探針檔沒有列進 Files，這些檔只在丟棄的分支上，所以沒有列。成功條件 7(b) 的備案（清掉 Trovara 現有那一個 lint warning）留給另開的任務。

還沒查證的有三件。所有計畫裡的程式碼只有 B 組在暫存副本實跑過（15 條測試綠），其他組都沒跑。Trovara 後端 `set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run …` 的寫法要到 F 組才試。`task.js intends` 對索引與設計都記到 0 個路徑，因為兩份都沒有 task 的 Files，所以鄰座比對沒有結果。鄰座分支管理任務改過的 `tests/skill-size.test.js` 與 `docs/README.md` 已經 commit（`a42cb16ee`、`bfbdf5b6b`），D、E 兩組只要在當時的 HEAD 上重讀再改。

reads:
docs/90-agent/plans/2026-11-16-task-check-index.md — 共用介面表與 build 順序，每組只照這張表互相引用
docs/90-agent/plans/2026-11-16-task-check-b-lenses.md — 第一組要跑的計畫
docs/90-agent/plans/2026-11-16-task-check-a-suite.md — 第二組，依賴 B 的 suppressionsFor
docs/90-agent/plans/2026-11-16-task-check-design.md — 設計檔，成功條件的出處

```json gate
{
  "plain": {
    "done": "我把設計拆成一份索引和六份組計畫，共 12 個 task。六位 reviewer 各審一組，我請 planner 修掉了 11 條。",
    "result": "七份檔案的 lint 都是 clean。實作 task 全派 sonnet，只有 Trovara 那一個要你親手做。",
    "decide": "你要決定這份計畫能不能交給 build 照 B、A、C、D/E、F 的順序做。",
    "risk": "計畫裡的程式碼只有 B 組實跑過，所以其他組可能在 build 才發現錯字。Trovara 後端的環境變數寫法要到最後一組才試。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 任務交件聯鎖，照 2026-11-16-task-check-index.md 的六組 12 個 task 進 build？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "build 照 B、A、C、D/E、F 的順序做，之後各站都自動選 Recommended；Trovara 那一組要你親手做，會留到收工清單。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "一樣照這份計畫開始 build，但之後每一站的 gate 都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "要改切組或某個介面形狀時選這個，例如紀錄放的位置、180 秒時限或註解分級的規則。"
        },
        {
          "label": "暫停 Plan",
          "description": "計畫檔已寫好，下次從 build 接手。"
        }
      ]
    }
  ],
  "next": "照 2026-11-16-task-check-index.md 從 B 組開始 build"
}
```
