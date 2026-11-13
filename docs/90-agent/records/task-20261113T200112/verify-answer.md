{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，station 四格兩格過兩格沒驗到，是否進入 Land？\n\n做了什麼：我跑了整套快速測試、docs-check，用 Chrome 拍了 station 四格，派一個對手審查，並用 fixer 修了 station.md 三處行號。\n結果：測試 8366 過、唯一的紅在重跑後通過；四格中任務卡與 docs-flow 兩格拍成，Esc 退出鑽入與 412 寬麵包屑兩格因為找不到麵包屑元素而失敗。\n要你決定：使用者要看截圖簽收，並決定那兩格失敗是留著開條目、還是先退回 build 查。\n還沒驗過或有風險：失敗是測試格定位問題還是真的 bug 我無法分辨；對手沒跑安全等三個透鏡，也沒有核對每個 ledger 範圍的 commit 是否存在。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "套件綠、文件已修；「station｜四項沒在瀏覽器看過」保留，記下 Esc 與 412 麵包屑沒驗到。截圖在報告 reads 列的路徑。"
        },
        {
          "label": "Back to Build",
          "description": "退回 build 查 docs-flow 鑽入點不到麵包屑是 bug 還是格子定位錯；要多一輪，結果可能只是調整 render.json 的點擊目標。"
        },
        {
          "label": "Stay in Verify",
          "description": "補派 render-reviewer 與安全透鏡的對手再審一次；多花一輪，目前的結論多半不變。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後接續；已拍的截圖與 verify-commit.md 都保留。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，station 四格兩格過兩格沒驗到，是否進入 Land？\n\n做了什麼：我跑了整套快速測試、docs-check，用 Chrome 拍了 station 四格，派一個對手審查，並用 fixer 修了 station.md 三處行號。\n結果：測試 8366 過、唯一的紅在重跑後通過；四格中任務卡與 docs-flow 兩格拍成，Esc 退出鑽入與 412 寬麵包屑兩格因為找不到麵包屑元素而失敗。\n要你決定：使用者要看截圖簽收，並決定那兩格失敗是留著開條目、還是先退回 build 查。\n還沒驗過或有風險：失敗是測試格定位問題還是真的 bug 我無法分辨；對手沒跑安全等三個透鏡，也沒有核對每個 ledger 範圍的 commit 是否存在。": "Go to Land (Recommended)"
  }
}