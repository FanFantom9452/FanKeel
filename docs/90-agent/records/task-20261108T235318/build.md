- docs/90-agent/reference/station.md — 四段式錯誤規則寫在 serve 橫幅段之後，並修正被 mobile.js 行號位移影響的引用
- assets/station/float.js、session-talk.js、session-body.js、talk-acts.js、detail-html.js、gate-tab.js、i18n.js — 錯誤文案補原因與下一步
- assets/station/spend-range.js、settings-page.js、list-page.js、remote-card.js — 同上，含英文表
- assets/station/mobile.js — refusal() 把 lib/phone.js 的五種英文原因譯成繁中四段文案；lib/phone.js 不改（tests/phone.test.js:47 斷言英文原因）
- tests/ — 新增或改寫對應斷言（station-hdl-k 等）

done: 十處錯誤文案 10 of 10（無 plan，以檔案表計）；三位 implementer（sonnet）加一輪 review 修正，三位 reviewer 審過
docs-check: 修了 mobile.js 位移的引用；仍有 23 條輸出行，未逐條查是否皆為既有
suite: 7178 通過、14 失敗；失敗為 mockup 指南、calibration/quota.js、sources Cited by、station-live-* 四組，都與本任務無關（多為他人未提交檔案），未逐一證實
deferred: 未動 station.js:1444/:1467、focus-page.js、gate-tab.js:190 的「serve 還在跑嗎？」；float.js 的指令寫在句中而非獨立可選取文字；各處「重試自動消失」未實作；未登記 TODO

reads:
docs/90-agent/reference/station.md — 新規則段與適用清單
assets/station/mobile.js — refusal() 與 :1721、:2086 兩個呼叫處
assets/station/float.js — :343-365 新文案
tests/station-hdl-k.test.js — 被改寫的舊文案斷言

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 十處錯誤文案已改完，進 verify 嗎？","options":[{"label":"Go to Verify (Recommended)","description":"進 verify 查證；suite 剩 14 個失敗疑似他人未提交檔案造成，verify 時需確認與本任務無關。"},{"label":"Stay in Build","description":"先補未做的部分：station.js 同句型、float.js 指令獨立顯示、重試鈕自動消失。"},{"label":"暫停","description":"先停在 build，改動已提交，之後再決定。"}]}],"next":"進 verify：確認 suite 剩餘 14 個失敗與本任務無關，並核對各處原因是否合乎程式。"}
```
