# design-31 build 第二輪收尾

- scripts/ledger.js +6/-2 — lint 把「提醒：」與缺 scenes 欄的行當註記：照列、不算 finding，exit 0
- tests/design-scenes.test.js — 改用 tests/tmp.js，補卡片存在與 lint 兩條測試
- tests/design-guide.test.js +1/-1 — 旗標列正規式加 `[--scene <list>]`
- docs/90-agent/reference/documents.md +1/-1 — 改為 `lib/plantasks.js:411`

done: 1 of 1 — 無 plan，file table 一列；修正已提交 a42e0d3d7
docs-check: 只剩舊頁的 bare-code 提示，沒有這次新增的壞參照
task-check: none
listed: none

fast suite（`npm run test:fast`，worktree，因 `suite.js --session` 在 worktree 找不到登錄）：8006 條，9 條紅，比 verify 的 14 條少 5。紅的是 port EADDRINUSE、ask skill 兩條、sources-doc 兩條、gate page、tmp.test.js:54（`bench-foreign-runner.test.js` 的 mkdtemp，本次未動）、seen.md、pkey tree。這次改動的測試（design-scenes、design-guide、docs）都綠。這 9 條我沒在舊基底逐條重跑，所以只能說 diff 沒碰它們，未逐條證實。

reviewer（一位）回報兩點，我裁定不修，因為都在設計已延後的範圍內：
- tests/design-scenes.test.js:108 的卡片迴圈在 `scenes/` 還沒有卡片時跑零次。設計已把卡片延到 design-24，卡片一出現迴圈就會生效。
- tests/design-scenes.test.js:66-76 的正向測試暫時在真實 `skills/fankeel-design/scenes/` 寫一張 overlay.md 再刪。要避免就得讓 design-traits 能指到別的資料夾，那是新功能，不在這次要求內。風險是測試被強殺時留下一張卡片。

reads:
tests/design-scenes.test.js — 66-76 的暫寫卡片與 108 的零次迴圈
scripts/ledger.js — 1054-1065 的註記分流
lib/plantasks.js — sceneFindings 與 411 行
/tmp/fk-fast2.txt — fast suite 完整輸出（暫存，可能已不在）

```json gate
{
  "plain": {
    "done": "做了什麼：這輪修了 ledger lint 把提醒算成 finding 的問題、兩個壞掉的測試與一個文件行號，重跑 fast suite 並派一位 reviewer。",
    "result": "結果：這次改動的測試全綠；fast suite 還有 9 條紅，我沒碰那些檔案，從 14 條降到 9 條。",
    "decide": "要你決定：現在進 verify，還是先停下。",
    "risk": "還沒驗過或有風險：9 條紅沒在舊基底逐條重跑；reviewer 指的卡片迴圈零次與暫寫 overlay.md 兩點我沒修，因為屬已延後的範圍。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 修正已提交，進 verify 重驗嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進 verify 重驗；這次改的測試都綠，剩下 9 條紅的檔案這次沒改。"},
        {"label": "Stay in Build", "description": "留在 build，先把卡片迴圈零次與暫寫 overlay.md 兩點也補上，需要讓 design-traits 能指到別的資料夾。"},
        {"label": "暫停 Build", "description": "先停在這裡；修正已提交，不再改動。"}
      ]
    }
  ],
  "next": "scenes 欄修正已提交，fast suite 9 條紅皆非本次改動；等你決定進 verify。"
}
```
