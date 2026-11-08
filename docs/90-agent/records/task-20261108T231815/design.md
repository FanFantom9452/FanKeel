## Design：academic-humanizer 三條規則與 docs-check 套語檢查

把三條規則用約 150 字元併進 `STYLES.writer` 和 `agents/fankeel-writer.md`，`SUGGESTED` 提到 550，並在 `proseFindings` 加一個 `stock-opener` 檢查。這不是前端工作，沒有畫面改動，所以不做 mockup。

| file | change | dispatch |
|---|---|---|
| `lib/prose.js` | `STYLES.writer` 加三條；`SUGGESTED` 改 550，更新註解 | implementer, sonnet |
| `agents/fankeel-writer.md` | 加三條，`:41-43` 成對破折號改括號 | 同上 |
| `lib/plain.js` | `proseFindings` 加 `stock-opener`，句首比對 值得注意的是／值得一提的是／需要注意的是／Notably／It is worth noting／Importantly | 同上 |
| `tests/plain.test.js`、`tests/prose.test.js` | 新檢查與規則文字的測試 | 同上 |
| `docs/01-guide/profile.md`、`assets/station/settings-detail.js:437` | 450 改 550（`:91`、`:98` 與預設值） | 同上 |
| `docs/90-agent/reference/plain-language.md` | `:24` 補 `stock-opener` | 同上 |
| `improvement-brief.md:400`、`scanners.md:54`、`station.md:44` | 手修三處命中 | 同上 |

proves it done: `proseFindings` 對句首「值得注意的是，……」回報 `stock-opener` 的測試，現在失敗，改完通過。
against the map: `lib/handoff.js <-> lib/plain.js` 的循環不受影響，`proseProblem` 不動，gate 不多擋。
unverified: 多 150 字元後，design 與 plan 的 brain brief 仍低於 10,000 字元；`tests/brief.test.js` 會驗。
spec: in chat

取捨：「請注意」不收，警告句常合理用它。第 3 條「動詞配證據」只寫成規則，不做程式檢查，因為判官只要求開頭套語進 docs-check。

```json gate
{"questions":[{"header":"Design→Build","question":"Design -> Build | fankeel : academic-humanizer 三條規則，照這個方案實作嗎？","options":[{"label":"Go to Build (Recommended)","description":"由一位 sonnet implementer 改規則、SUGGESTED 550、stock-opener 檢查，並手修三處文件。"},{"label":"Stay in Design","description":"要調整詞表，例如收進「請注意」，或想把規則精簡到不提高 SUGGESTED。"},{"label":"暫停","description":"先停在 design，之後從這裡接續。"}]}],"next":"build：三條規則、SUGGESTED 550、stock-opener 檢查與三處手修"}
```
