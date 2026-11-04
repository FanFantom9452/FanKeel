---
judged: 2026-11-04T04:35:25.469Z
model: fable
agent: fankeel-judge
task: "大量技術文件掃描與比對：FanKeel 怎麼省額度又不掉品質（Trovara / ils-bench）"
session: 2465b003-1a27-421a-97d7-d004a80419e1
stage: survey
human: no
---

# 判官 brief 1：大量技術文件掃描／比對時，FanKeel 怎麼省額度又不掉品質

## Question

# 判官 brief 1：大量技術文件掃描／比對時，FanKeel 怎麼省額度又不掉品質

html: yes

## 問題

使用者原話：「如果今天是 Trovara 或是 ils-bench 這種專案 需要大量掃描技術文件 或是大量文件比對 分析 整理的 我們 FANKEEL 有辦法優化嗎? 因為我們額度每次都會因為大量讀取文件導致額度消耗大量增加 但是又不希望他品質下降或是幻覺等等 所以通常走對抗式審查 這種技術資料你建議怎麼比對?」

兩個子問題：
1. FanKeel 本身（reader／reviewer／judge 派工、profile、stage agent、workflow）在「大量讀技術文件」這類任務上，額度花在哪裡、有哪些可以省而不掉品質的點？
2. 技術資料比對（規格書、廠家提交文件、料號、實驗紀錄 vs 結論文件……）用什麼比對方法，才能少讀、不幻覺、又保留對抗式審查的把關？

## 專案背景

- Trovara：`F:\ymlab\SBIR\ProjectWorkspace\Trovara`（有 backend／frontend／docs／data；SBIR 後勤）。同層還有 `07 裝備廠家提交整後文件資料`、`12 料號申編` 等大量原始文件資料夾。
- ils-bench：`F:\ymlab\SBIR\ProjectWorkspace\ils-bench`（docs 有 00-核心結論、02-experiments、03-hypotheses、judgements、plans；bench-data、data）。另有 `C:\ils-blind-*` 盲測工作區（Claude projects 目錄名可見）。
- 使用者額度是訂閱制，每 5h／7d 有上限；大量讀檔讓 reader 數量和每個 reader 的輸入 token 暴增；他們目前靠對抗式審查（reviewer 反駁）壓幻覺。

## 選項（可混搭，請給推薦組合與優先序）

- A. 先機械後模型：用腳本（抽表、正規化、diff、grep 料號／數值／單位）先產「候選差異清單」，模型只判讀差異列，不讀全文。
- B. 一次讀、多次用：每份文件只讓 reader 讀一次，產結構化摘錄卡（欄位＋path:line／頁碼引文），之後比對、審查都讀卡不讀原文；卡片落檔可重用。
- C. 分層模型：抽取用 haiku/sonnet，判讀差異用 sonnet，只有有爭議的列送 opus／對抗審查；審查員只抽查引文是否在原文（引文驗證），不重讀全文。
- D. 對抗式審查改成「引文可驗證」：每個結論必須帶可被腳本 grep 到的原文片段，腳本先驗，不過才進 reviewer；reviewer 只看沒過或高風險的列。
- E. 本地模型／OCR 先篩（profile 已有 security.local ollama 的先例、ocr-bench）。
- F. FanKeel 加新功能（例如一個 doc-compare skill／script、摘錄卡 cache、readers 回傳上限），或者只寫指南不加功能。
- G. 其他（你提）。

## 要讀的（全部用 reader 讀，回 path:line）

FanKeel 這邊（`F:\ymlab\fankeel`）：
- docs/90-agent/reference/subagents.md、docs/90-agent/reference/model-choice.md（派工與模型選擇的現行準則）
- agents/fankeel-reader.md、agents/fankeel-reviewer.md、agents/fankeel-judge.md（reader 回什麼、reviewer 怎麼對抗、judge 怎麼分派）
- docs/90-agent/judgements/2026-11-03-cache-read-quota.md、2026-10-18-main-session-cost.md、2026-09-10-total-budget.md（之前對額度的判決）
- docs/90-agent/judgements/2026-10-22-graphify-knowledge-graph.md、2026-10-22-understand-anything.md、2026-10-18-tencentdb-agent-memory.md、2026-10-27-ocr-reviewer.md（之前對「索引／記憶／OCR」類工具的判決）
- scripts/ 下有沒有現成可用於比對的工具（grep `diff|extract|ocr|ollama|cache` 即可，不必讀全部）
- profile 現值：`node scripts/task.js profile show`（dispatch.floor sonnet、dispatch.inflight unlimited、security.local 等）

