- hooks/gate.js +4/-1、tests/gate.test.js +17 — 中途提問不再寫 gateAsked；reviewer clean
- scripts/commit.js +4/-1、agents/fankeel-brain.md、tests/commit-into-nopath.test.js (new) — into 後立刻空行就 exit 1；新測試已確認對 6c1d376fb 的舊 commit.js 紅、新碼綠
- docs/90-agent/reference/subagents.md +1 — R9 較弱說法，引用行號由 25 改成 22（reviewer 找出）
- tests/commit-worktree.test.js +1/-1 — reviewer 發現 R3 弄壞舊測試（into 後空行再接路徑），改成路徑緊接 into 下一行；commit-worktree 與 commit-into-nopath 共 14 過 0 敗

done: 3 of 3 列（R1R2、R3R4R5、R9），另加一輪修正（待 controller 提交，commit 檔 build-close-commit.md）
docs-check: 0 fixed，subagents.md 有多筆既有的 moved/past-end（:627、:647、:814、:967、:970），離本次新增的 :427 很遠，我沒有在 BASE 上逐筆確認它們是舊的
task-check: none
listed: none
hands: R7（Desktop 實測，交棒後排進收工清單）；R8 等 R7，這次不建
deferred: Workflow 扇出 TODO（dispatch-2）— 保持開著

要直接說的三件事：
1. R9 寫得比設計弱：.fankeel/build/task-20261129T142248/verify.md:22 與 :29 只證明 render 審查和 adversary 兩個結果回來了，沒有 Workflow 實跑的證據，所以 dispatch-2 不能照使用者先前的選擇結案，要保持開著。
2. fast suite 在 a7ea021bc 是 8767 過 6 敗。其中一敗 「into <path>: a plain block commits in that worktree」是 R3 造成，已修；其餘五敗（port 被占用兩個、fixture 專案名、focus-station --idle、stop 的 2 秒報告）看起來是環境或計時，與本次檔案無關，但我沒有在 6c1d376fb 上重跑證明。修正提交後的完整 suite 我沒有再跑（FANKEEL_BROWSER 未設）。
3. R3 的取捨：以前「into 後空行再接路徑」可被接受，現在拒絕；agents/fankeel-brain.md 已寫明路徑從 into 的下一行開始。若有別的 brain 的 commit 檔仍用空行，會得到 exit 1 和明確訊息。reviewer 另指出 subagents.md:427 那句放在 build workflow 段落末尾位置不太貼，我裁定保留（只有一句、不誤導）。

reads:
hooks/gate.js — emit 內 gateOpen 的條件
scripts/commit.js — into 行後空行的拒絕
docs/90-agent/reference/subagents.md — :427 的 R9 句子

```json gate
{
  "plain": {
    "done": "我完成了三組修改（中途提問不寫 gateAsked、commit 檔 into 後無路徑就拒絕、subagents.md 補一句），並依 reviewer 意見再修了一個被弄壞的舊測試和一個引用行號。",
    "result": "兩個新測試對舊碼紅、新碼綠；fast suite 在修正前 6 敗，其中 1 敗是本次造成且已修，另 5 敗看似環境問題但未在舊 commit 上證明。",
    "decide": "是否進入 Verify；交棒期間答案由 Recommended 選項代答。Workflow 扇出 TODO 因證據不足保持開著，與使用者先前選擇不同。",
    "risk": "修正後沒有重跑完整 suite；其餘 5 個失敗未確認與本次無關；R7 的 Desktop 實測還沒做，R8 尚未建；docs-check 的既有 moved 項目未在 BASE 上逐筆確認。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 補齊工作流缺口，build 完成並修了一輪，要進 verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進 verify：重跑完整 suite 確認那 5 個非本次的失敗，並查 R9 證據；Workflow 扇出 TODO 保持開著，R7 Desktop 實測排進收工清單。"},
        {"label": "Stay in Build", "description": "留在 build：先在舊 commit 上重跑那 5 個失敗的測試，證明與本次無關再往下。"},
        {"label": "暫停", "description": "先停在這裡，不進 verify，之後再繼續。"}
      ]
    }
  ],
  "next": "進 verify：重跑 suite，查 5 個非本次失敗與 R9 證據；R7 實測留收工清單"
}
```
