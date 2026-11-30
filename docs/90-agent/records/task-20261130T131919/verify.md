# 驗證：開任務自動檢查專案升級

結論：功能本身成立，但有一個測試因這個任務而變紅，要回 build 改一行。

```
$ node scripts/suite.js --fast   （沿用 build head d1cebb97a 的紀錄 suite.json）
8779 pass, 1 fail: the fankeel skill tells hand off from away and asks when an Other does not say wh…
```

```
$ node --test tests/task-handoff-fromgate.test.js
AssertionError: skills/fankeel/SKILL.md is 40072 bytes, cap 39500
```

```
$ node scripts/upgrade.js --root <fcefac804 的 .fankeel + docs/90-agent/todo 解出的目錄>
pending: 41 open TODO entries lack 現在／缺什麼／不補會怎樣, … exit=1
$ node scripts/upgrade.js --root <worktree 本身，新格式>
nothing pending.  exit=0
```

- R3 舊格式專案回報 todo-format、41 筆、結束碼 1 — held
- R3 新格式專案維持 `nothing pending` — held
- 全套 fast 只有一個紅：該紅是本任務造成的 — held 為「已證明」。main 上 skills/fankeel/SKILL.md 是 39447 位元組，沒超過 `tests/task-handoff-fromgate.test.js:84` 寫死的上限 39500；本任務加了 upgrade: 段落後變 40072，所以超過。build 只調了 `tests/skill-size.test.js` 的上限（40100），漏了這第二處。— did not hold，回 build：把 `tests/task-handoff-fromgate.test.js:84` 的 39500（含訊息裡的 39500）改成 40100，重跑該檔。
- 上限放寬是否可接受：fankeel 39500→40100（+600，本次實際多 625 位元組）、fankeel-upgrade 2100→2200（實際 2139）。新段落是行為規則（問一次、10 筆一批、不編造 accept），不是可砍的說明，我判定可接受。
- docs: 沒找到被本變更弄假的頁面；docs-check 我啟動後超過 120 秒未回，結果沒讀到，**未確認**。
- fixed here: 無
- adversary: 未派出。因為已有一個必須回 build 的紅，再開 adversary 只會在修好後重做，所以留給下一輪 verify。
- 沒檢查到的：upgrade/task-upgrade/todo-rewrite/skill-size 四個測試檔我這輪重跑逾時，沒取得結果（build 的 suite 紀錄裡它們是綠的）；@slow 測試未跑。
- 發現（非本任務範圍，需另開 found: TODO）：build 的 gate plain 各行顯示成「做了什麼：做了什麼：」重複前綴，因為階段規則要求每行自己加前綴，而 hooks/gate.js 也會加。我沒有權限開 TODO，交給控制端用 `todo.js new` 開。

reads:
tests/task-handoff-fromgate.test.js — 第 79–85 行，要改的寫死上限
tests/skill-size.test.js — 已調過的上限，對照用

```json gate
{
  "plain": {
    "done": "沿用 build 的全套 fast 紀錄，並親手跑了 R3：舊格式專案回報 41 筆待升級、新格式專案回報 nothing pending。",
    "result": "功能正確，但有 1 個測試紅：skills/fankeel/SKILL.md 長到 40072 位元組，超過 tests/task-handoff-fromgate.test.js 寫死的 39500 上限。",
    "decide": "是否回 build 把那個上限改成 40100（建議）。",
    "risk": "adversary 沒派、docs-check 與四個相關測試檔本輪沒取得結果；修完後下一輪 verify 要補。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : 開任務自動檢查專案升級，一個測試因上限寫死而紅，回 build 修？",
      "options": [
        {"label": "Back to Build (Recommended)", "description": "build 把寫死的 39500 上限改成 40100 並重跑該檔，再 verify；不修就過不了 land 的全套測試。"},
        {"label": "Stay in Verify", "description": "留在 verify 先補跑 docs-check 與四個測試檔，不改程式；紅的測試仍在。"},
        {"label": "暫停", "description": "先停下，不動任何東西；紅測試和上限問題留著，之後再接。"}
      ]
    }
  ],
  "next": "回 build 把 task-handoff-fromgate 測試的 39500 上限改成 40100，再重驗"
}
```
