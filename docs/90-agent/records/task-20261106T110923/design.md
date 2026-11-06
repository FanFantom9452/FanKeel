# design：帳號鎖定與 CLI 2.1.319 存活判定

做法：讓 session 自己的 hook，在每次 prompt 時把 `pid` 和第一次見到的 `account` 寫進它自己的登記簿項目。station 判定帳號用「登記簿帳號 > 在跑時現算 > 不標」，判定存活多認一種「登記簿的 pid 還活著，而且 `sessions/<pid>.*.key` 在」。

| file | change | dispatch |
|---|---|---|
| lib/registry.js | `touch` 多一個選填的 `sight`，形狀是 `{ pid, account }`。`pid` 每次覆寫成最新值。`account` 只在項目還沒有帳號時寫入，之後永不覆蓋，做法同 lib/rcseen.js:33。`account` 可以傳一個函式，只在需要時才呼叫 | implementer, sonnet |
| hooks/inject.js, hooks/resume.js | 呼叫 `touch` 時傳入 `sight`。`pid` 取 `CLAUDE_PID`。`account` 在 Desktop 分頁取主機 id（`live.liveHostId()`）在 Desktop 存檔裡的帳號，否則取 `live.accountOf(configDir)`。只有項目還沒有帳號時才去查 | implementer, sonnet |
| lib/live.js | 新增 `keyAlive(configDir, pid)`：pid 還在跑，且 `<configDir>/sessions/<pid>.*.key` 存在 | implementer, sonnet |
| lib/desktop.js | 視需要補一個依主機 id 找帳號的查法，免得 hook 每次都建整份索引 | implementer, sonnet |
| lib/station.js | 在 `gather` 裡：`running` 改成 `ids.has(id)` 或 `keyAlive(dir, entry.pid)`。帳號改成 `entry.account`；沒有的話，在跑的列用 `accountFor` 現算，停掉的列給 `null`，不標帳號，也不算進帳號篩選 | implementer, sonnet |
| tests/station-accounts.test.js, tests/live.test.js, 登記簿 touch 的測試 | 停掉的列保留登記簿帳號；停掉、沒記帳號的列，`accountId` 為 null；只有 `.key` 加登記簿 pid 的 session 算在跑；`account` 只寫一次 | 同上 |
| docs/90-agent/reference/station.md, docs/90-agent/reference/registry.md | 補上新欄位 `pid`、`account`、存活的第二種來源，以及停掉的列不標帳號 | 同上 |

proves it done：
- 新增測試一：一個停掉的列，登記簿記的帳號是 A，設定目錄現在登入 B，`accountId` 應為 A。現在會得到 B。
- 新增測試二：一個 session 沒有 `<pid>.json`，只有 `<pid>.<hash>.key`，登記簿記了那個存活中的 pid，`state` 應為 `live`。現在會得到 `stale`。
- 實機：e2564c5c 再送一個 prompt 後，進行中頁把它列在 Running、標成 1e4feb89。兩天前的 `fankeel-eval-*` 不再標成 1e4feb89。

against the map：.fankeel/map.md:62（registry.js）、:65（live.js）、:72（station.js）。這次是補欄位與多一個存活來源，跟頁面描述不衝突。

不做：花費 $0。CLI 2.1.319 沒寫對話紀錄，到處都找不到，這次不修，留一筆 TODO。也不做舊列補帳號：沒記帳號的舊列一律不標，不去猜。

mockup：沒有畫面改動，不做。帳號標記和篩選沿用 0.173.0 的元件。

unverified：CLI 2.1.319 的 hook 環境裡有沒有 `CLAUDE_PID`。Desktop 的 session 有（`CLAUDE_PID=49332`），而 2.1.319 的 `.key` 檔名帶 pid，可見它知道自己的 pid。verify 時看 e2564c5c 的登記簿項目有沒有長出 `pid`。

```json gate
{"questions":[{"header":"Design→Build","question":"Design -> Build | fankeel : 站台帳號修正與 CLI 2.1.319 存活判定","options":[{"label":"Go to Build (Recommended)","description":"照這個做法：hook 在登記簿寫入 pid 和第一次見到的帳號；station 停掉的列用登記簿帳號，沒有就不標；存活多認「登記簿 pid 活著、.key 在」。花費 $0 不修，留 TODO。"},{"label":"Stay in Design","description":"沒記帳號的舊列要不要改成猜當時帳號（例如用 rc-seen 或檔案時間），而不是一律不標。"},{"label":"暫停","description":"先停在這裡；next 設為「build：登記簿寫 pid 與帳號、station 改讀」。"}],"multiSelect":false}]}
```
