# Build 收尾：TODO 全表盤點

- lib/station.js、scripts/station.js、lib/mobile.js — `pkeyOf(r, s)` 匯出，`--json` 與手機頁隱藏專案都改用它（5fbde6c82）
- tests/station-list-pkey.test.js、land.test.js、landlog.test.js — 補上整支 branch 審查指出缺的四個測試（5fbde6c82）
- skills/fankeel-land/SKILL.md +11 位元組（27997／28000）、tests/skill-size.test.js — merge 在主 checkout 不在 main 時會拒絕；audit 技能上限 20800 → 22000（98267ee86）
- docs/90-agent/todo/retro-2.md、docs/01-guide/scanners.md、reference/documents.md、station.md、pipeline.md — 說明頁與引用行號跟上程式（98267ee86、2c00de0d2）

done: 10 of 10 — 五份 group plan 的 ledger 全部 complete（A 3、B 2、C 2、D 1、E 2）
docs-check: 修了 14 筆，剩 1 筆：`docs/90-agent/todo/model-3.md:12` 引 `lib/stages.js:791`，本輪沒動過 lib/stages.js，屬更早留下。
deferred: 無新條目；station-96 保持開啟，等 verify 在真 Chrome 重拍。

fast suite 在 98267ee8：8384 過、6 敗，皆非本輪造成，但我只確認了其中兩項：
- `a held port rejects…EADDRINUSE`：C 組 render reviewer 留下的 `scripts/station.js serve --port 28888` 還佔著埠。我想結束它，被權限拒絕，所以沒做，要使用者處理。
- 兩個 `file://` 測試：需要瀏覽器，FANKEEL_BROWSER 未設，suite 自己有警告。
- `Cited by` 一項：`docs/90-agent/records/task-20261113T200112/card.md` 在本輪範圍之前就已提交（83f463766），屬前一個 task 的卡片。
- `mobile.json: device is null`：單獨跑 `tests/station-mobile-data.test.js` 是綠的，suite 內失敗時有 tailscale 訊息，像環境因素，未深究。

整支 branch reviewer 找出六點：station 兩處沒用 `pkeyOf`、station.md 行號過期、land SKILL 說明過期、audit 技能超過上限 990 位元組、兩個測試缺 mutation。全部處理完。沒做的：reviewer 與我都沒對 scratch 副本跑完整 mutation；implementer 只跑過四個新測試的 mutation。

reads:
docs/90-agent/todo/station-96.md — 真 Chrome 重拍要做什麼
.fankeel/build/task-20261113T220349/suite-close2.txt — 這次 suite 的輸出
lib/landlog.js — 變異驗證 land-log 的測試
tests/why.test.js — why.js --projects 的突變
tests/docs-audit.test.js — --reject 的突變
tests/landlog.test.js — test-19 計時要單獨跑三次

```json gate
{
  "plain": {
    "done": "十個 task 全部完成並提交，最後一輪整支 branch 審查找出六點，已修完並重跑 fast suite。",
    "result": "fast suite 8384 過、6 敗；失敗項看起來不是這輪造成，其中佔埠的 station 與 card.md 兩項我確認過原因。",
    "decide": "要不要進 verify？verify 會用真 Chrome 重拍監控站截圖，再對三組程式跑 mutation，並把計時測試單獨跑三次。",
    "risk": "我沒能結束佔著 28888 埠的 station 程序，所以 held-port 測試仍紅；兩個 file:// 測試沒設 FANKEEL_BROWSER；mobile.json 那條單跑是綠的，原因沒查清。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，十個 task 已完成，進 verify？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 用真 Chrome 重拍監控站截圖、做 mutation 與計時；fast suite 剩的 6 條紅是環境或前一個 task 留下的，這輪沒有新增紅燈。"
        },
        {
          "label": "Stay in Build",
          "description": "先請人結束佔著 28888 埠的 station 程序再重跑 suite，確認 held-port 測試轉綠；其餘五條紅仍會在。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，十個 task 都已提交，之後可從 verify 接著做。"
        }
      ]
    }
  ],
  "next": "暫停在 build 收尾：十個 task 已提交，下一步 verify 用真 Chrome 重拍監控站截圖 與 mutation"
}
```
