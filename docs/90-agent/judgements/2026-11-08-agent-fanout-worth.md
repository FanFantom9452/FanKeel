---
judged: 2026-11-08T02:54:08.952Z
model: fable
agent: fankeel-judge
task: "評估近期任務開的 agent 數量是否划算（/fankeel-ask）"
session: b59e0e6e-9be2-4ec5-9615-c0d794e7d7f1
stage: survey
human: no
---

# 近期任務開這麼多 agent，划算嗎？要不要限制數量？

## Question

# 近期任務開這麼多 agent，划算嗎？要不要限制數量？

html: yes

## Question

看最近（約 2026-11-01 到 2026-11-08）這個 repo 的 fankeel 任務：每個任務實際派了多少個 subagent
（reader、reviewer、implementer、brain、judge、verifier、mutator…），花了多少 token／錢，換到什麼。
以目前的 `dispatch.inflight = unlimited` 來說，這樣的 agent 數量划不划算？要不要把 `dispatch.inflight`
（或別的旋鈕）調低、調成多少？

使用者原話：「這些任務開這麼多 AGENT 真的划算嗎？雖然效率我感受到大幅的提高，我是覺得不錯，反正如果真的覺得太多就限制 AGENT 數量。」
也就是：使用者主觀覺得效率大幅提升、傾向維持；要的是有數字支持的判斷，太多就限制。

## Options

- A. 維持 `dispatch.inflight = unlimited`，不改。
- B. 設一個上限（例如 8、12、16 —— 判官依數據挑一個數字並說理由）。
- C. 不動 inflight，而是調別的旋鈕（例如 `stage.agents`、`dispatch.floor`、reader 用 haiku/sonnet、某一站的 fan-out 規則），因為浪費集中在某一處而不是同時數量。

## Background

- 使用者先前決定過 inflight 不設上限、由 agent 自己決定分組（memory：inflight-unlimited-agents-decide）。
- `dispatch.inflight` 的說明：擋的是 API 用量、主對話 context 與共用 checkout 的檔案衝突，不是 CPU。
- `stage.agents = survey,build,verify`：這三站交給站 agent（fankeel-brain）在乾淨 context 跑。
- 以前做過 4/6/8 的比較：docs/90-agent/reports/2026-10-16-inflight-4-6-8.md。
- 之前有判官判過主對話成本與 controller vs brain：docs/90-agent/judgements/ 下 2026-11-06-controller-vs-brain.md、main-session-cost 相關的紀錄。

## Paths to read

- Transcripts：`C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl` 與各 session 的 `<session>/subagents/agent-*.jsonl`（看 mtime 在 2026-11-01 之後的）。
- 量測工具：`F:/ymlab/fankeel-dist/scripts/spend.js`、`scripts/usage-compare.js`、`scripts/conversation.js`；先前寫過的 `.fankeel/build/ask/measure-sessions.js`（注意它的 DIR 寫死成 `C:/Users/Owner/...`，這台機器是 `C:/Users/user/...`）。
- 任務紀錄：`.fankeel/sessions/*.json`、`.fankeel/build/task-*/`（ledger、handoff、report）。
- 規則與成本原理：`docs/90-agent/reference/subagents.md`（尤其 "Why this is the best-value text"、"When to dispatch one"、"The one thing four dispatches cannot do" 三節）。
- `docs/90-agent/reports/2026-10-16-inflight-4-6-8.md`。
- git log 2026-11-01..2026-11-08（換到的產出：commit 數、修掉的東西、被 reviewer 抓到的缺陷）。

## What counts as an answer

- 一張表：近期至少 5 個任務（或全部），每個任務的 subagent 數、單一回應最多同時派幾個、subagent 總 token（input/cache/output 分開）與估計花費、主對話 token、該任務產出（commit 數／是否一次過 verify）。
- 指出 agent 花費裡最大的一塊在哪（哪一站、哪一種 agent、哪種模型），以及有沒有明顯的浪費（重讀同一批檔、回傳太長、reader 結果沒被用到、同時太多造成檔案衝突或重做）。
- 一個 pick（A/B/C），若是 B 給具體數字，若是 C 給具體旋鈕與值；並說什麼數據出現時該改判。
- 沒有量到的數字就說沒量到，不要估成量到。

## Answer shape

七個欄位，`ask human:` 最後；然後 `## 白話`（≤600 字）；然後 `## Summary`，含上面那張表（可用 chartroom fence 畫花費分布）。

## Answer

