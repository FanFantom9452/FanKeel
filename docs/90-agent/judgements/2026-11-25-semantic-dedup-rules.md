---
judged: 2026-11-25T05:16:46.349Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: b3e3bf2b-36df-45e6-b457-cab4da297acd
stage: ask
human: no
sources: agentcrew.cc/blog/posts/zh/harness-slim-down-36/@2026-11-25, agentcrew.cc/blog/posts/zh/harness-ablation-one-week@2026-11-25
---

# 語意向量去重／找矛盾，對 fankeel 的工作流有沒有幫助？

## Question

sources: https://www.agentcrew.cc/blog/posts/zh/harness-slim-down-36/@2026-11-25, https://www.agentcrew.cc/blog/posts/zh/harness-ablation-one-week@2026-11-25

# 語意向量去重／找矛盾，對 fankeel 的工作流有沒有幫助？

## Question

使用者貼了一篇 Threads 貼文和它指向的 AgentCrew 文章，主張：把規則、文檔切塊打語意向量，寫腳本比相似度，相似度過高的交給 AI 具體比對 —— 多半是重複（浪費 token）或矛盾（讓模型無所適從）；每週清理一次維持 SSOT。使用者問：這對我們的工作流有沒有幫助？若有，該放在哪、做到多大、先做什麼？

## Options

