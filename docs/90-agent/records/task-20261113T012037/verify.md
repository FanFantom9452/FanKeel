# Verify：gate 一次寫對

結論：五項端到端檢查全部成立，但 adversary 對兩處規格承諾提出了站得住腳的反駁（四行重複、Back to 修正走不到），所以建議退回 build 補，而不是直接進 Audit。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 8c79fa61-... --root F:/ymlab/fankeel --fast
suite: 8182 pass, 1 fail @ 314a9014 — retried tests/fixture-start.test.js alone, passed: a held port rejects well inside 60s and names EADDRINUSE
```

那一項敗是計時測試，單獨重跑即過，與本批無關。build 報告說 `tests/sources-doc.test.js:61` 紅，這次已經不紅。

```
$ node .fankeel/build/task-20261113T012037/scratch/e2e.js   (真的把 PreToolUse payload 餵給 hooks/gate.js，每案一個暫存專案)
PASS a / PASS b / PASS c / PASS d / PASS e (summary), sessions.js --intercepts: "stage gates 1, first try 1 (100%)"
```

- (a) 沒印四行的 session gate 放行 — held。回傳只有 `updatedInput`、沒有 `permissionDecision`，`questions[0].question` 以 `plainLines` 四行結尾，並以原題目開頭。
- (b) `Go to plan` 被改成 `Go to Plan (Recommended)` 代送 — held，pass 列帶 `fixed: true`。
- (c) controlled 站改寫題目後，以檔案原文加四行代送 — held，pass 列 `fixed: true`。
- (d) 缺 json gate 區塊加 option 格式錯，同一封退件 — held：退件同時含「holds no `json gate` block」與 `questions[0].options[0].label` 的格式錯。限制：只有 header 錯不會退件，因為 header 會被自動改正。我另試只剩兩個選項，格式檢查不擋，這不在規格內，只是附帶觀察。
- (e) 記到 `gate-pass`、`sessions.js --intercepts` 印出首次通過率、pass 不進 total — held：`summary()` 的 total 與 byRule 沒有 pass，`gates` 為 `{n:1, firstTry:1}`；deny 案 total 為 1。
- 舊符號 `plainUnprinted`、`waitForPlain`、`saidThisTurn` 在 hooks、lib、scripts、skills、agents、docs 中都已無引用 — held。
- docs: 未發現新增的錯誤頁；docs-check 剩下的 `gone` 都是舊 task 研究檔，`docs/90-agent/todo/model-3.md:12` 指 `lib/stages.js:791` 是舊 todo，非本批造成。
- fixed here: none。
- adversary: 一個 reviewer（high）反駁四條 → build（它沒重跑程式，只讀碼與一次純計算；我未派 opus 複核，所以都是未複核的 PLAUSIBLE）：
  1. `hooks/gate.js:606,634-635`：controlled 站的 controller 若把四行貼在原文 copy 下面，`gateMatches` 嚴格相等不成立、重疊度約 0.45 低於門檻 0.5，被當成 controller 自己的題目，in-flight 標記不清、copy 錯誤不查 → build（規格 §1「題目已帶四行不重複」只測了非 controlled 路徑；應先 `stripPlain` 再比對）。
  2. 同檔 `:634-667`：同 stage header 且重疊度超過 0.5（用 `Go to`／`Stay in`／`暫停` 的一般 gate 題可達 0.72）的另一題，會被靜默換成檔案 gate，其他題一併丟掉，沒有 systemMessage → build 或記成已知取捨。
  3. `hooks/gate.js:547` 與 `lib/handoff.js:393-399`：`fixGate` 只在 `own && gated` 時跑，而 `gated` 要求 option one 名下一站，所以 `back to build` 這類只算 `backGate` 的題從 hook 走不到 header／大小寫修正，只有 `tests/gate-fix.test.js:30` 的單元測試蓋到 → build。
  4. 首次通過率偏弱：pass 在「問出去」時寫、不是「答完」，同題重問會寫兩筆都算一次過；同 session 同 stage 任何 gate.js deny（含 away-hold、already-answered 等非格式退件）都算失敗；`since` 切掉較早的 deny 會讓 pass 變成首次。上線後 24／30 的標準因此量到的是偏的數字 → 可併入 build 或記進 Watch TODO。
  held：`summary()` 所有讀取者（station、taskcard、sessions）都排除 pass；預答、監控站、away 的答案都以改寫後的題目為 key；security、silent-failure、comment 三個 lens 皆 none。

reads:
F:/ymlab/fankeel/.claude/worktrees/nice-mendeleev-75b07b/hooks/gate.js — 第 547、606、634-667 行，上述前三項反駁的位置
F:/ymlab/fankeel/.claude/worktrees/nice-mendeleev-75b07b/lib/handoff.js — fixGate（393-399）與 gateMatches
F:/ymlab/fankeel/.claude/worktrees/nice-mendeleev-75b07b/lib/intercepts.js — gatesOf（61-79）的首次通過算法
F:/ymlab/fankeel/.claude/worktrees/nice-mendeleev-75b07b/.fankeel/build/task-20261113T012037/scratch/e2e.js — 可重跑的端到端驅動，補修後改它即可驗

```json gate
{
  "plain": {
    "done": "我把真的 payload 餵給 hooks/gate.js，跑了五項端到端檢查。快速套件過 8182 項，另派一位 adversary 反駁證據。",
    "result": "五項檢查全部成立，但 adversary 指出兩處規格承諾有漏洞，一處是四行重複，一處是 Back to 的修正走不到。",
    "decide": "你要決定退回 build 補這兩處，還是接受現況直接進 Audit。",
    "risk": "adversary 的四條反駁我沒有再派 opus 複核，所以只是可信但未確認；首次通過率的算法偏弱，上線後的 24／30 標準可能量得不準。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : gate 一次寫對，adversary 反駁了兩處規格承諾，要退回 build 補嗎？",
      "options": [
        {"label": "Back to Build (Recommended)", "description": "補 controlled 站四行重複與 Back to 修正走不到這兩處，各加一個會失敗的測試；因為規格 §1、§2 明寫了這兩個承諾，而現在的測試只蓋到一半路徑。"},
        {"label": "Stay in Verify", "description": "先留在 Verify，由我派 opus 複核 adversary 的四條，再決定哪幾條真的要補。"},
        {"label": "Go to Audit", "description": "接受現況直接進 Audit；兩處漏洞仍在，控制站貼四行時會多一次錯放，Back to 的大小寫仍靠 session 自己寫對。"},
        {"label": "暫停", "description": "先停在這裡，之後再繼續。"}
      ]
    }
  ],
  "next": "退回 build 補四行重複與 Back to 修正，再回 Verify 重跑 e2e.js。"
}
```