pick: A. 維持 `dispatch.inflight = unlimited`，不改；也不建議動 floor／stage.agents。
why: 本機 10 個 session 裡主對話單一回應最多同時派 6 個（5d0f1b0f），brain 內部最多 10；上限設 8 只會在 2 次 brain 內部派發時跳出來問，對花費幾乎零影響。
錢不在「同時幾個」：10 session 約 $237，主對話 $96（40%，其中 cache read $55）、subagent $141；subagent 裡 opus 95 份 $85、sonnet 253 份 $46、fable 判官 4 份 $10，而平行 fan-out 的主力 reader 41 份只 $3.4。
最貴的單一 agent 是 general-purpose opus「write plan」×3（各 56–76 回合、7.5–13M cache read）與 mockup ×2，全是單派長跑，不是 fan-out；34 筆任務 session 合計 $937，own $468／agents $469（50/50），agents 多的任務沒有比較貴：57fb42de 只 36 個 agent 卻 own $44 最高。
換到的：8 天 989 commits（feat 178／fix 199／test 44），40 個 verify 有 17 個一次過；f5b464d1 reviewer 連續 5 輪擊倒同一修法——這是 agent 數換到的東西，不是浪費。
would flip if: 主對話單回應常態 >8 且每輪 fan-out 回傳殘留 >50k tokens，或 guard=deny 的檔案互撞在 ≥2 個任務出現 → B 設 10–12；agents 占比升過 70% 而 verify 一次過率沒升 → C 盯 general-purpose opus 規劃者（改派 fankeel-implementer 或限回合）。
unread: `.fankeel/build/ask/measure-sessions.js` 未執行（DIR 寫死 `C:/Users/Owner`，無覆寫）；34 筆任務 session（00d40354、06b0ac9b…）的 transcript 不在本機，沒按 agent 類型拆；`subagents.md:708-1191`；judgements `2026-10-18-plan-parallelism.md`、`29-parallel-dispatch-design-answer.md`；`.fankeel/map.md`（brief 未點名）。
delegated: opus — `C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl`（10 主 session）＋`*/subagents/agent-*.jsonl`（352）＋`agent-*.meta.json`、`.fankeel/sessions/*.json`（標題）；sonnet — 同一批 transcripts（重讀／回傳長度／關鍵字）；sonnet — `fankeel-dist/scripts/spend.js`、`usage-compare.js`、`conversation.js`、`lib/prices.js`、`lib/usage.js`、`lib/spend.js`、`lib/live.js`、`.fankeel/build/ask/measure-sessions.js`（並執行 spend.js、usage-compare.js）；sonnet — `.fankeel/sessions/*.json`（51）、`.fankeel/build/task-*/`（59）、git log 11-01..11-08；sonnet — `docs/90-agent/reference/subagents.md:1-707`、`docs/90-agent/reports/2026-10-16-inflight-4-6-8.md`、`fankeel-dist/lib/profile.js`、`hooks/dispatch-gate.js`、`docs/01-guide/profile.md`、`task.js profile show`；sonnet — `docs/90-agent/judgements/2026-11-06-controller-vs-brain.md`、`2026-10-18-main-session-cost.md`、`2026-10-19-weekly-token-composition.md`、`2026-11-03-cache-read-quota.md`、`2026-11-06-hook-volume.md`、`2026-11-03-station-prices.md`、`docs/90-agent/reports/2026-11-07-quota-share-measurement.md`、`.fankeel/build/ask/` 目錄。
checklist: 1 transcripts → 每 session agent 數／同時峰值／token 分項：answered（只涵蓋本機 10 session）。2 浪費訊號 → 重讀、回傳長度：answered；真實重做／衝突事件：not answered（1,553 個關鍵字命中未分類）。3 量測工具 → 單價表、spend.js 範圍：answered；34 筆任務的 own/agents USD 由我重跑補上。4 任務紀錄＋git log → session 對應、verify 一次過率、commit 數：answered（ledger/handoff 檔不存在，改讀 verify-answer 與 sessions json）。5 subagents.md 三節＋4/6/8 報告＋profile → answered。6 先前判官 → answered。
ask human: nothing

## 白話

維持不限制，agent 數量不是花錢的地方，先不用動。
把一個任務想成餐廳出菜：主廚（主對話）每講一句都要把整本菜單重讀一遍，最貴；跑堂（reader）一次派六個去查東西，加起來只花主廚的零頭。近八天本機量到的 10 個 session 約 237 美元，主對話占四成、agent 占六成；agent 那六成裡，41 個平行讀檔的 reader 只花 3 美元多，真正貴的是少數幾個用 opus 跑六、七十回合的「寫計畫」與畫 mockup 的單人長工，加上 build→verify 來回修的那幾輪。同一回應最多也只同時派過 6 個，上限設 8 幾乎碰不到。換到的是 8 天 989 個 commit、reviewer 連續五輪抓到同一個漏洞。要改判的時機：同時派超過 8 個變成常態、或出現檔案互撞重做，再設 10–12。

