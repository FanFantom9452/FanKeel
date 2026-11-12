# 驗證：TODO 全表盤點

結論：快速套件只剩一個負載下不穩的埠測試；八筆 mutation 殺死七筆，scripts/bench.js:161 存活是一個要回 build 的發現；render 判定未取得，記入收工清單。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session dc55dfdb-fa31-4c10-971d-632ddfeb99de --fast
"pass": 8128, "fail": 1, "failed": ["a held port rejects well inside 60s and names EADDRINUSE"]
```

```
$ node --test tests/fixture-start.test.js
✔ a held port rejects well inside 60s and names EADDRINUSE (1166.8147ms)   ℹ pass 2  ℹ fail 0
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
1 reference that no longer resolves:  gone: docs/90-agent/plans/2026-11-13-patrol-e-away.md:818  links to 90-agent/reference/enforcement.md  [plan]
```

- 套件通過（含未提交的 5300 上限） — held，但有一個失敗。同一個埠測試在兩次完整套件跑（建置收尾與本階段）都失敗，單獨跑 1.2 秒通過。對抗審查者讀了 tests/fixture-start.test.js:9-19：它自己綁 port 0，並不使用 28888，測試與其執行的檔案在本次建置前就沒再改過，所以「與本次建置無關、只是負載下的計時問題」成立；但我沒有在負載下重跑，也沒有在舊 commit 上重現。
- skill-size：加上未提交上限時 tests/skill-size.test.js 2 通過 0 失敗；不加上限時 fankeel-retro-all 超出（建置報告記為 5242 位元組對 4700）。我沒有切換上限重跑，這項引用的是建置報告。上限調整是使用者的決定，未提交。
- 各組預測的 mutation — 取得 8 筆，7 筆殺死、1 筆存活（另有一筆在 away-sim 存活但被另一個測試殺死）。控制端在 HEAD d88dc29da 開了 scratch worktree F:/ymlab/fankeel/.claude/worktrees/verify-mutate（保留，請列入收工清單，不在此移除）；先前四個 mutator 失敗是因為隔離 worktree 從 origin/main（c631d1d9d）切出。八個 mutator（sonnet、不隔離、只動該 worktree、各自還原且 git status 乾淨）的前後行如下：
  - E1 lib/guard.js:941 awayVerdict 恆回傳原判決：tests/away-sim.test.js 3 通過 0 失敗 → 3 通過 0 失敗（存活）；改跑 tests/away-stops.test.js 5/0 → 4 通過 1 失敗（被殺）。所以 away-sim 本身沒釘住 awayVerdict，由 away-stops 釘住。
  - E2 hooks/wrap-up.js:54 `if (why)`→`if (false)`：tests/wrap-up-away.test.js 4/0 → 2 通過 2 失敗（被殺）。
  - F2 scripts/bench.js:161 失敗訊息改回 null：tests/benchcap.test.js 加 tests/bench.test.js 43/0 → 43/0（存活，發現）。tests/bench.test.js:197-199 只測 callError，沒有測迴圈裡把 callError 轉成 `call N of M` 停止訊息的那一行，所以 group F 任務 2 的「failed 轉紅」預測不成立：這一行無測試。→ build。
  - F3 scripts/record.js:752 任務卡行改 []：tests/record-show-card.test.js 3/0 → 1 通過 2 失敗（被殺）。
  - C1 lib/rewrite.js:110 flagged 恆 false：tests/rewrite.test.js 6/0 → 4 通過 2 失敗（被殺）。
  - C3 scripts/conversation.js:78 `if (values.rewrites)`→`if (false)`：tests/conversation-rewrite.test.js 5/0 → 3 通過 2 失敗（被殺；中途一次未突變的 2/3 紅是不穩，重跑 5/0）。
  - B3 scripts/station.js:830 Pane 路由停用：tests/pane-state.test.js 9/0 → 7 通過 2 失敗（被殺）。
  - A1 scripts/ledger.js:498 `if (naming.length)`→`if (false)`：tests/ledger-prefix-plan.test.js 4/0 → 2 通過 2 失敗（被殺）。
  未覆蓋：group E 任務 1 的 gate 側（hooks/gate.js away-unanswered 拒絕）、group C 任務 1/3 其他分支、group B 任務 3 的 `paneLoad` fetch 路徑與 loading 狀態（建置報告已指出無測試），共 8 筆 mutation 不等於這些任務的全部分支。
- render 判定 — 未取得。使用者已離開，不得啟動 fixture（28890）、站（28888）或瀏覽器。需要才能完成的：group G 任務 1、2；group B 任務 1、3；group D 的四個 render.json 儲存格（選擇器從未對活頁面檢查）。我沒有關閉等待它們的 TODO 條目（render.json 儲存格條目與兩個 group G 條目）。
- G 組三個 render.js 背景程序、C 組已用提交清單的刪除 — 未查證，刪除與終止都屬排入收工清單的動作。
- C 組 lib/rewrite.js 在 bundle 2026-11-07-bae6cf91 把「等待使用者 gate 答案」標給上一輪只呼叫 SubagentHandback 的情形，可能歸因錯誤 — 未查證，列入收工清單。
- docs: 三頁已由 fixer 修正（what-runs.md:35、layout.md:112、enforcement.md:109 的 away 欄與 last_verified），docs-check 重跑後仍只剩 plans 頁 :818 的 gone（原樣引用 docs/README.md:42，從 docs/ 看有效，plan 頁不改）。fixer 沒有全讀 hooks/gate.js，措辭取自 away-stops.md 與 wrap-up.js 的說明，未逐行對照程式。
- fixed here: docs/01-guide/what-runs.md:35、docs/02-architecture/layout.md:112、docs/90-agent/reference/enforcement.md:109，docs-check 重跑：無新發現；commit 檔 .fankeel/build/task-20261112T194201/verify-commit.md
- adversary: 讀證據的審查者沒有擊倒任何一列；mutation 結果是我自己的發現：scripts/bench.js:161 存活 → build（為 callError 轉成停止訊息的那一行補測試）。

reads:
.fankeel/build/task-20261112T194201/verify.md — 本報告
.fankeel/build/task-20261112T194201/suite.json — 套件結果
.fankeel/build/task-20261112T194201/build-g6-2026-11-13-patrol-b-station.md — B 組 render 待補
.fankeel/build/task-20261112T194201/build-g7.md — D 組四個 render.json 儲存格

```json gate
{
  "plain": {
    "done": "我跑了快速套件與 docs-check，派 fixer 修了三頁舊描述，派八個 mutator 在 HEAD worktree 跑 mutation，並請一位審查者讀證據。",
    "result": "套件 8128 通過、1 個負載下的埠測試失敗；八筆 mutation 殺死七筆，bench.js:161 存活；docs-check 只剩 plan 頁一個 gone。",
    "decide": "是否進入 Land，並先提交 verify-commit.md。",
    "risk": "因為 bench.js:161 的 mutation 存活，所以那一行沒有測試；因為使用者離開，所以 render 判定未取得；三頁文件已修但 fixer 未逐行對照 hooks/gate.js。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，帶著未取得的 mutation 與 render 判定進入 Land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進入 Land：存活的 bench.js:161 與 render、skill-size 上限記入收工清單。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify：目前無法再取得 mutation（需從 HEAD 切 worktree）或 render（需啟動程式），多留也補不了。"
        },
        {
          "label": "Back to Build",
          "description": "回 Build：為 bench.js:161 補測試（存活的 mutation）；會延後 Land。"
        },
        {
          "label": "暫停",
          "description": "暫停：保留現狀，之後再繼續。"
        }
      ]
    }
  ],
  "next": "Verify 完成，bench.js:161 mutation 存活，render 未取得，等待進入 Land"
}
```
