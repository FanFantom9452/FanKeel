# Verify 第三輪：完整套件只剩兩個起點就紅的測試

結論：完整套件 8342 項通過、2 項失敗，失敗的 `tests/seen.test.js` 與 `tests/sources-doc.test.js` 在起點提交就已經紅，不是本任務造成的。但 `--check` 仍然回報 red，所以 land 可能照樣擋下，這點要先知道。

```
$ FANKEEL_BROWSER=<chrome.exe> node F:/ymlab/fankeel-dist/scripts/suite.js --session d6c0d3de-5efe-476e-b96c-26443c430ed2   （再用 --wait HEAD 等結果）
suite: 8342 pass, 2 fail @ be19a04a — ... still red: tests/seen.test.js, tests/sources-doc.test.js

$ suite.js --session d6c0d3de-5efe-476e-b96c-26443c430ed2 --baseline mine
suite: baseline 15 pass, 2 fail @ 1542284b — only tests/seen.test.js, tests/sources-doc.test.js — red at base

$ suite.js --session d6c0d3de-5efe-476e-b96c-26443c430ed2 --check
suite: suite is red at be19a04a (2 fail) — land stops
```

- build-3 修好的四個紅燈（fankeel-ask 大小、enforcement-handover 日期、bench-foreign-runner 的 mkdtemp）— held：完整套件的失敗名單裡已不含它們。
- 完整套件除兩個舊紅燈外全綠 — held（8342 pass，另有 8 個測試重跑單獨通過，是並行負載造成的暫時失敗）。
- 這兩個紅燈與本任務無關 — held：`--baseline mine` 在起點 1542284b 重現同樣兩個失敗，且只有這兩個。
- `--check` 讓 land 通過 — did not hold：它仍印 red，因為記錄是在 be19a04a 跑的，之後又有鄰座提交；我沒有辦法讓它改讀「red as at base」。
- docs: `docs-check.js` 這次只印了開頭說明，沒有新的失效參照；build-3 只動 skill 措辭與測試，我沒找到被它弄假的頁面。
- fixed here: none
- adversary: 沒派。證據是一次完整套件加起點對照，兩項都是機器可判斷的行；我沒做每任務 verifier 與 render 判決（本輪沒有畫面改動）。
- 沒查：上游 judgement 與使用者原話逐句對照，仍同 verify-2。

## 上游對照

| 上游 path:行 | 證據 |
|---|---|
| docs/90-agent/judgements/2026-11-23-ask-image-retention.md:107 | 本輪只還原 fankeel-ask 兩句並確認 14369 位元組，完整套件的 skill-size 測試通過；沒逐句對照判斷檔 |
| docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:108 | 同上，沒有重新對照 |
| 其餘 7 份 judgement | 本輪沒對照，沒有證據 |
| 使用者原話 ask-4.md:15-18、dedup-1.md:40-44、foreign-model-3.md:20、pane-34.md:11-13、survey-8.md:12-13、verify-11.md:97-101 | 本輪只驗證套件結果，沒逐句對照，沒有證據 |

reads:
- .fankeel/build/task-20261126T144538/suite.json — 套件與起點對照的記錄
- .fankeel/build/task-20261126T144538/verify-2.md — 上一輪的上游對照表

```json gate
{"plain":{"done":"跑了完整套件並在起點提交重跑對照。","result":"8342 項通過、2 項失敗，兩項都在起點就紅。","decide":"是否在 --check 仍印 red 的情況下進 land。","risk":"suite --check 仍回報 red，land 可能拒絕；上游逐句對照與 adversary 這輪沒做。"},"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點，完整套件只剩兩個起點就紅的測試，進 land 嗎？","options":[{"label":"Go to Land (Recommended)","description":"兩個失敗在起點就紅，與本任務無關；但 suite --check 仍印 red，land 若拒絕要另外處理。"},{"label":"Stay in Verify","description":"留在 verify，等鄰座提交穩定後重跑套件，再看 --check 是否改讀。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}],"multiSelect":false}],"next":"完整套件只剩兩個舊紅燈，等決定是否進 land"}
```
