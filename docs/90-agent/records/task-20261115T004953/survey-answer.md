{
  "questions": [
    {
      "question": "Survey -> Build | fankeel : 分析卡頓元凶，接下來要在卡頓當下取證嗎？\n\n做了什麼：我派了四個 reader，查了 200 個 session 的背景任務、目前的行程、30 天事件紀錄和系統資源。\n結果：我沒找到 Claude 任務吃光資源的證據，因為記憶體、handle、GPU 都正常；最大嫌疑是遠端桌面走中繼連線，其次是 Synology Drive 一直吃一顆核心。\n要你決定：你要決定下一步是寫一支腳本在卡頓當下拍快照，還是先暫停。\n還沒驗過或有風險：機器量測時才開機 13 分鐘，所以卡頓當下的狀態沒有量到，結論還要等卡頓時再驗證。",
      "header": "Survey→Build",
      "options": [
        {
          "label": "Go to Build (Recommended)",
          "description": "Build 會寫一支只讀的快照腳本（行程、CPU 差量、CRD 是 relay 還是直連、Synology 上傳量），你下次卡頓時跑一次，就能確認元凶。這是 spike，腳本屬於用完即丟。"
        },
        {
          "label": "Stay in Survey",
          "description": "繼續留在 Survey，例如補查 dllhost CLSID 對應的元件，或是量 Synology Drive 的網路流量。"
        },
        {
          "label": "暫停",
          "description": "先不動。你可以先試著暫停 Synology Drive 同步，或是在 CRD 用戶端確認連線類型，下次卡頓時再回來。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Survey -> Build | fankeel : 分析卡頓元凶，接下來要在卡頓當下取證嗎？\n\n做了什麼：我派了四個 reader，查了 200 個 session 的背景任務、目前的行程、30 天事件紀錄和系統資源。\n結果：我沒找到 Claude 任務吃光資源的證據，因為記憶體、handle、GPU 都正常；最大嫌疑是遠端桌面走中繼連線，其次是 Synology Drive 一直吃一顆核心。\n要你決定：你要決定下一步是寫一支腳本在卡頓當下拍快照，還是先暫停。\n還沒驗過或有風險：機器量測時才開機 13 分鐘，所以卡頓當下的狀態沒有量到，結論還要等卡頓時再驗證。": "Go to Build (Recommended)"
  }
}