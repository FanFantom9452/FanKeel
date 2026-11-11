---
judged: 2026-11-11T05:07:31.250Z
model: fable 5.2
agent: fankeel-judge
task: "分析近期 session 額度消耗為何偏快"
session: 0096562b-a528-4cc2-a590-83c89170d4fa
stage: survey
human: yes
---

# 80 — 近期 session 為什麼額度燒得特別快

## Question

# 80 — 近期 session 為什麼額度燒得特別快

## Question

使用者原話：「分析近期 SESSION 我怎麼感覺額度消耗非常快速?」

近期（2026-11-04 到 2026-11-11，約最近 7 天）的 session，每單位工作吃掉的 5h／7d 訂閱額度，是否真的比之前（例如 2026-10 中下旬）快？如果是，主因是哪一個？給一個可以馬上做的改動。

## Options（主因候選，可複選但 pick 只能一個主因）

- A. **主控模型／effort 變貴**：主 session 跑在 Opus 5.5（或 xhigh/ultrathink）、judge 用 fable，單價或思考 token 拉高。
- B. **子代理扇出太多**：`dispatch.inflight` 改為 unlimited 後，每站（尤其 judge／audit／verify／stage agent）派出的 reader／reviewer 數量暴增，subagents 欄位佔比上升。
- C. **context 太長、cache read/write 累積**：長 session（800+ requests）cache read 佔 54%，`compact.at` 350000 太高，每輪重讀巨大前綴；或 hook／skill 注入的固定前綴變大導致 cache write 變多。
- D. **cache 失效／重寫**：插件頻繁升版（0.19x → 0.208）、agent 檔每次 start 被重寫、CLAUDE.md／MEMORY 變動，導致 cache write 比例上升。
- E. **其實沒變快**：每單位花費持平，是並行 session 變多、或帳號每 1% 額度的美元值（perPoint）變小（方案／計價變動，見 fable-52-opus-nerf 判決）。
- F. 其他（說明）。

## Background

- `node F:/ymlab/fankeel-dist/scripts/spend.js` 會印每個 session 的 own / agents / input / output / cacheRead / cacheWrite / usd 與 version。依 request 數分桶的總表（現在跑的結果）：

  ```
  range    sessions total     median  output% cacheRead% cacheWrite%
  <50      75       $92.16    $0.89   20.1%   26.5%      53.4%
  50-199   112      $791.46   $6.02   23.1%   36%        40.9%
  200-799  265      $6212.87  $20.85  18.8%   45.4%      35.7%
  800+     150      $16470.33 $72.37  16.1%   54.3%      29.6%
  ```

  有 version 欄可以把 session 依插件版本（≈時間）分組比較；0.19x–0.208 是最近一週。
- `.fankeel/sessions/*.json` 有 spend 區塊（每模型每階段 token 數）；`.fankeel/build/limits/*.jsonl` 是 5h／7d 額度讀數；`node F:/ymlab/fankeel-dist/scripts/limits-series.js` 依 7d 視窗列出讀數，`--window <ISO>` 看單一視窗逐筆。
- Transcripts：`C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl`（每筆 assistant message 帶 usage 與 model；子代理在 `<session>/subagents/agent-*.jsonl`）。
- Profile 現況（`node F:/ymlab/fankeel-dist/scripts/task.js profile show`）：`dispatch.inflight unlimited`、`judge.model fable`、`dispatch.floor sonnet`、`compact.at 350000`、`stage.agents survey,build,verify`。使用者記憶：inflight 不設上限，由 agent 自己決定 workflow 或分組。
- 之前相關判決（先讀，避免重做；說明本次結論與它們的差異）：
  - `docs/90-agent/judgements/2026-11-11-agent-token-cost.md`（今天，agent token 成本）
  - `docs/90-agent/judgements/2026-11-09-fable-52-opus-nerf.md`
  - `docs/90-agent/judgements/2026-11-08-agent-fanout-worth.md`
  - `docs/90-agent/judgements/2026-11-03-cache-read-quota.md`
  - `docs/90-agent/judgements/2026-10-18-main-session-cost.md`、`2026-10-19-weekly-token-composition.md`
  - 額度校準：`docs/90-agent/reports/2026-09-21-quota-calibration.md`、`docs/90-agent/reference/station.md`（perPoint / quotaShare 一節）
