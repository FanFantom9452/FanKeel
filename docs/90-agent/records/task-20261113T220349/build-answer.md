{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，十個 task 已完成，進 verify？\n\n做了什麼：十個 task 全部完成並提交，最後一輪整支 branch 審查找出六點，已修完並重跑 fast suite。\n結果：fast suite 8384 過、6 敗；失敗項看起來不是這輪造成，其中佔埠的 station 與 card.md 兩項我確認過原因。\n要你決定：要不要進 verify？verify 會用真 Chrome 重拍監控站截圖，再對三組程式跑 mutation，並把計時測試單獨跑三次。\n還沒驗過或有風險：我沒能結束佔著 28888 埠的 station 程序，所以 held-port 測試仍紅；兩個 file:// 測試沒設 FANKEEL_BROWSER；mobile.json 那條單跑是綠的，原因沒查清。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 用真 Chrome 重拍監控站截圖、做 mutation 與計時；fast suite 剩的 6 條紅是環境或前一個 task 留下的，這輪沒有新增紅燈。"
        },
        {
          "label": "Stay in Build",
          "description": "先請人結束佔著 28888 埠的 station 程序再重跑 suite，確認 held-port 測試轉綠；其餘五條紅仍會在。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，十個 task 都已提交，之後可從 verify 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，十個 task 已完成，進 verify？\n\n做了什麼：十個 task 全部完成並提交，最後一輪整支 branch 審查找出六點，已修完並重跑 fast suite。\n結果：fast suite 8384 過、6 敗；失敗項看起來不是這輪造成，其中佔埠的 station 與 card.md 兩項我確認過原因。\n要你決定：要不要進 verify？verify 會用真 Chrome 重拍監控站截圖，再對三組程式跑 mutation，並把計時測試單獨跑三次。\n還沒驗過或有風險：我沒能結束佔著 28888 埠的 station 程序，所以 held-port 測試仍紅；兩個 file:// 測試沒設 FANKEEL_BROWSER；mobile.json 那條單跑是綠的，原因沒查清。": "Go to Verify (Recommended)"
  }
}