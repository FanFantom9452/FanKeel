{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，帶著 8 條非本次造成的紅進 land？\n\n做了什麼：重跑整套 fast suite 與 docs-check，並派一個 adversary 檢查 8 條紅的歸因。\n結果：6957 pass、8 fail；adversary 讀 7 個 commit，沒有一條紅能歸給本次，只是 4 條尚未逐條追。\n要你決定：是否帶著這 8 條紅（鄰居的未追蹤檔、先前就紅、環境負載）進 land。\n還沒驗過或有風險：tiktok 三條與埠占用那條只是推定；registry.md 等 7 處引用漂移未修；ask entry 被壓縮的疑慮未驗證。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "本次 commit 沒動 lib，8 條紅來自鄰居的 tiktok-sources.md、先前就紅的 todo 條目或環境負載；land 會跑整套 suite 再檢查。"
        },
        {
          "label": "Stay in Verify",
          "description": "先追 tiktok 三條與埠占用那條的原因，或派 fixer 修 registry.md 的漂移引用，再回來決定。"
        },
        {
          "label": "Back to Build",
          "description": "退回 build，把 registry.md 等 7 處漂移引用與 ask entry 壓縮疑慮一併處理。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，等你處理鄰居的未追蹤檔後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，帶著 8 條非本次造成的紅進 land？\n\n做了什麼：重跑整套 fast suite 與 docs-check，並派一個 adversary 檢查 8 條紅的歸因。\n結果：6957 pass、8 fail；adversary 讀 7 個 commit，沒有一條紅能歸給本次，只是 4 條尚未逐條追。\n要你決定：是否帶著這 8 條紅（鄰居的未追蹤檔、先前就紅、環境負載）進 land。\n還沒驗過或有風險：tiktok 三條與埠占用那條只是推定；registry.md 等 7 處引用漂移未修；ask entry 被壓縮的疑慮未驗證。": "Go to Land (Recommended)"
  }
}