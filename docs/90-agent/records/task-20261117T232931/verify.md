# verify：TODO 全表盤點

結論：驗證抓到一個確認的回歸，所以建議回 build，不進 land。`lib/guard.js` 的遞迴搜尋守衛（`searchOf` 過濾重導向的那段）對 `grep -rn "<div" ~/.claude/` 這類「引號內以 `<` 或 `>` 開頭的樣式」不再擋下，基底版會擋。這是守衛變弱，不是文件問題。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 5642cb2d-0ae2-409e-9d8b-726fa50e98c5 --fast
suite: 7074 pass, 4 fail @ 9f31c0af — still red: tests/contract.test.js, tests/land.test.js, tests/seen.test.js, tests/source.test.js
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
（本次改動造成的引用皆已通過；剩下的 bare-code 與 moved 行是別的頁的舊債，如 worktree-habit.md、collisions.md）
```

- 全 fast suite — did not hold，但四個紅都不是這次造成：contract 與 seen 來自鄰居未追蹤的 `tiktok-sources.md`，`source.test.js:228` 是三個不在範圍的 todo 條目，land 的 `clean` 測試是鄰居行程 `eba56fe9`。分母：7078 個測試裡 4 個紅。cc2ab8743 之後的整個 suite 這次重跑過，build 當時沒有。
- A、B、C、E、E2、H 各組的任務與 fix 列 — held：八位 verifier（sonnet，每個計畫組一位，不是每任務一位）重跑各組測試，80、82（C）、63、23、293 個全過；A 組 5 列、B 3 列、C 4 列、E 7 列、E2 3 列、H 4 列都 held。分母是各計畫點名的測試檔，不是整個 suite。
- E 組 mutation — held：套用 8、殺死 8、存活 0。其餘組沒有跑 mutation，所以「held」只代表測試過，不代表測試會紅。
- D 組 — 10 held、1 did not hold、1 not verified：任務 1d 計畫要 controlled stage 的 brain 也帶 `found:` 規則，實作刻意不給（brain 簡報已到上限），索引第 21 行還寫有，這是 build 已記的 land 改字項；任務 3c（守衛會放行 `await.js --resume`）沒驗過，confirmer 確認沒有任何測試經過 hook 送 `--resume`，程式讀法上 `awaitAgent`（`hooks/guard.js:59-65`）忽略 `--resume`，有另一個 live await 時 `--resume A` 會得到「already awaiting B」。
- F 組 — 4 held、2 did not hold：任務 2 動到計畫 Files 之外的 `profile-keys.md` 與 land skill（各一行引用行號），原先 docs-check 的 registry／subagents 舊行號現在重現不出來。
- G 任務 2、3 與 I 任務 — 沒做：G 的兩個親手任務在交棒下記「晚點做」，進 收工清單 並開 TODO，不等使用者；I 的花費頁 render 重拍需要用這個 checkout 重啟站台，是啟動程式，已排進 收工清單。
- Pane 圓環／foot／下鑽對核可 mockup — 大致 held，但不是 render reviewer 的 verdict：render reviewer 因沒有 Write 工具無法產生頁面，回 `recapture`。我用 `todoSvg`、`spendSvg` 以測試樣本畫出頁面並與 mockup 並排拍了（`scratch/shots/n/render.png` 與 `scratch/shots/m/render.png`）：TODO 圓環、四行圖例、花費圓環、點選後的下鑽區塊與 mockup 結構相同。我的樣本沒給 `share`，所以花費列右側出現 `undefined%`，那是樣本的問題，不是程式；兩行 foot 與 Agents 分頁折疊沒有拍到。這一項沒有 `quality: ship` 行，不算過關。
- docs: `docs/90-agent/plans/2026-11-18-todo-patrol-index.md:21` 仍寫 controlled brain 帶 `found:` 規則（land 時改字）；`docs/90-agent/reference/profile-keys.md:29` 的 `design.skill` 引用 SKILL.md:144，quote 在 :145，docs-check 仍列為 moved。
- fixed here: `docs/90-agent/reference/profile-keys.md:18`（`task.js:2023` 改 `:2024`，fixer 一位、sonnet），commit 檔 `.fankeel/build/task-20261117T232931/verify-commit.md`；docs-check 重跑後這行仍印 `task.js:2024 does not hold \`git push\``，因為那是這一格原本就有的 quote 問題，不是這次的改動。
- adversary: 一位 reviewer（sonnet）加一位 opus confirmer，守衛回歸 → build：
  - `lib/guard.js:1210-1215`：`words` 在 :1206 已去引號，新的 `/^\d*[<>]/` 把引號內的樣式當成重導向丟掉；`grep -rn "<div" ~/.claude/`、`grep -r ">" ~/.claude`、`rg "<T>" ~/.claude`、`grep -rn "2>&1" ~/.claude` 在 HEAD 回 null、基底版擋下。opus confirmer 另外載入兩版的 `recursiveSearchReason` 重現，CONFIRMED。修法是在去引號前依原始字詞過濾。
  - `hooks/guard.js:201-213` 對 `await.js --resume` 的行為沒有測試（CONFIRMED，但真實流程是否會重疊 live await 與 resume 沒驗）。
  - 索引第 21 行的字與程式不符（CONFIRMED，是已記的 land 改字項）。
  - 沒有 Security 或 silent-failure 的發現；它沒逐行看 `scripts/task.js`、`record.js`、`ledger.js`、`suite.js` 與 pane 檔，只 grep 過 sink。

