---
judged: 2026-11-18T02:14:58.139Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: b4d55d45-987c-4cb7-be3c-fe37aba912e2
stage: ask
human: no
---

# 104 — 前後對照：用什麼統計告訴使用者「裝 fankeel 之前 vs 之後」花多少

## Question

# 104 — 前後對照：用什麼統計告訴使用者「裝 fankeel 之前 vs 之後」花多少

## Question

使用者原話：「如果今天我希望讓使用這個 SKILL 的使用者知道，他用這個 SKILL 之前，掃描他的 SESSION 計算小任務花費和大任務花費，抓平均或是抓中位數？或是你有沒有更好的統計方法，可以幫使用者比較使用 SKILL 之前和使用 SKILL 之後？」

要判的是：對一個剛裝 fankeel 的使用者，從他自己機器上的 transcript（裝之前 vs 裝之後兩段日期）算出「前後對照」時，
1. 每個 session（或每個任務）的花費要用哪個集中量數或統計方法呈現；
2. 「小任務 / 大任務」要怎麼分（分組依據），才讓前後兩段可比；
3. 要不要、以及怎麼處理「兩段做的工作不同」這個混淆。

## Options

- A. 平均數（mean），按小／大兩組分別算。
- B. 中位數（median），按小／大兩組分別算。
- C. 分位數 + 分布：每組報 p25 / 中位數 / p75 / p90（或箱形圖、ECDF），再加中位數差的 bootstrap 信賴區間。
- D. 以「單位產出」正規化：花費除以產出（commit 數、改動行數、通過的 gate 數等）再比中位數。
- E. 其他（說明，含從別的領域借來的做法）。

## Background

- 已經有一支前後對照工具：`F:\ymlab\fankeel-dist\lib\compare.js` 與 `F:\ymlab\fankeel-dist\scripts\usage-compare.js`。檔頭寫「Per session, never totals: the two ranges did different work, and per-session figures are what can be set side by side」，讀 `<configDir>/projects` 下的 transcript，用 `usage.summarise()` / `usage.agentsOf()`，不讀 registry。判官要先看它目前輸出什麼量數（平均？中位數？分組？），新答案要接在它上面，不要另起爐灶。
- 相關判決（why.js 撈到）：
  - `docs/90-agent/judgements/2026-11-15-parallel-split-quality-cost.md` — 前後對照「成本升還是降」與「品質有沒有下降」的代理指標（reviewer 退回、fix 輪數、land 後 fix: commit 比例等）。
  - `docs/90-agent/judgements/2026-11-11-stage-agents-all.md:91` — 曾用「plan 站中位總花費」當翻案條件，並記下「沒有同期對照，只能試行」。
  - `docs/90-agent/judgements/2026-11-11-recent-quota-burn.md:29` — 「每單位花費持平，是並行 session 變多或 perPoint 變小」這種混淆。
  - `docs/90-agent/judgements/2026-10-18-main-session-cost.md`、`2026-11-11-agent-token-cost.md`、`2026-11-03-cache-read-quota.md` — session 花費的組成與 cache read 比例。
  - `docs/90-agent/reference/sources.md:66` 一帶：`CONTROLLER-BUDGET-260921`、`LONG-TASK-PROJECTION-260921`。
- 裝之前的 session 沒有 fankeel 的 task class（spike / bounded / architectural），所以「小／大任務」在裝之前那段只能從 transcript 本身推（回合數、牆鐘、改動檔數、輸出 token、是否有 subagent 等）。
- session 花費分布通常強烈右偏（少數長任務吃掉大半），模型價格、cache 比例、plan 變動也會讓兩段不同質。
- seen.js：`claude code session cost` 沒有看過的外部來源。

## Paths to read

- `F:\ymlab\fankeel-dist\lib\compare.js`、`F:\ymlab\fankeel-dist\scripts\usage-compare.js`（現行輸出、分組、量數）
- `F:\ymlab\fankeel-dist\lib\usage.js`、`F:\ymlab\fankeel-dist\lib\prices.js`（每 session 能拿到哪些欄位）
- 上面列的判決檔
- 可以實跑 `node F:\ymlab\fankeel-dist\scripts\usage-compare.js --help`（或無參數）看格式；若能跑一段實際日期就跑，拿真實分布的偏度來佐證。