## Summary

### 資料來源與涵蓋範圍（先講清楚量到什麼、沒量到什麼）

- 本機 `C:/Users/user/.claude/projects/F--ymlab-fankeel/` 在 11-01..11-08 區間內有 **10 個主 session**（另 20 個 jsonl mtime=11-01 是 10 月底的 session 在 11-01 收尾，reader 1/2 正確排除）。這 10 個 session 的 352 個 subagent transcript 全部量到，是「按 agent 類型／模型拆」唯一的來源。
- `.fankeel/sessions/*.json` 有 51 筆 11-01 起的任務 session，其中 **34 筆帶 `spend` 欄位**，spend.js 能定價；但它們的 transcript 不在本機任何 `*fankeel*` project 目錄（worktree 目錄只有 0–1 個檔），推斷跑在另一台機器（measure-sessions.js 寫死 `C:/Users/Owner`）。所以 34 筆只有 own／agents 的 USD 與 agent 總數，沒有類型拆分。
- 兩組 session **不重疊**（20dc4607、38b2fdf8、5d0f1b0f、a14cabe8、cd7716d6 等本機 session 沒有 `spend` 欄位）。合起來 ≈ $1,174，但這是我把兩組相加，不是同一支工具量出來的。
- usage-compare（本機所有專案 transcript）11-01..08 總計 $635、subagent 占 63%、opus 76%／sonnet 21%／fable 2%——與本機 10 session 的 60% 一致；它與 spend.js 的 $937 對不上，原因是 spend.js 那 34 筆的 transcript 不在本機。
- 沒量到：fan-out 每輪留在主對話的 residue；reader 回傳有沒有被用到；真實的檔案衝突／重做事件（reader 2 的 1,553 個關鍵字命中含 skill 文字裡的 "retry"/"stash"，未分類，不採用）。

### 表一：34 筆任務 session（`.fankeel/sessions` 的 spend 欄位，spend.js 定價；節錄 18 筆，合計是全部 34 筆）

| 任務 | session | subagents | verify 輪（B=退回 build） | own USD | agents USD | 合計 |
|---|---|---|---|---|---|---|
| TODO 全表盤點 | 00d40354 | 143 | B L | 16.30 | 45.24 | 61.54 |
| TODO 全表盤點 | 06b0ac9b | 129 | B L | 19.86 | 32.05 | 51.91 |
| TODO 全表盤點 11-08 | bae6cf91 | 123 | L（一次過） | 26.92 | 27.05 | 53.97 |
| skill 文字瘦身 | 96f9bdc4 | 90 | 未找到 | 25.10 | 48.75 | 73.85 |
| 硬停人不在時排隊 | f5b464d1 | 90 | B B B B B L | 26.07 | 27.47 | 53.54 |
| 判官 reader 數讀 profile | 30421c7e | 80 | B L / A / L | 24.62 | 11.28 | 35.90 |
| TODO 全表盤點+shell 標示 | f24ff948 | 82 | L | 21.53 | 15.30 | 36.83 |
| TODO 全表盤點 | f86aee7a | 66 | B B | 18.37 | 15.01 | 33.38 |
| 71 個設計 skill | a9d1cac3 | 59 | B L | 13.38 | 25.06 | 38.44 |
| 自有圖引擎 Phase 1 | b0b1a789 | 56 | L | 13.57 | 17.05 | 30.63 |
| 併回 suite --wait | 98589126 | 51 | B L / L | 18.01 | 12.06 | 30.07 |
| 人離開流程 | 57fb42de | 36 | L | **44.01** | 6.12 | 50.13 |
| station token 組成圖 | 16ccc5ea | 43 | A | 11.98 | 29.62 | 41.59 |
| mobile 手機頁 | eaa7d23f | 41 | B L | 15.41 | 29.97 | 45.38 |
| 主控注入瘦身 | 07ee6544 | 39 | L | 17.63 | 10.47 | 28.10 |
| gate 與 mermaid | a8ffa107 | 44 | L | 12.86 | 11.71 | 24.58 |
| git workflow 設計 | 9d500d91 | 28 | B B L | 8.29 | 5.39 | 13.68 |
| 注入瘦身 seen/touched | b9fb969f | 27 | L | 8.86 | 10.61 | 19.46 |
| **34 筆合計** | | ≈1,600 | | **468.12** | **469.25** | **937.38** |

