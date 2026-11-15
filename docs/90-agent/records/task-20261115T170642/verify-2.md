驗證結論：分支管理的五組改動，行為都有測試證據撐住，但有兩件事要退回 build：距離上限的邊界沒有測試（變異存活），以及這條分支讓十幾處文件引用的行號失準。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 1916517e-428f-450d-91db-f87a3b838aba --fast
suite: 8746 pass, 6 fail @ 3a4bbb1b
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
51 行 moved（引用的行號或引文已不在原處）、10 行 bare-code（worktree-habit 歷史決策頁的舊裸 commit 碼，不改）
```

- 完整套件在乾淨樹上沒有退步 — held。build 說剩下 6 個紅燈不是這條分支造成的，我逐一查過：「頁數索引」是鄰座未提交的 `docs/90-agent/reference/tiktok-sources.md` 讓 docs/ 變成 38 頁（失敗訊息的頁面清單裡有它）；seen.md、tiktok 列、sources 的 Cited by、TODO.md 索引四個都指向同一個鄰座檔案；`land clean` 那個測試的輸出夾了別的 session 還活著的 node 行程（`left <pid>`），單獨跑 17/17 過。對手說頁數那個失敗「至少部分是這條分支造成」，我查了：分支只在 03-decisions 加一頁，沒動 docs/ 頂層頁數，所以這個質疑沒成立。但我沒有在真正乾淨的樹上重跑，這點仍是推論。
- 五組各自的 task 說明 — held。四個 verifier（共 5 組，A 19 列、B 20 列、C 與 D 17 列、E 14 列）都有跑測試：235、84、93、112、17 個通過，對手在 subagent transcript 裡看到對應的 `ℹ pass` 行。只派了 4 個而不是每個 task 一個（14 列），因為同組的範圍不重疊，一組一個已涵蓋。
- 距離上限的邊界 — did not hold。A 組做了 4 個變異，殺死 2、存活 2：`lib/branchgap.js:90`（`days >= limit.days`）和 `:91`（`ahead >= limit.commits`）改掉後測試仍然全過，所以「剛好等於上限」從沒被測過。
- 任務卡距離行只印在 card.md — held（屬實），`lib/taskcard.js:299` 是唯一印出處，station 卡片與 record.js show 沒印，這已是記錄過的取捨，不阻擋。
- 未檢查：B 組沒有 detached／無基底時 `tag` 拒絕的測試；B、C、D 沒做變異；E 組 land 階段字數剛好 2850/2850 沒有餘裕；`lib/plantasks.js` 的改動是鄰座的 5113a782e，不屬於這條分支。安全 lens 對 branchgap.js、land.js、commit.js 看了：用陣列呼叫 git、沒有 shell，0 個發現；task.js、profile.js、stages.js 的差異沒讀，這是缺口。
- docs: 這條分支造成失準的引用（基底提交時還成立）：`docs/01-guide/profile.md:82`、`docs/90-agent/reference/documents.md:475`、`docs/90-agent/reference/subagents.md:600-616,911,927,930`（profile.js、stages.js、task.js 行號）、`docs/90-agent/reference/registry.md:36`、`docs/02-architecture/pipeline.md:253`（render.test.js 上限引文 2660:2640 已不在 :579）、`skills/fankeel-land/SKILL.md:24`、`skills/fankeel-survey/SKILL.md:26,327`。其餘 station.md、plugin.json、guard.js 等的失準在分支碰不到的檔案上，是本來就有的。
- fixed here: none — 要改的文件超過兩頁，還含 skills/，依規則退回 build。
- adversary: 一 邊界變異存活（lib/branchgap.js:90、:91）→ build；二 引用失準（見 docs）→ build；頁數與 land clean 的質疑已查證為鄰座造成，不成立；其餘為未檢查缺口，已列在上。

reads:
.fankeel/build/task-20261115T170642/verify-rows-a.md — 變異存活的細節與 branchgap.js 邊界
lib/branchgap.js — 第 90、91 行的 `>=` 邊界
tests/ — 找放邊界測試的位置（branchgap 測試檔）
.fankeel/build/task-20261115T170642/scratch/dc-now.txt — docs-check 全部 moved 行
docs/90-agent/reference/subagents.md — 引用最多的一頁

```json gate
{
  "plain": {
    "done": "我重跑了 fast suite（8746 過、6 敗）和 docs-check，派 4 個 verifier 逐組核對，再派 1 個對手審證據。",
    "result": "五組行為都有測試證據，6 個紅燈都是鄰座未提交檔案或別的 session 行程造成；但距離上限的兩個 `>=` 邊界變異存活，且分支讓十幾處文件引用行號失準。",
    "decide": "要退回 build 補邊界測試並修引用行號，還是照原樣進 Land。",
    "risk": "沒在真正乾淨的樹上重跑；task.js、profile.js、stages.js 的安全 lens 沒讀；land 階段字數剛好貼著上限。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : 分支管理驗證完，邊界測試與引用行號要退回 build 修嗎？",
      "options": [
  {
    "label": "Back to Build (Recommended)",
    "description": "退回 build：補 branchgap.js 第 90、91 行的邊界測試，並修分支造成的引用行號失準。"
  },
  {
    "label": "Stay in Verify",
    "description": "留在 verify：先在乾淨樹上重跑完整套件，並讀 task.js、profile.js、stages.js 的安全 lens。"
  },
  {
    "label": "Go to Land",
    "description": "不修直接進 land：行為都過，但 docs-check 留 51 行 moved，距離上限的邊界也沒測。"
  },
  {
    "label": "暫停",
    "description": "先停在這裡；成果與證據檔都在 .fankeel/build/task-20261115T170642/，沒有東西遺失。"
  }
]
    }
  ],
  "next": "退回 build：補距離上限的邊界測試，並修分支造成的引用行號失準。"
}
```
