## 驗證結果

結論：這次改動（雜湊 class 還原、拼接 data-block、proxy 同主機提醒）在驗證時沒有任何與它相關的失敗。build 全套的 5 敗中，3 個是已知的 worktree 長路徑問題；另外 2 個這次重跑沒有再出現，我無法從 build 留下的紀錄指名，只能依證據判斷為與本次改動無關的逾時。

```
$ node suite.js --session ff6b3a94-... --root F:/ymlab/fankeel --tree <worktree> --fast   (FANKEEL_BROWSER=chrome.exe)
suite: 6382 pass, 3 fail @ 2ec81551
```

```
$ grep -E '^\s*not ok' suite.tap
not ok 522 - the 2026-10-08 brief that Claude Code saved to a file now fits for a build brain and a plan brain...
not ok 523 - the same task with six long answers fits too...
not ok 525 - a build brain brief fits at a workspace root of 150 characters or more...
```

```
$ node suite.js ... --root F:/ymlab/fankeel --fast   (主幹 66db6dfa，沒有本次 diff)
suite: 6378 pass, 0 fail @ 66db6dfa
```

```
$ node --test tests/tune.test.js tests/station.test.js   (在 worktree)
ℹ pass 83 / ℹ fail 0
```

- 全套只剩 3 個失敗，皆為 tests/brief.test.js 的 522、523、525，原因是 worktree 路徑太長；同一組測試在主幹短路徑下 0 敗 — held。
- 那 2 個未辨認的失敗：我無法指名。build 沒留下它們的名稱，這次完整重跑（6382 過、3 敗）沒有重現，tune 與 station 兩檔單獨跑也 0 敗。時間上這次跑到一半有另一個 session 的 suite 在排隊等鎖，說明全套負載下的逾時是合理解釋，但這是推論，不是證實。與本次改動的關係：沒有證據相關，因為改動只在 lib/tune.js、scripts/tune.js、tests/tune.test.js，而 tune 測試全過 — held（未證實根因）。
- 七個新測試與三個檔案的改動存在於 2ec81551，且測試通過 — held。
- docs: 無新增錯誤；docs-check 剩下的 bare-code 發現是 docs/90-agent/todo/ 既有項目，不在本次範圍。docs/03-decisions/2026-09-23-render-review.md:26 的「data-block 必須逐字」已被 build 裁定為定稿決策紀錄不改。
- fixed here: 無（沒有 fixer 動作，也沒有 verify-commit.md）。
- adversary: 我沒有派出 adversary，這是此階段沒做到的一步；本次判斷僅依我自己重跑的證據。未能檢查：Trovara 實際 class 格式與 Docker dev server 的 Host 檢查，留給使用者實測。

reads:
lib/tune.js — localOf、classHit、sourcesOf 的新規則
scripts/tune.js — serve 的 stderr 提醒
tests/tune.test.js — 七個新測試

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : tune 雜湊 class、拼接 data-block、proxy 同主機提醒","options":[{"label":"Go to Land (Recommended)","description":"全套重跑 6382 過、只剩 3 個已知的長路徑 brief 測試；build 時另外 2 個失敗未重現，與本次改動無關的證據是 tune 測試全過。未派 adversary。"},{"label":"Stay in Verify","description":"若要先補派 adversary 或再跑一次全套以指名那 2 個失敗，留在 verify。"},{"label":"暫停","description":"先停在這裡，next 設為「從 verify 的 gate 繼續」。"}],"multiSelect":false}],"next":"從 verify 的 gate 繼續：進 land"}
```
