{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，build 做完了，進 verify 嗎？\n\n做了什麼：二十二個計畫全部記滿：這一批補完了 Docs 與手機頁的 render 審查與修正、compare 分組列、mockup 自審、bundle 重建，並修掉本 build 造成的 suite 紅燈。\n結果：fast suite 剩 3 條失敗，都不是本 build 造成（README 頁數、鄰居的 tiktok-sources.md、舊 todo frontmatter）；docs-check 還有約 134 行舊引用，主要在 station.md。\n要你決定：要不要進 verify，並決定整支 review 列出的死程式碼、額度色調不一致、時長 helper 重複等項目何時開成 TODO。\n還沒驗過或有風險：Mobile 第二輪 render 原判是 fix/polish，是我裁定剩餘項目屬 TODO 後記為 ship；沒有跑含 @slow 的完整 suite；docs/README.md 與 profile.json 有鄰居未提交修改。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "二十二個計畫都記滿，suite 只剩三條非本 build 造成的紅燈；整支 review 的死程式碼等項目在報告裡，verify 後開 TODO。"
        },
        {
          "label": "Stay in Build",
          "description": "先把死程式碼、額度色調與時長 helper 這些整支 review 的項目也做掉，再進 verify；會多一輪實作。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再繼續；報告與 commit 都已就位。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，build 做完了，進 verify 嗎？\n\n做了什麼：二十二個計畫全部記滿：這一批補完了 Docs 與手機頁的 render 審查與修正、compare 分組列、mockup 自審、bundle 重建，並修掉本 build 造成的 suite 紅燈。\n結果：fast suite 剩 3 條失敗，都不是本 build 造成（README 頁數、鄰居的 tiktok-sources.md、舊 todo frontmatter）；docs-check 還有約 134 行舊引用，主要在 station.md。\n要你決定：要不要進 verify，並決定整支 review 列出的死程式碼、額度色調不一致、時長 helper 重複等項目何時開成 TODO。\n還沒驗過或有風險：Mobile 第二輪 render 原判是 fix/polish，是我裁定剩餘項目屬 TODO 後記為 ship；沒有跑含 @slow 的完整 suite；docs/README.md 與 profile.json 有鄰居未提交修改。": "Go to Verify (Recommended)"
  }
}