- 最近 commit 見 `git -C F:/ymlab/fankeel log --since=2026-11-01 --oneline`（可找 inflight、compact、effort、hook 注入相關變動）。

## Paths to read

- `F:/ymlab/fankeel-dist/scripts/spend.js`、`F:/ymlab/fankeel-dist/lib/spend.js`、`F:/ymlab/fankeel-dist/lib/prices.js`
- `F:/ymlab/fankeel-dist/scripts/limits-series.js`、`F:/ymlab/fankeel/.fankeel/build/limits/`
- `F:/ymlab/fankeel/.fankeel/sessions/`（近 7 天 vs 10 月中下旬）
- 上列判決與報告
- `F:/ymlab/fankeel-dist/hooks/`（每輪注入多少字，是否最近變多）

## What counts as an answer

- 有數字：近 7 天 vs 對照期，每 session（或每 request）的 usd 中位數、agents/own 比、cacheWrite% 與 cacheRead%、主要模型分佈；7d 額度每 1% 對應美元（若可算）。數字要指出來源檔或指令。
- 明確說「真的變快」或「沒變快、是感覺／並行」。
- 一個主因，加上至多兩個次因與各自的佔比估計。
- 一個可以立刻做的改動（profile 設定值、某個 hook／skill 的修改、或使用習慣），以及預估能省多少。

## Answer shape

judge 的固定七欄（`pick:` 為 A–F 其中一個主因），`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文），再 `## Summary`（含數字表）。

## Answer

pick: A（只限判官那一半，而且幅度小）— 真的有變快，但每個 request 只貴約 12%；主因是判官跑在最貴的 fable 上、被叫的次數約 3.5 倍。主 session 沒有變貴。
why: 每 request 3.94¢ → 4.41¢（+12%），每天 $133 → $151（+13%），每件任務 $19.2 → $20.4（10-14..10-27 對 11-04..11-11，session 的 spend 紀錄）。
漲的全在子代理與 output：fable 佔花費 4% 以下 → 19%（每天約 $3–5 → $29），output 佔 12–17% → 30%；判決檔每天 3.6 → 12.5 份。
主 session（Opus 5.5）每 request $0.0687 → $0.0690 持平，cache read 還下降，hook 每輪注入約 1.1k token 沒變，所以不是 context 太長，也不是快取重寫。
子代理佔比 52%，低於 inflight 改 unlimited 前那週的 59%，不是扇出暴增。主帳號 7 天讀數兩個週期都約每天 14%（99%、75%），每 1% 的美元值沒有變小。
查核不符兩處：`station.md:208-213` 只寫 10 點門檻，沒寫 perPoint 算式；第二帳號讀數，讀者報 13→90 與 50→71，`limits-series.js` 印的是 21→88 與 53（2 筆）。
would flip if: 7 天讀數對各模型的加權若和 API 價格不同（每 1% 的美元值由約 $9 變約 $18，可能就是跡象），美元算出的 +12% 就不代表額度，結論變成「沒變快」。
10 月的紀錄漏得比 11 月多（有 spend 的 session 55/88、35/45 對 52/60）；補齊後每天的漲幅可能只剩約 +4%。
unread: 沒有略過 brief 點名的路徑。11-08 到 11-10 的 transcript 不在專案資料夾（11-04..11-11 只找到 4 個主 session），所以讀不到。
delegated: `fankeel-dist/scripts/spend.js`、`lib/spend.js`、`lib/prices.js`、`lib/usage.js`（opus）；`C:/Users/user/.claude/projects/` 下的 transcript 與 subagents（opus）；`scripts/limits-series.js`、`.fankeel/build/limits/`、`reports/2026-09-21-quota-calibration.md`、`reference/station.md`（opus）；判決 11-11、11-09、11-08（sonnet）；判決 11-03、10-18、10-19（sonnet）；`fankeel-dist/hooks/`（sonnet）；git log、`task.js profile show`、`.fankeel/profile.json`（sonnet）；`.fankeel/sessions/`（sonnet）；冷讀（sonnet，不開檔）。
checklist: 1 spend 分週比較 — answered。2 transcript 逐 request — 部分：11-04..11-11 只有 4 個主 session，context 與快取兩項改由 spend 紀錄判定。3 額度讀數與每 1% 美元 — 7 天 answered；5 小時 not answered（讀數自 10-30 起是 null）；10-27 前沒有讀數。4 近三份判決 — answered。5 十月基準判決 — answered。6 hook 注入量 — answered。7 設定變動時間線 — answered。8 分 stage 分模型 — answered。cold read: 重寫一次。
ask human:
  - q: 你說「額度消耗很快」，實際盯著的是哪一個數字？
    option: 兩個帳號合起來看，同樣一件工作比 10 月更吃額度 (assumed)
      pro: 你拿到的結論是：判官（替你回答問題、只回一次的那個代理）被叫得更勤，又跑在最貴的 fable 模型上。把判官的模型從 fable 換成較便宜的 Opus，每天大約少花 6% 到 9%。
      con: 漲幅本來就只有一成左右。改完之後，你在額度條上可能看不太出差別。
    option: 只看主帳號（每週四 19:00 UTC 重置的那個）的 7 天額度條 → 結論改成「其他原因：fankeel 的工作集中到主帳號」。最近兩個 7 天週期，主帳號上的 session 從 38 個變成 48 個，另一個帳號從 8 個變成 1 個。主帳號一週用掉的額度，10 月底那週是 64%，接著一週是 99%。
      pro: 你把一部分 session 開在另一個帳號之後，主帳號的額度條會馬上走得比較慢。
      con: 兩個帳號加起來用掉的量不會變少。只是換成另一個帳號先見底。
    option: 5 小時額度條常在事情做完前就滿 → 結論改成「這次無法判定」。5 小時額度的讀數從 10 月底起就沒有被記下來，要先修好記錄才能量。
      pro: 記錄修好後，你能直接看到是哪一段工作把 5 小時額度吃滿。
      con: 你這次拿不到答案，要先累積幾天的讀數。
    reason: 你在意的是哪一條額度條、哪一個帳號，只有你自己知道。紀錄裡只有讀數本身，沒有記下你看的是哪一條。

