{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 交棒任務在 profile 下自己走完 land，接受 architectural 七站路線嗎？\n\n做了什麼：我核對了三份判決點名的程式位置，也查了它們列的測試現在有沒有寫。\n結果：程式位置都還在，只有 registry.js 和 task.js 的行號漂移了。判決列的會失敗測試一條都還沒寫，三個選擇彼此不衝突。\n要你決定：你要決定是否接受 architectural 分類。因為這次會改 guard 介面和 land 鎖協定，所以路線多了 plan 和 audit 兩站。\n還沒驗過或有風險：suite.js --tree 在 worktree session 上會寫出什麼，我還沒有驗證，所以判決三的自證條件要先寫一條定性測試。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受七站路線：design 合併三份判決並寫決策頁，定下「人當下的話 > profile > 交棒預答 > hook 預設」；plan 再把約 14 條新測試拆成任務。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 改分類，例如退回 bounded 五站，不寫 plan 檔。風險是十幾條測試和七個檔案的改動都只能靠對話記住。"
        },
        {
          "label": "暫停 survey",
          "description": "先停在這裡，報告會留著，之後回來可以直接從 design 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 交棒任務在 profile 下自己走完 land，接受 architectural 七站路線嗎？\n\n做了什麼：我核對了三份判決點名的程式位置，也查了它們列的測試現在有沒有寫。\n結果：程式位置都還在，只有 registry.js 和 task.js 的行號漂移了。判決列的會失敗測試一條都還沒寫，三個選擇彼此不衝突。\n要你決定：你要決定是否接受 architectural 分類。因為這次會改 guard 介面和 land 鎖協定，所以路線多了 plan 和 audit 兩站。\n還沒驗過或有風險：suite.js --tree 在 worktree session 上會寫出什麼，我還沒有驗證，所以判決三的自證條件要先寫一條定性測試。": "Go to Design (Recommended)"
  }
}