{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : worktree gc，要進 verify 嗎？\n\n做了什麼：四組計畫共 10 個任務（加一輪整枝審查修正）都建完並審過，fast suite 7554 通過、0 失敗。\n結果：worktree 現在由 lib/worktree.js 的 removeWorktree 統一刪除，junction 不會被跟進去，git 拒絕髒樹時一定保留；residue.js 能判斷可清的樹，land 自動跑，orient 與 land 顯示可清數與上限。\n要你決定：要不要進 verify；另外 orient 約 2.4 秒略超計畫的 2 秒門檻，是否接受，或留給 verify 裁定。\n還沒驗過或有風險：未在 macOS 與 8.3 短檔名路徑跑過；暫存樹只看 HEAD 年齡（規格如此）；profile-keys.md 還有約 9 條引用行號未對上；docs 修正後沒有再跑完整 suite。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 做對抗審查與變異測試：重點看 realpath 保護、junction 刪除、idle 計算，並裁定 orient 約 2.4 秒是否接受。fast suite 7554 通過。"
        },
        {
          "label": "Stay in Build",
          "description": "多一輪 fixer 與 suite，補 profile-keys.md 剩的引用行號與 orient 的 confirm:false 測試。"
        },
        {
          "label": "暫停",
          "description": "停在這裡；程式與文件都已提交，之後可從 verify 接續，沒有未提交的修改（只剩未追蹤的雜檔 ===true）。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : worktree gc，要進 verify 嗎？\n\n做了什麼：四組計畫共 10 個任務（加一輪整枝審查修正）都建完並審過，fast suite 7554 通過、0 失敗。\n結果：worktree 現在由 lib/worktree.js 的 removeWorktree 統一刪除，junction 不會被跟進去，git 拒絕髒樹時一定保留；residue.js 能判斷可清的樹，land 自動跑，orient 與 land 顯示可清數與上限。\n要你決定：要不要進 verify；另外 orient 約 2.4 秒略超計畫的 2 秒門檻，是否接受，或留給 verify 裁定。\n還沒驗過或有風險：未在 macOS 與 8.3 短檔名路徑跑過；暫存樹只看 HEAD 年齡（規格如此）；profile-keys.md 還有約 9 條引用行號未對上；docs 修正後沒有再跑完整 suite。": "Go to Verify (Recommended)"
  }
}