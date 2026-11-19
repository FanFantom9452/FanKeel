{
  "questions": [
    {
      "question": "Survey -> Design | fankeel : 補派工量測，接受 architectural 七站路線進入 design？\n\n做了什麼：四位 reader 查了四項量測；我開過每一個引用的行號。\n結果：四項目前都沒有程式在記，因為類別只在三條預設路線上才存，gate 紀錄也沒有退回欄；四項各有一個明確的改點。\n要你決定：你要決定是否接受 architectural 七站路線，因為改的是每個 session 都會碰到的紀錄和派工 hook。\n還沒驗過或有風險：判決的 104/38 我重現不出來；auto 模式下 hook 改寫輸入會被拒，所以補 model 要改成拒絕再重派。",
      "header": "→Design",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 七站路線。design 會決定三件事：非預設路線的類別、退回理由的來源、沒帶 model 的派工是拒絕還是改寫。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，先釐清判決的 104/38 為何和 registry 實數 481/239 對不上，再進 design。"
        },
        {
          "label": "Go to Design — 降成 bounded",
          "description": "四項都是加欄位，用 bounded 路線 survey、design、build、verify、land 就可以；不寫 plan 檔，也不跑 audit。"
        },
        {
          "label": "暫停",
          "description": "現在停下，survey 報告留在原處，下次從 design 繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Design | fankeel : 補派工量測，接受 architectural 七站路線進入 design？\n\n做了什麼：四位 reader 查了四項量測；我開過每一個引用的行號。\n結果：四項目前都沒有程式在記，因為類別只在三條預設路線上才存，gate 紀錄也沒有退回欄；四項各有一個明確的改點。\n要你決定：你要決定是否接受 architectural 七站路線，因為改的是每個 session 都會碰到的紀錄和派工 hook。\n還沒驗過或有風險：判決的 104/38 我重現不出來；auto 模式下 hook 改寫輸入會被拒，所以補 model 要改成拒絕再重派。": "Go to Design (Recommended)"
  }
}