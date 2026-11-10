# verify — TODO 全表盤點

結論：測試與 docs-check 都過，但對抗審查找到一個 build 沒測到的安全繞過（commit 訊息裡的 `$(...)` 可以寫 profile.json），所以這輪要回 build，不能進 land。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session cef42791-f223-4048-8318-4701aa328925 --fast
suite: 7513 pass, 0 fail @ d10ac724

$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
Every reference resolves.

$ node --test tests/guard-rules-commit.test.js   (突變：lib/guard.js:453 的條件換成 true，mutator 在 d10ac7247 的 worktree 跑)
before: ℹ pass 2 ℹ fail 0
mutated: ℹ pass 1 ℹ fail 1     (git diff --stat 還原後為空)
```

- 預答規則快照、commit 訊息不再被硬停、週報按鈕：fast suite 7513 全過 — held。
- Task 2 第二個測試能變紅 — held，限定在一個突變：突變讓 `git commit` 一律放行後 2 個測試剩 1 過 1 敗。mutator 沒讀出敗的測試名，但第一個測試在 `true` 下不可能敗（放行回 null 即通過），所以敗的是第二個。分母是 1 個突變，`maskQuoted` 本身沒被突變。
- 週報頁（28892 工作樹 station，5 個週報 cell 都 ok）— held，render 審查 `disposition: ship`、`quality: polish`，與使用者在 build 的裁定一致。305px 標題被蓋住已是 station-93。桌面版 `.wk-copy .btn.go` 132x32 的 tap-target 探針是舊有的（這輪只改 599px 以下，`git diff d2b0e8424~1..25cab5d` 可證），不算本輪新增。未做：沒有拍修改前的基準圖，所以語言按鈕右緣的小缺口是否早已存在沒比較；也沒有用 users.md 的角色拍。
- `.appear` 的 2px margin-right 不是 4 的倍數 — 與周圍的 2px padding 和 2px gap 一致，不算任意值；但對抗審查指出它只在 480px 以下湊成 8px（gap 是 4px），481 到 599px 的 gap 是 6px，間距會是 10px，這段沒量過。列為 polish，不擋。
- docs: none（docs-check 乾淨；快照一句說明已在 build 補上）
- fixed here: none（沒有 fixer 動作，沒有 verify-commit.md）
- 計畫 Risk 1（直接改 `.fankeel/sessions/<id>.json` 可繞過快照）：`docs/90-agent/todo/` 沒有條目涵蓋，我想新增但 todo.js 那一行被 brain 的 git 守門擋下（指令字串含 commit 字樣），所以沒有建。它跟下面的繞過一起放進回 build 的清單，由 build 或 land 建 TODO。
- adversary: 一條成立（我已開 `lib/guard.js:453-466` 核對）→ build。`git commit -m "$(echo {} > .fankeel/profile.json)"`：第 453 行在遮蔽引號後看不到 profile.json，直接回 true（視為唯讀），跳過了後面對 `$(`、反引號和 `>` 的拒絕檢查（第 460 行），而雙引號內的 `$()` 真的會執行，所以 profile 的規則可被改寫。tests/guard-rules-commit.test.js 沒有這個形狀。審查沒有真的執行這條，是讀碼推得，我也只讀碼確認。
- adversary 另提：自動離開（hooks/resume.js）把規則存成 null 因而退回讀 profile，這是 fe9e5fb49 有意的取捨並有測試，不是新發現；但「預答開始時規則凍結」的文字在自動離開時略嫌過頭，可在 build 時一併註明。

未能檢查：快照的 resume 路徑沒有重跑；對抗審查沒有執行任何指令（唯讀 hook 擋下了它的一次嘗試）。

reads:
lib/guard.js — 第 453 行的 commit 早退與第 460 行的 `$(`、反引號、`>` 拒絕規則，要在 commit 分支補上
tests/guard-rules-commit.test.js — 補 `$(...)` 與反引號的測試，並先看它紅
docs/90-agent/plans/2026-11-10-patrol-6.md — Risks 第一條（sessions 紀錄檔繞過）要建成 TODO；此檔仍未提交
docs/90-agent/todo/station-93.md — 305px 標題，已獲 polish 結案
hooks/resume.js — 自動離開把規則存 null 的位置（第 67 行）

```json gate
{
  "plain": {
    "done": "我跑了 fast 測試（7513 全過）、docs-check（乾淨）、commit 守門測試的突變、週報頁真頁 render 審查和一個對抗審查。",
    "result": "對抗審查找到一個安全繞過：git commit 訊息裡的 $(echo {} > .fankeel/profile.json) 會被當成唯讀而放行，所以守門的 commit 例外開得太寬，測試也沒測到。",
    "decide": "要不要回 build 補上這個繞過的測試與修正（同時把 sessions 紀錄檔繞過建成 TODO），還是直接進 land。",
    "risk": "沒拍修改前的基準圖，語言按鈕右緣缺口是否早已存在不確定；481 到 599px 之間按鈕間距沒量；對抗審查的繞過是讀碼推得，沒有真的執行。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : TODO 全表盤點，commit 守門有 $() 繞過，要回 build 修嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build：在 commit 分支補上對 $(、反引號、> 的拒絕並先寫紅測試，另把 sessions 繞過建成 TODO。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：我再量 481 到 599px 的間距，或拍基準圖比較語言按鈕缺口，繞過仍留著。"
        },
        {
          "label": "Go to Land",
          "description": "不修繞過直接進 land：profile 守門會帶著已知可繞過的 commit 例外上線；只在你接受這個風險、另開 TODO 追時選。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡；next 記著待回 build 修 commit 守門的 $() 繞過。"
        }
      ]
    }
  ],
  "next": "待回 build：lib/guard.js 的 commit 例外要拒絕 $(、反引號與 >，並補會紅的測試。"
}
```