組成（34 筆）：input $0.20／output $246／cacheRead $348／cacheWrite $342。平均每個 agent ≈ $0.29。注意 57fb42de：agent 最少的大任務，own 卻是全表最高——主對話自己做事並不比派出去便宜。

### 表二：本機 10 個 session（transcript 直接加總，`lib/prices.js:44-51` 單價；主對話 opus 1h cache，agent 5m cache；agent 欄給 全 sonnet～全 opus 的區間）

| session | 任務 | 主對話回合 | 主對話 Agent 派發 | 單回應最多 | sub 檔（直派/巢狀） | 主對話 token in/cc/cr/out | 主對話 USD | sub token cc/cr/out | sub USD |
|---|---|---|---|---|---|---|---|---|---|
| 20dc4607 | 前端設計：角色分畫面 | 420 | 25 | 2 | 104（25/79） | 846/955k/80.3M/229k | 28.3 | 3.67M/33.8M/647k | 19–38 |
| 38b2fdf8 | 站台帳號修正 | 446 | 28 | 4 | 80（28/52） | 914/703k/82.4M/172k | 25.5 | 3.98M/57.1M/676k | 22–45 |
| a14cabe8 | TODO 盤點 11-08 (2) | 165 | 29 | 5 | 60（29/31） | 332/381k/27.4M/102k | 10.6 | 4.39M/84.4M/1.06M | 30–60 |
| 5d0f1b0f | TODO 全表盤點 | 199 | 19 | **6** | 50（19/31） | 398/365k/36.0M/83k | 11.8 | 1.88M/17.3M/307k | 9.5–19 |
| cd7716d6 | retro-all 匯出 ZIP | 206 | 15 | 2 | 38（15/23） | 420/657k/35.4M/80k | 13.9 | 1.33M/15.8M/243k | 7–15 |
| fb7b3f4d | TODO 全表盤點 | 77 | 5 | 1 | 8（5/3） | 154/145k/10.5M/26k | 3.8 | 227k/2.5M/27k | 1–2 |
| 222acd71 | E 花費測試 | 22 | 4 | 1 | 2 | 48/36k/1.4M/4k | 0.7 | 71k/353k/4k | 0.26 |
| 1e1e18e7 | pane 顯示 skill 版本 | 5 | 1 | 1 | 1 | 10/38k/324k/2k | 0.4 | 36k/220k/4k | 0.15 |
| 3af08fc5 | 兩個 Explore | 4 | 2 | 2 | 2 | 12/21k/123k/1k | 0.2 | 23k/62k/1k | 0.07 |
| b59e0e6e* | 本判官（進行中） | 9 | 1 | 1 | 7（1/6） | 18/39k/566k/5k | 0.5 | 173k/402k/30k | 0.8 |
| **合計** | | 1,553 | 129 | | 352（127/225） | 3.3M/274M/703k | **≈96** | 15.8M/212M/3.0M | **≈141（按模型實算）** |

交叉驗證：222acd71 的 own $0.66／agents $0.26 同時出現在 spend.js 與我的 transcript 定價，兩邊一致。

### agent 花費最大的一塊（本機 10 session，sub 合計 ≈ $141）

| 切法 | 份數 | USD | 占 sub |
|---|---|---|---|
| 模型 opus-5-5 | 95 | 85 | 60% |
| 模型 sonnet-5-5 | 253 | 46 | 33% |
| 模型 fable-5-1（判官） | 4 | 10 | 7% |
| 類型 general-purpose（opus 定價） | 19 | ≈43 | ≈30% |
| 類型 brain | 61 | 20–41 | |
| 類型 implementer | 75 | 16–33 | |
| 類型 reviewer | 92 | 15–31 | |
| 類型 mockup（opus） | 4 | ≈17 | |
| 類型 judge（fable） | 4 | ≈10 | |
| 類型 reader | 41 | ≈3.4 | ≈2% |
| 類型 fixer／mutator／render-reviewer／mover／Explore | 56 | ≈3–5 | |

最貴的五個單一 agent 全是 opus：`a14cabe8/agent-a40e366780c5f0566`（general-purpose「write plan B board」，56 回合，cc+out 614k、cache read 7.55M）、`38b2fdf8/agent-a32561a1d6d1119d6`（general-purpose「write plan」，76 回合，539k／13.3M）、`a14cabe8/agent-ad8175f19575b4afc`（「write plan A gate」，72 回合，496k／10.4M）、`38b2fdf8/agent-ab70009242b2d30d2`（mockup，65 回合）、`a14cabe8/agent-aae5b6a3999a759dd`（mockup，101 回合，cache read 16.3M）。每個約 $5–8。這些是「一個人跑很久」，與同時派幾個無關。