Trovara／ils-bench 這邊（只看形狀，不要讀全文）：
- 兩個 repo 的 README.md、CLAUDE.md（若有）、docs 目錄樹（ls 深度 2）
- ils-bench：docs/00-核心結論.md 開頭、docs/judgements 目錄有什麼（看他們之前怎麼判讀、是否已有抽取／比對腳本，例如 ilsbench/ 或 legacy/ 下的 python）
- 選讀：`F:\ymlab\SBIR\ProjectWorkspace\07 裝備廠家提交整後文件資料` 的檔案類型分布（pdf／docx／xlsx 各幾份），判斷是否需要先轉文字
- 若方便：~/.claude/projects 下 F--ymlab-SBIR-ProjectWorkspace-Trovara 最近一兩個 session 的 token 用量概況（scripts/conversation.js 或 measure 類腳本能讀就用，不能就標 unverified）

## 什麼算答案

- 明確推薦一套比對流程（步驟、每步誰做：腳本／哪個模型／reviewer），以及它比「reader 直接讀全文＋reviewer 再讀全文」大約省在哪（估算可以，標明是估算）。
- 說清楚怎麼保住品質：幻覺怎麼被擋（引文驗證、抽查率、哪些列一定送對抗審查）。
- FanKeel 需不需要改：要改的話，最小改法（哪個檔、加什麼 script／skill／agent 句子），還是只要寫一份指南放 Trovara／ils-bench 的 CLAUDE.md；若建議開任務，說是哪一類（spike／bounded／architectural）。
- 不確定的事情列在 unverified，不要猜數字。

## 答案形狀

七欄（pick:、why:、against:、risk:、delegated:、unverified:、ask human:），然後 `## 白話`（≤600 字），然後 `## Summary`（含一張「方法 × 省多少讀取 × 幻覺風險 × 要不要改 FanKeel」比較表，以及一張流程圖可用 ```chartroom fence）。

## Answer

```text
pick: A＋D 為骨幹（腳本先抽表、對齊、產候選差異表；每條結論附原文引句，腳本先 grep 回原文，沒過才送對抗審查），B 只用在散文類（結論文件、實驗紀錄：reader 每份讀一次產摘錄卡，由 stage agent 落檔，主 session 只拿路徑），C 縮成「抽取用 sonnet、只有引文查核失敗或真差異列送 opus 對抗」，E 的 OCR／轉文字必做（0 模型 token）但本地 LLM 抽取列第二階段，F 先寫指南＋在 ils-bench 用現成 python 跑一次 spike，FanKeel 只加 `scripts/cite-check.js` 與 reviewer 一句話（bounded）；不加 agent、不建索引、不換記憶引擎。
why: FanKeel 自己量過的額度大宗是「子 agent 開場 cache write（system prompt＋brief 中位 31k，14 天單一最大項 28%）」和「主 session 回合數×230K 前綴重讀」，不是讀一份文件本身——所以要砍的是一檔一 reader、以及讀回來的文字留在主 context。
 reader 回什麼就在母 context 留一輩子（return 是 5 倍價），而 haiku reader 實測捏造過引文被判 fabricated，所以卡片要落檔不回文字，抽取品質不能靠換模型、要靠腳本把引句 grep 回原文。
 ils-bench 已有抽取器擂台、pymupdf 建 gold、溯源稽核、OCR 框定位；實驗 33/34 證明「定位靠機器、換腦袋買不到東西、要先量地板」；Trovara 07 資料夾 2336 檔 15G（1330 pdf、267 doc、208 zip、57 eml…）不先轉文字模型根本讀不到。
 graphify 零 LLM 索引對 reader 協定 0 勝、約 2.5× token，tencentdb 記憶層被否，context.md 上限 40 行——都不是文件卡片庫，所以 G 類「建索引／知識圖」不做。
 reviewer 現行規則就是「開檔逐條確認、行號錯但碼在就判主張不判引註」，把它的輸入從全文改成「查核失敗列＋真差異列＋抽樣」不動它的本質，對抗式審查保留。
