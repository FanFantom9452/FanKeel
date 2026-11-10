# verify-2 — 判官題目與判決頁看得懂

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 8a936b78-0bdb-40e6-beba-b1ad8c2a3a5b --fast
suite: 7554 pass, 0 fail @ b942abc9 — workers: 31 — halved for 2 other active sessions
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
（輸出中沒有任何一行指向 lib/plain.js、lib/askhuman.js、lib/judgepage.js、agents/fankeel-judge.md、plain-language.md；其餘 moved 指向 lib/profile.js、lib/stages.js 等本次沒動的檔案）
```

```
$ 九個變異，各由 fankeel-mutator（sonnet，worktree，先 git checkout --detach b6cc55f99）跑 node --test
```

變異結果（denominator：本次新增的 9 條檢查邏輯，被打掉 7、活下來 2）：

| 變異 | 結果 |
|---|---|
| lib/plain.js:66 「選項／方案／選 + 字母」規則換成 `/(?!)/g` | 1 fail，被擋 |
| lib/plain.js:67 「（B）」規則同上 | 1 fail，被擋 |
| lib/plain.js:68 「D 加 C」規則同上 | 1 fail，被擋 |
| lib/plain.js:69 「欄位只有一個字母」規則同上 | 38 pass 0 fail，**活下來**，沒有任何測試涵蓋 |
| lib/askhuman.js:115 拿掉 `→`（branch）欄位 | 1 fail，被擋 |
| lib/askhuman.js:92 拿掉 bareCodes | 1 fail，被擋 |
| lib/judgepage.js:219 拿掉反引號剝除 | 1 fail，被擋 |
| lib/judgepage.js:220 拿掉整字邊界 `(?<!…)(?!…)` | 25 pass 0 fail，**活下來**，沒有測試涵蓋 |
| lib/judgepage.js:219 把 `reason` 從術語掃描拿掉 | 25 pass 變 24 pass 1 fail，被擋（第一次派出誤指到舊 commit，第二次先 detach 到 b6cc55f99 後重跑） |

說明：第一輪八個變異把 regex 換成 `/$^/g`，而它會匹配空字串，讓全部測試因別的原因失敗（8 fail），不是真的被擋；我改用 `/(?!)/g` 在 git archive 出來的暫存目錄自己重跑 plain.js 四條，才得到上表前四列。judgepage 三列與 askhuman 兩列是 mutator 的回報，沒有我自己重跑。

- 完整快測全綠 — held（7554 pass 0 fail），但 sha 顯示 b942abc9，不是 b6cc55f99，是鄰座後來的提交，所以包含本次改動以及之後的改動
- 新測試能失敗 — 部分 held：9 條中 7 條有測試擋；`^\s*([A-H])\s*$` 與術語整字邊界沒有測試
- docs: none
- fixed here: none
- adversary: 見下

reads:
- lib/plain.js — optionCodes 第 69 行的單字母規則沒有測試
- lib/judgepage.js — termsOf 的整字邊界沒有測試
- tests/judge-page.test.js — 要補一條「brief 不在 briefing 裡被抓」之類的測試
- tests/askhuman.test.js — 要補欄位只有 `B` 的測試

```json gate
{
  "plain": {
    "done": "驗證完成：完整快測 7554 項全過；九個變異中七個被測試擋下，兩個活下來；docs-check 沒有指向本次改動的檔案。",
    "result": "功能成立，但有兩條新增的檢查沒有測試保護：欄位只有一個字母的規則，以及術語比對的整字邊界。",
    "decide": "是否接受這兩條沒有測試的檢查就進入 land，或退回 build 補兩條測試。",
    "risk": "快測跑的提交比本次最後一筆更新（鄰座後來的提交也包含在內）；judgepage 與 askhuman 的變異結果取自 mutator 回報，我沒有自己重跑；沒有再派 adversary 讀一次證據。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 判官題目看得懂驗證完，兩條檢查沒有測試保護，要進入 land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進入 land：快測全過，七個變異被擋；代價是單字母規則與術語整字邊界日後改壞也不會有測試報紅。"
        },
        {
          "label": "Back to Build",
          "description": "退回 build 補兩條測試（欄位只有 B、brief 夾在英文單字裡不算術語）後再驗證；代價是多一輪。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，重跑 reason 變異並派 adversary 再讀證據。"
        },
        {
          "label": "暫停",
          "description": "先停下來，已提交的內容留在 main，下次從 verify 接續。"
        }
      ]
    }
  ],
  "next": "land：把判官題目白話規則併進主線。"
}
```
