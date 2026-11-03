---
judged: 2026-11-03T17:32:07.438Z
model: fable
agent: fankeel-judge
task: "判官：cache read 是否吃訂閱額度、token 比例爭論"
session: 16ccc5ea-c560-4ce3-9283-b9d6815a8377
stage: survey
human: no
---

# Brief 1 — cache read 是否吃 Claude 訂閱額度？兩邊 token 比例為何差 15–30 倍？

## Question

# Brief 1 — cache read 是否吃 Claude 訂閱額度？兩邊 token 比例為何差 15–30 倍？

html: yes

## 問題（使用者原話）

貼了一段 Discord 爭論，要「幫我分析 然後給個結論」。

使用者 = 爭論中的「! AI 審核員」（下稱 飯桶）。另一方 = watermelon（下稱 西瓜）。旁觀者 PAkachu。

## 兩方主張（從對話整理，非原文）

- **西瓜**：
  1. cache read 在 Claude「訂閱」額度中不計費（承認自己沒有統計數據）。
  2. 正常 agent 的 token 比例應是 input（含 cache write）≈9%、output ≈1%、cache read ≈90%；飯桶的 output 10–30%、cache read 35–50% 不正常，差了 15–30 倍。
  3. 假說：飯桶 cache read 佔比低，代表錢花在 uncached input 與 cache 過期後的重新 cache write，而非長 context 本身。
  4. 推薦 autocompact 400k 是因為注意力品質，不是價格。
- **飯桶**：
  1. cache read 會吃額度；不壓縮的長 session 額度漲很快，加上「回收 context、限制主 session 大小」的優化後花費驟降（有截圖，這裡看不到）。
  2. output 比例高是因為工作流拆很多 agent（有時 200–1200 個，600 opus medium + 600 fable medium），每個要回報主 session；background agent 回 call 會增加主 session 用量。
  3. 用 API 價目表（platform.claude.com/docs/en/about-claude/pricing）推估訂閱用量；「我在意的只有價格」。
  4. 工作不只 coding，也讀大量技術文件、寫計劃書。
- **PAkachu** 引用 Claude Code 文件 prompt-caching 頁：「With caching, it reuses what it already processed, bills the re-read at the cached token rate, and fully processes only what changed」，指出文件沒明說訂閱是否計入；並指出兩人 harness / 工況沒對齊。

## 要判的點

1. **比例口徑**：飯桶說的 output 15–30%、cache read 35–50% 是「token 數佔比」還是「USD 花費佔比」？西瓜的 90/9/1 是哪一種？若口徑不同，把同一份資料兩種口徑都算出來，看差距是否就此消失。（提示：output 單價約為 cache read 的數十到上百倍，請用 `lib/spend.js` 的實際價目算，不要憑記憶。）
2. **cache read 是否吃訂閱額度**：官方有沒有明說？就現有證據（文件用語、飯桶「縮 context 後增長變慢」的觀察）能下多強的結論？要區分「確定」「強推論」「未知」。並說明：要區分「cache read 計入」和「西瓜的 cache 過期重寫假說」，資料上該看什麼（例如 cache_creation 佔比、5m/1h、閒置間隔後的 cache miss）。
3. **長 context 是否讓額度變快**：每一輪都要把整段前綴以 cache read 讀一次 → 單輪成本 ∝ context 長度、累積成本隨輪數近似平方成長。用本機資料驗證：主 session 每輪 cache_read 與 context 大小的關係、壓縮前後的單輪成本。
4. **多 agent 對比例的影響**：subagent / background agent 回報是否真會推高 output 比例？主 session 被回 call 的成本（每次喚醒都重讀整段 context）是否才是大宗？
5. 給一句總結論：誰對、誰錯、哪些是兩邊都沒抓到的。

## 要讀的路徑（本機資料是飯桶本人的）

