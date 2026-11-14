{
  "questions": [
    {
      "question": "Verify -> Build | fankeel : TODO 全表盤點，退回 build 修 2 處新問題並加入你要的重問與等你兩項？\n\n做了什麼：我確認上一輪兩項已修好，派了 8 個逐 task verifier（sonnet）與 1 個 adversary，另跑了 fast suite 與 docs-check。\n結果：suite 8388 過 4 敗，4 敗都不是這輪造成；adversary 找到 pane 的 TODO 鍵沒走 pkeyOf、landlog 的 catch 太寬兩處，land 文件那一列沒有逐行證據檔。\n要你決定：是否退回 build 修這兩處，並把你加的「重問」與「等你」兩項修補一起做。\n還沒驗過或有風險：沒用 Chrome 重跑 suite，兩條 file:// 測試未證實；平移還原沒有數字；只有兩個 task 跑了變異；整套計時因機器不閒沒量。",
      "header": "Verify→Build",
      "options": [
        {
          "label": "Back to Build",
          "description": "修 pane.ts:647 的 TODO 鍵與 landlog.js:41 的 catch，並加入你要的「重問」「等你」兩項，修完回 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "先留在 verify：補 land 文件那一列的逐行證據，並在設好 Chrome 的環境重跑 suite，再決定要不要退回。"
        },
        {
          "label": "Go to Land",
          "description": "不修直接收尾：會帶著 pane 取錯 TODO 鍵與 landlog 吞掉讀檔錯誤進 main，也不含你要的兩項修補，不建議。"
        },
        {
          "label": "暫停 (Recommended)",
          "description": "交棒中第二次退回 build 不會自動走：先停，等你回來選 Back to Build；證據與 adversary 結果已在報告。"
        }
      ],
      "multiSelect": false
    }
  ],
  "answers": {
    "Verify -> Build | fankeel : TODO 全表盤點，退回 build 修 2 處新問題並加入你要的重問與等你兩項？\n\n做了什麼：我確認上一輪兩項已修好，派了 8 個逐 task verifier（sonnet）與 1 個 adversary，另跑了 fast suite 與 docs-check。\n結果：suite 8388 過 4 敗，4 敗都不是這輪造成；adversary 找到 pane 的 TODO 鍵沒走 pkeyOf、landlog 的 catch 太寬兩處，land 文件那一列沒有逐行證據檔。\n要你決定：是否退回 build 修這兩處，並把你加的「重問」與「等你」兩項修補一起做。\n還沒驗過或有風險：沒用 Chrome 重跑 suite，兩條 file:// 測試未證實；平移還原沒有數字；只有兩個 task 跑了變異；整套計時因機器不閒沒量。": "暫停 (Recommended)"
  }
}