### 同時數量（inflight 真正管的東西）

- 主對話 1,553 個回合裡只有 12 個回合派 ≥2 個；峰值 6（`5d0f1b0f-….jsonl:184-189`，同一個 message.id 裡六個 general-purpose/sonnet，抽查屬實）、5（a14cabe8）、4（38b2fdf8），其餘 ≤2。
- subagent 內部（brain 再派）：峰值 10（`a14cabe8/…/agent-a8c081fef630977d8.jsonl:68-77`）、9（20dc4607）。`dispatch-gate.js:168` 在第 N+1 個才問，所以 inflight=8 這八天只會多問兩次，擋下的都是 brain 的 reader／reviewer fan-out——最便宜的那一類。
- 檔案互撞：沒有可靠量測（關鍵字命中不可用），`guard=deny` 事件沒有找到紀錄。

### 浪費訊號（reader 2，抽查 `20dc4607/…/agent-a3331ff8bd0b83593.jsonl:164` = 17,756 字元屬實）

1. 回傳長度：352 個 agent 中位數 1,273 字元、p90 3,701、最長 17,756／12,914／11,295 字元，三個都是 fable 判官（本來就要存檔，但全數留在主對話）；兩個 reader 回傳 9,030 與 6,411 字元，超過 3,000 的指引（其中 9,030 那個是本判官派的）。
2. 重讀：`fankeel-dist/skills/fankeel-build/skill.md` 在 38b2fdf8 被 14 個 brain 各讀一次（20dc4607 9 次、5d0f1b0f 6 次）；這是 controller-vs-brain 判決裡的既定設計，61 份 brain × 約 5–6.5k tokens ≈ 400k cache write ≈ $1，可忽略。主對話讀過又被 subagent 重讀的檔只有 5 個。
3. 回修輪數：40 個有 verify 答案的任務，17 個直接進 Land／Audit，23 個至少退回 build 一次；f5b464d1 退了 5 次，對應 5 個「Reviewer defeat」commit（a92420254、864c64248、dd0c4c593、c2983cf63、7b2ba7a8a）。這是 agent 數最大的倍增器，但內容是 reviewer 真的抓到漏洞，屬於換到的產出。

### 規則與先前判決怎麼說（抽查屬實）

- `subagents.md:260-263`：「Dispatch is not cheaper and not faster. It buys residue」——文件從來沒主張 fan-out 省錢，主張的是主對話少殘留；`:348-350`：8 是預設不是上限，超過 8 是「猜」分組。
- `reports/2026-10-16-inflight-4-6-8.md:28-30`：4/6/8 同批 24 個 reader 牆鐘 167→137→118 秒、花費 $0.41→$0.39→$0.36、錯誤 0；`:73` 建議只讀的 fan-out 開到 8；`:81` residue 曲線未量——到今天仍未量。
- `judgements/2026-10-18-main-session-cost.md:79`：10/16–18 主 $772（64%）vs agents $437；本次 8 天變成 50/50～40/60，agents 占比上升，但主對話絕對值是靠 `compact.at=350000` 與 stage.agents 壓下來的，符合當時的處方。
- `profile show`：`dispatch.inflight=unlimited`（project）、`dispatch.floor=sonnet`（builtin）、`stage.agents=survey,build,verify`、`compact.at=350000`、`guard=deny`。

### 推到 pick 的理由

inflight 管三件事：API 用量、主對話殘留、共用 checkout 互撞。這八天的數據：API 用量的大頭在主對話（$96／$237）和幾個 opus 長工，不在同時數；殘留沒量，但峰值 6 的回合全館只有 12 個；互撞沒有可信的事件紀錄。設上限 8 影響兩次 brain 內部派發，設更低只會把最便宜的 reader fan-out 串行化、換回 4/6/8 報告裡那 40% 的牆鐘。因此 A。若要省錢，下一個該量的是 general-purpose opus 規劃者的回合數與 verify 退回率，不是同時數——這兩個數字出現在 would flip if 裡。

已寫入 context.md 一條事實（主對話單回應峰值 6、brain 內 10，inflight=8 只觸發兩次），在 `F:/ymlab/fankeel/.fankeel/build/task-20261108T023654/context.md`。未畫 chartroom 圖：我沒有讀 `lib/chartroom/` 的行格式，不猜格式。
