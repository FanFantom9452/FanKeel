```
$ FANKEEL_BROWSER="C:\Program Files\Google\Chrome\Application\chrome.exe" node F:/ymlab/fankeel-dist/scripts/suite.js --session ec953041-8ab2-4621-b01b-65402e1dd9ad --fast
suite: 7434 pass, 2 fail @ f914fa5d — workers: 31 — halved for 2 other active sessions
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
Every reference resolves.
```

整套快速測試這次重跑了，結果 7434 通過、2 失敗。兩個失敗都不是本任務造成的：`tests/skill-size.test.js:45` 與 `:51` 是 `skills/fankeel-ask/SKILL.md` 超過上限（9605 位元組對 8750），來自鄰座的提交 ce2a123f4；`scripts/why.js:36` 是 `windows-hide` 測試抓到鄰座新增的 `why.js` 呼叫 `execFileSync` 沒有 `windowsHide`（提交 ae9e8acb7）。suite.js 也把這三處標為屬於另一個 session（d206b0e7）。本任務自己的 survey skill 大小是 26510，上限 26600，沒有超出。

- 整套快速測試在收尾修正後重跑 — held（失敗兩項皆為鄰座的檔案，但整體仍是紅燈，land 需要整套綠）
- `--max` 的說明沒有過度承諾 — held。`--config` 走 `runAct` 的非同步路徑，`scripts/render.js:550-557` 的計時器能準時觸發；單頁路徑在 `render.js:207`、`:210` 用 `spawnSync`，計時器要等該呼叫回來才響，所以不精確。但 `render.js:12` 只寫「stops the run after that long; default 540」，`agents/fankeel-render-reviewer.md:41` 把 `--max` 綁在 `--config` 上，單頁用法放在下一句，沒有承諾精確。單頁路徑每次呼叫有 120 秒逾時，預設 540 秒內最多約 240 秒，所以預設值下仍守得住。
- docs: none
- fixed here: none（沒有派 fixer，沒有 commit 檔）
- adversary: nothing（一個 reviewer，sonnet；它沒有推翻任何一列，只提一項未證實的疑慮：Edge 重啟會換 pid，「ends every browser it started」在 Edge 上可能漏掉一個，我沒有追到底，列為風險）

未檢查的部分：沒有在非 Windows 上跑；沒有實測 `--max` 單頁情境的計時；Edge 重啟案例未驗。

reads:
- scripts/render.js — `--max` 計時器（550-557）與單頁 `spawnSync`（207、210、605）
- agents/fankeel-render-reviewer.md — 第 41 行的 `--max` 說明
- .fankeel/build/task-20261110T023438/suite.tap — 兩個失敗的細節

```json gate
{
  "plain": {
    "done": "整套快速測試重跑為 7434 通過、2 失敗，docs-check 乾淨，並核對了 --max 的說明沒有過度承諾。",
    "result": "本任務的項目都成立。兩個失敗屬於鄰座：一個是 fankeel-ask skill 超過大小上限，一個是 why.js 缺 windowsHide。",
    "decide": "是否進入 land；land 要整套測試綠燈，兩個鄰座的紅燈得先由對方修好。",
    "risk": "單頁 render 的 --max 因 spawnSync 不精確；Edge 重啟換 pid 時可能漏清一個瀏覽器；非 Windows 沒測。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : agent 殘留程序，是否進入 land？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "本任務各項都成立，docs-check 乾淨；兩個紅燈屬鄰座，land 的整套測試需要它們先修好才會過。"},
        {"label": "Back to Build", "description": "回去處理單頁 --max 被 spawnSync 擋住，或 Edge 重啟漏清；代價是多一輪修正與審查。"},
        {"label": "暫停", "description": "停在這裡，等鄰座修好兩個紅燈再繼續。"}
      ]
    }
  ],
  "next": "進入 land；先確認鄰座的兩個紅燈已修。"
}
```