## Open-ended

這是開放題：先把名詞換成動詞（「比較花費」→ 使用者其實要「判斷這工具有沒有讓同樣的工作花更少／做更好」），再從別的領域借一到兩個做法當候選（例如 A/B 測試的分位數比較與 bootstrap、計量經濟的 difference-in-differences、醫療的配對 / 分層、軟體效能的 p50/p95 報法、DORA 這類工程指標），寫明借的是哪個做法。最後仍收斂到單一 `pick:`。

## What counts as an answer

- 一個 pick，說清楚：主量數是什麼、輔助量數是什麼、小／大怎麼分（前後兩段用同一條規則）、樣本太少時怎麼說、要不要顯示信賴區間或分布圖。
- 指出 `compare.js` 現在缺哪一塊、要加的最小改動（檔案:行號層級），但不寫程式。
- 一句「這個對照不能證明什麼」（混淆）給使用者看的話。

## Answer shape

judge 的固定七欄，`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文）；然後 `## Summary`。

## Answer

pick: E（以 C 為底，把 D 的「看產出」改成分組）— 主量數是每組並列中位數與 p25–p75；分組依「改了幾個不重複的檔」分成沒改檔／小改／大改，切線取兩段合併後有改檔 session 的改檔數中位數，前後同一條；輔助量數是每組兩段都滿 20 筆才給的「之後÷之前」中位數倍率與 bootstrap 95% 區間，不滿只列數字並寫明筆數太少；平均與總額留作帳單列；不畫圖。
why: ① 我重跑兩段（2026-10-22..11-04 對 11-05..11-18）：平均 $7.87→約 $14.6（+85%），中位數 $0.56→$0.15（−73%），方向相反；平均是中位數的 14 倍與 99 倍，前 10% 的 session 佔 64–74% 花費。A 或 B 單報一個數字都會講錯。
② 平均反映少數大 session，中位數反映多數小 session。分組後：沒改檔組 $0.37→$0.08（0.21 倍，區間 0.14–0.93）；改 1–9 檔組區間 0.04–3.32，看不出差別；改 10 檔以上組 $27→$60，但之後只有 18 筆，照規則只列不比。
③ 分組不用 request 數：有改檔的 session 裡花費與 request 數的等級相關是 0.98，等於拿結果自己分組，而且工具本身會把 request 墊高（subagent 佔比 59%→73%）。改檔數是產出面，與花費的等級相關 0.75（request 是 0.73）。D 的「除以產出」遇到沒改檔的 session 會除以零，所以改成分組。
④ `lib/compare.js` 現在只有一池的平均（:119）與中位數（:120），沒有分組、四分位、筆數下限，輸出裡也沒有混淆警語（只在 help，`scripts/usage-compare.js:17-18`）。
⑤ 抽查六個 reader 各一處皆相符；另有三處標錯：real-run 說 sessionOf 在 `compare.js:62`（實為 :68），surface-and-reuse 說表格列在 `compare.js:57-64`（實為 :140-149），real-run 說平均是中位數的 14–53 倍（實為 14 與 99 倍）。
would flip if: 在沒有自動化探測 session 的一般使用者機器上，改檔數與花費的等級相關明顯低於 request 數，或 fankeel 自己寫的計畫檔把「之後」的改檔數系統性墊高 → 改用 request 數分組，並在表下註明它偏向工具。
多數使用者三組都湊不到每段 20 筆（裝之前預設只留 30 天的紀錄）→ 降成兩組（沒改檔／有改檔）。
unread: `tests/usage-compare.test.js:1-39`（fixtures，reader 跳過）；`2026-11-11-agent-token-cost.md:1-84` 與 `2026-11-03-cache-read-quota.md:1-49、140 之後`（reader 只讀部分）；`lib/prices.js` 我沒有自己抽查（只抽查同一個 reader 的 `usage.js:120-124`）；DORA 原始報告與三個網頁研究員打不開；real-run 的 inline 腳本沒有交回，它的分期 Spearman 與 n=10／n=30 子抽樣區間寬度我沒重跑。
delegated: compare-now（sonnet）：`F:/ymlab/fankeel-dist/lib/compare.js`、`scripts/usage-compare.js`、`tests/usage-compare.test.js:40 起`、與 `F:/ymlab/fankeel/lib/compare.js` 的 diff。usage-fields（sonnet）：`lib/usage.js`、`lib/prices.js`。real-run（sonnet）：實跑 `usage-compare.js` 與 inline 腳本，讀 `C:/Users/user/.claude/projects`。judgements（sonnet）：`2026-11-15-parallel-split-quality-cost.md`、`2026-11-11-stage-agents-all.md`、`2026-11-11-recent-quota-burn.md`、`2026-10-18-main-session-cost.md`、`2026-11-11-agent-token-cost.md`、`2026-11-03-cache-read-quota.md`、`reference/sources.md:50-90`、`reference/plain-language.md`。surface-and-reuse（sonnet）：兩個 root 的 grep、`lib/chartroom/core/fields.js`、`lib/chartroom/README.md`、`docs/02-architecture/pipeline.md:444-446`、`lib/hook.js:101`、`lib/spendrange.js`、git log。outside-methods（sonnet 研究員）：網路，寫了 `F:/ymlab/fankeel/.fankeel/build/research/2026-11-18-cost-before-after-stats.md`。
checklist: 1 compare.js 現行量數與分組 — answered。2 usage-compare.js 旗標、輸出、--help、測試 — answered。3 usage.js 每 session 欄位 — answered。4 prices.js 價目是否隨日期變 — answered（reader 說固定，我沒抽查）。5 parallel-split 判決的代理指標 — answered。6 stage-agents-all:91 — answered。7 recent-quota-burn:29 — answered（:29 只是選項 E，混淆句在 :84-85）。8 三份花費組成判決 — answered（兩份只讀部分）。9 sources.md:66 — answered。10 plain-language.md 規則 — answered。11 實跑的真實偏度與小樣本區間 — answered（這台沒有「裝之前」的紀錄，兩段都是裝之後；小樣本區間寬度只有 reader 的數字）。12 可重用的圖表、文件、task class、是否用過 fankeel 的偵測 — answered。13 外部做法 — answered（最低筆數只有 8 與 20 兩個錨點；DiD 的依據是研究員沒打開的頁面）。cold read: 沒有問題要問，未派。
ask human: nothing

