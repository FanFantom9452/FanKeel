# land — 補齊工作流缺口

221e56a6c merge: 補齊工作流缺口：中途提問與 gate、commit 檔格式、brain 卡住確認、交棒拒絕 hook 實測、Workflow 扇出實跑
要求: 盤點並補齊工作流驗證的缺口：中途提問與 gate、commit 檔格式、brain 卡住確認、交棒拒絕 hook 實測、Workflow 扇出實跑
做了什麼:
  - build 中途問一題後，階段尾的 gate 仍會問人，因為只有真正的 gate 才會蓋上已問記號
  - stage agent 的 commit 檔在 into 行後面沒列路徑時，commit.js 會直接拒絕並說原因，不再把訊息當成路徑
  - fankeel-brain 的說明寫明 into 行之後要先逐行列路徑、空一行，再寫訊息
為什麼這樣做: 用 gate.js 裡現成的 isGate 和 backGate 判斷，沒有另寫新規則；原本想用 eval.js -p 實跑拒絕 hook，但它證明不了這支 hook，所以拿掉，改成你在 Desktop 實測
驗過・沒驗過: 完整測試 9155 過、2 敗且單獨重跑都過；兩支新測試改前紅、改後綠；Desktop 主 session 會不會觸發拒絕 hook 還沒人看過
花費: 合計 $9.25，1 小時 15 分；主 session（opus-5-5）$5.57；subagent 17 個（sonnet-5-5、opus-5-5）$3.68。
還剩什麼: 交棒拒絕 hook 的 Desktop 實測要你離開一次再看；Workflow 扇出沒有實跑證據，那條 TODO 保持開著；版本 0.275.3 還沒推送
suite: 9155 pass, 2 fail @ 16eb2269（分支上；兩敗單獨重跑都過，record stands）
merge 後 main：9166 pass, 4 fail @ c1767954a — station-flow-expect、station-real-305 單獨跑過；render-gate-plain、sources-doc 在拿掉本次 merge 的 main 上照樣紅（sources-doc 缺鄰座的 docs/90-agent/judgements/2026-11-30-compact-window-env.md 那列），不是本次造成
ci: 沒推，無
紀錄: docs/90-agent/records/2026-11.md#r-2026-11-30-ba97e2ca
branch: main  沒推 22
push: land.push — false

TODO：中途提問｜build.md 判已問、commit 檔格式｜agent 讀不到、`await.js`｜brain 卡住無訊號 已結案；away｜拒絕後繼續 hook、Workflow 扇出｜沒實跑驗證 保持開著；新增 Pane shell｜重載後清空。

收工清單：
1. land.js clean 沒跑：main 合併後測試紅，所以 worktree fk/ba97e2ca 與分支留著，等 main 綠了再 `node F:/ymlab/fankeel-dist/scripts/land.js clean --session ba97e2ca-ffe8-4190-810b-997d4871af77`
2. 刪掉驗基線用的暫存 worktree：`git worktree remove --force .fankeel/build/task-20261130T125112/basewt`
3. queued.sh 那條寫上游表的指令不用跑，表已用別的方式補上
4. 交棒拒絕 hook 的 Desktop 實測（R7）

```json gate
{
  "plain": {
    "done": "我把分支合進 main、升到 0.275.3、寫好紀錄，結了三條 TODO，並在 main 上查了合併後的測試。",
    "result": "合併後 main 有 4 個紅，兩個單獨跑會過，另兩個拿掉本次 merge 照樣紅，所以都不是這次造成。",
    "decide": "你要決定收工；收工會把任務標成結束，worktree 和暫存 worktree 留在收工清單。",
    "risk": "main 上 render-gate-plain 與 sources-doc 仍是紅的，要鄰座或另開任務修；拒絕 hook 的 Desktop 實測還沒做。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : 補齊工作流缺口，現在收工嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Wrap up — 收工 (Recommended)", "description": "結束這個任務，紀錄在 docs/90-agent/records/2026-11.md#r-2026-11-30-ba97e2ca；worktree 清理和 Desktop 實測留在收工清單。"},
        {"label": "Stay in Land", "description": "留在 land，先修 main 上那兩個既有的紅，再清 worktree 收工。"},
        {"label": "匯出並回顧", "description": "匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准；整段對話會經過一個 opus，長的要數萬 token，檔案含這裡說過的一切。"},
        {"label": "暫停", "description": "先停在這裡，next 設成：main 綠了之後跑 land.js clean 再收工。"}
      ]
    }
  ],
  "next": "main 綠了之後跑 land.js clean，再收工。"
}
```
