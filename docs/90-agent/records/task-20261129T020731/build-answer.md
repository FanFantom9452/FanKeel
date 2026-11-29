{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : TODO 全表盤點，要現在進 Verify 嗎？\n\n做了什麼：我實作並審查了 41 項任務裡約 33 項，把它們的變更提交進 main，兩次付費 eval 也跑完。\n結果：三段位元組上限、fan-out 分段、站台與 PM 畫面修正都已在 main；快速套件剩 4 項紅，其中一項需要你決定。\n要你決定：要不要先進 Verify，把 K1 任務 2 與 K2 記到收工清單；以及 tests/resume.test.js 的上限 2880 要調高還是刪規則文字。\n還沒驗過或有風險：整枝審查、H1／H2 頁面 render 審查、每任務 task-check 都沒跑；標頭上限在長任務名時會超過 360 位元組；兩次 eval 共花 8.89 USD。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify 用整枝審查、頁面 render 審查與完整套件補查這次沒跑的檢查；K1 任務 2 與 K2 三項記入收工清單，不在這裡做。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build 先做 K1 任務 2 和 K2（約 4.3 USD 付費），並重跑快速套件；但交棒模式下的 launch 規則仍會擋住探測。"
        },
        {
          "label": "暫停",
          "description": "停在這裡不往下走，等你回來看過紅的測試和標頭上限的問題再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : TODO 全表盤點，要現在進 Verify 嗎？\n\n做了什麼：我實作並審查了 41 項任務裡約 33 項，把它們的變更提交進 main，兩次付費 eval 也跑完。\n結果：三段位元組上限、fan-out 分段、站台與 PM 畫面修正都已在 main；快速套件剩 4 項紅，其中一項需要你決定。\n要你決定：要不要先進 Verify，把 K1 任務 2 與 K2 記到收工清單；以及 tests/resume.test.js 的上限 2880 要調高還是刪規則文字。\n還沒驗過或有風險：整枝審查、H1／H2 頁面 render 審查、每任務 task-check 都沒跑；標頭上限在長任務名時會超過 360 位元組；兩次 eval 共花 8.89 USD。": "Go to Verify (Recommended)"
  }
}