- 對話紀錄：`C:\Users\user\.claude\projects\*\*.jsonl` 與 `<project>\<session>\subagents\agent-*.jsonl`。assistant 行的 `message.usage`（input_tokens、output_tokens、cache_read_input_tokens、cache_creation_input_tokens，及 cache_creation.ephemeral_5m/1h）與 `message.model`。同一 message id 會因串流重複多行，要去重。取最近 14 天（2026-10-21 ~ 2026-11-04），與爭論中西瓜「近 14d」對齊。
- 定價：`F:/ymlab/fankeel/lib/spend.js`（以它為準；最近一個 commit 修過 Sonnet 5.5 cache read）。
- 現成工具（在 F:/ymlab/fankeel 跑）：`node scripts/usage-compare.js --before <a..b> --after <c..d>`、`node scripts/spend.js`（輸出很長，用 grep/awk 濾）、`lib/compare.js`。
- 過去判斷：`docs/90-agent/judgements/` 裡主 session 花費、週 token 成分（brief 16 weekly-token-composition、1-main-session-cost）若已歸檔，可引用。
- 工具不夠拆時，reader 可寫一次性唯讀 node 腳本放 `.fankeel/build/ask/` 底下跑，不改專案檔。

## 什麼算答案

- 一張表：同一份 14 天資料，按 token 數與按 USD 各算一次四類（uncached input、cache write、cache read、output）佔比，主 session 與 subagent 分開再合計。
- 每個判點標「確定／強推論／未知」，附依據。
- 一句可以直接貼回 Discord 的結論（繁體中文、口語、不帶情緒）。

## 回傳形狀