## 白話
建議把 session 按「改了幾個檔」分成三組，每組報排在正中間那一筆花多少、中間一半落在哪個範圍，不要只報一個平均。
這像比兩個月的餐費：多數日子吃便當，偶爾吃大餐。平均會被幾次大餐拉高，正中間那一筆卻還是便當價，只看一個都會看錯。
我在這台機器實跑兩段各兩週：平均從 7.87 美元升到約 14.6，正中間那一筆（中位數）卻從 0.56 降到 0.15，方向相反。
分組後才看得清楚：沒改檔那組變便宜；改很多檔那組從 27 美元變 60 美元，但之後只有 18 筆，還不能下結論。
所以每組要兩段都滿 20 筆，程式才算「之後是之前的幾倍」和誤差範圍；不滿就只列數字，並寫明筆數太少。
光看這張表，沒辦法斷定差別是 fankeel 造成的，因為兩段做的事、用的模型和方案都可能不同。

## Summary

### 1. 先把問題換成動詞

使用者要的不是「比較花費」，而是「判斷同樣的工作有沒有花更少」。這句話有兩個要求：一是「花多少」要用不會被少數大 session 帶走的數字；二是「同樣的工作」要有一條前後一致的分法。現行工具只做到第一個的一半。

### 2. 現行工具輸出什麼