## 白話

有變快，但只有一成左右，不是倍數；主因是判官（替你回答問題、只回一次的代理）被叫的次數變成約 3.5 倍，而且它跑在最貴的模型 fable 上。
打個比方：主廚（主對話，用 Opus）做每道菜的成本沒變；但你現在每天請顧問試菜 12 次，以前只請 3 到 4 次，顧問的鐘點費又是主廚的兩倍。
數字上，每個 request 從 3.94 美分變成 4.41 美分（多 12%）；fable 佔花費從 4% 升到 19%；每件任務的花費幾乎沒變（19.2 對 20.4 美元）。
7 天額度條這兩週都是每天約 14%，上週到 99%，這週已 75%；你會覺得特別快，另一個原因是 fankeel 的 session 幾乎全集中在主帳號。
馬上能做的：把 profile 的 `judge.model` 從 fable 改成 opus，估計每天少花 9 到 13 美元（約 6% 到 9%）。
對話太長、快取重寫、同時派太多讀者，這三項的數字都沒有變差，不是原因。

## Summary

### 結論

近 8 天（11-04..11-11）比 10 月中下旬（10-14..10-27）貴了一成左右，不是倍數。主 session 的單價沒有動。漲的部分來自子代理的 output 與 fable。7 天額度的讀數在最近兩個週期都是每天約 14%，沒有再加速。

### 數字表（來源：session 紀錄的 spend 區塊，用今天的價目表換算）

| 指標 | 10-14..10-20 | 10-21..10-27 | 10-28..11-03 | 11-04..11-11 |
|---|---|---|---|---|
| session（有 spend／全部） | 55/88 | 35/45 | 27/41 | 52/60 |
| 美元合計 | 892 | 974 | 551 | 1206 |
| 美元／天 | 127 | 139 | 79 | 151 |
| 美元／session 中位數 | 9.5 | 18.5 | 19.1 | 21.1 |
| 美元／request | 4.06¢ | 3.83¢ | 3.84¢ | 4.41¢ |
| agents ÷ own | 0.58 | 1.41 | 0.87 | 1.10 |
| 子代理佔比 | 37% | 59% | 46% | 52% |
| output／cache read／cache write | 12/48/41 | 17/43/40 | 24/41/35 | 30/32/38 |
| opus／sonnet／fable | 82/14/4 | 77/20/<3 | 69/26/5 | 53/28/19 |
| 任務數／天 | 7.7 | 6.1 | 5.9 | 7.4 |
| 判決檔／天 | 2.9 | 4.3 | 6.3 | 12.5 |