judge 的固定欄位，`ask human:` 最後（沒有就 `nothing`），`## 白話` ≤600 字，`## Summary` 放上述表格、各判點與可貼回 Discord 的結論；可附 ```chartroom 圖（token 佔比 vs USD 佔比並排）。

## Answer

pick: 兩邊口徑不同——西瓜的 90/9/1 是 token 數、飯桶的 output 15–30%／cache read 35–50% 是照 API 價目換成 USD；同一份 14 天資料兩種口徑都算出來後「差 15–30 倍」消失（token 94.9/4.5/0.6 vs USD 34.4/45.1/20.5）。cache read 計入訂閱額度＝強推論非確定；長 context 讓單輪成本 ∝ context 長度＝確定；西瓜「錢花在 uncached input／過期重寫」假說不成立；兩邊都漏了最大項 cache write（45%）。
why: 14 天 6.2B tokens：token 佔比 cache read 94.9% / cache write 4.5% / output 0.6% / uncached 0.00%，比西瓜的 90/9/1 更偏 cache read；USD 佔比 34.4 / 45.1 / 20.5 / 0.03，正落在飯桶說的區間（Opus 5.5 output $20/M 是 cache read $0.2/M 的 100 倍，lib/prices.js:44）。
官方四頁都沒說 Claude Code 訂閱是否計 cache read；support 文件唯一相關句是「cached portions count less against your limits than new content」（算得少、不是不算）；prompt-caching 頁說訂閱內用 1h TTL、超額轉計費才降 5m——訂閱計法不等於 API 價目，但沒有任何一句支持「不計」。
主 session r(cache_read, prompt)=0.99、cache_read/prompt 98.2%，>200k 的回合占 35% 卻吃 52% 的 cache read；auto-compact 後單輪 prompt 中位降 72%（實例 317,469→17,772）。
uncached input 14 天共 $0.91（0.03%）；閒置 >5 分後整段重寫 323 回合（0.46%）≈ 總 USD 6%；主 session 100% 1h 寫、子 agent 100% 5m 寫。
子 agent 5,235 個檔，output tokens 是主的 3.1 倍，output USD 占子 25.9% vs 主 14.1%；主 session 被回報喚醒的回合上界占主 USD 29.8%；子 agent 5m cache write $863 是全部 14 天單一最大項。
would flip if: 官方任何頁明說 Claude Code 訂閱不計 cache read（→西瓜點 1 成立，但比例與長 context 結論不變）；或飯桶引的 15–30%／35–50% 其實是別的工具的 token 數欄位而非 USD（→差距為真，需另查該工具）。
unread: nothing（brief 所列路徑皆由 reader 讀；我抽查了每個 reader 引的一行）
delegated: a727c0b2（opus）lib/spend.js、lib/prices.js、lib/usage.js、C:/Users/user/.claude/projects/**/*.jsonl 含 subagents —— 四類 token/USD 表；a9ffe233（opus）主 session jsonl、lib/prices.js —— 每輪成本 vs context；ab382eb2（sonnet）全部 jsonl、lib/spend.js、lib/prices.js —— cache write／過期重寫；a75b1811（sonnet）lib/spend.js、lib/prices.js —— 被 guard 擋下，無資料；ae834af9（sonnet，重派）全部 jsonl、lib/prices.js、lib/usage.js —— 多 agent 與喚醒成本；ad19668d（sonnet）scripts/usage-compare.js、lib/compare.js、scripts/spend.js、docs/90-agent/judgements/2026-10-18-main-session-cost.md、2026-10-19-weekly-token-composition.md、lib/chartroom/README.md、tests/station-quota-chart.test.js；adc6d72c（sonnet）code.claude.com costs.md／prompt-caching.md、platform pricing、support.claude.com 11145838／9797557、docs/ grep
checklist: 1 lib/spend.js 單價與算法 — answered（spend.js:28-38 呼叫 prices.js:44-53）；2 jsonl 14 天四類 token/USD 佔比 主/子/合計 — answered；3 主 session 每輪 cache_read vs context、平方成長、壓縮前後 — answered；4 cache_creation 佔比、5m/1h、閒置後重寫 — answered；5 子 agent 數、子/主 output 佔比、喚醒回合成本 — answered（喚醒數為上界）；6 現成工具輸出、過去判斷、chartroom 格式 — answered；7 官方文件是否明說 cache read 計入訂閱 — answered（沒有明說）
ask human: nothing

## 白話

兩個人其實沒有吵同一件事：西瓜算的是「字數」，你算的是「錢」。同一份 14 天紀錄，按字數算 cache read 占 95%、output 不到 1%，跟西瓜說的正常值一樣；換成錢，output 變 20%、cache read 34%，因為 output 每個字的單價是 cache read 的 100 倍——像一袋米和一克黃金，論重量米占九成九，論價錢黃金占大半。15–30 倍的「差距」就是這個單價差，不是你的用法不正常。
cache read 吃不吃訂閱額度，官方沒有白紙黑字講 Claude Code；唯一提到的官方說法是快取內容「算得比較少」，不是「不算」。你縮 context 後額度漲得慢，也只能用「有算」解釋，所以西瓜說「不計費」沒有依據；但他猜錢花在沒快取的輸入和過期重寫，這兩項在你的資料裡只占 0.03% 和約 6%，也不成立。長 context 確實讓每一輪都把整段重讀一次，壓縮後單輪成本少七成。
兩邊都沒看到的是：最花錢的其實是 cache write（45%），特別是你幾千個子 agent 各自開場寫的 5 分鐘快取。

```chartroom
{"chartroom":1,"title":"同一份 14 天資料：token 佔比 → USD 佔比","root":"main"}
{"view":"main","title":"左：token 數佔比；右：以 API 價目換成 USD 的佔比（2026-10-21~11-04，主+子 agent 合計）","dir":"LR"}
{"node":"t_cr","in":"main","label":"cache read 94.9% (tokens)"}
{"node":"t_cw","in":"main","label":"cache write 4.5% (tokens)"}
{"node":"t_out","in":"main","label":"output 0.6% (tokens)"}
{"node":"t_in","in":"main","label":"uncached input 0.00% (tokens)"}
{"node":"u_cr","in":"main","label":"cache read 34.4% (USD)"}
{"node":"u_cw","in":"main","label":"cache write 45.1% (USD)"}
{"node":"u_out","in":"main","label":"output 20.5% (USD)"}
{"node":"u_in","in":"main","label":"uncached input 0.03% (USD)"}
{"edge":"e1","in":"main","from":"t_cr","to":"u_cr","label":"$0.2/M (1x)","arrow":"end"}
{"edge":"e2","in":"main","from":"t_cw","to":"u_cw","label":"$5-8/M (25-40x)","arrow":"end"}
{"edge":"e3","in":"main","from":"t_out","to":"u_out","label":"$20/M (100x)","arrow":"end"}
{"edge":"e4","in":"main","from":"t_in","to":"u_in","label":"$4/M (20x)","arrow":"end"}
```

## Summary

### 資料範圍與方法

- 來源：`C:/Users/user/.claude/projects/<project>/<session>.jsonl`（主 session）與 `<session>/subagents/agent-*.jsonl`（子 agent），`type === 'assistant'` 的 `message.usage`，同一 `message.id` 去重取各欄位最大值（串流重複實例：`C:/Users/user/.claude/projects/F--ymlab-fankeel/c7a97a6b-fff4-4749-abd8-8f6aaad68f92.jsonl:1672` 與 `:1673` 是同一則 usage）。時間窗 2026-10-21~2026-11-04（UTC 日期字串，11-04 為當日不完整）。
- 定價：`F:/ymlab/fankeel/lib/spend.js:28-38` `priceModel` → `F:/ymlab/fankeel/lib/prices.js:44-53`。Opus 5.5 input 4 / output 20 / cache read 0.2 / write 5m 5 / write 1h 8（$/M）；Sonnet 5.5 2 / 10 / 0.1 / 2.5 / 4；Fable 5.1 10 / 50 / 0.25 / 12.5 / 20。5m/1h 拆分依 `message.usage.cache_creation.ephemeral_5m/1h_input_tokens`（`lib/usage.js:33-38`）。70,202–70,416 則訊息全部有價，無 unknown model。
- 四個 reader 各自獨立寫 `node -e` 腳本（guard 擋下 heredoc 與寫檔，所以沒有留下腳本檔），結果互相吻合：主 cache_read 3.191B（reader 1）／3.193B（reader 3、4）；子 cache write 213.5M／213.9M；總 USD $3,060（reader 1，含 Temp bench 目錄約 $50）／$3,010（reader 5，排除 Temp）／$2,379（reader 4，未含 output $627 → 3,006）。

### 判點 1：口徑 —— 確定

同一份資料、四類、兩種口徑（reader 1，全部專案，API 定價）：

| 類別 | 主 token% | 主 USD% | 子 token% | 子 USD% | 合計 token% | 合計 USD% |
|---|---|---|---|---|---|---|
| uncached input | 0.00 | 0.01 | 0.01 | 0.04 | 0.00 | 0.03 |
| cache write | 1.99 | 38.62 | 7.27 | 50.19 | 4.49 | 45.12 |
| cache read | 97.73 | 47.58 | 91.77 | 24.07 | 94.91 | 34.37 |
| output | 0.28 | 13.79 | 0.95 | 25.69 | 0.60 | 20.47 |
| 總量 | 3.265B tok | $1,341 | 2.936B tok | $1,719 | 6.201B tok | $3,060 |

- 西瓜的「input（含 cache write）9% / output 1% / cache read 90%」只能是 token 數口徑；飯桶的資料用 token 數算是 4.5 / 0.6 / 94.9 —— 比「正常值」更偏向 cache read，完全不異常。
- 飯桶的「output 10–30%、cache read 35–50%」是 USD 口徑：合計 20.5 / 34.4，主 session 單看 13.8 / 47.6，子 agent 單看 25.7 / 24.1。全時段 `scripts/spend.js` 的分桶表也落在同區間（800+ 請求桶：output 15.5% / cacheRead 55.4% / cacheWrite 29.1%）。
- 「差 15–30 倍」就是單價比：output 0.60% → 20.5% 是 34 倍（Opus 5.5 output 是 cache read 的 100 倍價）；cache write 4.5% → 45.1% 是 10 倍（1h 寫 $8 是 cache read 的 40 倍）。口徑一致後沒有差距可解釋。
- 與過去判斷一致：`docs/90-agent/judgements/2026-10-18-main-session-cost.md:80` 主 session cacheRead 53.4% / cacheWrite 33.6% / output 13.0%；`2026-10-19-weekly-token-composition.md:57` 全週 cache read 41.1% / write 1h 29.1% / write 5m 15.6% / output 14.3%。（reader 6 以為兩份判斷互相矛盾，實際上 28.2% 是「主 session 的 cache read 占全週總額」，41.1% 是「全部 cache read 占全週總額」，口徑不同並不矛盾。）

### 判點 2：cache read 是否吃訂閱額度 —— 官方未明說（確定）；「計入但折價」是強推論

官方（reader 7 取回，我用 curl 抽查原句）：
- `code.claude.com/docs/en/prompt-caching.md:9`：「With caching, it reuses what it already processed, bills the re-read at the cached token rate, and fully processes only what changed.」—— 是計費敘述，沒提訂閱額度（PAkachu 說得對）。
- `prompt-caching.md:274-281`：「Claude Code requests the one-hour TTL only on a Claude subscription within your plan's included usage… Once you go over your plan's usage limit and Claude Code draws on usage credits, you are billed for that usage, so Claude Code drops the main conversation to the five-minute TTL, which charges a lower rate for cache writes.」—— 訂閱內的計法與 API 計費不同（訂閱內敢用較貴的 1h 寫），所以「用 API 價目推估訂閱用量」只是近似，不是等式。
- `costs.md:9`「Claude Code charges by API token consumption」；`costs.md:21` 訂閱者的 session 成本數字「isn't relevant for billing purposes」；`costs.md:60`「/usage also shows a breakdown of what counts against your plan limits」—— 沒說哪些類別以多少權重計。
- `support.claude.com/en/articles/9797557`：「Current conversation length」是影響額度的因素之一；「Content in projects is cached and counts less against your limits when reused」、「cached portions count less against your limits than new content」—— 是 claude.ai 的敘述而非 Claude Code，但這是官方唯一直接談「快取 vs 額度」的句子，意思是「算得少」，不是「不算」。
- 本地 `docs/` 沒有任何頁主張 cache read 計不計額度（`docs/01-guide/profile.md:98` 只是用 API 價換算額度百分比）。

結論強度：
- 確定：沒有官方文件明說 Claude Code 訂閱是否計 cache read；西瓜「不計費」沒有任何依據，他自己也承認沒數據。
- 強推論（計入、折價）：(a) 官方唯一相關句是「counts less」；(b) 「Current conversation length」被列為額度因素，而 conversation length 在 Claude Code 裡幾乎全是 cache read（主 session cache_read/prompt = 98.2%）；(c) 飯桶觀察「縮 context 後增長變慢」——壓縮只省 cache read（單輪 -72%），不省每輪新內容的 cache write，若 cache read 權重為 0 這個觀察無法成立（截圖我看不到，此點以飯桶的描述為前提）。
- 未知：訂閱內 cache read 與 1h/5m cache write 的實際權重是不是 API 價目的 0.05×／1.25–2×。

資料上區分「cache read 計入」與「西瓜的過期重寫假說」（reader 4）：
- cache_creation /(creation+read)：主 1.8%、子 7.3%、合計 4.4%。
- TTL：70,202 則全部帶 `cache_creation` 物件；主 session 寫入 100% 1h（57.5M），子 agent 100% 5m（213.9M）——與 prompt-caching.md 的表一致，也表示飯桶是在「訂閱內」運作。
- 閒置間隔後整段重寫（cache_creation > 0.8 × 前一輪 prompt）：>5 分 323 回合（全部回合的 0.46%）、30.8M tokens（占全部 cache write 11.3%）、$142（總 USD 6.0%）；>60 分 56 回合 $62。實例 `c7a97a6b…jsonl:1650→1672`：間隔 311 分，前一輪 cache_read 302,124，下一輪 cache_creation 307,504（全 1h）、cache_read 0。
- uncached input 14 天合計 190,670 tokens、$0.91（0.03%）：每個請求 `input_tokens` 幾乎都是 2。
- 無閒置的回合每輪新寫中位 1,325、平均 2,742 tokens —— cache write 的大宗是每輪正常新增與子 agent 開場前綴，不是過期。
→ 西瓜假說 3 不成立。

### 判點 3：長 context 是否讓額度變快 —— 確定（在 API 價目口徑下）

reader 3（主 session，排除 Temp bench，155 個 session、18,907 回合）：
- Pearson r(cache_read, prompt) = 0.990；cache_read/prompt = 98.23%。單輪成本就是 context 長度 × cache read 單價。
- 主 session 單輪 prompt：p10 86k、p50 162k、p90 277k、max 320k。
- 分桶：<50k 占回合 0.7% / cache read 0.1%；50–100k 17.8% / 8.2%；100–150k 26.1% / 18.8%；150–200k 20.4% / 20.7%；>200k 35.1% / 52.1%。
- 回合最多的 5 個 session（n 433–908）：Σprompt /(n × 前 10 輪均值) ≈ 2.2–2.5，前 10 輪均 70–90k、後 10 輪 180–290k。單一壓縮週期內累積成本 ∝ n²（鋸齒），但 auto-compact 在 ~317k 觸發（112 次，全部 `trigger: auto`，`084e9936…jsonl:1480` preTokens 317,469 → postTokens 17,772），整個 session 看是近似線性、均值約早期的 2.3 倍。
- 壓縮前後：前 5 輪均 ~310k、後 5 輪 60–100k，after/before 均值 0.280、中位 0.264 —— 單輪成本降 72%。
- 這條只證明「以 API 價目計，單輪成本 ∝ context」；是否轉成訂閱額度，回到判點 2 的強推論。
- 西瓜點 4（autocompact 400k 是為注意力品質）：資料無法判注意力品質；但實際壓縮點是 ~317k，不是 400k。

### 判點 4：多 agent 對比例的影響 —— output 比例部分確定；喚醒成本可觀但非大宗（強推論）

reader 5（排除 Temp）：
- 子 agent 檔 5,235 個（日中位 214、最多 1,936/日）；模型 sonnet-5-5 3,234、opus-5-5 1,336、fable-5-1 648、haiku 17。主 session 155 個。
- output 佔比：主 0.277%（token）/ 14.10%（USD）；子 0.962%（token）/ 25.93%（USD）。子 output tokens 28.3M = 主 9.0M 的 3.14 倍。每個子 agent 檔 output 中位 1,812、最大 prompt 中位 31k、回合中位 5。
- 子 agent 總 USD $1,730（57.5%）> 主 $1,280（42.5%）；`usage-compare` 同期也給 subagent share 57–61%。
- 主 session 被回報喚醒的回合：上界 4,566 回合（24%），占主 prompt 25.5%、主 output 19.6%、主 USD 29.75%（$381）。這是上界——tool_result 比對會把「Async agent launched」的啟動回覆也算進去（實例 `C--ils-blind-fwg/16d57c43…jsonl:134`），文字正則也偏寬。
- 所以：飯桶說「拆很多 agent 推高 output 比例」成立（子 agent 的 output USD 份額是主的 1.8 倍）；「背景 agent 回 call 增加主 session 用量」成立但 ≤30% 主 session、≤13% 總額，不是大宗。
- 兩邊都沒抓到的大宗：子 agent 5m cache write $863（28% 總額、全部 14 天單一最大項）—— 每個子 agent 開場都要把自己的 system prompt + brief（中位 31k）用 $5/M（Opus）寫一次；主 session 1h cache write $518 是第二大。

### 判點 5：誰對誰錯

- 西瓜對：比例「正常」——按 token 數飯桶的確是 90/9/1 那型；訂閱計法不等於 API 價目（文件支持）。
- 西瓜錯：「cache read 不計費」無依據，唯一官方句是「算得少」；「錢在 uncached input 與過期重寫」——分別是 0.03% 與 ~6%。
- 飯桶對：口徑是 USD、比例合理；單輪成本 ∝ context（r=0.99）、壓縮後單輪 -72%；多 agent 推高 output 份額。
- 飯桶沒說清：沒標明是 USD 口徑，才有「差 15–30 倍」的誤會；「cache read 吃額度」是強推論不是文件事實；用 API 價目推訂閱額度是近似，訂閱內 1h/5m 計法不同。
- 兩邊都漏：最大一筆是 cache write 45%，大宗是幾千個子 agent 各自的 5m 開場寫入，其次主 session 1h 寫入；壓縮門檻（實際 ~317k）只動 cache read 那一塊。

### 可直接貼回 Discord 的結論

「我們講的不是同一個單位：你的 90/9/1 是 token 數，我的 15–30%／35–50% 是換成錢。我 14 天 62 億 token，按 token 數算 cache read 95%、output 0.6%，跟你說的正常值一樣；換成錢是 cache read 34%、cache write 45%、output 20%，因為 output 單價是 cache read 的 100 倍。cache read 算不算訂閱額度官方沒明說，但官方唯一提到的是快取內容『算得比較少』，不是不算；我這邊 uncached input 只有 $0.91、過期重寫約 6%，錢沒有花在那裡。倒是兩邊都沒提：最大一筆是 cache write，主要是幾千個子 agent 各自的 5 分鐘快取開場寫入。」

### 抽查結果

- `lib/prices.js:44-53`、`lib/spend.js:28-38`：與 reader 1/3/4/5 引述一致。
- `084e9936…jsonl:1480`：`compact_boundary`、`trigger: auto`、preTokens 317,469、postTokens 17,772 —— 與 reader 3 一致。
- `c7a97a6b…jsonl:1672`：`cache_creation_input_tokens: 307504`、`ephemeral_1h: 307504` —— 與 reader 4 一致（第一次 grep 被時間戳淹沒，第二次精準比對確認）。
- `C--ils-blind-fwg/16d57c43…jsonl:134`：「Async agent launched successfully」tool_result —— 與 reader 5 一致，也證實其喚醒計數含啟動回覆、為上界。
- `2026-10-18-main-session-cost.md:77-80`、`2026-10-19-weekly-token-composition.md:56-57`、`lib/chartroom/README.md:14-26`：與 reader 6 引述一致。
- curl 原句：`prompt-caching.md:274-281`、`costs.md:9,21,33,60`、support 9797557「counts less against your limits」—— 與 reader 7 一致。

### 沒做到的

- 沒有 reader 能寫檔（guard 擋下 heredoc），所以沒有可重跑的腳本留在 `.fankeel/build/ask/`；數字以四個獨立 `node -e` 腳本互相吻合為憑。
- 沒有跑 `context.js add`：dispatch 未給 `--session <id>`。值得帶到後續階段的事實：14 天四類 USD 佔比 45.1/34.4/20.5/0.03、主 100% 1h／子 100% 5m、子 agent 5m cache write $863 為單一最大項。
- 飯桶的「額度增長變慢」截圖我看不到；判點 2 的 (c) 以其描述為前提。
- chartroom 沒有長條圖類型（只有 view/node/edge/stroke），上面的板子以流程圖畫「token 佔比 → USD 佔比」，邊上標單價倍數。
