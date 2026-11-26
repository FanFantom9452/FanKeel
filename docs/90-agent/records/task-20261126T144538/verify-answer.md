{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，還有 2 個本次造成的失敗，要送回 Build 還是直接收工？\n\n做了什麼：我跑了 --fast 套件（7997 過、220 敗），把失敗分了類；I 的三次完整套件因為 node.exe 太多沒跑\n結果：220 個失敗裡，本次確認造成的 2 個：why.js 多匯出兩個名稱、fankeel-ask 超過大小上限；約 190 個是舊 station 頁面被刪後留下的過期測試\n要你決定：要不要把那 2 個本次造成的問題送回 Build 修，再收工；整套耗時的量測留到機器空閒時另做\n還沒驗過或有風險：三次完整套件和 E 組 render 判決都沒做；docs-check 沒跑完；沒有派 adversary；約 3 個失敗沒查出來源",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "送回 Build，修 why.js:391 多餘匯出、把 fankeel-ask 縮到 14400 bytes 以內，再回 Verify；本次造成的失敗歸零後才收工"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，等 node.exe 降到 10 個以下、鄰居的套件鎖釋放後，再補 I 的三次完整套件與 docs-check"
        },
        {
          "label": "Go to Land",
          "description": "帶著那 2 個失敗直接收工；「整套太慢，等閒時重量」那筆 TODO 不關閉並在收工清單記「三次完整套件未跑」，約 190 個舊 station 過期測試也留給別的任務"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再接；已 commit 的內容不受影響"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，還有 2 個本次造成的失敗，要送回 Build 還是直接收工？\n\n做了什麼：我跑了 --fast 套件（7997 過、220 敗），把失敗分了類；I 的三次完整套件因為 node.exe 太多沒跑\n結果：220 個失敗裡，本次確認造成的 2 個：why.js 多匯出兩個名稱、fankeel-ask 超過大小上限；約 190 個是舊 station 頁面被刪後留下的過期測試\n要你決定：要不要把那 2 個本次造成的問題送回 Build 修，再收工；整套耗時的量測留到機器空閒時另做\n還沒驗過或有風險：三次完整套件和 E 組 render 判決都沒做；docs-check 沒跑完；沒有派 adversary；約 3 個失敗沒查出來源": "Back to Build (Recommended)"
  }
}