against: A 對散文結論文件無表可抽，只能靠 B＋D；D 的正規化（全半形、單位、OCR 混淆字 0/O、1/l）寫壞會整批誤報或漏掉真差異；E 的「換模型沒差」是 ils-bench 編目任務的結果，轉到廠家文件抽取不一定成立；「只寫指南不加腳本」的反方：cite-check 零 LLM、十幾行就能做，沒有它 D 只是口號。
risk: 省多少是估算未量測（表格類模型輸入約降到 1/5–1/10，散文類約省四成）；Trovara 專案目錄沒有 jsonl，實際讀檔花費在子 agent 轉錄裡沒解析；.doc/.xls/zip 轉檔工具（soffice／antiword）沒查；訂閱額度對 haiku/sonnet/opus 的權重不明；抽樣率起始值 10% 是預設不是量出來的。
delegated: docs/90-agent/reference/subagents.md、model-choice.md（sonnet）；agents/fankeel-reader.md、fankeel-reviewer.md、fankeel-judge.md（sonnet）；judgements/2026-11-03-cache-read-quota.md、2026-10-18-main-session-cost.md、2026-09-10-total-budget.md（opus）；judgements/2026-10-22-graphify-knowledge-graph.md、2026-10-22-understand-anything.md、2026-10-18-tencentdb-agent-memory.md、2026-10-27-ocr-reviewer.md（sonnet）；scripts/、lib/ 名稱 grep＋`task.js profile show`＋context.js＋.fankeel/map.md（sonnet）；Trovara README/目錄樹/.fankeel＋「07 裝備廠家提交整後文件資料」「12 料號申編」副檔名統計＋pdftotext/fitz 可用性（sonnet）；ils-bench README/目錄樹/00-核心結論/judgements/02-experiments/ilsbench py/bench-data（sonnet）；~/.claude/projects 轉錄 grep 計數＋conversation.js/usage-compare.js 用法（sonnet）
unverified: 子 agent 轉錄裡的文件讀取量（只算了主 session：Read 17、Bash 222、Agent 55，無 pdf/docx 路徑）；cache_read 總和 192M 有串流重複計數，只當相對值；soffice/antiword 是否可用；掃描件 pdf 占 1330 份中的多少；ils-bench legacy/ 與 ilsbench/scoring 內容；Trovara .fankeel/build/.../task-61/ep_compare.py 與 services/ocr 做什麼；訂閱額度各模型權重；Linux vLLM 伺服器可否給 Trovara 文件抽取用。
ask human: nothing
```

## 白話

先讓程式把文件「翻成表」、把兩邊對齊、列出不一樣的格子，模型只看那些格子；模型寫下的每一句結論都要附一句原文，程式先去原文找得到才算數，找不到的那幾條才送對抗審查。這就像對帳：不是找兩個會計各把整本帳重讀一遍，而是先用計算機算出哪幾筆對不上，再請人只看那幾筆。你們現在最燒額度的不是「讀一份文件」，而是每派一個小幫手都要先背一遍開場白，而且讀回來的東西一直留在主對話裡被反覆重讀；所以改成一個幫手批次讀多份、結果寫進檔案不寫回對話。ils-bench 已經有抽文字、比對、溯源的程式，先拿來用；FanKeel 只要加一支「引文查核」小工具和一份指南，不用新 agent、不用建索引。

## Summary

### 檢查清單（13 條，全部有答）

1–2 派工與模型準則：答。3–5 三個 agent 定義：答。6 三份額度判決：答（其中 2026-09-10-total-budget 其實是注入 prompt 的字元預算，不是 token 成本，reader 3 指出）。7 四份工具判決：答。8 scripts grep：答（無任何抽取／比對腳本）。9 profile：答。10 Trovara 形狀：答（無 CLAUDE.md）。11 ils-bench 形狀：答（無 CLAUDE.md）。12 07 資料夾分布：答，另加 12 料號申編。13 token 用量：部分——Trovara 目錄無 jsonl，改量 ProjectWorkspace 最近兩個 session，子 agent 轉錄未解析。unread：無（全交 reader）。

### 各 reader 找到什麼

**派工與模型準則（subagents.md、model-choice.md）**
- F:/ymlab/fankeel/docs/90-agent/reference/subagents.md:208-211：子 agent「讀」是丟掉的 context 裡的 input，「回」是 5 倍價的 output 且留在母 context 一整個 session。
- subagents.md:348-355：八個一回合是預設非上限；`dispatch.inflight` 1–20 或 unlimited。
- subagents.md:139-141、854-855：reader 預設 sonnet＝`dispatch.floor`；架構級至少 opus。
- F:/ymlab/fankeel/docs/90-agent/reference/model-choice.md:107-111（已抽查）：haiku reader 引了「合併 config 三次」那一行，而值其實寫在隔壁檔，判官判 `fabricated`，使用者把 reader 移回 sonnet；mover／mutator／已含碼的 implementer 留 haiku。
- subagents.md:816-826：context.md 是跨階段重用機制，40 行上限、帶 sha、過期標 `(舊)`。
- 兩份檔都沒有「大量大型文件（pdf／xlsx）」的專門規則，沒有 prompt cache 討論，沒有「讀一次用多次」。

**三個 agent 定義**
- F:/ymlab/fankeel/agents/fankeel-reader.md:3、:12-13：只回決定問題的行；:42-46 不准 repo-wide content grep（母 context 付錢）；沒有回傳長度上限、沒有分段讀大檔的規則。
- F:/ymlab/fankeel/agents/fankeel-reviewer.md:273-275（已抽查）：verify 模式對每一條開它指的東西（git show／diff／檔案）；:281-285：碼在但行號錯→判主張並修正 path:line，只有路徑出界或碼找不到才 drop；:305-306：回的每一行留在母 context。
- F:/ymlab/fankeel/agents/fankeel-judge.md:24-26：judge 每回合重讀整個 context，是最貴的，目標三回合；:46-48 reader 預設 sonnet、一個數字決定時 opus。

**額度判決**
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-03-cache-read-quota.md:168（已抽查）：「子 agent 5m cache write $863（28% 總額、14 天單一最大項）—— 每個子 agent 開場都要把 system prompt＋brief（中位 31k）寫一次」。:69：support 文件說 cached portions「count less」不是不算。:70：>200k 的回合占 35% 卻吃 52% cache read；auto-compact 後單輪 prompt 中位降 72%。
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-10-18-main-session-cost.md:79-81、:87-88：總 $1,209 中主 session 64%；主 session 成本＝回合數×平均 230K 前綴；Read/Bash/Grep 結果約 1/5；建議 build/verify 進 `stage.agents`、探索交 reader。
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-09-10-total-budget.md:65-68：是注入塊 `<3000` 字元、brief `<1400` 字元的預算，與本題無關。
- 三份都沒有「減讀取會不會掉品質」的討論。

**工具判決**
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-10-22-understand-anything.md:24（已抽查）：graphify 零 LLM 跑，對上 reader 協定（grep＋Read＋survey.js＋map.md）5 題 0 勝、約 2.5× token。
- 2026-10-22-graphify-knowledge-graph.md:72：「80% fewer tokens」是付費雲端行銷無方法；小 repo「~1x no compression win」。
- 2026-10-18-tencentdb-agent-memory.md:89-92：是 MITM 代理不是記憶外掛，否決；「MEMORY.md 索引＋檔案按需讀」已是同構。
- 2026-10-27-ocr-reviewer.md:61-66：這裡的 OCR 是阿里的 code review 工具不是光學辨識；只借「判主張不判引註」一條進 reviewer.md:281-282；:66 明說「輸出附 verbatim 片段會增加留在母 context 的行數」——所以引句要落檔不回母 context。

**scripts／profile**
- profile：dispatch.floor sonnet（builtin）、dispatch.inflight unlimited、stage.agents survey,build,verify、compact.at 350000、security.local 未設。
- F:/ymlab/fankeel/scripts/security-local.js:4-10（已抽查）：唯一 ollama 呼叫，只對 git range 跑安全鏡頭。
- 沒有任何 pdf/docx/xlsx 抽取、文件 diff、reader 摘錄快取腳本。F:/ymlab/fankeel/scripts/context.js:24 CAP=40、按 task 存。
- 量測：lib/usage.js 讀 message.usage；scripts/usage-compare.js 比兩個日期區間（不是按 session）；conversation.js 不算 token。

**Trovara**
- F:/ymlab/SBIR/ProjectWorkspace/Trovara/README.md:3（已抽查）：備料採購 SaaS，BOM／Item Master／CM 為核心；Trovara、ProjectWorkspace、SBIR 三層都沒有 CLAUDE.md。
- docs：agent/todo 141、meetings 40、decisions 27、judgements 13；有 .fankeel/（profile.json、map.md、docs.json）；services/ocr 存在（內容未看）。
- 07 裝備廠家提交整後文件資料：2336 檔 15G——pdf 1330、doc 267、zip 208、xlsx 129、docx 125、eml 57、xlsm 47、jpg 44、xls 34、7z 11。
- 12 料號申編：3.7G——pdf 1122、jpg 706、xlsx 214、docx 212、png 67。
- 本機有 pdftotext（/ucrt64/bin）與 PyMuPDF。

**ils-bench**
- F:/ymlab/SBIR/ProjectWorkspace/ils-bench/README.md:1-8：知識來源基準，三站 FSC/INC/MRC；docs/00-核心結論.md:6-8：「瓶頸不是模型也不是檢索器，是量測本身」；:22-26 n=8 的 1.00 被 n=341 的 0.65 推翻。
- F:/ymlab/SBIR/ProjectWorkspace/ils-bench/ilsbench/extractors.py:1-6（已抽查）：「抽取器擂台……比 MinerU 對 PyMuPDF 時連錯四次、四次都偏向新工具，根因是兩側各寫一份取頁／正規化／比對程式碼」。
- 現成工具：ilsbench/compare.py、gold/build.py（pymupdf 讀 PDF→gold）、audit_source.py（溯源稽核，零 GPU 零模型）、evidence.py（框得到／框不到）、prep/pdftext.py、tools/extract_liaobian.py、extract_review_pages.py、bench_pdf_preprocess.py、run_paddleocr.py、probe_scan_pdfs.py、fsc_reason_verify.py。
- docs/02-experiments/33:1-10：框座標由 RapidOCR＋PyMuPDF 算、不經模型；值判定四顆模型全距 dev 1.5pp——「換腦袋買不到東西」。34:1-10：OCR 框內讀到 91.7%、平移半頁地板臂 25.0%、淨訊號 66.7pp；第一版「0/28」是自己的 bug。
- bench-data 1.3G：pdf 591、png 519、xlsx 191、docx 69。

**token 用量**
- `~/.claude/projects/F--ymlab-SBIR-ProjectWorkspace-Trovara/` 無 jsonl（已抽查：0 個）。
- ProjectWorkspace session 4688ac41（9.8MB）：Read 17、Grep 14、Bash 222、Agent 55（已抽查相符）；output 697k；cache_read 192M（串流重複、只當相對值）；主 session Read 的檔案沒有任何 pdf/docx/xlsx——文件讀取發生在子 agent 轉錄裡，未解析。

### 抽查結果

八處全部相符，無一處 reader 說法與原文不同。已用 `context.js add` 寫入 6 條事實到 F:/ymlab/fankeel/.fankeel/build/task-20261104T042325/context.md。

### 方法比較表

| 方法 | 省多少模型讀取（估算） | 幻覺風險 | 要不要改 FanKeel |
|---|---|---|---|
| A 先機械後模型 | 表格類最高：模型只讀候選差異列，輸入約降到全文的 1/5–1/10 | 腳本本身不幻覺；風險在正規化漏掉真差異或整批誤報 | 不用；ils-bench 的 extractors／compare／pdftext 已有，Trovara 指南引用即可 |
| B 一次讀多次用（卡片落檔） | 散文類：全文只讀一次，審查讀卡；約省四成 | 中：卡片本身可捏造，必須配 D | 不加 agent；在 stage agent（brain 可 Write）內落檔到 `docs/cards/` 或 `.fankeel/cards/`，不用 context.md（40 行） |
| C 分層模型 | 看訂閱額度各模型權重（未知）；opus 只用在爭議列 | haiku 抽取實測捏造引文；sonnet 底線已是 profile 現值 | 不用 |
| D 引文可驗證 | reviewer 讀取降到「查核失敗＋真差異＋OCR 來源＋抽樣」列，估 10–30% 的列 | 最低：唯一能機械擋住捏造引文的關卡 | `scripts/cite-check.js` 一支＋reviewer.md 一句（bounded） |
| E OCR／本地模型 | 轉文字與 OCR 必做、0 模型 token；本地 LLM 抽取未驗 | OCR 混淆字要在 D 的正規化處理；本地 LLM 抽取靠 D 把關 | 不用；security.local 只管安全鏡頭，不擴 |
| F 加功能 vs 只寫指南 | — | — | 指南先（docs）、ils-bench spike、cite-check（bounded）；不開架構級 |
| G 索引／知識圖／記憶引擎 | graphify 0 勝 2.5× token | — | 不做 |

### 推薦流程（誰做、讀什麼）

```chartroom
{"chartroom":1,"title":"技術文件比對流程","root":"main"}
{"view":"main","title":"技術文件比對流程","dir":"LR"}
{"node":"raw","in":"main","label":"原始文件 pdf/doc/xlsx/zip/jpg"}
{"node":"txt","in":"main","label":"0 轉文字+OCR（腳本，0 token）"}
{"node":"ext","in":"main","label":"1 抽表/正規化/對齊 → 候選差異表（腳本）"}
{"node":"judge","in":"main","label":"2 判讀差異列（sonnet reader 批次）"}
{"node":"card","in":"main","label":"3 散文摘錄卡（reader 讀一次 → brain 落檔）"}
{"node":"cite","in":"main","label":"4 引文查核 cite-check（腳本）"}
{"node":"rev","in":"main","label":"5 對抗審查 fail+真差異+抽樣（sonnet／爭議 opus）"}
{"node":"out","in":"main","label":"6 結論文件：每句指向通過的卡"}
{"edge":"e1","in":"main","from":"raw","to":"txt","arrow":"end"}
{"edge":"e2","in":"main","from":"txt","to":"ext","label":"表格類","arrow":"end"}
{"edge":"e3","in":"main","from":"txt","to":"card","label":"散文類","arrow":"end"}
{"edge":"e4","in":"main","from":"ext","to":"judge","arrow":"end"}
{"edge":"e5","in":"main","from":"judge","to":"cite","arrow":"end"}
{"edge":"e6","in":"main","from":"card","to":"cite","arrow":"end"}
{"edge":"e7","in":"main","from":"cite","to":"rev","label":"fail／高風險／抽樣","arrow":"end"}
{"edge":"e8","in":"main","from":"cite","to":"out","label":"pass","arrow":"end"}
{"edge":"e9","in":"main","from":"rev","to":"out","arrow":"end"}
```

0. **盤點與轉文字（腳本，0 模型 token）**：產 manifest（檔名、sha、類型、頁數、是否掃描件——ils-bench `tools/probe_scan_pdfs.py` 的事）；pdf→pdftotext／PyMuPDF（本機已有）；doc/xls→soffice（未查）；zip/7z 先解開；jpg 與掃描件→RapidOCR／PaddleOCR（`tools/run_paddleocr.py`）。輸出 `text/<sha>.txt`（每行帶頁碼）與 `tables/<sha>.csv`。
1. **抽表、正規化、對齊（腳本）**：料號／數值／單位／日期用 regex＋正規化（全半形、單位換算、OCR 混淆 0/O、1/l）；**只有一條比對程式路徑**（extractors.py 的「連錯四次」教訓）；輸出候選差異表：`key, A值+引句+頁, B值+引句+頁, kind(missing|diff|format)`。
2. **判讀差異列（sonnet reader）**：每個 reader 批 50–100 列、一回合回（分攤 31k 開場成本，避免多回合重讀 context）；只判「同義／真差異／無法判」，每列附 verbatim 引句；在 stage agent 內跑，brain 把回傳寫到 `cards/<batch>.jsonl`，主 session 只拿路徑。
3. **散文摘錄卡（只對結論文件、實驗紀錄）**：每份文件一個 reader 讀一次→卡片 `{claim, quote, file, page/line}`；brain 落檔；之後所有比對與審查讀卡不讀原文。
4. **引文查核（cite-check 腳本，0 模型 token）**：每張卡／每列的 quote 在 `text/<sha>.txt` 正規化後 grep；輸出 pass/fail；fail 列＋「真差異」列＋OCR 來源列＋隨機抽樣（起始 10%，用第一批的 defeat 率校正）送 reviewer。
5. **對抗審查（reviewer sonnet；爭議列 opus）**：只讀送來的列與它引的原文那一段（開檔讀那幾行，不讀全文）；沿用現行「判主張不判引註、修正行號」規則；回 defeats 或 `clean`。
6. **結論文件**：每句結論指向 ≥1 張通過查核的卡；沒卡不寫（`audit_source.py` 的「框得到／框不到」思路）。
7. **地板臂與量測（實驗 34 教訓）**：先拿 20–30 份已知差異的金標跑一次量腳本 recall；第一批跑完用 `scripts/usage-compare.js --before/--after` 量前後額度。

### 估算省在哪（都是估算）

基線「reader 讀全文＋reviewer 再讀全文」＝ 2×全文 token＋每個 reader 31k 開場＋回傳文字留在主 context 每回合重讀。新流程：步驟 0–1 零模型；步驟 2 只讀差異列（表格類估為全文的 10–20%）；步驟 5 只讀 fail＋抽樣列（估 10–30% 的列）；回傳落檔不進主 context。表格類模型輸入約降到 1/5–1/10，散文類（卡片仍要讀一次全文）約省四成，加上主 session 不再被回傳文字撐大——這一項在 main-session-cost 的量測裡是主 session 64% 的主因。

### 品質怎麼保住

- 捏造引文：cite-check grep 不到就 fail，100% 送 reviewer——這是 haiku reader 被判 fabricated 那種錯的機械攔截。
- 漏掉真差異：地板臂先量腳本 recall；抽樣率依 defeat 率調。
- 一定送對抗審查的列：引文查核 fail、A/B 值真差異、改變結論的列（料號、數量、規格值、單位換算）、OCR 來源列。
- reviewer 不變質：它本來就是開檔逐條確認、判主張不判引註，只是輸入從全文變成列。

### FanKeel 要不要改

- 不改 agent 定義、不加 cache 層、不建索引、不擴 security.local。
- docs 類：一頁 doc-compare 指南（FanKeel `docs/01-guide/` 或 skill），Trovara 與 ils-bench 各自補 CLAUDE.md（兩個 repo 目前都沒有）引用它。
- spike（ils-bench）：用現成 python 對一個廠家子資料夾 20–30 份跑一遍，量 token 與 defeat 率，定出 cite-check 的正規化規則。
- bounded（FanKeel）：spike 證明有效後加 `scripts/cite-check.js`（輸入 cards.jsonl＋text 目錄，輸出 pass/fail 行，零 LLM）＋ `agents/fankeel-reviewer.md` 一句「brief 指到 cards 檔與 cite-check 結果時，只讀 fail／flag／抽樣列」。
- 架構級（新 agent、摘錄快取層）：不建議。
