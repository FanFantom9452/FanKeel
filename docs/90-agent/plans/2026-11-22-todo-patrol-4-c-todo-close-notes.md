# C todo-close — notes

## 1. station-103 的 group 沒改

使用者 2026-11-22 只說改 timing、補原話與三個步驟、重蓋日期，Task 2 照這樣做，沒帶 `--group`。條目的 `group: station 版面重新設計` 指的是 11-20 已 land 的那個任務，之後看到可能會誤會；要改名就在 Task 2 第 2 步加 `--group "手機版重做"`，由握 plan 的 session 決定。

## 2. cache-2、cache-3 的判準

照使用者 2026-11-22 的決定，兩條都只數快取過期造成的重寫（main 與 stage agent 都算）。plan 站（0052474a8）量到的 271dac13 主控 request 127（等子 agent，間隔 1m19s，1h 快取還活著）屬於不算的那種；Task 1 的紀錄由腳本照 build 時的輸出寫出它與其他同類事件，plan 不寫死數字。build 時若出現過期的事件，Task 1 停下、不關，回報那幾行。
