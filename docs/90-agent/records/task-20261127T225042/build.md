# Build 收尾報告：從 PM 視角重設 station

done: 17 of 17 — 依控制器轉述，帳本中 A 到 G 組與修正輪全部登記完成（我這次沒有重算帳本，因為帳本在主樹 F:/ymlab/fankeel 的各組路徑下，這個 worktree 讀不到 progress）。
整枝審查：cce8cff77..c3a8ca720 的修正輪審查乾淨；畫面審查員對 F1 到 F5 與六個 PM 頁回 ship。
suite: 在 5b957fdc0 跑完 8373 過、2 失敗。失敗的是 fixture-start.test.js 的「a held port rejects well inside 60s…」與 station-mobile-data.test.js 的「mobile.json: device is null…」。兩個檔單獨重跑 5 項全過（exit 0），所以是整套同時跑造成的時間壓力，不是這次改動造成；上一輪的 3 個紅（windowsHide、skill 大小上限、documents.md 引用）已被 c3a8ca720..5b957fdc0 修掉。
docs-check: 0 fixed、有舊紅。docs-check 列出的 moved 與 gone 都在這次沒編輯的頁面。有兩頁有被這次動到：users.md:34-36 指向 hooks/pane-svg.ts:1278、1344，documents.md:426-449 指向 scripts/docs-audit.js:805 等行。我在起點 a9b32af4c 開檔核對，這些引用在起點就已經對不上，而這次沒動 hooks 或 docs-audit.js，所以屬於更早留下的，不是本次要修的。
task-check: none
listed: none
deferred: 已記 10 個 TODO 條目（PM station 建完後留下的缺口），不在本次範圍。
hands: none

收尾待辦（land 時做）：用 rmdir（不用 rm -rf）移除各 implementer worktree 裡 station-ui/node_modules 的 junction；停掉 28890 上的 fixture。

Ruling: 兩個整套 suite 才紅的測試視為負載造成的不穩，不是缺陷，因為單獨跑全綠；因此不改測試。若判錯，代價是 land 時全套（含 @slow）可能再紅一次。

reads:
- .fankeel/build/task-20261127T225042/design.md — 要驗的流程表與每個頁面該長什麼樣
- .fankeel/build/task-20261127T225042/render-final-return.txt — 畫面審查員最終 ship 的內容
- .fankeel/build/task-20261127T225042/suite.json — 5b957fdc0 的 suite 結果與兩個負載紅

```json gate
{
  "plain": {
    "done": "17 個任務全部建完並審過，整枝修正輪與 suite 修正也已提交，最後一次 fast suite 已在最新提交上跑完。",
    "result": "8373 過、2 失敗；那 2 個測試單獨跑都過，畫面審查員對 F1 到 F5 與六個 PM 頁給 ship。",
    "decide": "使用者已說建完直接往下走，所以這關選 Go to Verify，不需要你再決定什麼。",
    "risk": "整套 suite 裡兩個測試在負載下會紅，docs-check 還有起點就存在的舊紅（users.md 與 documents.md 的行號引用）；需求線 R 到證據在畫面上的實拍只靠審查員走過的 fixture。"
  },
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 從 PM 視角重設 station，建完了，進 Verify 嗎？",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "任務全完成、審查乾淨，接著驗收；兩個負載下才紅的測試與起點就有的舊 docs-check 紅會在 verify 照實列出。"
        },
        {
          "label": "Stay in Build",
          "description": "留在建置階段再改，例如先處理那兩個負載下才紅的測試；目前沒有未完成的任務。"
        },
        {
          "label": "暫停",
          "description": "先停住，不進 Verify，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 Verify 驗收 PM station；land 時 rmdir junction、停 28890 fixture。"
}
```",
    "decide": "使用者已說建完直接往下走，所以這關選 Go to Verify，不需要你再決定什麼。",
    "risk": "整套 suite 裡兩個測試在負載下會紅，docs-check 還有起點就存在的舊紅（users.md 與 documents.md 的行號引用）；需求線 R 到證據在畫面上的實拍只靠審查員走過的 fixture。"
  },
  "questions": [
    {
      "question": "Build -> Verify | fankeel : 從 PM 視角重設 station，建完了，進 Verify 嗎？\n\n17 個任務都完成，suite 8373 過、2 個在負載下才紅的測試單獨跑全過，畫面審查員 ship。",
      "header": "Build→Verify",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "任務全完成、審查乾淨，接著驗收；兩個負載下才紅的測試與起點就有的舊 docs-check 紅會在 verify 照實列出。"
        },
        {
          "label": "Stay in Build",
          "description": "留在建置階段再改，例如先處理那兩個負載下才紅的測試；目前沒有未完成的任務。"
        },
        {
          "label": "暫停",
          "description": "先停住，不進 Verify，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 Verify 驗收 PM station；land 時 rmdir junction、停 28890 fixture。"
}
```
