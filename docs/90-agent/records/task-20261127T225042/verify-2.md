# Verify 第二輪：R17、thread.js:111、兩處靜默 catch、兩列 render

結論：這輪要重驗的四項都成立，第一輪成立的 R1–R16、R18–R22 沒有被 build-2 的改動動到程式碼，所以照舊成立；可以進 audit。有兩件事我沒做到：對兩個 worktree 突變器都跑不起來，CSS 突變靠 build 的自述；也沒派 adversary。

```
$ node scripts/suite.js --session f063967d-4a4e-442c-acd3-c722e43e9c39 --root F:/ymlab/fankeel --tree <worktree> --fast
suite: 8377 pass, 2 fail @ 1a1a78a5 — retried tests/fixture-start.test.js, tests/serve.test.js alone, passed
```

```
$ cd station-ui && npx vitest run src/v3/pm/shell.test.tsx src/v3/pm/Tasks.test.tsx
Test Files  2 passed (2)   Tests  38 passed (38)
```

```
$ 突變 lib/thread.js:111（刪掉整行），在 scratch/mut3 的副本上，node --test --test-name-pattern="legacy" tests/thread.test.js
原檔：pass 1 / fail 0；刪掉第 111 行後：pass 0 / fail 1
```

- R17：三個新測試（shell.test.tsx 底部分頁列、Tasks.test.tsx 卡片與全頁詳情）vitest 38/38 通過；它們用 CSSOM 讀 `column-reverse`、`flex-wrap`、`position: fixed`、`inset` 的值逐一比對，值一改就會紅。pm-tasks-305 的 shot 和 click 在 render.json 裡有，截圖 `.fankeel/build/render/pm-305/render.png` 看到 305 寬的全頁詳情 — held。我沒有重跑 CSS 突變：兩個突變器的 worktree 是從 main 切出的，沒有這個分支的檔案，回報 cannot run；build 自述 7 個 CSS 突變全被抓到，這一點是 build 的說法，不是我跑的。
- lib/thread.js:111 突變 — held，已被殺掉（見上，在副本上跑，沒動工作樹）。
- 兩處靜默 catch — held：lib/thread.js 的 commitsIn 只在 status 128 且訊息為「不是 repo／找不到版本」時回 `[]`，其他拋出，新測試 `a git that cannot run is an error` 在 thread.test.js 通過（thread 測試 16 通過）；scripts/ledger.js 的 coveredBy 只在 ENOENT 回 `[]`，其餘 fail。ledger 那一處我只讀了 diff，沒有另外跑它的測試，靠快速測試全綠。
- pm-gate-approve（F4 第 3 步）— held：pm-gate-sent.png 看到「去批准」按下後變灰，下方寫「已送出「Go to Land」」。
- pm-detail-rep（看這站的全文）— held：pm-detail-rep.png 看到 design 站展開，內文含 `spec: docs/plans/demo-design.md`。
- 測試紅：fixture-start 與 serve 各自單獨重跑都過（埠被占用類，與這次無關）；環境沒設 FANKEEL_BROWSER，render 測試走預設瀏覽器。
- docs: none（build-2 只動了 TODO、一行註解與測試；沒有頁面被改成假的；我沒有重跑 docs-check，沿用第一輪結論與 build-2 的說明）
- fixed here: 無
- adversary: 沒派。原因是前面兩個突變器用掉了時間，且這輪範圍只有測試、兩處 catch 與兩列 render；風險是沒有第二雙眼睛看靜默 catch 之外的盲點。

沒有檢查到的：305 寬的四個 polish 項（站別鏈被裁、搜尋框 placeholder 被裁、需求表擠行、已送出提示偏小）沒修也沒有使用者出處；render 沒跑 layout、a11y、stress；land 時 main 的 41d0dace3 會與 render.json、assets/station-v3/app.js、station.md 衝突。

reads:
.fankeel/build/task-20261127T225042/verify-2.md — 這份報告
.fankeel/render.json — 三列新步驟，land 時會衝突
lib/thread.js — commitsIn 的新 catch 與 :111
station-ui/src/v3/pm/Tasks.test.tsx — R17 新測試

```json gate
{
  "plain": {
    "done": "我跑了快速測試與兩個 pm 測試檔，在副本上刪掉 thread.js:111 看測試轉紅，並看了三張 render 截圖。",
    "result": "R17、:111、兩處靜默 catch、去批准已送出與全文展開四項都成立；快速測試 8377 通過，兩個失敗單獨重跑都過。",
    "decide": "是否進 audit。",
    "risk": "CSS 突變沒有重跑（突變器 worktree 缺這個分支的檔案），adversary 沒派；land 時 render.json 等三個檔案會與 main 衝突。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : PM 視角 station，驗證都成立，是否進 audit？",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit：R17、thread.js:111、兩處 catch 與兩列 render 都驗過成立；CSS 突變沒重跑、adversary 沒派，是已知缺口。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify 補派 adversary 與 CSS 突變；不改程式，只多花一輪。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進任何階段，之後再接。"
        }
      ]
    }
  ],
  "next": "進 audit，land 時處理 render.json 與 main 的衝突。"
}
```