還沒做：G 任務 2、3（晚點做，收工清單＋TODO）；I 花費頁用本 checkout 重啟站台後重拍（啟動被擋，收工清單）。

reads:
- lib/guard.js — 1206-1215 行的重導向過濾要在去引號前做，並補 `grep -rn "<div" ~/.claude/` 等四個測試
- hooks/guard.js — 59-65、201-213 行：`await.js --resume` 被放行或擋下，需要一個經 hook 的測試
- .fankeel/build/task-20261117T232931/scratch/verify-c-guard.md — C 組的證據，沒有探過那個回歸
- .fankeel/build/task-20261117T232931/scratch/verify-d-stages.md — D 組 T1d、T3c 的列
- .fankeel/build/task-20261117T232931/scratch/shots/n/render.png — Pane 現況畫面，對照同目錄 `m/render.png`
- docs/90-agent/plans/2026-11-18-todo-patrol-index.md — 第 21 行要在 land 改字

```json gate
{
  "plain": {
    "done": "八位 verifier 各驗一個計畫組，fast suite 重跑，adversary 與 opus confirmer 審過，並用 Pane 的繪圖函式自拍了一次對照 mockup；一行引用行號在這裡修了。",
    "result": "A、B、C、E、E2、H 組的測試都過，但 `lib/guard.js` 有一個確認的回歸：引號內以 `<` 或 `>` 開頭的 grep 樣式讓 `~/.claude` 的遞迴搜尋不再被擋。",
    "decide": "要不要回 build 修這個守衛回歸（並補 `--resume` 經 hook 的測試），還是承擔風險直接進 land。",
    "risk": "沒進 land 就有一個守衛回歸；Pane 沒有 render reviewer 的 ship verdict；G 任務 2、3 與花費頁重拍留在收工清單；多數組沒跑 mutation。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，要回 build 修守衛回歸，還是直接進 land？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Land",
          "description": "不修直接進 land：`lib/guard.js` 的引號樣式回歸會跟著合併進 main，`~/.claude` 的遞迴搜尋在那四種寫法下不再被擋；G 任務 2、3 與花費頁重拍照收工清單處理。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build 修守衛：去引號前過濾重導向，補四個引號樣式測試與 `--resume` 經 hook 的測試；不修就合併不安全。"
        },
        {
          "label": "暫停",
          "description": "停在這裡之後再接；已 commit 的內容與 verify 證據檔都留著，一行引用修正的 commit 檔也在。"
        }
      ]
    }
  ],
  "next": "Verify 抓到 guard.js 引號樣式回歸；建議回 build 修，再回 verify。"
}
```
