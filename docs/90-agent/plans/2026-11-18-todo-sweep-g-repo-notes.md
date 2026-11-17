# G repo-template — notes

- owns 裡的 `tests/argv.test.js`、`tests/stages.test.js`、`tests/init-entry.test.js` 在 20fa06391 沒有任何 git 呼叫：`'init'` 在它們裡面是 ledger 動詞（argv）、stage 名（stages、init-entry）。這份 plan 不改它們，Coverage 把 test-25 的「15 個檔」那條標成 struck，實際做 12 個。若要湊滿 15 個，得在 index 換三個真的會 `git init` 的檔進 G 的 owns（且不和 H、J、F、P1、P2 重疊）。
- `ledger.js groups` 對 Task 2、Task 3 印 `No Files block, so serialised against everything: 2, 3`：這兩個任務只有 `Test:` 與 `Read:`，沒有 `Modify:`（12 個被改的測試檔放 `Modify:` 會超過 FILE_CAP 3）。三個任務本來就是 1→2→3 的鏈（2、3 都用 Task 1 的 helper，Task 3 的守門測試讀 Task 2 改過的檔），所以序列化不改變建置順序；lint 是 clean。
- 不讀系統設定（`GIT_CONFIG_NOSYSTEM`）刻意沒做：Git for Windows 的系統 gitconfig 帶 `core.autocrlf` 等，拿掉會改變測試讀回的內容。
