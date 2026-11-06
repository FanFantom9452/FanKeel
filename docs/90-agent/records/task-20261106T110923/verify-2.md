第二輪驗證的結論：回 build 的三項修正都成立，沒有被推翻的項目，可以進 land。只有真機證明要等 land 更新外掛之後才做。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 38b2fdf8-76f1-441e-b56e-53834dc4f5b9 --fast
suite: 6647 pass, 0 fail @ 93ae3ffa
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code: docs/90-agent/todo/judge-6.md:18 與 notify-2.md:18（既有，不在本次範圍）
```

- 新測試 tests/hook-sight.test.js 能擋住 hook 不傳 sight：held。它跑真的 inject.js 與 resume.js，種子 entry 原本沒有 pid 與 account，唯一寫入路徑是 `registry.touch`（lib/registry.js:472、480），而 touch 只經 hooks/inject.js:362 與 hooks/resume.js:126 帶 `live.sightOf()`；對手審查者單獨跑該檔 2 項皆過。「改名 CLAUDE_PID 或拿掉 sightOf 會變紅」是 build 的實測加上對手讀碼確認，我沒有自己再做突變。
- station.md 的帳號裁定（已記的帳號蓋過即時查詢）：held，對應 lib/station.js:586 與 lib/registry.js:473。
- station.md 的 pid 重用裁定：held，對應 lib/live.js:208，只比對 pid 在跑與 `.key` 存在，不比啟動時間。
- 全部 fast suite 6647 過 0 失敗（上一輪偶發的計時測試這次沒紅）。
- docs: none（docs-check 只剩既有的 todo 頁 bare-code，與本次無關）。
- fixed here: none，沒有 commit 檔。
- adversary: nothing（1 個 reviewer；殘餘缺口：測試未涵蓋 Desktop 的 `accountOfHost` 與 `.claude.json` home 後備路徑，不算推翻）。
- 真機證明：unverified-until-land。session e2564c5c 要在 land 更新外掛後，才能確認 registry 長出 pid/account 且站台顯示 Running；2.1.319 的 hook 環境是否真有 `CLAUDE_PID`、結束時是否刪 `.key` 也只能真機看。
- 渲染：依裁定略過（Ruling: render skipped）。
- 備註：lenses.js 印出 `comment`（Comment lens），我沒另外交給對手；範圍只有一個測試檔與一頁文件，我判斷風險低，但沒有逐行驗過註解。

reads:
- lib/live.js — land 後真機驗證時對照 keyAlive 與 sightOf
- docs/90-agent/reference/station.md — 兩段新裁定的最終文字

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 站台帳號修正與 CLI 2.1.319 存活判定","options":[{"label":"Go to Land (Recommended)","description":"fast suite 6647 過 0 失敗，新 hook 測試與兩段裁定經對手審查沒有被推翻；真機證明（session e2564c5c 出現 pid/account 並顯示 Running）待 land 更新外掛後再做。"},{"label":"Back to Build","description":"若要補測 Desktop 的 accountOfHost 與 .claude.json 後備路徑，或替 pid 重用加防護，回 build。"},{"label":"暫停","description":"先停在這裡，之後再決定。"}],"multiSelect":false}],"next":"Land：提交收尾並更新外掛，之後用 session e2564c5c 做真機驗證"}
```
