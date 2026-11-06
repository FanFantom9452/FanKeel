結論：pid 重用防護（記 `.key` 檔名）本身成立，四個核心突變我重跑後全部變紅；但 build-3 宣稱的「七個突變」在對手讀 transcript 後找不到執行紀錄，我只補跑了其中四個，另三個（Desktop 分支、`accountOfHost` 回 null、`accountOf` home 後備）仍只是推論。真機證明要等 land 更新外掛後才能做，標為 unverified-until-land。Render 依裁定略過。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 38b2fdf8-76f1-441e-b56e-53834dc4f5b9 --fast
suite: 6650 pass, 2 fail @ d40c0a0f
$ node --test station-board-edit tune live hook-sight registry-sight station-accounts skill-size
ℹ pass 92 / ℹ fail 0
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
（只剩既有項：todo 的 bare-code、test-1 moved、decisions 的 long-sentence）
```

兩個紅燈在 tests/station-board-edit.test.js:106（`fetch failed`）與 tests/tune.test.js:521（對手更正：其實是 SSE 串流只有兩個 `queued`、沒有 `done` 的斷言失敗，不是 fetch failed）。兩檔都不在本次 diff 內，單獨重跑連同五個被改的測試檔 92 過 0 失敗，判為負載下的不穩，但原因沒有查到底。package.json 只宣告 `test`、`test:fast`、`clean`，沒有 build 或 lint（none declared）。

- pid 重用防護：`sightOf` → `touch` 寫 `data.key` → `gather` 傳 `data.key` → `keyAlive` 只認該檔名 — held（資料流經對手逐點讀過；安全、silent-failure、comment 三個視角無發現）
- 突變：`keyAlive` 忽略 key（live.js:228）35 過 → 33 過 2 敗；`sightOf` 不給 key（live.js:242）26 → 24 過 2 敗；`touch` 不刪 key（registry.js:476）5 → 4 過 1 敗；station 不傳 key（station.js:576）11 → 10 過 1 敗；四者都已還原、`git diff --stat` 乾淨 — held（這四個）
- build-3 宣稱的七個突變 — did not hold as stated：沒有執行紀錄，其餘三個我未補跑
- 真機：未驗證，需 land 後看 session e2564c5c 的 registry 是否長出 pid、account、key
- 未記載的邊界：hook 先於 CLI 寫出 `.key` 時 `key` 為空，`touch` 還會刪掉先前記下的好 key，`keyAlive` 退回接受任何 `<pid>.*.key`；`keyOf` 取 readdir 第一個符合者，崩潰殘留舊檔時可能記到舊名。真實 CLI 的寫檔時序沒有量過
- docs: 缺少上述後備行為的說明（已在此修正）；其餘 station.md、registry.md 的 `key` 敘述正確
- fixed here: docs/90-agent/reference/station.md:176-179，docs-check 對該頁沒有新增發現
- adversary: 「七個突變逐一變紅」無執行證據 → 已補四個，其餘三個列為可選的 build 補驗；tune 失敗原因寫錯（已更正）

reads:
- lib/live.js — keyOf 取第一個符合檔名、無 key 時的後備
- tests/live.test.js — 三個尚未實跑的突變（Desktop 分支、accountOfHost、accountOf home 後備）對應的測試
- docs/90-agent/reference/station.md — 新增的後備說明句

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 站台帳號修正與 CLI 2.1.319 存活判定","options":[{"label":"Go to Land (Recommended)","description":"key 防護的四個核心突變都已實跑變紅，fast suite 兩個不相關紅燈單獨重跑全綠，docs 已補。land 後用 session e2564c5c 做真機驗證。"},{"label":"Back to Build","description":"補跑 Desktop 分支、accountOfHost、accountOf home 後備三個還沒有執行紀錄的突變，並處理 keyOf 取第一個符合檔名的邊界。"},{"label":"Stay in Verify","description":"先查 tune.test.js:521 與 station-board-edit.test.js:106 為何在整套測試下偶爾失敗再決定。"},{"label":"暫停","description":"先停在這裡，之後再決定。"}],"multiSelect":false}],"next":"Land：更新外掛後以 session e2564c5c 驗真機"}
```
