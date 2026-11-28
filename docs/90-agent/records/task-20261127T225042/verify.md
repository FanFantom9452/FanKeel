# Verify 報告：PM 視角 station（R1 到 R22）

結論：22 條需求中 21 條成立，R17（305 寬的底部分頁列與全頁面板）沒有任何會失敗的測試守著，另有一個突變存活在 `lib/thread.js:111`，所以這份報告建議退回 build 補測試，而不是進 audit。

派出：六個 verifier（每組需求一個）加一個 adversary、一個 render reviewer，皆在 workflow 內跑完；沒有 fixer，沒有 commit 檔。

```
$ node scripts/suite.js --session f063967d-4a4e-442c-acd3-c722e43e9c39 --root F:/ymlab/fankeel --tree <worktree> --fast
suite: 8374 pass, 1 fail @ 5b957fdc — retried tests/fixture-start.test.js alone, passed: a held port rejects well inside 60s and names EADDRINUSE
```

```
$ node --test tests/plan-reqs.test.js tests/commit-req.test.js tests/thread.test.js tests/station-v3-tasks.test.js   (verifier 與 adversary 各自重跑)
adversary：stage-registry、plan-reqs、commit-req、thread、station-v3-tasks 共 73/73 pass
```

```
$ 突變（verify-ev-1.md，對 lib/thread.js 的副本）
applied 14 / killed 13 / survived 1 — survived: lib/thread.js:111
```

- R1 到 R6（plan 的需求 id、Coverage、Covers、Fankeel-Req 尾註、complete 的 range 要求、verifier 表頭）— held（verify-ev-0.md）。R1 與 R6 只靠文字內容測試，沒有行為測試。
- R7 到 R10（lib/thread.js 的需求線）— held，但 :111 的刪除突變沒被抓到：spec 有 R 條目、Coverage 卻是舊式無 id 表時，應判為舊格式，現在沒有測試守。
- R8 — 資料裡的 `more` 有值，但畫面寫「另外 n 個 commit」，spec 寫的是 `還有 <n>`；證據溢出則完全沒有這個字樣（Detail.tsx:144、:103）。adversary 認為 held 太寬，這是文字差異，不影響功能。
- R11 到 R16（外殼、任務表、詳情、專案、花費、需求／Commit／證據）— held（vitest 98/98、node 23/23）。R12 的七段 Steps 列與 R13 的麵包屑只在程式裡，沒有斷言（Tasks.tsx:35-43、Detail.tsx:185-188）。
- R17 — did not hold。底部分頁列、卡片版面、全頁面板（shell.css:41-43、pm.css:82-84、:90）沒有任何會失敗的測試。render reviewer 後來在 305 寬看過 pm-tasks-305 與詳情頁，底部分頁列、卡片、全頁詳情都在、沒有溢出，所以畫面是對的，缺的是會失敗的檢查；`.fankeel/render.json:21` 的 `pm-tasks-305` 也沒有點擊步驟。
- R18 — held（/v2 照舊，shell 路由測試通過）。
- R19 到 R21 — held。R19 的 1,600 筆測試用假的 summaryOf，200 KB 是以假標題量的。
- R22 — held，但是純文字版：html 版 renderer 在 main 上已合入（41d0dace3，不在這個分支），它動到的 `.fankeel/render.json`、`assets/station-v3/app.js`、`docs/90-agent/reference/station.md` 這個分支也改了，land 時預期會衝突。「看這站的全文」沒有被真的點過，因為 render reviewer 沒有 Write 工具寫不出步驟檔；只有 Detail.test.tsx 測過展開才抓取。
- render：index.json 87 格中 85 格 ok，兩格失敗（`files`、`m-refused`）不在 PM 範圍；所有 PM 與 v3 格子無溢出、無截斷、無 a11y 問題。disposition: fix、quality: polish（不是 ship）。F1、F2、F3、F5 ok；F4 stuck：去批准按下去後的狀態沒有截圖。與 mockup 的差距（欄位選擇器、本週 token、摘要 chip、左欄計數）沒有找到使用者要求的出處，建議不補。305 寬詳情頁的站別鏈有一條白色橫向捲軸，屬 polish。
- docs: `node scripts/docs-check.js` 在 HEAD 印出 146 個 moved、233 個 unresolved。verify-ev-0.md 寫的「43 個、都在沒改的頁面」是錯的：users.md（4 個）與 documents.md（3 個）有被這段範圍改過；但這 7 個引用的是 hooks/pane-svg.ts、hooks/pane-status.ts、scripts/docs-audit.js，都不在範圍內，且 adversary 用 `git show` 確認引用範圍內檔案的 40 個 moved 在 base 就已經壞了，所以這次改動沒有新增 docs-check 錯誤；沒有找到這次改動讓哪一頁說了假話。
- fixed here: 無
- adversary：七點，已併入上面各行。另外兩個靜默失敗：`lib/thread.js` 的 commitsIn（約 :198）git 出錯時回 `[]`，commit 那一格顯示「缺」，與沒有 commit 無異；`scripts/ledger.js` 的 coveredBy 讀不到 plan 時回 `[]`，R5 的 `--range` 要求就被略過。另有一個過期註解，`scripts/commit.js` 的 reqArg 上方寫「group C 的 lib/thread.js 之後才會讀」，但 lib/thread.js 已在範圍內。安全：0 個發現。六個 verifier 的逐字稿不在 subagents/，所以「有沒有跑」靠 adversary 重跑，沒有逐字稿佐證。

沒有檢查到的：突變只在 R7 到 R10 做了（14 次），其他需求沒做突變；沒有跑 render 的 `--stress`、狀態圖和 base 截圖；Doctor 與 Drive（`.fankeel/verify/station.md`）沒有執行；真實 ledger 1,600 筆的 station 沒有量。

reads:
.fankeel/build/task-20261127T225042/verify-ev-4.md — R17 沒成立的細節
.fankeel/build/task-20261127T225042/verify-ev-1.md — :111 存活突變的細節
.fankeel/build/task-20261127T225042/scratch/workflow-result-a21bd5c5634401fb1.md — adversary 與 render 全文
lib/thread.js — :111、:198 的靜默 catch
scripts/ledger.js — coveredBy 的靜默 catch

```json gate
{
  "plain": {
    "done": "六個 verifier、一個 adversary 和一個 render reviewer 檢查了 22 條需求，快速測試跑了 8374 條。",
    "result": "21 條成立，R17（305 寬的底部分頁列與全頁面板）沒有會失敗的測試，另有一個突變存活在 lib/thread.js:111。",
    "decide": "退回 build 補這幾個測試，還是承認這些缺口直接進 audit。",
    "risk": "畫面在 305 寬實際看起來是對的，缺的是會失敗的檢查；去批准按下後的狀態與全文展開沒有被真的點過，另有兩處 catch 靜默回空陣列。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : PM 視角 station，是否把 R17 等缺口退回 build 補測試？",
      "options": [
        {
          "label": "Go to Audit",
          "description": "直接進 audit：R17 與 lib/thread.js:111 的缺口帶著走，audit 時不會再補測試，畫面本身已在 305 寬看過是對的。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "退回 build 補測試與 305 寬的 render 步驟，因為 R17 沒成立；補完再回 verify，不動其他程式。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify 重跑：只在你認為某條證據需要再驗一次時選，不會改任何程式。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進任何階段，之後再接。"
        }
      ]
    }
  ],
  "next": "退回 build 補 R17 與 thread.js:111 的測試、305 寬的 render 步驟，之後再回 verify。"
}
```