判決檔數是我用 `ls docs/90-agent/judgements` 依檔名日期數的。我假設一個檔等於一次判官，沒有逐檔驗證。

每天的變動，依模型拆（10-14..10-27 對 11-04..11-11）：

| 模型 | 之前 | 現在 | 差 |
|---|---|---|---|
| fable（5.1 加 5.2） | 約 $3–5 | $29 | 約 +$25 |
| sonnet 5.5 | $23 | $42 | +$19 |
| opus 5.5 | $105 | $80 | −$25 |

依 stage 拆：survey 每天 $16.3 → $45.1（佔比 12% → 30%），build 持平（41.9 → 41.3），verify 與 design 下降。

7 天額度讀數（`node fankeel-dist/scripts/limits-series.js`，只含這個專案）：

| 帳號（重置時間） | 週期結束 | session | 讀數 |
|---|---|---|---|
| 主（週四 19:00Z） | 10-29 | 11 | 37% → 64%（只有最後 3 天有讀數） |
| 主 | 11-05 | 38 | 0 → 99% |
| 主 | 11-12 | 48 | 0 → 75%（5.4 天，還剩 1.6 天） |
| 另一個（週四 04:00Z） | 10-29 | 6 | 21% → 88% |
| 另一個 | 11-05 | 8 | 0 → 79% |
| 另一個 | 11-12 | 1 | 53%（2 筆） |

每 1% 對應的美元：讀者把讀數配上 station 的 5 分鐘花費格，11-01、11-02、11-04 是 $9.5、$7.8、$8.5，11-06 到 11-10 是 $16.9 到 $21.7。較早的數字偏低，因為 22 個 session 沒有花費格。9 月 21 日的校準報告寫 7 天每 1% 是 $26.19 到 $45.84，只有兩筆樣本。能確定的只有一件事：最近一週每 1% 的美元值沒有比前一週小。

### 各讀者找到什麼

- spend 讀者：花費來自紀錄的 spend 欄，不是 transcript（`lib/spend.js:63-65`）。每 request 的 +0.47¢ 裡，子代理佔 +0.42，主 session 的 output +0.08、cache write +0.05、cache read −0.07。子代理每 request $0.0269 → $0.0333。sonnet 子代理每 request 的 output 從 163 變 572 token。11-04..11-11 的子代理花費裡，sonnet 53%、fable 5.1 18%、opus 17%、fable 5.2 12%。
- 價目：opus 5.5 是 4／20，fable 5.2 是 8／40，fable 5.1 是 10／50，sonnet 5.5 是 2／10（`F:/ymlab/fankeel-dist/lib/prices.js:46-52`）。
- sessions 讀者：長得最多的格子是 build 的 sonnet 子代理（每天 10.85 → 19.48）、survey 的 fable 5.1 子代理（2.41 → 10.85）、survey 的 fable 5.2 子代理（0 → 6.16）。
- transcript 讀者：10-14..11-03 主 session 每 request 的前綴中位數 174k 到 198k，持平；cache write 佔前綴 1% 上下；大改寫每 100 個 request 不到 1 次。11-04..11-11 只找到 4 個主 session、678 個 request，代表性不足。其他專案每天約 $295（10-14 那週）降到 $54。
- hook 讀者：每個 prompt 注入約 3k 字、約 1.1k token，10-20 到現在沒有增加。子代理開場多了 0.1k 到 0.5k token。沒有 hook 會改寫 CLAUDE.md、skills 或 agent 檔。
- 時間線讀者：`dispatch.inflight` 在 11-02 設成 unlimited（commit 16c37fc00）。`compact.at` 在 10-18 設成 350000。`judge.model` 是內建的 fable，從 9 月起沒變。11-04..11-10 一週出了 58 版，之前每週約 40 版。
- 判決讀者：11-11 那份量到最新 50 個 session 裡判官 fable 是 $41.61，子代理與主對話各半；它的修正在 0.208.0 才上線，效果還量不到。11-09 那份確認 fable 5.2 比 5.1 便宜兩成、是 opus 5.5 的兩倍。11-08 那份決定 inflight 維持 unlimited。11-03 那份的 output 佔 20%，現在是 30%。

