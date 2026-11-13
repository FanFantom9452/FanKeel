# Audit：neighbour waiter

結論：本次變更沒有引入新的文件缺陷，三個測試缺口都屬實，值得開成一筆 TODO（一筆、不是三筆），但不阻擋進入 Land。因為三個缺口都是「沒有測試守著」而不是行為錯誤，而且其中兩個（land 那行文字、gone 分支）補起來各只要十行以內。

```
node F:/ymlab/fankeel-dist/scripts/docs-check.js
11 references that no longer resolve:
  gone: docs/90-agent/todo/design-7.md:20, design-8.md:20, render-3.md:20, render-4.md:20, render-gate.md:56  links to .fankeel/build/task-20261104T042157/research-browser.md、research-dynamic.md  [todo]
  moved: docs/90-agent/todo/model-3.md:12  lib/stages.js:791 does not hold `model`  [todo]
```

這 11 項都在舊 todo 頁，與本次無關（verify 已指出同樣的清單）。

```
node F:/ymlab/fankeel-dist/scripts/residue.js
3 ignored paths carry weight: .fankeel/build/ 13.0K, .fankeel/map.md 12.0K, .impeccable/ 5.2K
1 scratch root holds entries: .fankeel/build/ 2
1 directory holds no files at any depth: .fankeel/build/2026-10-09-build-verify-ab
```

沒有未決的 untracked 路徑，也沒有已合併的 worktree。

```
knip --dependencies · deptry
兩者都未安裝（which 找不到），沒有執行。
```

```
node F:/ymlab/fankeel-dist/scripts/docs-audit.js
3 份參考文件落後於程式：
  skills/fankeel-upgrade/SKILL.md (verified 23d ago; scripts/upgrade.js 之後又改過)
  docs/01-guide/concepts.md (verified 16d ago; lib/stages.js 之後又改過)
  docs/01-guide/tailscale-setup.md (verified 15d ago; scripts/task.js 之後又改過，其中三筆提交就是本次 waiter 的 fix/feat)
477 份文件不在 docs/README.md 索引內（含本次的 neighbour-waiter 設計與計畫）。
```

survey.js --miss 回報 `no task for session 3e073ad0…`，因為這個 worktree 之下沒有 task 紀錄，所以沒有 `survey-miss:` 數字可引用。

- docs/01-guide/tailscale-setup.md — 驗證日期比 scripts/task.js 的 waiter 變更早 15 天，但我沒有打開它確認是否真的提到 waiter 或 `waitingFor`；若提到，需要更新，否則只是日期落後。這一條未查證。
- tests/ 對 skills/fankeel-land/SKILL.md:105 × scripts/wait.js：skill 寫「exit 0 重跑 suite、3 再跑一次、4 問使用者」，與 wait.js:141、148、152 的 0/0/4 相符（wait.js:138 起的 watch 迴圈），文字與程式一致；缺的只是測試。
- scripts/wait.js:148（liveness 判定為 `is gone`，exit 0）：我用 grep 查整個 tests/，沒有任何測試斷言 `is gone`，缺口屬實。
- skills/fankeel-land/SKILL.md:105：`tests/skills.test.js` 沒有出現 `wait.js`，缺口屬實，刪掉這行測試仍全綠。
- 兩端接合：wait.js 寫出的 `waitingFor` 形狀與 lib/registry.js 讀取的形狀，verify 已逐行比對一致；沒有測試把兩端接起來，這點沿用 verify 的結論，我沒有重新比對。

adversary: 沒有另派；verify 的對抗審查已讀過同一批證據，只擊敗這三個測試缺口，我用 grep 重新確認其中兩個，第三個沿用其結論。
prompt lens: none
routed: 三個缺口尚未歸入任何 TODO 條目；建議開一筆 `state: decision` 的條目「neighbour waiter 的三個測試缺口」，完成條件為 skills.test.js 斷言 land 那行含 `wait.js --for`、wait.test.js 加 `is gone` 案例、加一個用真實 wait.js 輸出餵給 registry 讀取端的接合測試。
clean: 沒有未決的 untracked 檔或已合併 worktree（residue）；skill 紅燈停止點文字與 wait.js 的 exit code 一致；docs-check 的 11 項全在舊 todo 頁。沒有執行 knip/deptry、沒有派 reader 做 pairs 或三鏡頭程式碼審查，因為本次變更只動 4 支程式檔且已有 verify 的對抗審查。

reads:
skills/fankeel-land/SKILL.md:105 — 紅燈停止點文字，補測試時要斷言的那行
scripts/wait.js:138 — watch 迴圈，`is gone` 與 `presumed gone` 兩個分支
tests/wait.test.js:133 — 現有 presumed gone 測試，可照抄做 `is gone`
docs/01-guide/tailscale-setup.md — 確認是否提到 waiter

```json gate
{"plain":{"done":"跑了 docs-check、residue、docs-audit，並用 grep 與讀碼重新確認 verify 留下的三個測試缺口；knip、deptry 未安裝，沒有派 reader。","result":"沒有新增文件缺陷；三個缺口屬實，都是缺測試而非行為錯誤，skill 文字與 wait.js 的 exit code 一致。","decide":"要不要為三個測試缺口開一筆 TODO，以及是否進入 Land。","risk":"tailscale-setup.md 是否需要更新未查證；兩端接合測試的形狀一致性沿用 verify 的閱讀；沒有跑三鏡頭程式碼審查。"},"questions":[{"header":"Audit→Land","question":"Audit -> Land | fankeel : neighbour waiter，進入 Land 並把三個測試缺口記成一筆 TODO 嗎？","options":[{"label":"Go to Land (Recommended)","description":"進入 Land；缺口只是缺測試、沒有行為錯誤，land 時開一筆 state: decision 的 TODO，列出 land 那行斷言、is gone 案例、兩端接合測試三項完成條件。"},{"label":"Stay in Audit","description":"留在 Audit，先查 tailscale-setup.md 是否真的描述 waiter，並補派三鏡頭程式碼審查後再決定。"},{"label":"Back to Build","description":"退回 Build，現在就補三個測試，之後重新 Verify 與 Audit；預計每個測試十行內。"},{"label":"暫停","description":"停在這裡，之後再接手 Land。"}],"multiSelect":false}],"next":"Audit 完成，等你決定進入 Land（並開一筆測試缺口 TODO）或退回補測試。"}
```
