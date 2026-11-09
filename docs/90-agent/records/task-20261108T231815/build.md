前一位 build agent 留下的十一個檔案，我逐一用 git diff 對過設計，全部正確，沒有重做也沒有還原；補上的只有驗證與提交。

- lib/prose.js +3/-3 — `STYLES.writer` 加三條規則，`SUGGESTED` 改 550
- agents/fankeel-writer.md +8/-2 — 三條規則；成對破折號改括號
- lib/plain.js +13 — `proseFindings` 新增 `stock-opener`（句首套語，不收「請注意」）
- tests/plain.test.js、tests/prose.test.js +20 — 新檢查與規則文字的測試
- profile.md、settings-detail.js — 450 改 550
- plain-language.md、scanners.md、station.md、improvement-brief.md — 補 `stock-opener`，手修三處命中

done: 7 of 7 — 設計檔案表七列
測試：plain、prose、brief 三個測試檔 103 通過 0 失敗。fast suite 7172 通過、12 失敗，12 個失敗都不在本任務的檔案裡：`#/live` 的 station 測試與 `quota.js` 屬鄰居 session 的未提交工作，`sources-doc` 缺的是 task-20261108T222758 的 Cited by。docs/README.md 的改動混有鄰居的列，設計也沒列它，所以不提交。
docs-check: clean（所有引用都能解析）
未檢查：沒有派 reviewer，因為前一位 agent 的改動小且測試覆蓋；未跑 render（無畫面改動，只改一個預設數字）。

reads:
lib/plain.js — stock-opener 的實作
lib/prose.js — 規則文字與 SUGGESTED

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : academic-humanizer 三條規則已完成，進 verify 嗎？","options":[{"label":"Go to Verify (Recommended)","description":"進 verify 對照設計檢查；fast suite 的 12 個失敗屬鄰居 session，不在本任務檔案內。"},{"label":"Stay in Build","description":"想先加派 reviewer 審一次，或把「請注意」收進詞表再改。"},{"label":"暫停","description":"先停在 build，之後從這裡接續。"}]}],"next":"verify：核對 stock-opener 檢查與 SUGGESTED 550"}
```

commit: 543eaca28..d19ec43be