### 抽查

- `lib/prices.js:46-48`、`lib/usage.js:120-124`（依 requestId 去重）、`hooks/leave.js:63-70`、`hooks/brief.js:169`、11-08 判決第 65 到 67 行、11-03 判決第 116 到 120 行、commit 16c37fc00 與 `.fankeel/profile.json:20`：都和讀者說的一致。
- `station.md:208-213`：只寫「金額除以這個帳號每 1% 的美元」和 10 點門檻，沒有讀者說的「取最新週期頭尾讀數」算式。
- 第二個帳號的讀數：讀者用 station 的全機快取，和 brief 點名的腳本印出的不同（見上表）。主帳號的數字兩邊一致。
- 我另外查了 5 小時讀數：最後一筆非 null 是 2026-10-30T22:06Z，讀者報的是 10-31T20:00Z。

### 怎麼走到這個結論

- context 太長：排除。主 session 每 request 成本持平，cache read 佔比 43–48% → 32%。
- 快取重寫：排除為主因。cache write 佔比 40–41% → 38%；主 session 的 cache write 每天只多 $1.9，不到漲幅的一成。版本路徑每次發版會變，執行中的 session 會不會因此重寫，沒有查。
- 扇出暴增：不成立。子代理佔比沒有超過改設定之前那週，每天 request 數持平（3386 對 3416）。
- 沒變快：每 1% 的美元值沒有變小，任務數也沒有變多，這個選項寫的兩個原因都不成立。但「幅度小」是事實。
- 模型與 output 變貴：成立，但只在子代理這一側。佔比估計：fable 判官約 55%（每天 +$25），sonnet 子代理寫得更多約 45%（每天 +$19），兩者合計被 opus 的下降（每天 −$25）抵掉一大半。
- 體感的另一個來源：fankeel 的 session 集中到主帳號，主帳號一週 64% → 99%。這不增加美元，所以沒有佔比。

### 可以馬上做的改動

把 profile 的 `judge.model` 從 fable 改成 opus。子代理側的 fable 每天約 $23.5，其中 survey 佔 $17；換成 opus 的價格大約剩 44%。估計每天少 $9 到 $13，約 6% 到 9%。指令應該是 `task.js profile set judge.model opus`，寫法我沒有驗證。這個估計假設 opus 判官用一樣多的 token，判斷品質沒有量過。額度條對各模型怎麼加權沒有公開資料，所以省下的百分比可能和美元不同。

附帶一項：還在跑舊版 Claude Code 的 session 重開後，`fable` 會指到 5.2，比 5.1 便宜兩成，每天約再少 $4。

這一次問答本身用了 1 個 fable 判官加 9 個讀者（3 個 opus、6 個 sonnet），讀者合計約 44 萬 token。

### 沒有查到的

- 10-27 以前沒有額度讀數，無法用百分比直接對 10 月中下旬。
- 5 小時額度在 11 月完全沒有讀數。
- 11-04..11-11 的 52 個 session 裡，51 個在專案資料夾找不到 transcript，原因沒有確認。
- brief 裡 `spend.js` 的總表是 602 個 session、$23,566；讀者分週只對到 10-07 之後的 201 個、$4,267。其餘約 400 個 session 是否都在 10-07 以前，沒有核對。
- `context.js add` 沒有執行：找不到這個任務的 session id。

相關檔案：
- F:/ymlab/fankeel/.fankeel/build/ask/80-recent-quota-burn-brief.md
- F:/ymlab/fankeel-dist/lib/prices.js
- F:/ymlab/fankeel-dist/lib/usage.js
- F:/ymlab/fankeel/.fankeel/profile.json
- F:/ymlab/fankeel/.fankeel/build/limits/
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-08-agent-fanout-worth.md
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-03-cache-read-quota.md
- F:/ymlab/fankeel/docs/90-agent/reference/station.md

## 人類的回答

answered: 2026-11-11T05:07:54.415Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你說「額度消耗很快」，實際盯著的是哪一個數字？ | 兩個帳號合起來看，同樣一件工作比 10 月更吃額度 | 兩個帳號合起來看，同樣一件工作比 10 月更吃額度 | 照 pick: |
decision: 照 pick:

