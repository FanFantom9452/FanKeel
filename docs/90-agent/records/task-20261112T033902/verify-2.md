結論：第一次驗證退回的四項都修好了，可以進 audit。快速套件只剩依指示不動的既有失敗；另有三頁參考文件的行號引用因本任務而偏移，共三個檔，超過 verify 可就地修的兩個檔，所以交給 audit 的 fixer。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session ae760e63-2a28-461e-b14b-0cce04b49a55 --fast
suite: 7822 pass, 1 fail @ b01bcf2b — workers: 31 — halved for 2 other active sessions
```

```
$ wc -c skills/fankeel-survey/SKILL.md skills/fankeel-audit/SKILL.md skills/fankeel-design/SKILL.md
26452 survey（上限 26600）/ 20213 audit（上限 20600）/ 17773 design（上限 17900）
```

唯一的失敗是 tests/todo-check.test.js「this project's own TODO.md is an index」，依指示保留。套件另印兩行 `red at docs/90-agent/todo/away-10.md:1` 與 `away-11.md:1`，歸另一個任務（4cadf701）所有，不是本任務。FANKEEL_BROWSER 未設，render 測試落在 Edge 或 Chrome 的預設路徑，這點沒有檢查。

- 第一次驗證的 skill-size 超標 — held。三個 skill 都在上限內；三個 skill 的 `--neighbours`、`modules:` 範本、`--check-report`、audit 的 `--miss`（skills/fankeel-audit/SKILL.md:297）都還在，我自己 grep 過，adversary 也逐段讀了 diff。
- 設計檔 frontmatter 的 `judgement:` 與 slice 位置 — held。frontmatter 只剩 `status` 與 `task`，判決路徑移進內文，`slice` 改寫為 `lib/facts.js`，adversary 確認 lib/facts.js:55 匯出 `slice`。
- lib/render.js 註解 — held。註解已說明 brief 只內嵌該站的 slice。
- 主 session 只拿 context.md 路徑、不拿事實行（上次未檢查的 hooks/carry.js）— held。hooks/carry.js 只引入 `renderCarry` 與 `renderHandoff`，這兩個函式（lib/render.js:527、:570）都不呼叫 `factsLine`，`factsLine`（:232）唯一的呼叫點在 :247 的 `rulesLines`，只印 `facts: <路徑> (<n>)`；事實內文只經 `pushContext` 進 subagent brief。限制：這是讀碼與 grep 的結論，沒有針對 carry.js 的 payload 寫測試，所以沒有「會失敗的檢查」。
- 變異測試 — 沒做，沿用上次判斷：能抓到錯只是讀碼判斷。

- docs: 三頁的行號引用因本任務偏移。(1) docs/90-agent/reference/subagents.md:913 寫 `lib/render.js:244`，實際在 :245，因為本任務在 render.js 註解多了一行。(2) docs/90-agent/reference/registry.md:34 寫 `lib/registry.js:275` 的 `sessions/`，與 (3) docs/90-agent/reference/improvement-brief.md:1053 寫 `lib/registry.js:512` 的 `touch`（現在在 :518），兩者在本任務的 registry 修正 1f9a92655 之後偏移。其餘 docs-check 提示（guard.js、away-12-analysis.md、model-3.md:12 的 stages.js:773）上次已判定不是本任務造成，或來自其他 session。
- fixed here: 無。三個檔超過 verify 就地修的兩個檔上限，沒有派 fixer；docs-check 沒有重跑改動。
- adversary: nothing。一個 reviewer（high），三項都沒有被推翻；它另指出 design 的「Break the system into units」一段通用建議已刪且沒有對應段落，這是 build 自述的刪減，不算規則流失。它未檢查 subagent 對話紀錄，也沒細讀 renderCarry 全文，我已自己確認 renderCarry 與 renderHandoff 不碰 `factsLine`。

調度：1 個 reviewer（high），沒有派 verifier、mutator、fixer；帳本任務列互相包含，所以由本站一張表驗證。

reads:
lib/render.js — :232 factsLine、:245 promptRules 行號
docs/90-agent/reference/subagents.md — :913 的 `lib/render.js:244` 要改 :245
docs/90-agent/reference/registry.md — :34 的 registry.js 行號
docs/90-agent/reference/improvement-brief.md — :1053 的 registry.js `touch` 行號

```json gate
{"plain":{"done":"重跑快速套件、確認三個 skill 在上限內且規則還在、確認 carry.js 沒有帶事實行，並派一個 high 的 reviewer 當 adversary。","result":"快速套件 7822 通過、1 失敗（依指示保留的 TODO.md 索引測試），第一次驗證退回的四項都已修好，adversary 沒有推翻任何一項。","decide":"是否進 audit，由 audit 的 fixer 順手修三頁參考文件的行號引用。","risk":"三頁參考文件的行號引用已偏移（subagents.md:913、registry.md:34、improvement-brief.md:1053），三個檔超過 verify 可修的兩個檔；沒有做變異測試；carry.js 沒有測試；FANKEEL_BROWSER 未設。"},"questions":[{"header":"Verify→Audit","question":"Verify -> Audit | fankeel : survey 漏模組分析，重驗通過，進入 audit？","options":[{"label":"Go to Audit (Recommended)","description":"測試只剩既有失敗，四項退回都已修；三頁參考文件的行號引用偏移交給 audit 的 fixer 修。"},{"label":"Stay in Verify","description":"先在這裡處理三頁參考文件的行號；因為超過兩個檔，需要你同意分批修。"},{"label":"Back to Build","description":"補 hooks/carry.js 的測試與三頁行號後再驗證；多一輪，但把未檢查項補完。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}],"multiSelect":false}],"next":"重驗通過，只剩既有失敗與三頁行號偏移；建議進 audit。"}
```
