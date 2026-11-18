{
  "questions": [
    {
      "question": "Verify -> Land | fankeel : TODO 全表盤點，要回 build 修守衛回歸，還是直接進 land？\n\n做了什麼：八位 verifier 各驗一個計畫組，fast suite 重跑，adversary 與 opus confirmer 審過，並用 Pane 的繪圖函式自拍了一次對照 mockup；一行引用行號在這裡修了。\n結果：A、B、C、E、E2、H 組的測試都過，但 `lib/guard.js` 有一個確認的回歸：引號內以 `<` 或 `>` 開頭的 grep 樣式讓 `~/.claude` 的遞迴搜尋不再被擋。\n要你決定：要不要回 build 修這個守衛回歸（並補 `--resume` 經 hook 的測試），還是承擔風險直接進 land。\n還沒驗過或有風險：沒進 land 就有一個守衛回歸；Pane 沒有 render reviewer 的 ship verdict；G 任務 2、3 與花費頁重拍留在收工清單；多數組沒跑 mutation。",
      "header": "Verify→Land",
      "options": [
        {
          "label": "Go to Land",
          "description": "不修直接進 land：`lib/guard.js` 的引號樣式回歸會跟著合併進 main，`~/.claude` 的遞迴搜尋在那四種寫法下不再被擋；G 任務 2、3 與花費頁重拍照收工清單處理。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build 修守衛：去引號前過濾重導向，補四個引號樣式測試與 `--resume` 經 hook 的測試；不修就合併不安全。"
        },
        {
          "label": "暫停",
          "description": "停在這裡之後再接；已 commit 的內容與 verify 證據檔都留著，一行引用修正的 commit 檔也在。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Land | fankeel : TODO 全表盤點，要回 build 修守衛回歸，還是直接進 land？\n\n做了什麼：八位 verifier 各驗一個計畫組，fast suite 重跑，adversary 與 opus confirmer 審過，並用 Pane 的繪圖函式自拍了一次對照 mockup；一行引用行號在這裡修了。\n結果：A、B、C、E、E2、H 組的測試都過，但 `lib/guard.js` 有一個確認的回歸：引號內以 `<` 或 `>` 開頭的 grep 樣式讓 `~/.claude` 的遞迴搜尋不再被擋。\n要你決定：要不要回 build 修這個守衛回歸（並補 `--resume` 經 hook 的測試），還是承擔風險直接進 land。\n還沒驗過或有風險：沒進 land 就有一個守衛回歸；Pane 沒有 render reviewer 的 ship verdict；G 任務 2、3 與花費頁重拍留在收工清單；多數組沒跑 mutation。": "Back to Build (Recommended)"
  }
}