# planner 的 brief 附上 map.js 輸出有沒有用（2026-11-26）

**一句話：沒有可量到的好處，plan skill 不改。** 3 個真實的 planner 題目，各用三種 brief 跑 2 次，共 18 次：

- 附上 map.md：花費 −4%，品質持平（總分 20.3 對 19.8）。
- 再加上每個檔案的段落位置：花費 −8%，但正確度掉 1.2 分（7.0 對 8.2），總分 19.0。

兩者的差距都在每格只跑 2 次的雜訊範圍內。讀檔次數三種都差不多，每次 20–25 個工具呼叫，因為 planner 還是要親自打開它要改的檔案。

## 背景：長串讀碼已經被解掉了

前一份掃描（[2026-11-26-code-mode-session-scan.md](2026-11-26-code-mode-session-scan.md)）看到的 80–160 步長串，全部是 **10 月** 由 general-purpose 或 implementer 寫 plan 時留下的：

| 誰寫 plan | 期間 | 次數 | 平均模型呼叫 | 平均花費（sonnet 等值） |
|---|---|---|---|---|
| general-purpose | 10-01～10-15 | 5 | 61 | $3.46 |
| general-purpose | 10-16～10-31 | 57 | 51 | $2.62 |
| general-purpose | 11-01～11-15 | 9 | 28 | $1.48 |
| fankeel-planner | 11-01～11-15 | 76 | 15 | $1.02 |
| fankeel-planner | 11-16～11-26 | 119 | 20 | $1.20 |

11 月起 plan 改由 `fankeel-planner` 寫，它的規則是「第一個回應就平行打開 brief 列的每個檔案，用 Read 而不是 sed／cat」（`agents/fankeel-planner.md:18-24`，依據 2026-11-11 的 agent-token-cost 判決）。planner 195 次平均只有 18 次呼叫：Read 16.8 次、Grep 7.8 次，自己一次都沒跑過 `map.js`。這次量的是在這個新基線上，brief 再多附東西還省不省。

## 怎麼量的

- **題目**：todo-patrol（11-26）裡最貴的三個 group 的第一次寫 plan：F memory（§6）、H tune（§8）、D card（§4）。原 prompt 照抄，只把 Plan path 改到 `.fankeel/build/plbench/`，以免蓋掉真的 plan。
- **三種 brief**（[mk.js](evidence/2026-11-26-planner-brief-map/mk.js)，全文在 evidence）：
  - A：原 prompt（約 600 字）。
  - B：A ＋ `.fankeel/map.md` 全文（約 14k 字）。`map.js` 本身只印一行指向 map.md，所以附的是 map.md。
  - C：B ＋「哪裡要讀」：spec 那一節的行號範圍，以及每個 owned 檔案的行數與函式、標題、test 所在行（約 10k 字），由腳本產生，plan 站自己就做得出來。
- **跑法**：`claude -p --agent fankeel:fankeel-planner --permission-mode auto`，cwd 是 F:/ymlab/fankeel，opus（agent 檔釘的），9 個並行。花費用 `-p` 回報的 `total_cost_usd`。
- **評分**：每題 6 份 plan 打亂成 P–U（[blind-key.json](evidence/2026-11-26-planner-brief-map/blind-key.json)），由 1 個 opus reviewer 對照 spec、TODO、實際的碼與 git 歷史評分，每份抽查至少 4 處。正確 0–10、完整 0–10、可建 0–5。

## 結果

| 題目 | brief | 平均 $ | 平均輪數 | 正確 | 完整 | 可建 |
|---|---|---|---|---|---|---|
| card | A | 1.45 | 33.5 | 8.5 | 7.0 | 4.0 |
| | B | 1.43 | 26 | 8.5 | 8.0 | 4.0 |
| | C | 1.47 | 24.5 | 8.5 | 9.0 | 5.0 |
| memory | A | 1.12 | 22 | 7.5 | 8.5 | 4.5 |
| | B | 1.31 | 26 | 8.5 | 8.0 | 5.0 |
| | C | 1.20 | 26 | 6.5 | 6.0 | 4.5 |
| tune | A | 1.94 | 24.5 | 8.5 | 7.0 | 4.0 |
| | B | 1.57 | 26 | 7.0 | 8.5 | 3.5 |
| | C | 1.46 | 22.5 | 6.0 | 8.0 | 3.5 |
| **平均** | A | **1.50** | 26.7 | **8.17** | 7.50 | 4.17 |
| | B | **1.44** | 26.0 | **8.00** | 8.17 | 4.17 |
| | C | **1.38** | 24.3 | **7.00** | 7.67 | 4.33 |

每次的原始數字在 [runs.txt](evidence/2026-11-26-planner-brief-map/runs.txt)。

## 怎麼讀這些數字

- **各題的方向互相矛盾。**
  - card：C 兩份都事先寫到 Task 2 會弄紅的兩個既有測試，A 兩份都漏了。
  - memory：C 最差，有一份連 compact-9 的量測都沒排進去。
  - tune：A 最好。
  
  每格 n=2，差 1–2 分不算有差別。
- **省的錢主要來自 tune。** A 在這題兩次都特別貴（$1.92、$1.96），B、C 都在 $1.5 左右；另外兩題三種 brief 差不到 $0.2。
- **map.md 不是程式地圖。** 它記的是文件怎麼歸檔，例如哪個目錄是 report、哪頁是 design-intent；planner 要的是程式碼的位置。所以附上它主要是多讀 14k 字，換不到少開檔。
- **C 的大綱可能讓模型照抄行號。** 這次的評分抓到幾個錯錨點：`parseCardMd (:233)` 錯了（實際在 :172）、`land.js:1-560` 超出檔案長度（檔案只有 536 行）。前者是照抄 spec 的。大綱給的行號也只是當下的快照，碼一動就會失準。
- **共同的限制**：三個 group 的工作在這次量之前已經 build 完了（0d660d71e 等），6 份裡大多在 notes 裡說「已經落地」，然後照 eb7009bb5 的樹寫，plan 內容彼此很接近。在還沒做的題目上，差距可能會大一些。

## 結論

- **plan skill 和 planner 的 brief 不改。** 附 map.md 換不到東西；附大綱最多省 8%，但正確度有掉的跡象，而且行號會過期。
- 寫 plan 這一類真正的節省，已經在 11-11 改成 planner 批次讀檔時拿到了：單次從 $2.6–3.5 降到 $1.0–1.2（sonnet 等值）。
- 往下如果還要省，比較有希望的是減少 planner 每份 plan 要寫的字數：輸出 1.4–2.7 萬 token，以 opus 的價錢計，約占每次花費的三分之一。這次沒有量。
