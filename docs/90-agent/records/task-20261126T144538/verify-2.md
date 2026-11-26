# Verify 第二輪：本次造成的兩個失敗已修好，但整份 --fast 沒跑出結果

結論：why.js 的多餘匯出和 fankeel-ask 的大小超限都修好了，我用單項測試確認；整份 `--fast` 套件沒跑成，因為鄰居（session 54f15467）的套件佔著鎖，我等了約 10 分鐘仍在排隊。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session d6c0d3de-5efe-476e-b96c-26443c430ed2 --fast
suite: waiting — pid 34128 (session 54f15467-49c4-4c50-8594-a28e3b6cb34b) has run the suite ... lock C:\Users\user\AppData\Local\Temp\fankeel-suite.lock   （580 秒逾時，無 pass/fail 行）

$ wc -c skills/fankeel-ask/SKILL.md ; sed -n 391p scripts/why.js
14393 skills/fankeel-ask/SKILL.md
module.exports = { why, whyAcross, format, groupsOf, filesOf, formatFiles };

$ node --test tests/skill-size.test.js tests/source.test.js
ℹ pass 8 / ℹ fail 1   （唯一失敗是 source.test.js:228，board-mermaid 計畫檔的 mockup 路徑）
```

- why.js 不再匯出沒人用的 `groupHits`、`citedBy` — held（第 391 行已改，「every exported name is imported」測試通過）
- fankeel-ask 回到 14400 bytes 以內 — held（14393 bytes，skill-size 測試通過）；語意是否掉了我只靠 build-2 的說明與測試，沒逐句比對
- 整份 `--fast` 失敗數降到 218 以下 — 沒驗證（套件沒跑成）；上輪是 220，其中本次造成的 2 個依單項測試應已歸零
- I 的三次完整套件 — 沒做：node.exe 仍有 76 個（要求少於 10），「整套太慢，等閒時重量」那筆 TODO 照舊留著
- docs: `docs-check.js` 回報 180 個舊的失效參照（多為 station-react 與 todo-patrol 計畫檔），我查了其中沒有一條指向 fankeel-ask、why.js 或被拿掉的 image-retention 引用，所以不是本次造成
- fixed here: none
- adversary: 沒派；證據只是兩個單項測試加一次未跑成的套件，派 reviewer 同樣要等那把鎖，這是我省掉的步驟，不是它回了 nothing
- 沒查：每任務 verifier（build 沒逐任務寫 ledger complete）、E 組 render 判決、約 3 個來源不明的失敗

## 上游對照

| 上游 path:行 | 證據 |
|---|---|
| docs/90-agent/judgements/2026-11-23-ask-image-retention.md:107 | 本輪只動 fankeel-ask 的措辭與大小；build-2 說已拿掉對該判斷檔的引用，語意未逐句比對，只靠 skill-size 測試（14393 bytes）通過 |
| docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:108 | 同上，本輪沒有重新對照這條重判 |
| 其餘 7 份 judgement（qmd-local-search、claude-cookbook-borrow、threads-adr-restart、semantic-dedup-rules、other-model-experiment、other-cli-subscription、mobile-agent-testers） | 本輪（只修兩項）沒有對照，沒有證據；上輪 verify.md 也沒逐條列，未驗證 |
| 使用者原話 ask-4.md:15-18、dedup-1.md:40-44、foreign-model-3.md:20、pane-34.md:11-13、survey-8.md:12-13、verify-11.md:97-101 | 本輪未逐句對照，沒有證據；本輪只確認 why.js:391 的匯出與 fankeel-ask 的大小，其餘是 TODO 全表盤點在 build 階段的內容 |

reads:
- F:/ymlab/fankeel/.fankeel/build/task-20261126T144538/verify.md — 第一輪失敗分類表，其餘 218 個舊失敗的歸類
- F:/ymlab/fankeel/docs/90-agent/plans/2026-11-26-todo-patrol-i-suite.md — I 的三次完整套件還沒做

```json gate
{
  "plain": {
    "done": "我確認 why.js 的多餘匯出已移除、fankeel-ask 已縮到 14393 bytes，並跑了 docs-check；整份 --fast 因鄰居佔著套件鎖沒跑成",
    "result": "本次造成的兩個失敗用單項測試確認已修好；剩下的失敗是舊 station 頁面被刪或鄰居造成，上輪已分類",
    "decide": "要不要在整份 --fast 與 I 的三次完整套件都沒跑的情況下收工",
    "risk": "整份套件總失敗數沒重測；沒派 adversary；三次完整套件與 E 組 render 判決沒做；docs-check 有 180 個舊的失效參照"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，本次造成的失敗已修好，整份套件沒跑成，要收工嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "收工；本次造成的兩項已用單項測試確認，「整套太慢，等閒時重量」那筆 TODO 留著，收工清單記「整份 --fast 與三次完整套件未跑」"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，等鄰居的套件鎖釋放、node.exe 降到 10 個以下後再重跑 --fast 與 I 的三次完整套件"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再接；已提交的內容不受影響"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Verify 第二輪完成；本次兩項已修好，整份套件未跑，待決定收工或等機器空閒"
}
```
