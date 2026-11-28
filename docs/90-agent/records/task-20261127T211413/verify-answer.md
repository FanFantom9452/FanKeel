{
  "questions": [
    {
      "question": "Verify -> Audit | fankeel : gate 報告渲染器與 Pane 進度條，三項未證實，要進 Audit 嗎？\n\n做了什麼：重跑快測 8330 全過，逐項對規格，派渲染審查三次與一位對手審查員。\n結果：規格大致成立；但渲染審查沒有 ship 紀錄，表格捲動沒練到，station.link 為空時超出 2400 字上限無測試。\n要你決定：要退回 Build 補這三項，還是接受風險直接進 Audit？\n還沒驗過或有風險：渲染審查三次都是 recapture，所以頁面行為只有 gate ...0008 的實拍為證；ledger 是 0 of 12。",
      "header": "Verify→Audit",
      "options": [
        {
          "label": "Go to Audit",
          "description": "快測 8330 全過、對手審查沒有安全問題；但渲染沒有 ship 紀錄、表格捲動未練到、station.link 為空時超 2400 字無測試，這三項帶進 Audit 不處理。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "回 Build 補三件事：用寬表格拍一次展開的 gate 頁、為 station.link 為空補測試或縮短規則、重跑渲染審查取得 ship；之後再回 Verify。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡，next 寫明下次選 Back to Build，補渲染與字數問題。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Audit | fankeel : gate 報告渲染器與 Pane 進度條，三項未證實，要進 Audit 嗎？\n\n做了什麼：重跑快測 8330 全過，逐項對規格，派渲染審查三次與一位對手審查員。\n結果：規格大致成立；但渲染審查沒有 ship 紀錄，表格捲動沒練到，station.link 為空時超出 2400 字上限無測試。\n要你決定：要退回 Build 補這三項，還是接受風險直接進 Audit？\n還沒驗過或有風險：渲染審查三次都是 recapture，所以頁面行為只有 gate ...0008 的實拍為證；ledger 是 0 of 12。": "Back to Build (Recommended)"
  }
}