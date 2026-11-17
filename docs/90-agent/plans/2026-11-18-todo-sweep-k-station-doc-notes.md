# K station-doc — notes

1. 兩個任務，不是三個。三個任務都寫 `docs/90-agent/reference/station.md` 會觸發 lint 的共用檔發現（`lib/plantasks.js:730`，`SHARED_CAP`：三個以上任務寫同一檔）。所以依 Planned at 時的 `### Filtering, and the two views`（:889）切成 `:1-888` 與 `:889-1731`，兩段都在 READ_CAP 1500 內；20 條抽查拆成 10 + 10。

2. 六個不屬本組的測試檔釘住舊 vanilla 頁的字串：`tests/station-doc.test.js:42-46`（`data-block="sessions-head"`、`live-head`、`session-head`、`session-tabs`，現在的元件裡都沒有）、`tests/station-token-docs.test.js:15`（`.sv-disp`、`VERSION 12`、`turn-cost` 等）、`tests/record-docs.test.js:21`、`tests/station-board.test.js:87-88`、`tests/notify-gone-reference.test.js:14-15`、`tests/station-phone.test.js:261`。docs-18 要求不能對應的句子刪掉或註明已搬到哪，本組不能改這些測試，所以 plan 讓這些字串以「the old page's X is now Y」去向句保留。若要真正刪掉這些舊名字，得有一組擁有這六個測試檔，另開一條 TODO。
