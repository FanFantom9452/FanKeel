# Verify：Desktop Pane Client key 修正

結論：key 修正在真實引擎上通過，desktop 與 terminal 都畫得出來；單元測試也證明修正前會紅、修正後會綠。整套 `suite.js --fast` 結果為 8448 pass、1 fail，失敗是與 pane 無關的 station-cli 逾時；我沒有派 adversary。

```
$ claude plugin test <暫存資料夾>   (已清掉 CLAUDE_CODE_CHILD_SESSION；資料夾含 worktree 的 hooks、.claude-plugin/plugin.json 不含 marketplace.json、package.json、探針)
(pass) empty pane draws on desktop [183.06ms]
(pass) empty pane draws on terminal [127.75ms]
 2 pass / 0 fail
```

```
$ node --test tests/pane.test.js   (HEAD 32d80f901)
ℹ pass 113 / ℹ fail 0
```

```
$ 把 hooks/pane.ts:1085 的 key 改回 'hit'，在 git archive 的暫存副本上跑同一檔
ℹ fail 1 — duplicate Client keys: ["hit","hit"]
```

- 引擎探針 desktop 與 terminal 皆通過 — held（注意：探針只畫空 Pane，沒有任務時不會出現兩層 Client，所以它證明的是 hooks 在 2.1.325 下載入並繪製，不是重複 key 本身；重複 key 的證據來自單元測試）
- 新測試能擋住舊錯誤（紅綠）— held，副本改回 `'hit'` 後測試紅，修正後 113 項全綠
- `hooks/pane.ts:1085` key 改成 `hit-${id}`，測試新增 13 行 — held，`git diff HEAD~1 --stat` 為 2 檔、14 增 1 減
- 整套 `suite.js --fast` — 8448 pass, 1 fail @ 32d80f90；失敗是 tests/station-cli.test.js:248 的 spawnSync ETIMEDOUT（20 秒逾時），與 pane 無關，單獨重跑仍失敗，我沒在基底提交上比對，所以不能斷定是舊問題
- docs: none（docs-check 只列出 todo 頁指向已刪除 research 檔的舊連結，與本次改動無關）
- fixed here: none
- adversary: 沒有派，未檢查
- 補充：mutator 的 worktree 基底是舊提交（pane.ts 只有 844 行），所以紅綠改在 `git archive HEAD` 的暫存副本上手動做

reads:
hooks/pane.ts — 第 1085 行 key 改動
tests/pane.test.js — 第 1849 行起的 Client key 測試

```json gate
{
  "plain": {
    "done": "我在真實引擎上跑了探針，desktop 與 terminal 都通過，並用暫存副本驗證新測試在舊 key 下會紅。",
    "result": "key 修正成立，pane.test.js 113 項全過；整套 fast suite 有 1 項逾時失敗（station-cli，與 pane 無關）。",
    "decide": "要不要在 fast suite 有 1 項無關逾時失敗的情況下進 Land。",
    "risk": "station-cli 逾時測試單獨重跑仍失敗，未在基底比對；adversary 沒派；探針只畫空 Pane，不涵蓋雙層 Client。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : Desktop Pane key 修正，探針與單元測試都過，fast suite 有 1 項無關的逾時失敗，進 land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "land 本來就會跑完整 suite，會再跑一次，能確認那項逾時是否重現；因為修改只動一行 key，風險小。"},
        {"label": "Stay in Verify", "description": "先補派 adversary 並在基底提交上比對 station-cli 逾時，確認沒有別的測試被影響後再決定。"},
        {"label": "暫停", "description": "先停在這裡，之後再回來處理。"}
      ]
    }
  ],
  "next": "key 修正已驗過；進 land，或補派 adversary 並比對 station-cli 逾時。"
}
```
