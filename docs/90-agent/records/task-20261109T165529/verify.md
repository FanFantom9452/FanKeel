# Verify：TODO 全表盤點 A 組（站台）與 B 組（規則）

結論：可以進 land。快速套件只有一項已知失敗，docs-check 只剩一條寫完即定的計畫頁引用；兩項需要裁決的事我都給了判斷。305px 的壓力內容仍有橫向溢位，我把它判為「不是本次回歸」，但建議開一個 TODO 條目。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 84f2054f-63d1-4b41-a366-693c783a6db2 --fast
suite: 7300 pass, 1 fail @ 8b621891 (失敗：sources-doc 的 Cited by，來自未追蹤的 2026-11-09-ai-manage-all-fankeel.md)
```
```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
past-end: docs/90-agent/plans/2026-11-10-todo-patrol-3-b-rules.md:1403  lib/todo.js:700 but the file ends at 698  [plan]
```
```
$ node scripts/ledger.js --plan ...-a-station.md ranges
Task 17 (a5bc01b05..906df2b6e) fully contains Task 3, Task 9 and the fix (85910239a..906df2b6e) — send the containing row and drop the row it contains.
```

- 快速套件 7300 過、1 失敗 — held（失敗是已知的，與本任務無關；完整套件 7486 過、1 失敗在 `suite.json` 是 906df2b6e 之後跑的，對廠 sha 相符）。我沒有重跑含 @slow 的完整套件，沿用 build 的記錄，並由對抗者確認該記錄的 sha 與時間在修正 commit 之後。
- 帳本 17 of 17 完成 — held。task 17 的範圍包住 task 3、task 9 與修正列，所以驗證只需 task 17 的那一列；我沒有再為各任務派驗證者，因為範圍重疊且 build 每項都有審查。
- 305px 九頁不再橫向捲動 — 只在一般內容下 held。`render-rv2/index.json` 的 305,900 格子 `layout.overflow` 皆空；但 `render-rv2-stress/index.json` 的壓力內容（長名稱）在 305px 仍溢位（home、projects、sessions、settings、docs、live、days、project、weekly 皆有）。同一份檔在 1600px 與桌面格子也溢位（例如 live-1600 為 `page|live-page x`），所以壓力溢位在所有寬度都有，不是 305px 規則造成的；該檔時間（03:45）也早於修正 commit（03:48），所以它量的不是修正後的狀態。我無法確認修正後的壓力結果，因為沒有重拍。
- 新 CSS 規則不改其他寬度 — 大致 held，但不是嚴格成立。我逐行讀了 906df2b6e 的 CSS diff：多數在 max-width 區塊內；區塊外的 `.dframe`、`.ov` 的 `minmax(0,1fr)`、`.dq`、`.dq-box` 的 `min-width:0`、`.dbar .controls` 的 `max-width:100%`，都只在內容超過容器時才生效。會改桌面外觀的有：`.sq-trig b` 的省略號（長範圍名稱原本溢出，現在被截成 …）、`.wk-cap` 與 `.cmd` 的 `flex-wrap` 加 gap 由 `8px` 改成 `0 8px`（列被擠時才換行）、`.hit:focus-visible` 的外框（刻意的視覺改動）。渲染審在 1600px 無溢位。判決：可接受，不需回 build；沒有量測各頁在 1600px 的像素差，這點無法確認。
- survey skill 大小上限 25800 → 26300 — 判為可接受但有警訊。檔案現為 26219 位元組，只剩 81 位元組餘裕，測試註解寫明兩個理由（`## Screens kind:` 一條與 do-now 標題行一段，都是本任務要求的內容）。這是內容增加而不是浪費，縮短 skill 會刪掉被需要的規則；但上限每次都貼著檔案長度調，等於沒有上限，下一次增加就會再碰。建議之後另立 TODO 讓 survey skill 把細節搬到參考頁。
- 新規則有些沒有測試 — 部分 held。`tests/station-reflow-305.test.js:52-66` 多為對 CSS 文字的正則比對，移除規則會變紅，但規則文字在而無效則不會；只有 docs 健康表那條實際渲染，而且是 `@slow`。實際行為的證據是渲染審，不是測試。
- 305px 粗糙處與舊 focus／對比問題是否開條目 — 粗糙處（週報標題被截成「V」、sessions／docs 表在卡片內橫捲、首頁 Running 卡片 chip 被截）值得開一個新 TODO；`station-88`（305px 未量）已被這次量測回答，可標完成。舊 focus-visible 問題（`a.hm-lv`、`input`、`button.ctl`）已由 `station-a11y-3` 涵蓋，對比（2.82:1）已由 `station-a11y-1` 涵蓋，不另開，只需在原條目補一句「第二次渲染審仍見」。壓力內容溢位也建議併入新條目。
- docs: `docs/90-agent/plans/2026-11-10-todo-patrol-3-b-rules.md:1403` 引用 `lib/todo.js:700`（檔尾 698）；是寫完即定的計畫頁，不改。其他頁無新增錯誤。
- fixed here: 無，沒有派 fixer，也沒有 commit 檔。
- adversary: 1 個 sonnet 審查者。它打掉「305px 九頁不溢位」的全稱說法（壓力格子仍溢位）與「桌面寬度完全不變」的說法（已如上修正）；套件記錄 sha 與時間成立；Security 透鏡對 CSS 與測試無發現。它沒查子代理逐字稿，我也沒查。→ 以上兩點已降級並寫進 gate，不退回 build。

AI 在各 gate 做的決定：build 把 survey 大小上限調高而非縮短 skill；build 把修正輪審查提出的三點記為 ruling 而不修；本 verify 把壓力溢位判為既有問題而非回歸、舊 focus／對比不另開條目。

reads:
.fankeel/build/task-20261109T165529/verify.md — 本報告
.fankeel/build/task-20261109T165529/render-rv2-stress/index.json — 壓力內容溢位的證據
docs/90-agent/todo/station-88.md — 可標完成的 305px 條目
docs/90-agent/todo/station-a11y-1.md — 對比條目，補註
docs/90-agent/todo/station-a11y-3.md — focus-visible 條目，補註

```json gate
{"plain":{"done":"跑了快速套件（7300 過、1 失敗）、docs-check、帳本範圍，並派一個審查者核對證據；對 CSS 規則與 survey 大小上限各給了判決。","result":"沒有需退回 build 的缺口：失敗只有已知的 sources-doc，docs-check 只剩寫完即定的計畫頁引用。","decide":"要不要進 land；land 之前或之後是否開一個 305px 粗糙處加壓力溢位的 TODO 條目。","risk":"AI 的判斷有三項。survey 上限調高而非縮短 skill，只剩 81 位元組餘裕。新 CSS 規則在桌面寬度只靠讀 diff 與 1600px 渲染審支撐，沒有像素比對。壓力內容在所有寬度都溢位，我判為既有問題，修正後沒有重拍，無法確認。"},"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點，驗證結果可收，進 land 嗎？","options":[{"label":"Go to Land (Recommended)","description":"快速套件只有已知的 sources-doc 失敗，docs-check 只剩計畫頁引用；305px 粗糙處與壓力溢位留作後續 TODO，不阻擋收工。"},{"label":"Back to Build","description":"先為新 CSS 規則補渲染測試、重拍壓力內容，並開 305px 粗糙處的 TODO 條目，再回 verify。"},{"label":"暫停","description":"停在 verify，不 commit 也不派任何東西；等你決定要不要先處理壓力內容溢位。"}]}],"next":"驗證完成，只剩已知失敗；進 land，或回 build 補測試與壓力重拍，或暫停"}
```
