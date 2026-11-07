# Verify — 11-08 TODO 盤點

結論：程式碼這一側成立，沒有需要退回 build 的缺陷。完整 suite 連跑三次，G 的三個測試檔與 ECONNRESET 檢查都過；三次裡永遠紅的只有已知的 docs 索引列，另有一條 `tests/serve.test.js` 的 3 秒計時測試在兩次高負載下紅了一次又一次，單跑為綠。尚未做的是 F 的 test-19 回寫、D/E/B/A 的其他突變檢查。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session bae6cf91-... (完整 suite，連跑 3 次)
run1: suite: 7197 pass, 1 fail @ 3dd6497c  (359 s)  紅：the index says as many pages as docs/ has
run2: suite: 7196 pass, 2 fail @ 3dd6497c  (526 s)
run3: suite: 7196 pass, 2 fail @ 3dd6497c  (502 s)  多紅：serve.test.js:175 "exits on its own within 3 seconds"（3456 ms）
```

```
$ node --test tests/serve.test.js            -> ℹ pass 15 / ℹ fail 0
$ NODE_DEBUG=net node --test <G 的三檔>      -> ℹ pass 25 / ℹ fail 0, ECONNRESET 出現 0 次, 719 ms
```

```
$ 突變：mobile.js:1315 去掉 links.indexOf(p.gate.page) < 0 → node --test tests/station-mobile-gate-page.test.js
before pass 10 fail 0 → mutated pass 9 fail 1；還原後 git status 無改動
```

- G 三個紅測試改 chdir 後三次全套綠 — 部分成立：三次都沒有 G 那三檔的紅，ECONNRESET 為 0；但三次全套都不是全綠，一條是已知索引列，另一條 `serve.test.js` 3 秒計時測試在 run2/run3 中在負載下紅（3456 ms，超過 3000），單跑綠，不在本次改動範圍。
- 整枝新增的 ghost 按鈕防重複測試 — 成立：拿掉 guard 後轉紅（9 過 1 紅）。
- F test-19 全套牆鐘 — 已量測：359 / 526 / 502 秒（第一次與我的 docs-check 並行；其他 session 的負載未排除）。尚未寫回 `docs/90-agent/todo/test-19.md`，這是 TODO 檔案修改，交給 build/land。
- D task 3、E、B、A task 2 的突變檢查 — 沒有做：只做了 ghost guard 這一條，其餘我沒有跑，這是缺口。
- 整枝 docs-check：剩 7 條解析失敗，`docs/README.md:422` 的 `scripts/tour-record.js` 在 f06c48ca2（上次發版）就已存在，另有決策頁與 todo 頁的既有條目；沒有一條是這次改動造成的。
- docs: none 因這次改動而新變成假的；另 `station-81.md` 指出的路由文件缺口已有 TODO。
- fixed here: none（沒有 fixer，沒有 verify-commit.md）。
- adversary: 1 個 reviewer（sonnet），未擊破任何改動；四列都屬於「證據未跑」——ghost guard 未實測（現已實測、轉紅，已排除）、fast suite 只有一次（現已三次全套）、`station-serve-docs-settings.test.js:53-56` 註解的「60 s」沒有量測紀錄（任務回報有 88.8 s 到 1.1 s，我沒有重新量）、chdir 使 cwd 也成為掃描根，`roots.json` 單獨的案例不再獨立（未驗，留作觀察）。安全、Silent failure、Comment 三個 lens 乾淨；Blast radius 的 25/35 個呼叫測試包含在完整 suite 內。沒有行送 build。
- 沒有檢查：adversary 未讀 subagent transcripts；port 28889（PID 80748）沒有碰；slow 測試沒有單獨跑。

reads:
docs/90-agent/todo/test-19.md — 寫回三次全套牆鐘 359/526/502 s
docs/90-agent/todo/station-81.md — 尚未 commit，land 時一併提交
docs/README.md — 補 skill-slim-detail-design.md 的索引列
tests/serve.test.js:175 — 3 秒計時測試在負載下的不穩定

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點 11-08","options":[{"label":"Go to Land (Recommended)","description":"完整 suite 三次，除已知 docs 索引列外只有一條負載下的 3 秒計時測試偶爾紅（單跑綠）；G 的三檔與 ECONNRESET 檢查過；ghost guard 突變轉紅。land 需補 docs 索引列、把全套牆鐘寫回「整套測試牆鐘」那條 TODO、提交「gate 路由文件與用量快照」這條新 TODO。"},{"label":"Back to Build","description":"回 build 補 D/E/B/A 其餘未跑的突變檢查，或把 serve.test.js 的 3 秒門檻放寬。"},{"label":"Stay in Verify","description":"留在 verify 再跑一輪完整 suite 或補突變檢查。"},{"label":"暫停","description":"先停在 verify，之後再回來。"}]}],"next":"verify 完成：三次完整 suite 僅剩已知索引列與一條計時測試；下一步 land。"}
```
