## 2026-11-30T13:42:13.032Z Build→Verify
question: Build -> Verify | fankeel : 開任務時自動檢查專案升級，build 完成，進 verify？
options: Go to Verify (Recommended)｜Stay in Build｜暫停 Build
picked: Go to Verify (Recommended)
by: handover

~~~json answer
{
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 開任務時自動檢查專案升級，build 完成，進 verify？\n\n做了什麼：做了什麼：三個 sonnet implementer 做完偵測、rewrite 新旗標和 skill 與文件說明。\n結果：結果：task.js start 會印 upgrade: 行，todo.js rewrite 收 --title 和 --description，相關測試全綠。\n要你決定：要你決定：進 verify，或留在 build 補逐項審查。\n還沒驗過或有風險：還沒驗過或有風險：沒派逐項 reviewer、沒跑完整 fast suite，也沒用 0.152.0 的 41 筆實跑；skill 大小上限調高了。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進驗證：跑完整 suite、審查，並用 0.152.0 的舊專案實跑偵測。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 補逐項 reviewer 審查再往下。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，之後從 build gate 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Build -> Verify | fankeel : 開任務時自動檢查專案升級，build 完成，進 verify？\n\n做了什麼：做了什麼：三個 sonnet implementer 做完偵測、rewrite 新旗標和 skill 與文件說明。\n結果：結果：task.js start 會印 upgrade: 行，todo.js rewrite 收 --title 和 --description，相關測試全綠。\n要你決定：要你決定：進 verify，或留在 build 補逐項審查。\n還沒驗過或有風險：還沒驗過或有風險：沒派逐項 reviewer、沒跑完整 fast suite，也沒用 0.152.0 的 41 筆實跑；skill 大小上限調高了。": "Go to Verify (Recommended)"
  }
}
~~~
