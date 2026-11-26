# Code Mode 能不能取代 reader 分層：5 題 × 2 模式 × 3 次（2026-11-26）

**一句話：不能。** 在 fankeel 真的派過的 5 個 reader 題目上，Code Mode 平均省 6.6% 的錢，準確度和一般模式打平（8.13 對 8.27 分）。省下的錢幾乎全來自一題：讀很多整份檔案的 hooks-injection，省了 42%；但這題 Code Mode 的準確度反而掉了（7.0 對 9.7），有一份答案引用的行號根本不存在。另外 4 題 Code Mode 反而貴 0–16%。Code Mode 在 Desktop、Remote Control 和 `-p` 都開不了，這台機器 12 個 session 有 11 個是 Desktop。所以「偵測到 Code Mode 就拿掉 reader 分層」現在不值得做。

## 怎麼量的

- **題目**：從 `.fankeel/build/task-*/workflow-*.js` 抽出 5 個 11-26 實際派過的 reader prompt，原文照用。唯一改動是 guard-land 原本的 `context.js add` 寫入步驟，改成不寫。prompt 全文在 [evidence/2026-11-26-code-mode-bench/](evidence/2026-11-26-code-mode-bench/)。
  - cl-318-317：讀 changelog 兩個版本、每條 grep fankeel
  - guard-land：4 條 TODO 盤點
  - hooks-injection：讀全部 hook 判斷注入條件
  - inject-measure：跑 node 量注入大小
  - todo-flaky：讀 11 條 TODO 做合併建議
- **兩種模式**，都用 claude-sonnet-5-5、`--permission-mode auto`、`--disallowedTools Write Edit NotebookEdit`，cwd 是 `%TEMP%\cm-test`，加上 `--add-dir` fankeel 與 fankeel-dist：
  - 一般模式：`claude -p`。
  - Code Mode：互動終端機分頁，設 `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1`，prompt 當參數帶入。`-p` 開不了 Code Mode，所以只能用分頁。
  - 每題每模式跑 3 次，共 30 次。
- **計分**：
  - token 和輪數從各次的 transcript 加總，Code Mode 的 `<synthetic>` 內部呼叫不算模型呼叫（[usage.js](evidence/2026-11-26-code-mode-bench/usage.js)）。
  - 金額用一次 `-p` 回報的 costUSD 擬合權重，誤差在 1% 內：1h 寫入快取 2×、讀快取 0.1×、輸出 5×。
  - 準確度：每題 6 份答案打亂成 A–F（[blind-key.json](evidence/2026-11-26-code-mode-bench/blind-key.json)），由 1 個 opus reader 自己建標準答案、每份抽查至少 3 個 path:line 後給分。正確 0–10、涵蓋 0–10、格式 0–5。

## 結果

| 題目 | 模式 | 模型呼叫 | 讀快取 | 輸出 | 模型看到的工具結果（字） | 平均 $ | 秒 | 正確 | 涵蓋 | 格式 |
|---|---|---|---|---|---|---|---|---|---|---|
| cl-318-317 | 一般 | 8.0 | 487k | 17.6k | 106k | 0.487 | 120 | 7.0 | 8.7 | 4.3 |
| | Code | 11.0 | 628k | 17.5k | 92k | 0.536 | 200 | 8.3 | 8.0 | 3.7 |
| guard-land | 一般 | 7.0 | 476k | 6.4k | 122k | 0.408 | 113 | 8.3 | 9.0 | 4.3 |
| | Code | 9.0 | 585k | 7.0k | 91k | 0.473 | 116 | 8.7 | 9.7 | 3.7 |
| hooks-injection | 一般 | 8.3 | 711k | 7.8k | 348k | 0.786 | 68 | 9.7 | 10 | 5 |
| | Code | 9.7 | 568k | 6.4k | 104k | 0.458 | 67 | 7.0 | 9.7 | 5 |
| inject-measure | 一般 | 8.7 | 651k | 12.8k | 171k | 0.545 | 110 | 8.0 | 8.3 | 3.0 |
| | Code | 9.7 | 729k | 13.4k | 108k | 0.597 | 111 | 8.0 | 9.3 | 4.0 |
| todo-flaky | 一般 | 4.7 | 224k | 6.1k | 44k | 0.228 | 60 | 8.3 | 7.7 | 4.7 |
| | Code | 4.7 | 188k | 5.6k | 19k | 0.228 | 54 | 8.7 | 9.0 | 5 |
| **合計／平均** | 一般 | | | | | **2.454** | | **8.27** | 8.73 | |
| | Code | | | | | **2.292** | | **8.13** | 9.13 | |

