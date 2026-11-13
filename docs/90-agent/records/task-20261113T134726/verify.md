# Verify：neighbour waiter

結論：三項完成條件在程式與單元測試層面都成立，快速套件 8240 通過、1 失敗，那一項與本次變更無關。但「land 紅燈停止點啟動它」只是 skill 文字，沒有測試守著，這點如實列為已知缺口。

```
$ node --test ... --test-skip-pattern=@slow  (在 worktree 內直接執行，三次)
ℹ pass 8240 / ℹ fail 1  — ✖ a held port rejects well inside 60s and names EADDRINUSE (tests/fixture-start.test.js)
```

```
$ node --test tests/fixture-start.test.js   (單獨重跑)
ℹ pass 2 / ℹ fail 0
```

```
$ docs-check.js
僅剩舊 todo 頁的 gone/moved 項（render-4.md、render-gate.md、model-3.md），非本次造成；collisions.md:145,172 為「無引用可檢」提示
```

- 一個在鄰座上啟動的等待者，在鄰座 stand down 後退出 — held（tests/wait.test.js:97 中途把鄰座改為 `active: false`，要求 exit 0 與「is down」；對抗審查確認 scripts/wait.js:144 退化時會失敗）。
- land 紅燈停止點啟動它 — 僅文字成立（skills/fankeel-land/SKILL.md:105 寫明背景執行 `wait.js --for`）。沒有任何測試讀這一行，刪掉它測試仍全綠，也從未真實跑過一次紅燈。
- 持有者看見誰在等 — held，但分兩半測：task-waiters.test.js 與 waiters.test.js 用手寫的 `waitingFor`，wait.test.js:105 驗證等待端寫出的形狀；兩端形狀經閱讀比對一致（scripts/wait.js:187 對 lib/registry.js:1148），沒有一個測試把兩端接起來。
- 快速套件 — 8247 項中 8240 通過；唯一失敗是 fixture-start 的 port 測試，單獨跑通過，判為負載下的逾時，與本次無關。
- 整合到 suite.js — 未檢查：`suite.js --session` 在 worktree 下拒絕執行（no active entry），所以我直接用同一條 `test:fast` 指令跑，不是 suite 紀錄。
- 變異測試 — 未完成：mutator 被隔離在較舊的 agent worktree，缺少 wait.js，無法套用；改以對抗審查閱讀 wait.js:144 與 wait.test.js:97 代替，這不等於實際變異。

- docs: none（docs-check 剩下的項目皆為舊 todo 頁）
- fixed here: none
- adversary: 對抗審查已回傳，擊敗 2 列 → build（皆為測試缺口，非行為錯誤）：(1) skills/fankeel-land/SKILL.md:105 無測試守著；(2) 持有者端與等待端的 `waitingFor` 形狀沒有接合測試。另指出 `gone` 分支（wait.js:149）沒有測試。安全、silent-failure、comment 三個鏡頭無發現。因為它只回報缺口、沒有回報錯誤，所以沒有再送 opus 確認。

reads:
skills/fankeel-land/SKILL.md:105 — 紅燈停止點文字，缺測試
scripts/wait.js:138 — watch 迴圈，gone 分支無測試
tests/task-waiters.test.js:42 — 手寫 waitingFor 種子

```json gate
{"plain":{"done":"在 worktree 直接跑快速套件三次、docs-check，並派出一位對抗審查者讀證據；變異測試因隔離環境缺檔未能執行。","result":"8240 通過、1 失敗（port 測試，單獨通過，與本次無關）；等待者在鄰座 stand down 後退出有測試證明。","decide":"要帶著三個測試缺口進入 Audit，還是退回 Build 補測試。","risk":"land 紅燈啟動等待者只是 skill 文字、沒有測試；持有者與等待者兩端沒有接合測試；gone 分支沒測試；變異測試與 suite.js 紀錄沒有做。"},"questions":[{"header":"Verify→Audit","question":"Verify -> Audit | fankeel : neighbour waiter，帶著測試缺口進入審計嗎？","options":[{"label":"Go to Audit (Recommended)","description":"功能行為都成立、套件只剩一項無關的負載性失敗；缺口是測試覆蓋而非錯誤，審計時可再評估要不要補。"},{"label":"Back to Build","description":"補三個測試：land skill 這行的字樣斷言、等待端與持有端的接合測試、gone 分支測試；之後再回 Verify。"},{"label":"暫停","description":"停在這裡，之後再接手 Audit。"}],"multiSelect":false}],"next":"Verify 完成，等你決定進入 Audit 或回 Build 補測試。"}
```
