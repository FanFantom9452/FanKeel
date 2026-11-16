{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 交棒任務在 profile 下自己走完 land，是否進 Verify？\n\n做了什麼：四組共 8 個任務都做完並審過，整枝審查的 6 項發現已修，另開了一則同秒撞名的 TODO。\n結果：第二次 fast suite 是 8886 過、7 敗；其中兩條是我改措辭造成、已改測試單跑全過，其餘五條我判斷是先前就有或環境造成，但沒有在 BASE 上逐條驗證。\n要你決定：是否照現狀進 Verify，讓 verify 去確認那五條紅是既有的。\n還沒驗過或有風險：修正後沒有再跑完整 suite；docs-check 的 moved 發現沒有跟第一個 BASE 比對；land 合併 main 後 skill-size 的 fankeel 上限要改成 39500。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify：兩條我造成的紅已修，其餘五條紅判斷為既有或環境造成，讓 verify 重跑完整 suite 並比對 BASE 確認。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build：先把剩下五條紅在 BASE 上逐條驗證、再跑一次 fast suite 與 docs-check，才往下走。"
        },
        {
          "label": "暫停",
          "description": "暫停：不進下一步，之後再回來決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 交棒任務在 profile 下自己走完 land，是否進 Verify？\n\n做了什麼：四組共 8 個任務都做完並審過，整枝審查的 6 項發現已修，另開了一則同秒撞名的 TODO。\n結果：第二次 fast suite 是 8886 過、7 敗；其中兩條是我改措辭造成、已改測試單跑全過，其餘五條我判斷是先前就有或環境造成，但沒有在 BASE 上逐條驗證。\n要你決定：是否照現狀進 Verify，讓 verify 去確認那五條紅是既有的。\n還沒驗過或有風險：修正後沒有再跑完整 suite；docs-check 的 moved 發現沒有跟第一個 BASE 比對；land 合併 main 後 skill-size 的 fankeel 上限要改成 39500。": "Go to Verify (Recommended)"
  }
}