- 一列是一個主 session 的 transcript，subagent 的花費已經併入（`F:/ymlab/fankeel-dist/lib/compare.js:72`、`:82`）。session 依第一個時間戳歸到某一段（`:98`）。
- 每段只算一池：平均 `usdPerSession`（`:119`）、中位數 `medianUsd`（`:120`）、每 session token、subagent 佔比、1h cache write 佔比、總額、各模型佔比。印表在 `:140-149`。
- 沒有分組，沒有四分位，沒有筆數下限，沒有過濾零花費的 session。
- 「兩段做的工作不同、一兩週樣本很小」這句只在 help 裡（`F:/ymlab/fankeel-dist/scripts/usage-compare.js:17-18`），輸出的表下面沒有。
- `sessionOf` 回傳 `requests`、`agents`、`usd`、`tokens`、`agentUsd`、`models`（`compare.js:77-86`），沒有改檔數。
- `F:/ymlab/fankeel/lib/compare.js` 與 dist 版本相同（reader 的 diff 無輸出）。
- help 已經寫了裝之前要做的三步：把 `cleanupPeriodDays` 設成 90、存 `/insights` 報告、把 `~/.claude/projects` 壓縮起來當基準（`usage-compare.js:20-24`）。分組和區間都要逐筆數字，所以基準一定要留原始 transcript，不能只留摘要數字。

### 3. 實跑結果

指令：`node scripts/usage-compare.js --before 2026-10-22..2026-11-04 --after 2026-11-05..2026-11-18 --verdict`，我自己重跑一次，再用一支讀同一個 `compare.sessionOf` 的腳本算分組。這台最早的紀錄只到 2026-10-11，repo 最早的 commit 是 2026-08-20（reader 回報），所以兩段都是裝之後；這裡量到的是分布形狀，不是真正的前後對照。

| | 前段 | 後段 | 之後÷之前（95% 區間） |
|---|---|---|---|
| 全部 | 338 筆，平均 7.87，中位 0.56（0.07–2.72） | 100 筆，平均 14.59，中位 0.15（0.08–14.16） | 0.27（0.18–0.32） |
| 沒改檔 | 234 筆，中位 0.37（0.07–0.57） | 58 筆，中位 0.08（0.07–0.11） | 0.21（0.14–0.93） |
| 改 1–9 檔 | 53 筆，中位 3.24（1.37–8.13） | 24 筆，中位 0.18（0.17–14.16） | 0.06（0.04–3.32） |
| 改 10 檔以上 | 51 筆，中位 27.27（18.03–51.44） | 18 筆，中位 60.23（42.85–91.53） | 2.21（1.53–3.60），後段不滿 20 筆 |
| request ≤1 | 152 筆，中位 0.08 | 0 筆 | 無 |
| request 2–8 | 75 筆，中位 0.35 | 64 筆，中位 0.08 | 0.23（0.14–0.45） |
| request ≥9 | 111 筆，中位 13.10 | 36 筆，中位 21.19 | 1.62（1.14–4.32） |

- 括號是 p25–p75，單位美元（定價表的價錢）。切線 9 檔是兩段合併後有改檔 session 的改檔數中位數（p75 是 30，最大 1206）。
- 平均÷中位數是 14.1 與 98.9。前 10% 的 session 佔總額 74% 與 64%。
- 等級相關：花費對改檔數 0.75，花費對 request 數 0.73，改檔數對 request 數 0.82。只看有改檔的 146 筆：花費對改檔數 0.88，花費對 request 數 0.98。
- 改檔數的算法：主 transcript 與 subagent transcript 裡 Edit、Write、MultiEdit、NotebookEdit 的不重複檔案路徑，排除 `.fankeel/` 底下。bootstrap 用固定種子抽 2000 次。
- request 分組的三列與 reader 回報的一致（0.228 與 1.617）。
- 「改 1–9 檔」後段的 p25 是 0.17、p75 是 14.16，是兩群混在一起（一批約 0.17 美元的短 session，很可能是自動跑的探測），所以區間橫跨 0.04 到 3.32。

### 4. 五個選項怎麼判

