{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : Pane tab 選單已實作，進 verify 嗎？\n\n做了什麼：我把 Pane 改成六個 tab 的選單，Desktop 上用 Svg 畫 tab、Client 接點擊，並補了九條測試與兩頁文件。\n結果：pane 相關測試與 mod 測試都過；快速套件只剩一個連接埠測試在負載下失敗，單跑通過。\n要你決定：你要決定這樣就進 verify，或先在 Desktop 實機點一次再說。\n還沒驗過或有風險：不同縮放下 Client 對齊、9 個 agent 與 38 個 tasks 的長清單在 Desktop 的樣子都沒驗過，修補回合後整套套件也沒重跑。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "核准這版 tab 選單進 verify，由 verify 重跑整套測試、docs-check 與對照 mockup。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：指名哪個 tab 或哪項行為要改，例如長清單要不要分頁。"
        },
        {
          "label": "暫停 Build",
          "description": "停在這裡，之後先在 Desktop 實機點過 tab 再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : Pane tab 選單已實作，進 verify 嗎？\n\n做了什麼：我把 Pane 改成六個 tab 的選單，Desktop 上用 Svg 畫 tab、Client 接點擊，並補了九條測試與兩頁文件。\n結果：pane 相關測試與 mod 測試都過；快速套件只剩一個連接埠測試在負載下失敗，單跑通過。\n要你決定：你要決定這樣就進 verify，或先在 Desktop 實機點一次再說。\n還沒驗過或有風險：不同縮放下 Client 對齊、9 個 agent 與 38 個 tasks 的長清單在 Desktop 的樣子都沒驗過，修補回合後整套套件也沒重跑。": "Go to Verify (Recommended)"
  }
}