- 每次的原始數字在 [summary.txt](evidence/2026-11-26-code-mode-bench/summary.txt) 與 `runs/*.usage`；答案在 `runs/*.answer.md`。
- 30 次全部正常結束。Code Mode 的 REPL 內沒有 Write、Edit、Bash、PowerShell 可用（另一個 ro-test 探測已確認），30 次都沒有寫檔。

## 為什麼省不多

1. **REPL 有濾掉原始輸出，但模型又用 Poll 拉回來。** 以 cl-318-317 第 1 次為例：REPL 裡跑了 867 次內部工具呼叫，原始輸出 1.14M 字，模型實際看到的是 Poll 回傳的 74k 字。可是一般模式本來就用 Grep 只拿命中的行，這題看到的也只有 106k 字。兩邊差距小，再被 Code Mode 多出來的 1–3 次模型呼叫（每次重讀整段快取）抵掉。
2. **只有「讀整份檔案」的題目才大幅受益。** hooks-injection 的一般模式讀了 26–28 個整份檔案（348k 字），Code Mode 改成在 REPL 裡過濾，降到 104k 字，省 42%。但準確度掉了：模型只看到過濾後的片段，有一份引用了不存在的 `gate-write.js:261/270/286`（實際檔案只有 96 行），另一份漏了 `lib/sensitive.js:250` 的 additionalContext。
3. **Code Mode 的系統提示比較小**：第一次呼叫 30.1k 對 39.2k token，工具 schema 合併了。這一項固定省約 9k，但只占每次總量的一小部分。
4. **時間沒差**：只有 cl-318-317 慢了 67%（200 對 120 秒），因為 Code Mode 是一段一段寫 REPL 再 Poll。

## 對 fankeel 分層的意思

使用者的假設是：Code Mode 讓工具呼叫與讀寫的上下文不進 agent，所以 brain → reader 的分層可以拿掉。量下來，前半句只對一半：上下文確實少了（工具結果字數合計少 48%），但 token 帳少不到 7%。原因是快取讀取占大宗，而它跟著模型呼叫次數走，不跟著工具結果走。fankeel 派 agent 的其他理由，Code Mode 一條都沒有取代：

- **換便宜模型**：reader 用 sonnet，判官與 brain 用 fable/opus（[subagents.md](../reference/subagents.md)）。Code Mode 不會換模型。在 opus session 裡改用 REPL 自己讀，每個 token 都用 opus 價錢計，比派 sonnet reader 貴。
- **乾淨上下文**：stage agent 的用意（2026-09-22 ctx-by-stage）。
- **平行**：多個 reader 同時跑。Code Mode 的 REPL 是單一模型在單一輪裡跑。
- **唯讀工具邊界**：reader 加上 REPL 仍然唯讀，邊界沒破，但也沒有新增什麼。

## 環境限制

- Code Mode 只在互動終端機開得了；Desktop、VS Code、cloud、Remote Control 都不行，`-p` 也不行（11-26 重試過）。11-26 這台機器 12 個 session 有 11 個是 Desktop。
- 實驗功能：auto 模式的分類器審的是整段程式碼，不是每個呼叫；`onFailure` 的行為和一般模式不同（見 guard-22）；開過 Code Mode 的 session 只能在 Code Mode 下 resume。

## 結論與建議

- **不做「偵測到 Code Mode 就拿掉 reader 分層」。** 錢省不到 7%，準確度沒變好，讀整份檔案的題目還有準確度風險，而且主要使用環境（Desktop）根本開不了。
- **只留一件觀察**：hooks-injection 這類「讀很多整份檔案、只要判斷結果」的 reader，如果將來 Desktop 也支援 Code Mode，可以再量一次「reader 的 tools 加上 REPL」，量的是 reader 本身，不是拿掉 reader。前提是 prompt 要求引用前先讀原行，因為行號錯誤就出在這類題目。
- **限制**：每格只有 n=3，金額差距在 ±10% 內的格子不算有差別。評分者是 1 個 opus reader，不是人工。repo 在跑的期間有其他 session 在動（HEAD 從 4811566e6 變到 20f759f18），評分者已說明小的數字差不算錯。
