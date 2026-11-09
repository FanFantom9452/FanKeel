派工標題改讀「同一個 Claude Code 版本」跑過的 `prefix.json` 真 id，判決紀錄改讀 transcript 的真 id，並把 Fable 5.2 加進價格表。

| file | change | dispatch |
|---|---|---|
| `lib/title.js` | `versionFor` 改掃 `agent-*.prefix.json`，只採 `state.buildVersion` 等於目前 session 版本（主 transcript 最後一行的 `version`）且同家族的 `state.model`。找不到就只寫別名，不猜舊版本 | implementer, sonnet |
| `scripts/judge.js` | 有 `--transcript` 時，`model:` 與索引列取判官 transcript 的 `message.model`（寫成 `fable 5.1`）；`--model` 只在讀不到時使用 | implementer, sonnet |
| `lib/prices.js` | 在 5.1 列之上加 `claude-fable-5-2`：8／40／0.2／10／16 | implementer, sonnet |
| `docs/90-agent/reference/subagents.md` | 成本句改成 5.2；標題版本來源的說明同步 | implementer, sonnet |
| `tests/title.test.js`、`tests/prices.test.js`、judge 的測試 | 各加下方的失敗案例 | implementer, sonnet |

不是前端工作：只改既有文字的取值，版面不變，所以不做 mockup。

proves it done: (1) 舊 build 跑過 `claude-fable-5-1`、目前 session 是新 build 時，標題不得出現 5.1；同 build 時要出現真版本。(2) `judge.js record --transcript` 遇到 `message.model: claude-fable-5-2` 要寫 `model: fable 5.2`。(3) `rateFor('claude-fable-5-2')` 精確命中，不是 `estimated`。三項現在都會失敗。
against the map: `lib/prices.js`（被 `lib/usage.js` 系列使用，只加一列）；`docs/03-decisions/2026-09-29-agent-title.md`「沒有版本表」維持，no conflict。
unverified: 同一 build 內別名不會中途換版，這是推論；另外 `prefix.json` 的 `buildVersion` 只抽驗了本 session 的 12 個檔。
spec: in chat

```json gate
{"plain":{"done":"設計了三處改法，並確認 prefix.json 同時記了真 id 和 Claude Code 版本（本 session 12 個檔都有）。","result":"標題只採同一個 Claude Code 版本跑出來的真值，所以不會顯示過期版本；該版本還沒跑過這個家族時只寫 fable。判決紀錄改寫 transcript 的真版本，價格表加 Fable 5.2。","decide":"確認這個做法後進 build。","risk":"同一版本內別名不換版是推論；prefix.json 的版本欄位只抽驗本 session；重開後每個家族第一次派工的標題仍只有 fable，面板和監控站才有真版本。"},"questions":[{"header":"Design→Build","question":"Design -> Build | fankeel : 模型顯示真版本，照此做法開工？","multiSelect":false,"options":[{"label":"Go to Build (Recommended)","description":"改 lib/title.js 只採同版本 prefix.json 真值、judge.js 讀 transcript 真 id、prices 加 5.2、更新成本句與三組測試。"},{"label":"Stay in Design","description":"沒有待決的設計問題；想改標示方式（例如第一次派工要顯示別的字樣）時選這個。"},{"label":"暫停","description":"next 設為：design 已提出，等確認後進 build。"}]}],"next":"確認後進 build：title.js 用同版本 prefix.json、judge.js 讀真 id、prices 加 5.2"}
```
