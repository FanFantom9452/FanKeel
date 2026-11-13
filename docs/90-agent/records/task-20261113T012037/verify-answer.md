{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : gate 一次寫對，adversary 反駁了兩處規格承諾，要退回 build 補嗎？",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "補 controlled 站四行重複與 Back to 修正走不到這兩處，各加一個會失敗的測試；因為規格 §1、§2 明寫了這兩個承諾，而現在的測試只蓋到一半路徑。"
        },
        {
          "label": "Stay in Verify",
          "description": "先留在 Verify，由我派 opus 複核 adversary 的四條，再決定哪幾條真的要補。"
        },
        {
          "label": "Go to Audit",
          "description": "接受現況直接進 Audit；兩處漏洞仍在，控制站貼四行時會多一次錯放，Back to 的大小寫仍靠 session 自己寫對。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : gate 一次寫對，adversary 反駁了兩處規格承諾，要退回 build 補嗎？": "Back to Build (Recommended)"
  }
}