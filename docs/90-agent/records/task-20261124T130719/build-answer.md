{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，render 判 fix 的抽屜捲動與未跑的收尾檢查要怎麼處理？\n\n做了什麼：H 修正與 station-v2 bundle 已提交，H3 的 mic 格 render 判為 ship\n結果：H2 抽屜格回 fix，只因抽屜內部捲動被判 overflow，所以 H 與 H2 還不能 complete\n要你決定：要不要把抽屜捲動當設計、補 base 圖或 allow-list 後再審，還是先進 Verify\n還沒驗過或有風險：J 的 render 沒有 ship；suite、docs-check、整支審查都沒跑；許多 commit 沒有第二審查",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "帶著未 complete 的 H、H2、J、L 進 Verify；verify 會重跑 suite 與 docs-check，抽屜捲動以設計行為記錄"
        },
        {
          "label": "Stay in Build",
          "description": "再派一位 build 補 base 圖或 allow-list、重審 H2 與 J，再跑 suite、docs-check、整支審查，之後才收尾"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，等你看過 render-h3b 的圖再決定"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，render 判 fix 的抽屜捲動與未跑的收尾檢查要怎麼處理？\n\n做了什麼：H 修正與 station-v2 bundle 已提交，H3 的 mic 格 render 判為 ship\n結果：H2 抽屜格回 fix，只因抽屜內部捲動被判 overflow，所以 H 與 H2 還不能 complete\n要你決定：要不要把抽屜捲動當設計、補 base 圖或 allow-list 後再審，還是先進 Verify\n還沒驗過或有風險：J 的 render 沒有 ship；suite、docs-check、整支審查都沒跑；許多 commit 沒有第二審查": "Go to Verify (Recommended)"
  }
}