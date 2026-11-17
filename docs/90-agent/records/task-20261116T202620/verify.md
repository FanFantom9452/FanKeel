# verify：plan 站三個漏洞與 render 檢查補丁

結論：新增的 12 個失敗與 907ce9728 比對後，沒有一個是本次改動造成的；adversary 找到一處措辭過度宣稱（不影響行為），可在 land 前順手修，也可留給下一輪。

`suite.js --session` 在這個 worktree 回 `no active entry for a7c7ecf3-...`（此 worktree 沒有登錄項），所以改直接跑 `test:fast` 同一條 `node --test` 指令（`FANKEEL_BROWSER` 用 Chrome 完整路徑）。

```
$ node --test --test-timeout=300000 --test-force-exit --test-skip-pattern=@slow --require ./tests/subprocess-timeout.js tests/*.test.js   (HEAD bd169f37b)
ℹ pass 8903   ℹ fail 8      (8 個失敗名稱，加一個父層，共 9 行 ✖)

$ 同一指令，在 907ce9728 的 git archive 上
ℹ pass 8894   ℹ fail 14
```

比對名稱：HEAD 的 9 行 ✖ 中，6 行同樣出現在基準的失敗裡，3 行只在 HEAD 出現。基準是沒有 .git 的 archive，所以靠 git 的測試在那裡是空轉，這三行要個別查：

- `no frontmatter key nothing reads carries a repository path`（tests/source.test.js:263）：抓到 docs/90-agent/todo/profile-4.md、title-6.md、todo-9.md 的 description 含路徑。這三個檔與測試本身在兩個 commit 之間都沒有 diff，基準通過只是因為 archive 沒有 .git。不是新問題。
- `POST /answer writes the answer file the hook reads`（回 409）與 `mobile.json: device is null ...`（holdUntil）：兩個全套中失敗，單獨跑 `tests/station-answer.test.js tests/station-mobile-data.test.js` 為 pass 9 / fail 0。是全套負載下的逾時，不是本次改動。

注意：controller 說的 907ce9728 有 36 個失敗，我沒有在真實 git 上重跑那個 commit（不能 checkout），所以「12 對 36」的差異只比對了名稱，沒有重現 36 這個數字。

- 三個漏洞的修正（planner 筆記寫檔、dispatch.inflight 上限、await 回 busy）— held；各自測試在全套中通過。
- task.js 的 `renderRefusal` 改讀 cwd 所在 worktree — held：tests/task-render-gate.test.js 14 過 0 敗；adversary 讀碼確認兩個新測試在沒有修正時會失敗（它沒有對舊碼實跑，「先紅」是讀碼得出，我也沒有重跑）。
- docs: `docs-check` 只列出 12 筆 bare-code（todo 頁的 `930c6db1` 之類，與本次改動無關）與 92 筆「引用行號無引文」提示；沒有一頁因本次改動變成假的。
- fixed here: none
- adversary: 派了一個 fankeel-reviewer（sonnet，讀碼加讀 transcripts 路徑）；擊倒一行 → build（小）：lib/handoff.js:1126 與 scripts/await.js:106,195 說 busy 是「its subagents are still writing」，但 `agentFiles(dir)` 也包含 stage agent 自己的 transcript，自己寫檔也會把 timeout 變成 busy 並略過失敗 handoff；測試只移動 subagents/ 下的檔。修法是把字樣改成「an activity file moved」或把自己的檔排除。我打開這幾行確認屬實。另有一個小提醒：skills/fankeel-plan/SKILL.md 的「never above 19」沒顧到 `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` 覆寫。Security、silent-failure、comment 三個鏡頭沒有其他發現。

我沒有做的：沒有派 mutator 做變異測試，沒有派 render reviewer（這次改動沒有畫面）。

reads:
lib/handoff.js:1126 — busy 訊息的措辭
scripts/await.js:106 — activity 取自 agentFiles，含自己的 transcript
scripts/await.js:195 — timeout 轉 busy 的判斷

```json gate
{
  "plain": {
    "done": "我重跑了全套 fast 測試，並與起點 commit 比對失敗名稱；又派了一個 reviewer 檢查 task.js 修正與其餘三處改動。",
    "result": "HEAD 有 8 個失敗，都不是本次造成：一個是三個 todo 頁的既有問題，兩個單獨跑會過。reviewer 只擊倒一處 busy 訊息措辭過度宣稱。",
    "decide": "要你決定：現在進 Land，還是先回 build 修 busy 訊息的措辭。",
    "risk": "沒有在真實 git 上重跑起點 commit，所以起點的 36 這個數字沒重現；「先紅後綠」是讀碼確認，沒有對舊碼實跑；沒有做變異測試。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 失敗名稱已比對，是否進入 Land？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "進入 land。busy 訊息措辭過度宣稱只影響一行提示字，不改變行為，land 時會記成待辦。"},
        {"label": "Back to Build", "description": "回 build 修 lib/handoff.js:1126 的措辭（或排除 stage agent 自己的檔），並補一個自己寫檔仍是 timeout 的測試；要多跑一輪 build 與 verify。"},
        {"label": "暫停", "description": "先停下，之後再接著做。"}
      ]
    }
  ],
  "next": "進入 land；busy 措辭過度宣稱記為待辦"
}
```
