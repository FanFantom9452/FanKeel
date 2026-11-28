# Build 報告：verify 退回的補強（R17 測試、thread.js:111、render 步驟）

結論：verify 要補的項目都補了，快速測試 8378 條通過，只剩一條單獨重跑就過的 `fixture-start`（埠被占用的測試，跟這次改動無關）。我派了兩個 opus 實作者（各自一個 worktree）加一個 fixer，三個區塊已由你 commit：`5b957fdc0..c1986f5ef`、`..883ac12e7`、`..1a1a78a59`。

- station-ui/src/v3/pm/shell.test.tsx、Tasks.test.tsx — 新增 305 寬底部分頁列、卡片、全頁詳情的三個測試；7 個 CSS 突變（刪掉 `column-reverse`、`position: fixed`、`inset: 0` 等）全被抓到。
- tests/thread.test.js — 新 fixture：spec 有 R 條目、Coverage 是無 id 舊表，預期 `legacy`；刪掉 lib/thread.js:111 就轉紅。
- lib/thread.js、scripts/ledger.js — 兩處靜默 `catch` 改為只吞預期錯誤：commitsIn 只在 git 回報「不是 repo／找不到版本」時回 `[]`，其他錯誤會拋出；coveredBy 在 plan 不存在（ENOENT）時照舊回 `[]`，在 plan 存在卻讀不到時拒絕。各有測試。
- scripts/commit.js — reqArg 的過期註解改成「lib/thread.js 讀回」。
- .fankeel/render.json — `pm-tasks-305` 加 shot 與 click；新增 `pm-gate-approve`（按去批准、看已送出）與 `pm-detail-rep`（點開 `details.pm-rep summary`）。
- tests/station-v3-budget.test.js +1/-1 — 兩個新列要登記進 SCREENS，否則該測試紅。

done: 驗證退回的 5 項全部完成（無 plan 記帳，範圍來自 verify 報告）
docs-check: 在這個範圍內沒有新增的問題（HEAD 的 moved／unresolved 是 base 就有的）
task-check: none
listed: none

render：render reviewer 對三個步驟檔各跑一次。F4 第 3 步的「已送出」畫面有了（pm-gate-sent）；305 寬點進去是全頁詳情；`details.pm-rep` 展開後看得到 `spec: docs/plans/demo-design.md`。因為沒跑 layout、a11y、stress，reviewer 給的是 `disposition: fix`、`quality: polish`，四個 polish 項（305 站別鏈被裁、搜尋框 placeholder 被裁、305 需求表擠成多行、已送出的提示偏小）沒有使用者要求的出處，我沒有修，只在這裡記下。

deferred: 四個 polish 項未建 TODO，因為 verify 已把同類視為不補。

reads:
.fankeel/build/task-20261127T225042/verify.md — 這輪要補什麼
.fankeel/render.json — pm-tasks-305、pm-gate-approve、pm-detail-rep 三列
.fankeel/build/render/pm-gate/ — 去批准後的已送出畫面
.fankeel/build/render/pm-305/ — 305 寬的列表與全頁詳情
station-ui/src/v3/pm/shell.test.tsx — R17 新測試

```json gate
{
  "plain": {
    "done": "兩個實作者補了 305 寬的 CSS 測試、thread.js:111 的舊格式 fixture、兩處靜默 catch，並加了三列 render 步驟；三個區塊都已 commit。",
    "result": "快速測試 8378 條通過，唯一一條失敗單獨重跑就過；render 的去批准已送出畫面、305 全頁詳情、報告展開三項都看到了。",
    "decide": "是否回 verify 重新驗證 R17 與 thread.js:111。",
    "risk": "render 只做了三列步驟、沒跑 layout、a11y、stress，四個 305 寬的 polish 問題沒修；到 land 時，render.json 會與 main 的新改動衝突。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : PM 視角 station，是否回 verify 重驗 R17 與 thread.js:111？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "回 verify 重驗：R17 現在有三個會轉紅的測試、:111 的突變會被抓到，快速測試也綠；verify 再確認一次即可。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 再補：只在你要先修 305 寬的四個 polish 項時選，它們目前沒有需求出處。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進任何階段，之後再接。"
        }
      ]
    }
  ],
  "next": "回 verify 重驗 R17 與 thread.js:111，再往 audit。"
}
```
