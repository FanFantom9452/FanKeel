# verify — 處理審查結論與 pstack 比較

結論：有一列沒有成立，需回 build。`lib/guard.js:384` 新加的 `scripts/context.js` 子句太寬，唯讀 agent 只是 `cat`、`grep` 或 `node --check` 這個檔，也會被當成寫入而擋下。其餘 7 個任務與兩輪修正的測試都綠，只有 brain 的 git 防線有已知的繞法。

```
$ node scripts/suite.js --session 1b99770e-... --fast
suite: 6373 pass, 3 fail @ f8e97d8b
$ FANKEEL_BROWSER=<chrome.exe> node --test tests/render-cli.test.js tests/station-serve-docs-settings.test.js
ℹ pass 17 / ℹ fail 0
$ node scripts/docs-check.js
（7 項殘留，皆為 build 報告已列的既有項目，本次沒有新增）
```

完整 suite 的三個失敗是：兩個 render 測試（我第一次跑時 FANKEEL_BROWSER 是空的，沒有帶 Chrome 的完整路徑），以及一個 station 測試的 `ECONNRESET`。帶上 Chrome 路徑重跑那兩個測試檔，17 個全過。這不是完整 suite 的一次乾淨紀錄，land 的 `suite.js --check` 仍會要求整套重跑。

- 任務 1 到 7 的測試，由 6 個 verifier 各自重跑（每列一個檔案，任務 6 與 7 及文件修正合一）— held；任務 5 的紅綠有實跑（舊 budget.js 上 1 紅），任務 3 的紅綠只看舊檔有無 `registry.replace`
- 任務 1 的 timeout 與任務 2 的 `endOfRoute` 沒有做過紅綠，驗證列自己註明 no negative path — 證據偏弱，不算失敗
- brain 的 git add/commit 被擋 — 只在 `git add`、`git commit`、`git -C`、`git -c`、`--opt=val` 成立；`git --git-dir X commit`、`git -p commit` 與 `bash -c "git commit"`（引號內被遮蔽）都繞得過，前兩者 build 已列為 ruling，第三者是新發現，`lib/guard.js:425`
- context.js add 讓唯讀 agent 可寫事實 — did not hold：`writesFiles('cat scripts/context.js')`、`node --check scripts/context.js`、`grep add scripts/context.js` 我親自跑過，都回 true（`lib/guard.js:384`）
- docs: `docs/90-agent/reference/sources.md` 的 Cited by 引用了 `2026-11-04-review-findings-pstack-compose.md`，該檔尚未提交；隨下面的 commit 檔一起提交即解決，沒有其他被本次改動弄假的頁面
- fixed here: 沒有修頁面；依使用者指示，三個檔案（判決 .md、.html、docs/README.md 的那一列）寫入 verify-commit.md 交給主控提交。我確認 docs/README.md 目前未提交的差異就只有這一行，沒有鄰居的改動
- adversary: 3 列被擊破 → build。（一）`lib/guard.js:384` 的 context.js 子句讀取也被擋，已親自驗證為真；（二）`node scripts/context.js add "$(touch pwned)" --at a:1` 因引號被遮蔽而逃過 writesFiles，`task.js note` 本來就有同樣漏洞，信心中等，未獨立確認；（三）`lib/sensitive.js:139` 註解與函式之間多了空行。確認者本來要另派 opus reviewer；（一）我已自己跑過證實，（二）（三）未再派確認，閘門上如實標示。

未檢查：adversary 沒有開 subagent 的 jsonl 逐字稿，「是否真的跑過」只對照了 verifier 的報告；docs-check 的 7 項殘留沒有逐項重算。

整個範圍只有 9 列（7 個任務加兩輪修正），彼此不重疊。

reads:
lib/guard.js:378 — writesFiles 的 context.js 子句，改成只在執行 context.js 且動詞不是 add 時才算寫入
lib/guard.js:425 — BRAIN_GIT，要不要處理 bash -c 包裝
lib/sensitive.js:139 — 註解與函式間多出的空行

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 處理審查結論與 pstack 比較","options":[{"label":"Go to Land (Recommended)","description":"可以收工的條件是你接受 context.js 子句讀檔也被擋這個回歸先留著。該回歸不影響寫入防線，只讓唯讀 agent 讀 scripts/context.js 被擋；判決三個檔案會先由 verify-commit.md 提交。land 仍會整套重跑 suite。"},{"label":"Back to Build","description":"把 lib/guard.js:384 改成只擋真正執行 context.js 且動詞非 add 的呼叫，補一個 cat/grep 的測試。另外決定要不要處理 bash -c 包裝與 $(...) 逃逸，並刪 sensitive.js:139 的空行。"},{"label":"Stay in Verify","description":"先重跑一次沒有環境問題的完整 suite --fast，再決定。"},{"label":"暫停","description":"先放著，不再改動。"}],"multiSelect":false}],"next":"verify：context.js 子句讀檔被擋，決定回 build 或收工"}

```