- A. 不做：fankeel 現有工具（docs-audit 的 overlaps、input-check、fankeel-slimmer、audit 站）已涵蓋，向量比對邊際價值低。
- B. 小做：在既有的 audit／slimmer 流程裡加一個「近似段落」偵測（不一定是向量 — 也可以是 n-gram／shingle／BM25 這類無依賴的字面近似），只產候選對，交給 reader/reviewer 判重複或矛盾。
- C. 真做向量：加本機 embedding（如 ollama 的 embedding 模型；profile 已有 `security.local` 的 ollama 先例）或雲端 embedding，對 CLAUDE.md、MEMORY 與 memory 檔、skills/*/SKILL.md、agents/*.md、hooks 注入文字、docs reference 頁切塊比對，出候選對再交模型判讀。
- D. 其他（判官提出）。

## Background

文章內容（由 web-fetch 讀過，原貼文連結的 harness-slim-down-36 是封存導引頁，正文在 harness-ablation-one-week）：
- 作者 Dustin（AgentCrew），單人單環境實測。主張「規則越多模型越不聽話」，改做減法：砍敘事脈絡、四問篩選（拿掉會錯嗎／是否只特定任務用→按需讀／是否只屬某流程→收進 Skill／是否絕不允許違規→改 Hook）、消融實驗（備份後刪，跑一週對帳）、派多個 subagent 掃 user/project 的 CLAUDE.md、rules、hooks、memory、skills 找重複與衝突。最後一步是「語意向量比對去重」，模型 gemini-embedding（未給版本）。
- 沒給：相似度門檻、切塊策略、重複與矛盾如何區分、誤判率。
- 數字：固定規則總行數 -36%（標題說「常態上下文省 36%」，其實是行數）；每場開頭少約 1.8 萬字元；外包成功率 75%→94%（無樣本數）；出錯率「沒有上升」無數字。
- 貼文額外說：Google embedding 每百萬字約 6 台幣，本機模型筆電跑得動。

fankeel 現況（主控已查）：
- `seen.js find` 兩個網址都 not seen。`why.js 向量 embedding 重複 矛盾 SSOT audit` 沒有命中。
- `F:/ymlab/fankeel-dist/scripts/docs-audit.js`:643-714 有 `overlaps`：兩頁「描述同一段程式」是靠它們共同引用的檔案數排序（shared files），不是看文字語意。
- `F:/ymlab/fankeel-dist/scripts/input-check.js`：量每輪載入的 CLAUDE.md / MEMORY.md 大小與可刪處，只報不改。`fankeel:fankeel-slimmer` agent 用它提刪減 diff。
- `F:/ymlab/fankeel-dist/lib/docsearch.js`：站台文件頁的全文搜尋（字面）。
- profile 有 `security.local`：verify 的 security lens 先交本地 ollama 模型篩候選 —— 「本地小模型先篩、大模型再判」的先例。
- 過去判決與 embedding 相關：docs/90-agent/judgements/2026-10-18-tencentdb-agent-memory.md（其預設 `embedding: none` 只用 BM25）、2026-10-22-graphify-knowledge-graph.md（查詢不用 embedding）。另有 2026-11-04-slim-core-concepts.md、2026-11-05-slim-quality-away-stops-review.md 兩份「瘦身」判決，必讀，看已決定什麼。
- 使用者記憶：fankeel 長期方向是長成完整套件（「別交給外部工具」時要提出）；Inflight 不設上限。

## Paths to read

- F:/ymlab/fankeel-dist/scripts/docs-audit.js（overlaps 段、輸出段 960-990）
- F:/ymlab/fankeel-dist/scripts/input-check.js
- F:/ymlab/fankeel-dist/agents/fankeel-slimmer.md
- F:/ymlab/fankeel-dist/skills/fankeel-audit/SKILL.md
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-04-slim-core-concepts.md
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md
- 實際語料規模：F:/ymlab/fankeel-dist/skills/*/SKILL.md、F:/ymlab/fankeel-dist/agents/*.md、F:/ymlab/fankeel-dist/hooks/（注入文字）、F:/ymlab/fankeel/CLAUDE.md、C:/Users/user/.claude/CLAUDE.md（若有）、C:/Users/user/.claude/projects/F--ymlab-fankeel/memory/ —— 量總字數／段數，判斷這個語料大小下字面工具是否已足夠、向量是否真的抓得到字面工具抓不到的東西。
- 若能，抽樣實測：挑兩三組「意思相同但用字不同」的規則（例如 memory 與 skill 裡講同一件事的段落），看字面近似能不能抓到。

## What counts as an answer

一個 pick（A/B/C/D），說清楚：
1. 這篇文章裡哪些做法 fankeel 已經有（指到檔案:行），哪些沒有。
2. 向量相似度相對字面近似，在 fankeel 這個語料規模（幾百個段落級）上實際多抓到什麼 —— 有實例更好。
3. 若做，放在哪個既有工具／站（audit？slimmer？input-check？新 script？），候選對交給誰判「重複 vs 矛盾 vs 只是相關」，以及依賴怎麼處理（零依賴優先 vs ollama 選配）。
4. 文章哪些說法證據不足，不該照搬（例如 36% 是行數、門檻未給）。

這是開放題：請先把名詞換成動詞（「語意向量」→「找出說同一件事的兩處」「找出說相反的兩處」），再從別的領域借一兩個做法當候選（例如法規編纂的 conflict-of-laws 檢查、軟體的 clone detection、資料庫的 normalisation、圖書館的權威檔），說明借的是哪個做法，最後仍收斂成一個 `pick:`。

## Answer shape

照判官的七欄格式，`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文），然後 `## Summary`。

## Answer

pick: B — 小做、不做向量：把 memory-check.js 現成的字面相似度做成段落級，去比 skills／agents／hook 注入文字，候選對在 audit 站一對一個 reader 對著程式判；外加判官提的一步（D）：slimmer 逐條拿記憶去對 plugin 文字——這一側字面抓不到，但只有 20 條，用不到向量
why:
  1. 文章的主要收益（縮每輪必載規則）在這裡沒空間：每輪必載只有 MEMORY.md 3,129 bytes（約 777 tokens），input-check 列不出可刪處，專案層與使用者層都沒有 CLAUDE.md；重複的代價是「各說各話」，不是 token。
  2. 字面實測（74 檔、1,212 段、703,988 對）：分數 ≥0.6 的 24 對沒有誤報；前 40 名是 7 近逐字、13 改寫、1 矛盾、12 刻意重述、7 樣板——字面在同一作者寫的 skills↔agents↔hooks 夠用，但要有「已判過」名單。
  3. 字面抓不到的是記憶↔plugin：兩邊沒有一對超過 0.3，手抽 13 對有 4 對只能靠意思；但記憶索引上限 20 條，一個 reader 逐條對照約兩分鐘做完，不需要先用向量篩。
  4. 向量在這台無法驗證（ollama 未安裝、profile 未設 security.local、plugin 沒有任何依賴），而且相似度不論字面或向量都分不出重複與矛盾，最後一樣要 reader 對著程式讀。
  5. 抽查更正：reader 把 build SKILL.md:290「eight by default」標成與記憶矛盾，但 lib/profile.js:37 的內建預設確實是 8，那是專案設定蓋過預設，不是文字錯；另兩處行號差一行（docs-audit.js 那句註解在 :640、land SKILL.md 那句在 :222）。
would flip if:
  裝好 ollama 與 embedding 模型後對同一批 1,212 段重跑，向量前 40 名有 5 對以上真重複或矛盾落在字面前 200 名之外 → 加 C 當選配（照 security.local：沒設就照原流程）。
  要靠意思比對的那一側從 20 條記憶長到數百條（跨專案共用記憶、中英混寫文件互比）→ C；使用者只要一次性清掃、不要常設檢查 → A 加一次手動清理。
unread: 兩篇文章網址（主控已讀，照 brief 的 Background，未重抓）；F:/ymlab/fankeel/CLAUDE.md 與 C:/Users/user/.claude/CLAUDE.md（都不存在）；hook 注入文字的靜態總量（只有 input-check 的每輪數字）；docs-audit.js 1–599、761–939；tencentdb 判決 98–185 與 graphify 判決 70–81 以外的行（reader 只引 grep 命中的行）；字面實測第 41–110 名；向量實測（沒跑）。
delegated:
  tools（sonnet）：F:/ymlab/fankeel-dist/scripts/docs-audit.js（600–760、940–1000）、lib/docsearch.js、scripts/input-check.js、agents/fankeel-slimmer.md
  practices（sonnet）：F:/ymlab/fankeel-dist/agents/fankeel-slimmer.md、fankeel-init-scout.md、fankeel-retro.md；skills/fankeel、fankeel-init、fankeel-audit、fankeel-land、fankeel-weekly 的 SKILL.md；scripts/input-check.js、memory-check.js、bench.js；F:/ymlab/fankeel/docs/90-agent/reports/evidence/2026-10-16-inflight-4-6-8（檔名與一份 summary.md）
  judgements（sonnet）：F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-04-slim-core-concepts.md、2026-11-05-slim-quality-away-stops-review.md、2026-10-18-tencentdb-agent-memory.md、2026-10-22-graphify-knowledge-graph.md；同資料夾與 docs/90-agent/todo 的 grep
  ollama-simcode（sonnet）：F:/ymlab/fankeel-dist/lib/profile.js、scripts/security-local.js、skills/fankeel-verify/SKILL.md、scripts/memory-check.js、scripts/todo-check.js、agents/fankeel-todo-writer.md、package.json；F:/ymlab/fankeel/.fankeel/profile.json、docs/90-agent/reference/documents.md
  corpus-scale（sonnet）：F:/ymlab/fankeel-dist/skills/*/SKILL.md（17）、agents/*.md（18）、C:/Users/user/.claude/projects/F--ymlab-fankeel/memory/*.md（21）、hooks/inject.js、brief.js、carry.js、resume.js、budget.js、gate-write.js；實跑 input-check.js
  literal-experiment（opus）：同上語料加 hooks/*.js 的長字串
  paraphrase-sampling（opus）：記憶目錄全部；F:/ymlab/fankeel-dist/skills/fankeel-explain、fankeel-design（SKILL.md、direction.md）、fankeel-build、fankeel-land、fankeel、fankeel-audit；agents/fankeel-judge.md；lib/render.js；F:/ymlab/fankeel/docs/90-agent/reference/subagents.md
checklist:
  1. docs-audit overlaps 與 docsearch 用什麼訊號 — answered（共用程式檔，不比文字；docsearch 只有子字串）
  2. input-check 與 slimmer 的範圍、有無重複／矛盾檢查 — answered（只有同檔內條列行重複；不跨檔、不含 skills／agents／hooks）
  3. audit skill 誰判 overlap、看不看規則文字 — answered（一對一個 reader；不看規則文字；14 天一次）
  4. 兩份瘦身判決決定了什麼 — answered（談的是搬文字與誰承載規則，沒有規定怎麼找重複，也沒有綁住後續工具）
  5. 兩份 embedding 相關判決的立場與翻案條件 — answered（都沒有定立場，只記載對象預設不用向量）
  6. 文章各做法 fankeel 有沒有 — answered（見 Summary 的對照表）
  7. security.local 先例、現成相似度程式、依賴、本機 ollama — answered（ollama 未安裝；memory-check.js 已有 Jaccard）
  8. 語料規模 — answered（hook 靜態字串總量除外）
  9. 字面近似實測 — answered；其中向量對照那一步 not answered（沒有本機 embedding 模型）
  10. 「意思相同用字不同」手抽 — answered（13 對；兩個「矛盾」標籤經抽查改判為專案設定蓋過預設）
  cold read: 不適用（沒有提問）
ask human: nothing

## 白話

建議小做、不裝向量：先用「比對用字」抓出 plugin 裡互相抄的段落，再讓負責瘦身的 agent 逐條拿你的記憶去對 plugin 寫的規則。
好比整理一櫃講義：同一個人寫的講義互抄，比字面就找得到；你口頭交代的 20 條叮嚀用字完全不同，只能一條條拿去對，20 條很快，不必為此買一台分類機。
實測 plugin 的 1,212 段規則互比，分數最高的 24 對沒有一對誤報；前 40 名約一半值得處理（同一張分級表在兩個 skill 各放一份、同一段說明在 8 個 agent 各寫一遍），另一半是故意重述，所以要有「判過了」名單，否則每次重報。
記憶和 plugin 文字用字面一對都比不出來，但逐條對照兩分鐘就找到幾條 plugin 看來已寫進去的記憶；索引已滿 20 條，這些可以考慮退掉。
文章說的「省 36%」是行數不是 token（模型讀字的計量）；我們每輪必載只有約 777 tokens，沒什麼可砍，好處是規則不再各說各話。
向量到底多抓到什麼沒驗到：這台沒裝 ollama（本機跑模型的程式），裝了重跑同一個實驗就能定。

## Summary

### 0. 先把名詞換成動詞

「語意向量去重」拆開是四個動作：

- 找出說同一件事的兩處。
- 找出說相反的兩處。
- 決定哪一處算數，另一處改成指過去。
- 已經判過、故意重複的那幾對，下次不要再報。

文章的向量只做第一步的「縮小範圍」；第二步它自己也交給 AI 讀；第三、四步沒提。

### 1. 從別的領域借的做法

- **軟體的 clone detection**（CPD、jscpd 這類工具）：把文字切成 token 比對，分成逐字、改名、改幾行、語意相同四型；實務工具只做到前三型，並保留一份「已知重複」基準檔，避免每次重報。借兩樣：token 比對、基準檔。這就是 pick 的第一條腿。
- **圖書館的權威檔**：每個主題只有一個標準標目，其他寫法寫成「見某某」。編目員拿新標目去查權威檔，是「一條對全館」，不是「全館兩兩互比」。借這個：把每條記憶當標目，逐條問「plugin 哪裡也說這件事、說法一不一致」。20 個標目取代 70 萬對。這是 pick 的第二條腿。
- **法規編纂的衝突檢查**：衝突不靠合併解決，而是明寫哪一條優先。對應到這裡：矛盾交給使用者定，fankeel 的 init 已經這樣寫（reader 回報 F:/ymlab/fankeel-dist/skills/fankeel-init/SKILL.md:201「a contradiction is the user's to settle」，未抽查）。
- **資料庫正規化**：一個事實一個地方，其他用指標。docs-audit 已有這個形狀：一頁寫明讓給另一頁，這對就不再報（F:/ymlab/fankeel-dist/scripts/docs-audit.js:645-649，已抽查）。

收斂：clone detection 加權威檔，合起來就是 B 加一步，不需要向量。

### 2. 文章的做法，fankeel 哪些已經有

| 文章做法 | fankeel | 位置 |
|---|---|---|
| 量每輪必載大小 | 有 | F:/ymlab/fankeel-dist/scripts/input-check.js:96-102；skills/fankeel-audit/SKILL.md:136 |
| 同一檔內的重複 | 有，只比折疊後完全相同的條列行 | F:/ymlab/fankeel-dist/scripts/input-check.js:113-119、:179 |
| 記憶檔互比 | 有，字面 Jaccard，門檻 0.5 | F:/ymlab/fankeel-dist/scripts/memory-check.js:45、:67、:74（已抽查） |
| 記憶對程式 | 有 | F:/ymlab/fankeel-dist/agents/fankeel-slimmer.md:41-45（已抽查） |
| CLAUDE.md 各層找重複與矛盾 | 有，由 agent 讀 | F:/ymlab/fankeel-dist/agents/fankeel-init-scout.md:47-49（已抽查） |
| 文件頁互比 | 有，看共用的程式檔，不看文字 | F:/ymlab/fankeel-dist/scripts/docs-audit.js:640-648；skills/fankeel-audit/SKILL.md:190、:220（已抽查） |
| 定期清理 | 部分：14 天一次，不是每週 | F:/ymlab/fankeel-dist/skills/fankeel-audit/SKILL.md:52 |
| 砍敘事脈絡 | 部分 | F:/ymlab/fankeel-dist/agents/fankeel-slimmer.md:12 |
| 四問篩選 | 部分：沒有「把規則搬進 Skill 或 Hook」這一步 | F:/ymlab/fankeel-dist/skills/fankeel/SKILL.md:507 |
| 消融實驗 | 沒有；bench 比的是模型，不是規則 | F:/ymlab/fankeel-dist/scripts/bench.js:2 |
| skills、agents、hook 文字彼此互比，以及它們對記憶 | 沒有 | — |
| 語意向量 | 沒有；ollama 只用來生成文字 | F:/ymlab/fankeel-dist/scripts/security-local.js:105 |

docs-audit 自己寫明不嘗試找矛盾：「Contradiction is a reading, not a computation」（F:/ymlab/fankeel-dist/scripts/docs-audit.js:640）。所以選項 A 說「現有工具已涵蓋」不成立：缺的正是 skills、agents、hooks 這一塊，而這一塊佔語料九成以上。

skills-check.js 不是放這個檢查的地方：它查的是 SKILL.md 提到的 script 與 flag 是否存在，而且查不到就失敗（F:/ymlab/fankeel-dist/scripts/skills-check.js:4-14，已抽查）。

### 3. 語料規模

- skills：17 檔，282,022 字元，669 段（80 字元以上）。
- agents：18 檔，118,658 字元，294 段。
- 記憶：21 檔，27,015 字元，92 段。
- 合計 1,055 段，約 55.6 萬對。中日韓字元佔比都在 2% 以下，幾乎全英文。
- 專案根目錄與使用者層都沒有 CLAUDE.md（我用 Glob 確認根目錄沒有）。.fankeel/build 下有一個 2026-09-15 的 claude-md-context-diet 計畫資料夾，推測 CLAUDE.md 是那時瘦掉的；我沒有讀那份計畫。
- 每輪必載：只有 MEMORY.md，3,129 bytes，約 777 tokens，已滿 20 條上限。input-check 沒有列出任何可刪處。

### 4. 字面近似實測

做法：段落切塊，token 是英文單字與單個漢字加相鄰二元組，分數是 TF-IDF 餘弦，只比不同檔的段落。

- 74 檔、1,212 段（含 hook 長字串）、703,988 對。0.3 以上只有 110 對。
- 分布：0.9 以上 5 對、0.8 段 1、0.7 段 8、0.6 段 10、0.5 段 8、0.4 段 22、0.3 段 56。
- 0.6 以上的 24 對全是真重複或刻意重述。0.45 上下開始出現樣板。
- 前 40 名的標籤是 reader 讀過後給的：近逐字 7、改寫 13、矛盾 1、刻意重述 12、樣板或只是相關 7。

值得處理的幾對（除第三項外都未抽查）：

- 同一張 Class／Route 表各放一份：F:/ymlab/fankeel-dist/skills/fankeel/SKILL.md:141 與 skills/fankeel-survey/SKILL.md:294，分數 1.0。
- 同一張去向表已經走樣：F:/ymlab/fankeel-dist/skills/fankeel/SKILL.md:294 與 skills/fankeel-land/SKILL.md:238，land 那份少了幾列。
- 依賴規則兩種說法（已抽查，兩句都如 reader 所引）：F:/ymlab/fankeel-dist/skills/fankeel-design/SKILL.md:76「one the project already has before a new one」，對 agents/fankeel-implementer.md:57「Never add one」。可能是角色不同而刻意如此，要有人確認。
- context.md 那段說明出現在 8 個 agent 檔：judge.md:69、reviewer.md:304、verifier.md:53 三份逐字相同，另五份改寫過。
- 同一句回傳上限訊息在兩個 hook：F:/ymlab/fankeel-dist/hooks/agent-end.js:75 與 hooks/budget.js:109。

40 對裡 19 對是刻意重述或樣板。沒有基準檔的話，這 19 對每 14 天會再報一次。

### 5. 記憶對 plugin 的手抽

13 對（含 judge 檔對 hook 文字一對）：

- 3 對到得了 0.3：兩對真重複，一對只是長得像、說的是不同動作。
- 5 對在 0.15 到 0.3 之間。
- 4 對只能靠意思找到。
- 1 條記憶在 plugin 找不到對應。

字面實測那邊，記憶檔與 skills、agents、hooks 沒有任何一對超過 0.3。把門檻降到 0.15 會不會淹沒在雜訊裡沒有量過；memory-check.js 的註解記載無關的記憶檔彼此就有 0.067 到 0.165（F:/ymlab/fankeel-dist/scripts/memory-check.js:41-43），所以我推測會。

抽查後要更正的兩個標籤：

- 「inflight 不設上限」對 F:/ymlab/fankeel-dist/skills/fankeel-build/SKILL.md:290「eight by default」被標成矛盾。F:/ymlab/fankeel-dist/lib/profile.js:37 的內建預設確實是 8，unlimited 是另一個合法值。這是專案設定蓋過預設，plugin 文字沒錯。
- 「每次改動都發版」對 F:/ymlab/fankeel-dist/skills/fankeel-land/SKILL.md:222「Only when the user says this is a release」也被標成矛盾。記憶就是使用者事先說了，同樣是蓋過預設。

所以這一側真正有用的產出不是「矛盾」，而是另外兩種：

- plugin 已經寫進去的記憶，可以提議退掉，騰出索引的名額。reader 回報四條候選：關卡連結放在問題前、網址獨立一行、離開時照建議走、設計問題前先畫 mockup。四條都未抽查，其中 mockup 那條的對應句看起來偏弱。
- 已經有 profile 設定承載的記憶，例如 inflight 與回覆語言。這是我的推論，沒有核對 profile.json 的實際值。

### 6. 向量相對字面，實際多抓到什麼

沒有量到。這台沒有 ollama 指令，本機 11434 埠也沒有回應，所以實驗的向量那一步沒跑。我也沒有把記憶或規則文字送到任何雲端服務。

能說的只有推論：

- 只能靠意思找到的 4 對全在記憶對 plugin 這一側，這一側只有 20 條，逐條讀就涵蓋了。
- 在 skills 對 agents 這一側，全部文字談的都是同一個題材（reader、關卡、brief），向量會把題材相近的段落都排在前面。這是推論，沒有數字。
- 相似度不分重複與矛盾：手抽裡有兩對用字高度重疊、說法卻不同。文章自己也是把高分的交給 AI 判。

### 7. 若做，放哪、誰判、依賴

先做，不必寫程式：

- 把第 4 節那幾對開成 TODO，請人確認後處理。
- 把第 5 節的退場候選交給 slimmer 走一次，照舊列在需要批准的那一欄。

再做，小程式：

- 相似度程式已經有：F:/ymlab/fankeel-dist/scripts/memory-check.js:47 的切詞、:67 的 jaccard、:74 的 similarPairs。目前只比整份記憶檔。把它抽成共用函式，加一個段落級、跨 skills／agents／hook 字串的清單。
- 清單只列不擋，上限照 docs-audit 的每次 12 對（reader 回報 F:/ymlab/fankeel-dist/scripts/docs-audit.js:48，未抽查）。
- 門檻要在建置時重量。實測的 0.6 是 TF-IDF 餘弦的數字；現成程式是純 Jaccard，兩種排法的前 40 名有 33 對相同，但 Jaccard 的門檻沒有單獨量過。
- 清單掛在哪支 script 留給設計決定。input-check 的 --skills 模式已經在列 skills 大小（reader 回報 :214-236），是最近的落點。
- 判讀放在 audit 站，沿用現有形狀：一對一個 reader、對著程式問哪邊站得住（F:/ymlab/fankeel-dist/skills/fankeel-audit/SKILL.md:220-223，已抽查）。標籤四種：重複、矛盾、刻意重述、只是相關。矛盾留給使用者在關卡定；刻意重述寫進基準檔。
- inflight 那個例子說明 reader 必須對著程式讀，不能只看兩段文字。

slimmer 那一步：

- F:/ymlab/fankeel-dist/agents/fankeel-slimmer.md:28 已有「另一個檔已經說過的段落算 duplicate」，:41-45 已有「記憶對程式」。加一段：逐條記憶去找 plugin 或 profile 裡說同一件事的地方，分成已吸收、專案蓋過預設、plugin 文字有誤三種。

依賴：零依賴。package.json 沒有 dependencies 欄。日後若真要加向量，照 security.local 的形狀做成選配：沒設就照原流程，連不上就記進報告並照常跑（F:/ymlab/fankeel-dist/skills/fankeel-verify/SKILL.md:300-302，reader 回報）。這也符合「長成完整套件、不交給外部工具」的方向；雲端 embedding 會把記憶內容送出去，不建議。

節奏：沿用 audit 的 14 天，不必改成每週。

### 8. 文章哪些說法不該照搬

- 「常態上下文省 36%」是規則總行數，不是 token，也不是實際載入量。
- 外包成功率 75% 到 94% 沒有樣本數；「出錯率沒有上升」沒有數字；單人單環境。
- 沒給門檻、切塊方式、誤判率，也沒說怎麼分重複與矛盾。embedding 模型沒給版本。
- 「相似度高多半是重複或矛盾」在我們的語料上只對一半：前 40 名有 19 對是刻意重述或樣板。
- 它的收益來自縮每輪必載的規則。fankeel 每輪必載約 777 tokens 且已無可刪，同樣的收益搬不過來。
- 每週清一次沒有根據；規則文字是跟著發版變的。

### 9. 過去判決

- 兩份瘦身判決談的是搬文字與誰承載規則，沒有規定怎麼找重複。它們都是靠人讀碰巧發現矛盾：F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-04-slim-core-concepts.md:150，以及 2026-11-05-slim-quality-away-stops-review.md:139「搬家文字沒逐行比對」。後者正是段落級比對會接住的情況。
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-10-18-tencentdb-agent-memory.md:140 當時就建議 memory-check.js 加近重複偵測（已抽查），現在的 Jaccard 就是那次的產物。這次是把同一招往 skills 與 agents 延伸。
- tencentdb 與 graphify 兩份都沒有定下「不用 embedding」的立場，只記載對象預設不用。
- 沒有任何 TODO 或判決談過規則文字的語意去重。

### 10. 沒查到的，以及過程

- 向量實測沒跑；hook 靜態字串總量沒量；字面實測第 41 到 110 名沒讀。
- 手抽的 Jaccard 是在截短的引文上算的，門檻數字只能當參考。
- 第 4、5 節的標籤多數是 reader 的判讀，我只抽查了標明「已抽查」的那幾處。
- 第一次寫 workflow 失敗：一萬多字元的指令在 shell 被截斷（推測，未驗證原因）。我把 reader 從 10 個併成 7 個、縮短提示後才寫成，沒有寫任何暫存檔。fan-out 的提示總長在這台機器上有實際上限，值得開一條 TODO。
- 已寫進 F:/ymlab/fankeel/.fankeel/build/task-20261125T045627/context.md 三條事實：memory-check.js:45 的現成 Jaccard、docs-audit.js:640 不比文字、profile.js:37 的預設值 8。
