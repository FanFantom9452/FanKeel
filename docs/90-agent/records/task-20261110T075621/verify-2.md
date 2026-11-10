# Verify 第二輪：commit 守門的 `$()` 與反引號形式

結論：第一輪 verify 說 `git commit -m "$(echo {} > .fankeel/profile.json)"` 能繞過 readOnlyProfile，這個說法不成立。這次我直接呼叫 `preanswerHit` 實跑，`$()`、反引號、`tee`、`cp` 四種寫入形式都回傳 `rules`（被擋）。原因是 `maskQuoted`（lib/guard.js:370-376）看到雙引號內有 `$(` 或反引號，就不遮罩整行，所以 profile.json 的規則照常命中。build-2 因此沒改 lib/guard.js、只補回歸測試，這個決定是對的。

```
$ node .fankeel/build/task-20261110T075621/pa-probe.js
"rules" git commit -m "$(echo {} > .fankeel/profile.json)"
"rules" git commit -m "`echo {} > .fankeel/profile.json`"
"rules" git commit -m "$(printf x | tee .fankeel/profile.json)"
"rules" git commit -m "$(cp /tmp/x .fankeel/profile.json)"
"rules" git commit -m "msg $(date)" && echo {} > .fankeel/profile.json
null git commit -m "fix profile.json"
```

最後一行是對照組：訊息只是提到 profile.json 的普通 commit 仍放行（null），所以擋的是寫入，不是字串。

```
$ node --test tests/guard-rules-commit.test.js
ℹ pass 3
ℹ fail 0
```

- 第一輪的 `$()` 繞過說法 — did not hold（實跑 6 種輸入，5 種寫入形式全回 `rules`，1 種純提及回 null）
- 回歸測試 f862d18a7 有效 — held（3 項全綠；build-2 另用「把 maskQuoted 該子句換成 false」的變異讓它變紅，pass 2 / fail 1。這次我沒有重跑該變異）
- TODO guard-16「預答快照可被改 session 記錄」 — held（docs/90-agent/todo/guard-16.md 含來源、目標檔、完成條件）
- 範圍 a6c531763..ada48ce27 只動 3 個檔（計畫檔 354 行、guard-16.md 12 行、測試 7 行），沒有程式碼變更，所以第一輪的 fast suite、Task 2 變異、weekly 渲染列照舊成立。fast suite 沿用 build-2 的紀錄：7514 pass, 0 fail @ ada48ce2；`suite.js --check` 也回報 fast 已在 ada48ce2 跑過。我這次另跑的 fast suite 超過 120 秒轉到背景，寫報告時尚未回來，所以不是本輪新證據。
- docs: none（docs-check 全部引用可解析）
- fixed here: none
- adversary: 沒有派。這輪的唯一主張是我自己實跑的 6 筆輸出，範圍內沒有程式碼變更，沒有需要反駁的證據表；這是一項未做的檢查，不是通過。

仍未處理：guard-16 描述的根本風險（直接改 `.fankeel/sessions/<id>.json` 可改寫預答規則快照）已列為 TODO，不在本輪範圍。

reads:
lib/guard.js — 370-376 行 maskQuoted 的 fail-closed 子句與 687 行 preanswerHit
tests/guard-rules-commit.test.js — 新增的回歸測試
docs/90-agent/todo/guard-16.md — 未處理的快照風險

```json gate
{
  "plain": {
    "done": "直接呼叫 preanswerHit 驗證 commit 訊息帶 $()、反引號、tee、cp 的寫入形式，並複查回歸測試、新 TODO 與計畫檔這三個檔案。",
    "result": "五種寫入形式都回傳 rules 被擋，純提及 profile.json 的 commit 放行；第一輪說的繞過不成立，lib/guard.js 不需修補，回歸測試 3 項全綠。",
    "decide": "是否接受這個結論並進入 land。",
    "risk": "本輪新跑的 fast suite 尚未回來，suite 紀錄沿用上一輪建置的 7514 pass；未派 adversary；上一輪的變異這次沒重跑；預答快照可被改 session 記錄的風險仍是未修的 TODO。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，commit 守門的 $() 繞過經實跑證實不存在，是否進入 land？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進入 land：實跑證明 $()、反引號等寫入形式都被擋，範圍內無程式碼變更，其餘列沿用第一輪；land 會自己跑完整 suite。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：等本輪背景的 fast suite 回報，或補派 adversary；目前沒有任何證據顯示會改變結論。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，不進入 land，之後再接續。"
        }
      ]
    }
  ],
  "next": "Verify 第二輪完成：$() 繞過不成立，待你決定是否進入 land。"
}
```