- A（平均）：不選為主量數。同一批資料平均說貴了 85%。平均是總額除以筆數，回答的是「帳單多少」，不是「一般一個 session 多少」。保留現有的 `usd per session` 與 `total usd` 兩列當帳單。
- B（中位數）：不夠。同一批資料中位數說便宜了 73%，因為它只反映多數的小 session，大 session 貴了一倍它完全看不到。
- C（分位數加區間）：採用為底。本 repo 的前例也是「中位數／p75」並列（`docs/90-agent/judgements/2026-11-15-parallel-split-quality-cost.md:222-230`，已抽查 :226）。不報 p90：每組 20–60 筆時 p90 只由兩到六筆決定，尾巴交給平均與總額。
- D（除以產出）：不採用為比值。這台 58–69% 的 session 沒改任何檔，分母是零；commit 數與 gate 數在裝之前不存在。但「用產出定義工作大小」是對的，所以拿來當分組依據。
- E：採用，內容是 C 加上用產出分組。

借來的做法：
- 流行病學的分層：先分成可比的組再比，不把組合起來報一個數字。合併的 0.27 倍與大組的 2.21 倍方向相反，就是分層要防的情況。
- 醫學的「分期移動」（病人被重新分到較重的一期，兩期的平均存活都變好，其實沒人變好）：如果用 request 數分組，工具把 request 墊高後，同一件工作會被分到較大的組，兩組看起來都變便宜。這是不用 request 數分組的理由。
- A/B 測試與效能報告的分位數加 bootstrap 區間：區間用來分辨差別是不是雜訊。
- METR 2025 的隨機試驗（16 位開發者、246 個 issue）：量到的時間多 19%，開發者事後仍相信自己快了 20%（研究檔第 1 列，已抽查）。借的是「報量到的數字，並標明這是觀察不是實驗」。
- 不借 difference-in-differences：它需要一組沒裝的對照，單一使用者沒有。不借 interrupted time series：文獻裡每側中位 18 個時間點（研究檔第 8 列），裝之前留不到那麼久。

### 5. 分組規則

- 沒改檔：改檔數 0（問答、查資料、探測）。
- 小改：改檔數 1 到切線。
- 大改：改檔數超過切線。
- 切線是兩段合併後有改檔 session 的改檔數中位數，算一次，兩段共用，並把數字印出來（例如「小改：1–9 檔」）。
- 不用 fankeel 的 task class：它只有文字定義（`docs/02-architecture/pipeline.md:444-446`，reader 回報），沒有程式能從 transcript 推出來，裝之前也沒有。
- 不用日期以外的方式定義「之後」：`compare.js` 刻意不讀 registry（`lib/compare.js:9`，reader 回報）。

### 6. 筆數太少時怎麼說

- 某一組任一段不滿 20 筆：照樣印筆數、中位數、p25–p75，倍率那格印「筆數太少（18 筆，需要各 20 筆），不比較」。
- 兩段都滿 20 筆：印倍率與 95% 區間。區間跨過 1 就寫「看不出差別」，不寫變貴或變便宜。
- 20 的依據：研究員找到的說法是中位數的 bootstrap 在 20 筆以下不可靠（研究檔第 5 列，次級來源）。reader 的子抽樣（我沒重跑）顯示各抽 10 筆時整體倍率的區間寬度是 119，各抽 30 筆是 8.3，全樣本是 0.14。所以 20 是下限，不是保證；過了下限仍要靠區間說實話。
- 沒有來源給出「只該列原始數字」的最低筆數，8 與 20 是僅有的兩個錨點。

### 7. 混淆怎麼處理

處理掉的：工作大小不同（分組）；少數大 session 帶走數字（中位數與四分位）；雜訊（區間與筆數下限）；價目變動（`lib/prices.js` 每個模型一個固定價，不分日期，reader 回報）。

處理不掉的，要寫給使用者看：
- 同一組裡的工作仍可能不同；裝之後一件工作可能拆成好幾個 session。
- 兩段的模型組合不同（表裡已有各模型佔比列，`compare.js:150-151`）。
- 美元是定價表的價錢，不是訂閱額度（`2026-11-03-cache-read-quota.md:131`「只是近似，不是等式」，reader 回報）。
- 花費變少不代表做得更好。品質指標（同一檔 72 小時內又被改的比例等，`2026-11-15-parallel-split-quality-cost.md:199-207`，reader 回報）這次不納入。

