# verify：站台帳號鎖定與 .key 存活判定

結論：程式與測試都成立，整個快速 suite 全過；對手審查留下一列已確認的缺口（沒有測試跑過 hook 本身），兩列可能成立的邊角（帳號寫入後不再更新、pid 被重用）。這些都不是已壞的行為，而是沒被測試擋住的地方，是否回 build 補，由 gate 決定。真機證明（session e2564c5c 變成 Running、標成 1e4feb89）要等 land 把 plugin 更新後才做得到，現在是「land 前未驗證」，不是失敗。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 38b2fdf8-76f1-441e-b56e-53834dc4f5b9 --fast
suite: 6645 pass, 0 fail @ cfd381c9

$ node --test tests/live.test.js tests/registry-sight.test.js tests/station-accounts.test.js
ℹ tests 35 / ℹ pass 35 / ℹ fail 0

$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
9 references that no longer resolve（皆為既有項目，無一在本次改的頁面）
```

- 停掉的 session 鎖定 hook 記下的帳號，沒記的列不標帳號 — held（`lib/station.js:585` 起，`tests/station-accounts.test.js` 有測試）
- 只寫 `.key` 的 CLI 2.1.319 在 pid 相符時算 Running — held（`lib/live.js:208`、`lib/station.js:576`，測試用 `process.pid` 與空的 `<pid>.abc.key`；`keyAlive` 只比檔名前後綴，不讀內容，所以空檔案不影響測試的有效性）
- 帳號查詢拋錯時 `touch` 仍保留 pid、時間與 `used` — held（`tests/registry-sight.test.js:88`）
- 真機：session e2564c5c（CLI pid 18296，只寫 `18296.<hash>.key`）列在 Running、標 1e4feb89 — 未驗證，需 land 後更新 plugin；該 registry 項目現在沒有 pid／account，是因為 CLI 還跑舊版 0.173.1 的 hook。
- 花費顯示 $0 — 不當缺陷，已記為 `docs/90-agent/todo/station-77.md`。
- build / test / lint：`package.json` 有 `test`、`test:fast`、`clean`，沒有 build 與 lint，也沒有 Makefile；test 已跑如上。
- render：依裁定略過（只改資料，無新畫面）。
- docs: none（`station.md`、`registry.md` 與程式相符；adversary 提到它們沒寫明「已記帳號也蓋過執行中的即時查詢」，見下，屬補充而非錯誤）
- fixed here: 無（沒有派 fixer，沒有 verify-commit.md）；docs-check 本次無新增問題。
- adversary（sonnet，一位；再派 opus 一位確認，共兩位；範圍 9 個程式與測試檔、2 個頁面，覆蓋 5 列）：
  - 已確認 → build：`hooks/inject.js:362` 與 `hooks/resume.js:126` 沒有測試跑 hook 後檢查 registry 的 `pid`／`account`；拿掉 `live.sightOf()` 或改掉 `CLAUDE_PID` 名稱，suite 仍全綠。
  - 可能成立：`lib/station.js:585` 帳號寫入一次後，執行中的列也優先用它，同一 config dir 改登入別的帳號時會顯示舊帳號；沒有測試，頁面也沒說清楚。
  - 可能成立：`lib/live.js:208-215` 的 pid 被別的程序重用且舊 `.key` 檔還在時，停掉的 session 會顯示在跑；我也沒查到 2.1.319 結束時會不會刪 `.key`。
  - 低：`lib/registry.js:476` 的 catch 不留痕跡（已有測試保證不丟 touch）。
  - 已駁回：測試用空的手造 `.key` 檔。

沒能檢查的：2.1.319 的 hook 環境是否真有 `CLAUDE_PID`、`.key` 結束時是否被刪，兩者都要真機。

reads:
- lib/live.js — `keyAlive` 與 `sightOf`，真機驗證時對照 pid 與 .key 檔名
- docs/90-agent/reference/station.md — 帳號寫入一次的說法，若要補「蓋過即時查詢」在此
- hooks/inject.js — 第 362 行，補 hook 端到端測試的位置

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 站台帳號修正與 CLI 2.1.319 存活判定","options":[{"label":"Go to Land (Recommended)","description":"suite 6645 全過、docs-check 沒有新增問題，行為都有測試。對手留下的是測試缺口與兩個邊角，不是已壞的行為；真機證明要在 land 更新 plugin 後才能做。"},{"label":"Back to Build","description":"補一個跑 hook 後檢查 registry 的 pid／account 的測試（已確認缺口），並視需要處理帳號蓋過即時查詢、pid 重用兩個邊角。"},{"label":"暫停","description":"先停在這裡，之後再決定要補測試還是直接 land。"}],"multiSelect":false}],"next":"Land：更新 plugin 後到真機確認 session e2564c5c 變 Running 並標上帳號"}
```
