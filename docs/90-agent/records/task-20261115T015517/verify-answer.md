{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : 卡頓取證，沒有基線的報告寫法要修，回 build 嗎？\n\n做了什麼：我跑了 fast suite、docs-check、真的 snap 與 report、三平台 dry-run，並派了一個 adversary；四個突變檢查派出去但一個都沒跑成。\n結果：suite 8534 通過、1 條重跑通過；功能本體成立，但沒有基線時報告印出「基線 不在前幾名」，和 stall.md 的說法不一致。\n要你決定：要回 build 修報告的基線寫法並補測試，還是帶著這個小缺陷直接進 audit。\n還沒驗過或有風險：突變檢查 0 個跑成，不知道 stall-watch 的 crontab 保護、land 的關閉範圍有沒有測試守住；conhost --headless 從未真跑；launchctl、systemctl、crontab 的錯誤文字沒驗；@slow 沒跑。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "修 lib/stall-report.js 在沒有基線時的程序列，補一條測試，並在 worktree 內重跑那四個突變；代價是多一輪 build 與 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，等你決定要不要接受突變未跑的風險；不改任何程式。"
        },
        {
          "label": "Go to Audit",
          "description": "帶著這個小缺陷往下走：報告只是多寫一句誤導的「基線 不在前幾名」，不影響快照與看門狗；四個突變維持未驗證。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，這個任務分支的提交都保留，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : 卡頓取證，沒有基線的報告寫法要修，回 build 嗎？\n\n做了什麼：我跑了 fast suite、docs-check、真的 snap 與 report、三平台 dry-run，並派了一個 adversary；四個突變檢查派出去但一個都沒跑成。\n結果：suite 8534 通過、1 條重跑通過；功能本體成立，但沒有基線時報告印出「基線 不在前幾名」，和 stall.md 的說法不一致。\n要你決定：要回 build 修報告的基線寫法並補測試，還是帶著這個小缺陷直接進 audit。\n還沒驗過或有風險：突變檢查 0 個跑成，不知道 stall-watch 的 crontab 保護、land 的關閉範圍有沒有測試守住；conhost --headless 從未真跑；launchctl、systemctl、crontab 的錯誤文字沒驗；@slow 沒跑。": "Back to Build (Recommended)"
  }
}