給使用者的一句話：「這張表只說這兩段日子裡各組 session 通常花多少；兩段做的事、用的模型和方案都可能不同，所以它不能證明差別是 fankeel 造成的。」

另一個要注意的地方：現有的 `--verdict` 在 subagent 佔比相差超過 10 個百分點時就判「cannot be measured」（`F:/ymlab/fankeel-dist/lib/spend-verdict.js:8`、`:20-21`）。裝 fankeel 本來就會增加 subagent，所以前後對照幾乎一定被它擋下；這次實跑就是（59% 對 73%）。它是為 1h cache write 佔比設計的，不要拿來當這份對照的門檻。

### 8. 最小改動（不寫程式）

1. `lib/usage.js:350` 旁：新增一個回傳「改了幾個不重複檔案」的函式，讀主 transcript 與 `agentFiles(dir)`（`:356` 用的同一批），工具名稱用 `lib/replay.js:30` 那組，排除 `.fankeel/` 底下。
2. `lib/compare.js:77-86`：`sessionOf` 多回傳一個改檔數欄位。
3. `lib/compare.js:89-94`：`median` 擴成可取 0.25／0.5／0.75；0.5 在偶數筆時要和現在一樣取中間兩筆的平均。
4. `lib/compare.js:97-126`：`summary` 多回傳各組的筆數、p25、中位數、p75；現有欄位不動。
5. `lib/compare.js:128-131`：`compare` 先用兩段合併的資料算切線，再傳給兩個 `summary`；每組兩段都滿 20 筆時算倍率與區間，亂數用固定種子，測試才能重現。
6. `lib/compare.js:140-149`：`format` 在現有列之後加分組列，最後加第 7 節那一句。現有列的標籤與順序不動。
7. `scripts/usage-compare.js:41`：不必改，表格仍由 `format` 印出。
8. `tests/usage-compare.test.js:80`：現有釘住的數字不動（三筆與一筆，中位數 $12.00）；另加偶數筆、偏態、某組不滿 20 筆、切線共用的測試。reader 回報中位數從未在偶數筆或偏態資料上測過。

不畫圖：chartroom 的行格式只有 view、node、edge、stroke 四種（`lib/chartroom/core/fields.js:4`，已抽查），畫不出箱形圖或點圖。文字表的 p25／中位數／p75 已經夠用。

### 9. 抽查

- compare-now：`compare.js:119-120`、`:89-94`、`:140-153` 相符；`usage-compare.js:41-42` 相符。
- usage-fields：`usage.js:120-124` 依 requestId 去重，相符；`usage.js:350` agentsOf 相符；`drift.js:19` 與 `replay.js:30` 相符。
- real-run：重跑指令，338 對 100 筆、中位數 $0.56 對 $0.15 相符；後段平均它報 $14.54，我跑到 $14.56 與 $14.59，因為有一個 session 還在進行。它說「平均是中位數的 14–53 倍」，與它自己的表不合，實際是 14 與 99 倍。它把 `sessionOf` 標在 `:62`，實際在 `:68`。
- judgements：`2026-11-15-parallel-split-quality-cost.md:226` 與 `2026-11-11-stage-agents-all.md:90-91` 相符。
- surface-and-reuse：`fields.js:4` 相符；它把表格列標在 `compare.js:57-64`，實際在 `:140-149`。
- outside-methods：研究檔第 1、5、6、8、9 列與它的結論相符。它自己列出的缺口：「中位數不能加總成總額」沒有任何打開的來源支持；DiD 的說法依據未打開的頁面。

### 10. 我沒辦法確認的事

- 這台機器沒有裝之前的紀錄，所以沒有任何數字能說明 fankeel 本身的效果。
- 這台有很多自動跑的短 session，一般使用者的分布會不同；改檔數在別人機器上好不好用，沒有量過。
- 改檔數包含暫存檔與測試用檔案，也可能包含 fankeel 流程自己寫的檔案（只排除了 `.fankeel/`）。
- 已寫進 `F:/ymlab/fankeel/.fankeel/build/task-20261118T013826/context.md` 的四條事實：現行量數、`sessionOf` 缺改檔數、`--verdict` 的 10 個百分點門檻、chartroom 畫不出分布。
