結論：上一輪的兩個失敗都已修好，這一輪抓到的第三個失敗（build-2 的結案紀錄新引用了兩份 sources 報告，卻沒列進 Cited by）也在這裡以純文件修正補上，現在 fast suite 全綠，可以進 land。researcher 實際研究一次的條件仍然無法執行，記為 `not run — loads after release`。

派出：2 個 fankeel-fixer（sonnet，各改 sources.md 一列）、1 個 reviewer（adversary，模型由 agent 檔決定）。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 57c8d90b-d851-471a-a16a-8f7f0eecfa58 --fast   (修正前)
suite: 6263 pass, 1 fail @ d3de4271
not ok 3377 - every docs/ page that cites a sources.md report is in that row's Cited by
AssertionError: SEVENTEEN-ITEMS-260918 cites-but-not-listed: docs/90-agent/records/task-20261103T162024/build-2.md
(接著第二列 LONG-TASK-PROJECTION-260921 也是同樣的漏列)

$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 57c8d90b-d851-471a-a16a-8f7f0eecfa58 --fast   (修正後)
suite: 6264 pass, 0 fail @ d3de4271
```

- bench 的 Sonnet 5.5 cache read 期望值改為 0.1 — held：`tests/bench.test.js:129` 與 `lib/prices.js` 一致，bench、prices、sources-doc 三個檔 adversary 重跑 48 通過 0 失敗。
- sources.md 兩列引用 station-prices 判斷紀錄 — held：前次失敗的 cites-but-not-listed 已消失。
- build-2 結案紀錄本身新引起的漏列 — 這裡修：`docs/90-agent/reference/sources.md:62`、`:65` 各加一條 `records/task-20261103T162024/build-2.md`，重跑 suite 全綠。
- station-prices 判斷紀錄末尾的更正註記 — held（build-2 已附日期註記，原文未動）。
- 五個 task（agent 檔、參考頁、survey/design/judge 可派、skill 說明、fast mode 結案）— held：第一輪單獨重跑 84 通過，本輪整個 fast suite 6264 通過。
- researcher 實際研究一次 — not run — loads after release：型別 `fankeel:fankeel-researcher` 要發版後才載入；land 不能憑它關掉相關 TODO，需發版後再跑。
- docs: 無新增錯誤。docs-check 剩 7 筆（collisions.md、improvement-brief.md、todo 頁的 moved / bare-code），全都早於這次改動。`docs/90-agent/judgements/2026-10-19-weekly-token-composition.md:73` 仍寫 0.2，但那是標有日期的歷史紀錄，不改。
- fixed here: `docs/90-agent/reference/sources.md:62` 與 `:65`，suite 重跑全綠，docs-check 無新增（commit 檔 verify-2-commit.md）。
- adversary: 兩列，都不成立或不回 build。第一列說 suite 只涵蓋 fast 且工作樹髒：fast 是這個階段規定的（land 會跑完整 suite），髒檔是鄰居 session 的 docs/README.md、records/2026-11.md 與三個 station 測試，不是本次改動，sources.md 的修正在 suite 之前已存在；它說 suite.tap 不存在，但該檔存在，我已讀過其中的 `not ok 3377`。第二列是 researcher 未實跑，已如實記錄。程式碼與 Security 透鏡：無發現。

注意：計畫檔已在 2a5db5f0 提交；land 前請先提交 sources.md 的這個修正。

reads:
docs/90-agent/reference/sources.md — 第 62、65 列的 Cited by，確認提交內容
.fankeel/build/task-20261103T162024/suite.tap — 最新全綠證據
docs/90-agent/plans/2026-11-04-researcher-agent.md — Coverage 中 researcher 實跑一列，發版後要補跑

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點","options":[{"label":"Go to Land (Recommended)","description":"fast suite 6264 通過 0 失敗，docs 無新增錯誤，兩個前次失敗與新漏列都已修；researcher 實跑記為 not run，發版後再補。"},{"label":"Stay in Verify","description":"留在 verify，例如發版後先實派 researcher 一次再進 land。"},{"label":"暫停","description":"先停在這裡，之後再從 land 接續。"}],"multiSelect":false}],"next":"提交 sources.md 修正後進 land；發版後補跑 researcher 實際研究一次"}
```
