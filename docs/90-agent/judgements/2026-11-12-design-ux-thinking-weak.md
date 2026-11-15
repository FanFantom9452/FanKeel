---
judged: 2026-11-12T02:57:59.092Z
model: fable 5.2
agent: fankeel-judge
task: "主控模型評估：Opus 5.5 改 Fable 5.2 Medium 的品質與花費"
session: 4cadf701-88f0-4031-b1ec-5d05fc243796
stage: survey
human: yes
---

# record: docs/90-agent/judgements/2026-11-12-controller-fable-medium-cost.md

## Question

record: docs/90-agent/judgements/2026-11-12-controller-fable-medium-cost.md

# 84 — 調查漏模組、設計不想使用者：問題出在哪個模型或哪條規則，該改什麼

html: yes

## 問題

第一份判決（83，上面 record:）的 pick 是「主控不換，維持 Opus 5.5 medium」，前提是使用者「沒有親眼看到變差」。使用者的回答不在選項裡，原話：

> 在 SURVEY 階段 近期少數漏掉一兩個模組 然後 DESIGN 階段 常常沒有去思考過 這個畫面是給誰用的 怎麼樣使用才會順 等等這些問題 使用者體驗 系統 等等 應該說 技術方面沒什麼感覺 可能因為 FANKEEL 本身對於驗證很強大 但是對於創意 人性化 這些感覺就隨便弄 都是我指點後 要你去怎麼樣思考 你才可以端出好的設計 這個部分我記得之前沒有這麼差

使用者沒有另外補充。

要判的是：這兩個觀察到的退步（survey 漏掉模組；design 不主動想「給誰用、怎麼用才順」），根因各是什麼——是哪個模型（主控、brain、mockup）、哪個 effort、還是 fankeel 自己的 design／survey 規則與 brief 沒要求這些——以及該改什麼。原題「主控要不要改 Fable 5.2 medium」是候選解之一，不是預設答案。

## 選項

- A. 主控不換模型；只在 design 站把主控 effort 調高（high／xhigh）。
- B. design 站（主控本身跑的那一站）改 Fable 5.2；其他站不動。
- C. 改 fankeel 的規則而不是模型：design 站的 skill／brief 明文要求先回答「使用者是誰、在什麼情境、怎麼走才順」等人本問題，並讓 mockup／reviewer 檢查；survey brain 的 brief 加「模組清單完整性」檢查。
- D. 升級 survey 的 brain（目前 sonnet）到 opus，或用 `agent.<name>.model` 只升某一站。
- E. 以上的組合，或其他你查證後認為更好的做法。

## 背景（已經確認的，出自判決 83）

- 主控現在跑 `opus[1m]`，effort 綁在 `claude-opus-5-5` 上是 `medium`（`C:/Users/user/.claude/settings.json:5,74-76`）；11-05 之後主控 2,142 輪 medium、35 輪 low。
- profile `stage.agents = survey,plan,build,verify,audit`；design、land 在主控本身跑。
- `agents/fankeel-brain.md:5` 釘 `model: sonnet`、`:6` `effort: medium`；`lib/stages.js:791` design、plan 的 brain 明傳 `model: opus`，其餘 no model → Sonnet。實測 60 次不帶 model 的 brain 全是 `claude-sonnet-5-5`。**所以 survey 是 Sonnet 在做，不是 Opus 5.5。**
- `design.mockup = opus`；`design.skill` 未設（ask）——mockup 除了 fankeel 指南沒有載入其他 design skill。可用的 design skill 有 `impeccable:impeccable`、`taste-skill:design-taste-frontend`。
- 價格：Fable 5.2 $8/$40、Opus 5.5 $4/$20，cache read 同為 $0.20；判決 83 算出主控改 Fable 整件任務 ×1.11（單件 ×1.06–×1.24）。Fable 週額度上限 50%；7 天額度條這週已 91%。
- 「Opus 5.5 智商下降」：[measured] 11-12 追蹤器仍無下滑；[official] 無說明；[perception] 11-03 有「推理風格改變」的個人紀錄（`.fankeel/build/ask/83-research-1-opus-55-nerf-since-1110.md`）。Anthropic 原話建議先用 Opus 5.5 預設 effort，不夠再調高，再不夠才換 Fable（`83-research-3-fable-medium-vs-opus.md:26-28`）。
- 使用者說「之前沒有這麼差」：請查 effort、brain 模型、design skill 規則在近期（約 9 月底至今）有沒有變——git log、profile 變動、Claude Code 版本更新——找出時間點吻合的變動。

## 要讀的路徑

- `skills/fankeel-design/SKILL.md` 與它引用的 design 指南（fankeel 的 design guide、`agents/fankeel-mockup.md`），看有沒有要求「使用者是誰、使用情境、流程順不順」這類人本問題，以及 gate 前的自我檢查列了什麼
- `skills/fankeel-survey/SKILL.md`、`agents/fankeel-brain.md`、`lib/stages.js`（survey brain 的 brief 怎麼要求列出模組；漏模組的機制）
- 近期 survey 與 design 的產出：`docs/90-agent/records/` 底下近兩週的 `survey.md`、`design.md`；`.fankeel/build/task-*/survey.md`、`design*.md`；若能從使用者後來的指點（transcript 裡 gate 的 Other 回答、tune 請求）找出「漏了哪個模組」「被指點了什麼 UX 問題」的實例，列出 2–4 個
- `C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl`：design 站主控的 effort 與模型、mockup 的 effort
- `git log` 對 `skills/fankeel-design`、`skills/fankeel-survey`、`agents/fankeel-brain.md`、`agents/fankeel-mockup.md`、`lib/stages.js`、`.fankeel/profile.json` 的近兩個月變動
- 判決 83 全文與 `docs/90-agent/judgements/` 裡談 design 品質、mockup、UX 的既有判決
- `docs/90-agent/reference/subagents.md`

## 開放題的作法

這題是開放題。請先把名詞換成動詞（例如不是「design 站」而是「想像使用者、走一遍流程、找卡住的地方、提出取捨」；不是「survey」而是「盤點、比對、找漏」），再從其他領域借一兩個做法當候選，標明借的是哪個做法（例如 UX 研究的 persona／job story、服務設計的 journey map、可用性測試的 cognitive walkthrough、稽核的 checklist 對帳）。借的是做法，不是角色扮演。最後仍收斂成一個 `pick:`。

## 外部查證（需要時派 `fankeel:fankeel-researcher`）

- 有沒有公開資料指出 Opus 5.5 在 medium effort 下的「創意／設計／同理使用者」類輸出比 Opus 5、4.x 差，或 Fable 5.2 在這類任務明顯較好（標明 effort）。查不到就說查不到。

## 怎樣算回答

- 兩個症狀分開判根因：survey 漏模組、design 缺人本思考。每個都說是模型、effort、還是規則／brief，附證據（path:line 或實例）。
- 若 pick 動到模型或 effort，給出花費倍數（沿用判決 83 的算式）與額度風險。
- 若 pick 動到規則，列出要改的檔案與要加的句子或檢查項，以及如何驗證改了有效（例如下一次 design gate 前檢查什麼）。
- 要使用者才能定的，放進 `ask human:`。

## 答案的形狀

依 fankeel-judge 的七個欄位回答，`ask human:` 放最後（沒有就寫 `nothing`），接著 `## 白話`（繁體中文，600 字以內），再接 `## Summary`。Summary 內放一張對照表：每個選項對兩個症狀各自的效果、花費倍數、風險。

## Answer

pick: E — 模型和 effort 都先不動，改規則：design 一判定「這題有畫面」就必寫誰在用、何時用、怎麼走，並在 gate 前照著走查一遍（不再看 survey 的 `users:` 行）；survey 加一行對照專案地圖的模組對帳。design 調高 effort 與 survey brain 升 opus 留作量到再做的第二步，design 改 Fable 不做。
why: design 的缺口在規則。step 1 只問 "Purpose, constraints, success criteria"（skills/fankeel-design/SKILL.md:45），角色流程表只在 survey 報告有 `users:` 頁時才做（:81），gate 前五項自查全在查文件（:268-272）。近期三個畫了示意頁的任務，survey 都寫 `users: none`，這段規則因此沒啟動；16 份近期 design 沒有一份寫誰在用。
why: 模型和 effort 在查得到的期間沒有變。10-11 到 11-12 主控全是 Opus 5.5 medium，mockup 106 次全是 Opus 5.5 high，survey brain 自 commit 549f65d93（09-22）起是 Sonnet。設計被糾正的比例兩期持平（5/54 對 7/73）。mockup 已在 high 仍沒想到使用者，所以調 effort 沒有證據支持。
why: survey 漏模組是機制問題。搜尋詞由 brain 自選，沒有對照地圖逐一交代的步驟（skills/fankeel-survey/SKILL.md:361），gate 前沒有第二眼，後面各站也不攔。8 個任務比對出 3 例，確定的只有 1 例，而且那一例是使用者在 design gate 追加的畫面。
why: 公開資料查不到 Opus 5.5 medium 在設計或同理上較差，也查不到 Fable 5.2 較好。官方通則是「要模型多做，就明講」。
why: 其餘選項今天只部分可達：`agent.<name>.model` 只認 agent 名（lib/agentfile.js:16），skill 的 `effort` 只管當回合。10-11 以前的 transcript 已不在磁碟上，「之前」無法比對。
would flip if: 規則改完後的五個有畫面任務，使用者仍在兩個以上的 design gate 提醒「給誰用、怎麼走」→ design 期間加 Opus 5.5 high（整件約 ×1.01–×1.04，估算），仍不行才試 Fable 5.2（整件至多 ×1.11，Fable 週額度上限 50%）。
would flip if: 對帳上線後八個任務仍有兩個以上在後面的站冒出 survey 沒列的既有模組，或使用者確定漏模組從九月下旬就開始 → lib/stages.js:791 把 survey 列入 `model: opus`（survey brain 花費 ×2，佔整體多少沒有量）。
unread: 2026-10-11 以前的 transcript（磁碟上沒有）；`docs/90-agent/reference/subagents.md` 第 707–1192 行只 grep 沒通讀；design 的規則模組除 `rules/operate.md` 外只 grep；`docs/90-agent/records/task-*` 讀者是從 `.fankeel/build/task-*` 與 `docs/99-archive` 讀的，10-13 到 11-06 的 design 沒開；`hooks/gate.js`、`lib/handoff.js`、`skills/fankeel-audit/SKILL.md` 沒開；Claude Code 2.1.295–2.1.321 的更新內容沒讀，只有版本日期。
delegated: skills/fankeel-design/SKILL.md、design-guide.md、rules/operate.md、agents/fankeel-mockup.md、agents/fankeel-render-reviewer.md、scripts/design-lint.js（opus）；skills/fankeel-survey/SKILL.md、agents/fankeel-brain.md、agents/fankeel-reader.md、lib/stages.js（sonnet）；`.fankeel/build/task-*/survey.md` 與 `design*.md`、docs/99-archive 的設計 spec、docs/90-agent/todo 四檔（sonnet）；`C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl` 使用者原話（sonnet）；同一批 transcript 的模型、effort、版本與 subagent meta，加 `C:/Users/user/.claude/settings.json`（sonnet）；git log／blame／show 於 design skill、survey skill、brain、mockup、reader、lib/stages.js、.fankeel/profile.json（sonnet）；docs/90-agent/judgements/ 判決 83 全文與六份既有判決、83-research-2、83-research-3（sonnet）；docs/90-agent/reference/subagents.md、.fankeel/profile.json、lib/agentfile.js、lib/profile.js、docs/01-guide/profile.md（sonnet）；網路查證寫入 .fankeel/build/ask/84-research-1-design-empathy-effort-model-prompt.md（researcher，sonnet）；ask human 冷讀（sonnet）。
checklist: 1 design 規則有沒有要求想使用者、gate 前自查列什麼 — answered；2 survey 怎麼列模組、哪裡會掉 — answered；3 近期 survey／design 產出與漏失實例 — answered（退步量不出來；漏模組 8 題中 3 例，確定 1 例）；4 transcript 裡使用者的糾正實例與前後頻率 — answered（只有 10-11 之後）；5 transcript 的模型、effort、版本時間線 — answered（10-11 之前答不了）；6 git log 找時間吻合的變動 — answered；7 判決 83 與既有 design／UX 判決 — answered；8 subagents.md 與 profile 的槓桿是否可達 — answered；9 網路查證 — answered（模型比較查不到；effort 與 skill frontmatter 查到）；cold read: 重寫一次。
ask human:
  - q: 設計關卡是 fankeel 流程裡動工前的那一關：它決定做法，並畫一張假畫面（示意頁）給你看。這次要先改這一關的說明書，讓它畫圖前先寫出誰在用、什麼時候用、一步一步怎麼走。說明書改完後，要不要再做一次並排比較？做法是同一個畫面用三種設定各畫一張，三張擺在一起給你挑。三種設定是現在的 Opus 5.5 medium、Opus 5.5 調到 high、換成 Fable 5.2 medium。medium 和 high 是思考力道，也就是模型每一步願意花多少力氣想；調高會比較慢、比較貴。
    option: 做一次並排比較 → 先改說明書；等每週用量重置後，同一個畫面用三種設定各畫一張；你挑出最懂使用者的那張，再依結果決定設計關卡要不要長期調高思考力道或換模型
      pro: 你會親眼看到三張示意頁的差別，換不換模型不必再靠感覺。
      con: 同一個畫面你要等三次，訂閱用量大約多花兩次設計關卡的份。這週的七天用量條已經到 91%，所以要等重置後才做得了。
    option: 不比，只改說明書，接下來五個有畫面的任務照常做 (assumed)
      pro: 你不必多花用量。下一個有畫面的任務，設計稿開頭就會多出誰在用、什麼時候用、一步一步怎麼走。
      con: 如果改完後你在設計關卡還是得自己提醒「這是給誰用的」，你要到那時候才回頭試模型。這樣你會晚一到兩週才知道答案。
    reason: 公開資料查不到哪個模型或哪種思考力道比較會替使用者著想。倉庫裡的紀錄只數得出你糾正了幾次，沒辦法替你判斷哪一張示意頁比較好用。這件事要你看了圖才知道。

## 白話

先不換模型，也不調高思考力道。要改的是 fankeel 自己的兩份說明書：設計那一關畫圖前必須先寫出誰在用、什麼時候用、一步一步怎麼走，畫完再照著走一遍；盤點那一關要對著專案地圖，一個模組一個模組交代有沒有動到。
這就像請人設計店面，委託單只問用途、限制、驗收標準，沒有一欄問客人是誰、從哪個門進來。設計師照單交件，所以你提醒了他才畫得好。
我查到三件事。這一個月主控一直是 Opus 5.5 medium，沒有變過。畫示意頁的那個 agent 一直是 Opus 5.5 high，它已經用高力道在想，還是沒有想到使用者。你糾正設計的比例前後差不多，大約每十次設計提問一次。
最近三個後來畫了示意頁的任務，盤點報告都先寫了「這題沒有畫面，不整理使用者」。設計那一關的流程規則因此整段沒有啟動。
漏模組也是同一種原因：盤點現在是想到哪個詞就搜哪個詞，沒有清單可以對，後面各關也沒有人攔。
公開資料查不到 Fable 5.2 比較會替使用者著想。規則改完如果還是不行，下一步先調高力道，最後才換模型。

## Summary

### 先把名詞換成動詞

- 「design 站」要做的事是：想像誰在用、照著流程走一遍、找出卡住的地方、提出取捨。
- 「survey」要做的事是：盤點、對帳、找漏。

現在的規則把這兩站寫成「產出一份文件並通過檢查」。規則裡查文件的項目很多，沒有一項查「人」。

### 症狀一：design 不主動想「給誰用、怎麼用才順」— 根因是規則，不是模型或 effort

規則怎麼寫（設計規則讀者，opus；我抽查了前三項，原文相符）：

- skills/fankeel-design/SKILL.md:45，step 1 的提問類別只有 "Purpose, constraints, success criteria"，沒有「誰」。
- skills/fankeel-design/SKILL.md:81，"Flow before screens. Where the survey report has a `users:` line, read that page ... before anything is drawn"。角色與流程表（:83）綁在 survey 的 `users:` 上。
- skills/fankeel-design/SKILL.md:268-272，gate 前的自查五項是 Placeholders、Internal consistency、Scope、Ambiguity、Against the project。五項都在查文件。
- skills/fankeel-design/rules/operate.md:13 有一句 "Before any pixel, write down who opens this screen, the verb they came to finish"，但這個檔只在選到 operate 模組時才載入。常駐的 design-guide.md:31 只說 "the surface, who looks at it"。
- agents/fankeel-mockup.md:40，mockup 只在 "Where the prompt names a user map" 時才讀使用者地圖。mockup 的 prompt 不是程式組的（lib/profile.js:739-747 只帶 skills 與路徑），所以主控沒寫就沒有。
- 沒有任何 lint 要求 design.md 有使用者或流程段落（scripts/design-lint.js:3-7 只查 mockup 的 CSS）。reviewer 查的是角色乘區塊的矩陣、狀態、溢出，沒有一個查步驟順序或卡點。

為什麼規則存在卻沒啟動（我自己用 Bash 補查的一環）：

- 近期三個畫了示意頁的任務，survey.md 的 `users:` 行全是 none：
  - .fankeel/build/task-20261107T230812/survey.md:61「users: none — 這是 TODO 盤點，沒有新的前端面向要建 user map」
  - .fankeel/build/task-20261111T131810/survey.md:19「users: none — 無前端」
  - .fankeel/build/task-20261111T232250/survey.md:49「users: none — …沒有新增畫面（…若做 station 入口，再於 design 補）」
- 三題後來都在 design 畫了 station 或 gate 的畫面。design 自己判定「這題有畫面」（SKILL.md:76-79），但流程表看的是 survey 那一行，沒有「survey 說 none、design 卻要畫」時的補做步驟。
- 產出面：近期 16 份 design（11-07 到 11-12）沒有一份寫誰在用、什麼情境、一步步怎麼走（產出讀者）。其中 UI 任務只有 3 份，其餘 13 份不是前端。
- 2026-11-03 的判決（docs/90-agent/judgements/2026-11-03-saas-design-workflow.md:76-78）已經診斷過「角色在設計端斷鏈」，修法在 commit dc9aa698d 落地。但它做成「有使用者地圖才啟動」，所以對 fankeel 自己的畫面沒有作用。

模型與 effort 的時間線（transcript 讀者與 git 讀者；我抽查了 commit 549f65d93 與一行 effort 欄位）：

- 現存 transcript 只涵蓋 2026-10-11 到 11-12。主控 37,819 輪幾乎全是 Opus 5.5、effort medium；11-12 有 35 輪 low。期間內沒有任何模型或 effort 的變動。
- mockup 106 次派送全部跑 Opus 5.5、effort high（agents/fankeel-mockup.md:5-6，自 commit 27f2f528c 09-26 建立後沒改過）。畫圖的 agent 已經在 high，仍然沒有想使用者。這是「調高 effort 不是槓桿」最直接的證據。
- 使用者糾正設計的次數：10-25 到 11-12 約 5 次，設計提問 54 次；10-11 到 10-24 約 7 次，設計提問 73 次。兩期都約一成，看不出上升。11-04 之後沒有任何一則糾正設計的訊息。這個數字是 regex 加人工挑的，只算近似。
- skill 的字數是增加的，不是被刪：design SKILL 從 09-15 的 1,586 字到現在 2,746 字，design-guide 從無到 2,093 字。11-05 與 11-07 的瘦身我看了 11-07 兩個 commit 的 diff，只是把句子縮短，沒有刪掉使用者或流程的要求。
- 推論（沒有證據能直接證明）：使用者感覺「之前沒這麼差」，比較可能的解釋是任務組成變了。10 月中的任務本身就是畫面重做（10-21 單日 36 次 mockup），注意力都在畫面上。11 月的畫面是掛在 hooks、lib 任務上順帶加的，survey 寫 none，就沒人問誰在用。

查不到的部分要明說：

- 10-11 以前的 transcript 不在磁碟上。lib/prices.js:30 的註解寫 Opus 5.5 是 2026-09-24 加入、當天的 transcript 都帶它。所以主控大約在 09-24 從 Opus 5 換到 Opus 5.5，和 brain 改 Sonnet（09-22）在同一週。
- Opus 5 的預設 effort 是 high，Opus 5.5 是 medium（研究檔第 2 列）。如果使用者說的「之前」是九月下旬以前，那麼「Opus 5 high 變成 Opus 5.5 medium」是一個我無法排除的候選原因。這正是 ask human 那題並排比較想驗的東西。
- Anthropic 的說法是 Opus 5.5 medium 在 coding 與 knowledge-work 評測上不輸 Opus 5 high；沒有任何一頁談設計或同理。

### 症狀二：survey 漏模組 — 根因是機制，Sonnet 是次要嫌疑

- skills/fankeel-survey/SKILL.md:361，"Nothing declares a file list: the files this task touches are recorded as the edits land."（我抽查，原文相符）
- 流程是讀地圖（:56）、看目錄（:109）、用詞掃描（:137）。搜尋詞由 brain 自己選，skill 沒說怎麼推導。沒有被詞或目錄點到的模組就不會出現。
- `survey.js --affected <file>`（:174）列在可選的重跑裡，不是必做。
- gate 前沒有第二眼：lib/stages.js:225-234 的 survey 規則只派讀者；唯一的檢查（SKILL.md:259）驗的是引用的行是真的，不驗清單完整。
- 後面的站也不攔：design 對的是 .fankeel/map.md，不是 survey.md（lib/stages.js:261）。
- 報告上限：brain 自己的字 120 字以內（SKILL.md:472、lib/stages.js:233）。
- 誰在跑：brain 是 Sonnet 5.5 medium，103 次 survey 派送全部如此，10-14 起前後一致。commit 549f65d93（2026-09-22）把 brain 從 opus 改成 sonnet，同一個 commit 讓 design 與 plan 的 brain 才帶 `model: opus`（lib/stages.js:791，我抽查相符）。

實例（產出讀者與 transcript 讀者）：

1. task-20261111T131810（plan 交接那一題）：survey 完全沒提 station。spec 寫「station 攔截摘要（使用者在 design 關卡追加）」（docs/99-archive/2026-11-11-plan-handover-design.md:22，我抽查相符）。這一例照 spec 自己的話是使用者追加範圍。使用者會感覺成「survey 沒想到這個資訊也該出現在 station」。
2. task-20261111T232250（TODO 批次）：掃描只跑了 `survey.js schema-redline taskcard` 兩個詞；design 後來動到 lib/board.js、lib/flows.js、lib/gatepage.js 等，survey 沒列。部分是使用者決定後範圍變大。
3. task-20261110T230858：survey 沒列 skills/fankeel-land/SKILL.md 與 docs/01-guide/what-runs.md，audit 才修到 land skill 的過期句子。
4. 10-27 一則 gate 寫「只補 layout.md 漏列的 board、chartroom、weekly 並重跑 map」。這是地圖漏列，由系統自己發現。

transcript 裡沒有任何一則使用者訊息直接說 survey「漏」。讀者歸在 survey 的兩則（10-25「少了語音輸入 STATION」「手機板那邊也還沒」）其實是 design 沒帶到已登記的 TODO。所以這個症狀的證據是產出比對：8 題中 3 例，確定 1 例。

為什麼不先升 opus：Sonnet 這個釘選已經七週，使用者說的是「近期少數」，時間對不上。機制本身和模型無關：沒有對帳，換誰選詞都可能漏，而且漏了沒人看得見。

### 從別的領域借的做法

- 借自可用性檢查的 cognitive walkthrough（認知走查）：挑最常做的那件事，從入口畫面一步一步走。每一步問三件事：下一步的控制項不用捲動或開選單就看得到嗎、它的字說得出它做什麼嗎、做完畫面看得出成功了嗎。借的是逐步檢查表，不是角色扮演。
- 借自產品研究的 job story：每個畫面一句「在什麼情況下，誰想做什麼，為了什麼」。一句話就逼出誰、何時、為何。
- 借自稽核的對帳（reconciliation）：清單要和一份獨立的總表對過，每一列標「動到、沒動到、沒查」。沒寫出來的遺漏沒人看得見；寫成「station：沒動到」，使用者在 survey gate 一眼就能說「不對，這個也要」。

### 選項對照表

| 選項 | 對 survey 漏模組 | 對 design 缺人本思考 | 花費倍數 | 風險 |
|---|---|---|---|---|
| A 主控只在 design 調高 effort | 無效。survey 在 Sonnet brain 跑，不在主控 | 沒有證據。mockup 已是 high 仍沒想使用者；公開資料沒有把 effort 連到同理 | high：整件約 ×1.01–×1.04（判決 83 的估法：output 每多五成主控約多 0.14，主控佔 28%；上限假設主控每一輪都是 design）。xhigh 沒有實測，上看 ×1.10 以上 | fankeel 沒有只在一站調主控 effort 的機制，要使用者手打 `/effort`。skill frontmatter 的 `effort` 只管當回合，且有未證實的回報說模型自己叫 skill 時不生效 |
| B design 改 Fable 5.2 | 無效 | 沒有證據。查不到 Fable 5.2 在這類任務較好；Anthropic 建議先用 Opus 調高 effort，不夠才換 | 主控的 design 輪次 ×1.39；整件至多 ×1.11；design 站本身約 ×1.08（主對話佔 design 站花費約兩成）。中途換模型要重寫快取，另有一次性花費（我自己的推估，沒量） | 七天額度條 11-12 已 91%，Fable 週上限是共用池的 50%。把 design 放進 `stage.agents` 會變成 opus brain 跑而且畫不了 mockup，所以只能手打 `/model` |
| C 改規則 | 補上機制：對帳讓遺漏在 survey gate 就看得見 | 補上已證實的洞：三題有畫面的任務三題都因 `users: none` 跳過流程規則 | 約 ×1.00。走查併入已有的 render-reviewer 派送，不加 agent | survey 規則有位元組預算（lib/stages.js:235 的 2760，:790 的 2400 上限），11-07 兩個 commit 就是在修超預算，新增的句子要從別處省。必填欄位沒人查會變成樣板字，所以要配走查與 gate 檢查 |
| D survey brain 升 opus | 可能選詞較好，機制不變 | 無效 | survey brain ×2（Sonnet 5.5 每百萬 token 2/10，Opus 5.5 是 4/20，每一項都剛好兩倍，lib/prices.js:46,52）。survey 佔整體多少沒有量 | profile 的 `agent.fankeel-brain.model=opus` 會把 survey、build、verify、audit 全部一起升（期間內 103＋346＋127 次派送），只升 survey 要改 lib/stages.js:791 |
| E（本判決）C 為主，A 與 D 設觸發條件，B 不做 | 同 C；不夠再加 D | 同 C；不夠再加 A | 現在約 ×1.00 | 見 C。若使用者記得的「之前」在九月下旬以前，模型因素要靠並排比較才排除得了 |

### 要改的檔案與要加的句子（design）

1. skills/fankeel-design/SKILL.md:81 — 把啟動條件從 survey 的 `users:` 行改成 design 自己的「這題有畫面」判定。建議文字：
   "**Flow before screens.** Once you decide this is frontend work, design.md opens with `## Use`, whatever the survey's `users:` line says: one job-story line per screen — `When <situation>, <who> wants to <verb>, so that <outcome>` — then the role table below. Where `users:` names a page, read it; where it says `none`, write the roles from the request and mark them `assumed` for the gate to correct."
2. skills/fankeel-design/SKILL.md:45 — step 1 加一句："For a screen, ask who opens it and in what situation before asking about constraints."
3. skills/fankeel-design/SKILL.md:268-272 — 自查加第六項："**Use** — for frontend work: `## Use` is filled, every step of the most frequent task has a walkthrough row in mockup-review.md, and no `stuck:` row is left without a fix or a stated trade-off."
4. skills/fankeel-design/SKILL.md:125-127（讀者引用，我沒抽查）與 agents/fankeel-mockup.md:40 — mockup 的 prompt 必須原文帶 `## Use`；mockup 那句 "Where the prompt names a user map" 改成 "The prompt carries the `## Use` block; a frontend prompt without one is returned with one line asking for it, nothing drawn."
5. agents/fankeel-render-reviewer.md（:82-88 附近，讀者引用）— 加走查："Walk each role's most frequent task through the shot from its entry screen. One row per step: `| step | control visible without scrolling or opening a menu | label says what it does | screen shows it worked |`. The first `no` is `stuck: <step> — <what is missing>`."
6. skills/fankeel-design/design-guide.md:31 — 把 rules/operate.md:13 那句的內容搬進常駐的 guide：在 "who looks at it" 後面加 "the situation they open it in and the verb they came to finish"。
7. design gate 的檢查（`quality:` 行在哪裡被擋，沒有讀者開過 hooks/gate.js 與 lib/handoff.js，動手前要先確認位置）：gate 帶 `quality:`（代表畫了 mockup）而 design.md 沒有 `## Use` 標題時退回。

### 要改的檔案與要加的句子（survey）

1. skills/fankeel-survey/SKILL.md 掃描之後、寫報告之前（:137 之後）加對帳："Reconcile before the report: every module row of `.fankeel/map.md` lands in one of three lists — `modules: touched <…>; not touched <…>; not checked <… — why>`. `not touched` needs a scan term or an `--affected` run that could have found it."
2. skills/fankeel-survey/SKILL.md:174 — `survey.js --affected <file>` 從可選改成：預期會改到的每個檔都要跑一次。
3. lib/stages.js:237-251 的報告範本與 SKILL.md:455-469 — 加 `modules:` 一列；gate 的結構檢查把它當成和 `skipped:` 一樣的必填列。新增的字要在 lib/stages.js:235 的預算內。
4. 量測用的後攔：audit 把這題實際改到的路徑對 `modules: touched`，印 `survey-miss: <module>`。skills/fankeel-audit/SKILL.md 沒有讀者開過，這一條是提議。

### 怎麼驗證改了有效

- design：接下來五個 gate 帶 `quality:` 的任務。看三件事：design.md 有 `## Use`，而且寫在第一次派 mockup 之前；mockup-review.md 有走查列；使用者在 design gate 的自由回答裡，糾正「給誰用、怎麼走」的次數。基準是 54 次設計提問 5 次、73 次 7 次，而且 3 份 UI design 有 0 份寫了誰在用。目標是 5 份都有 `## Use`，這類糾正不超過 1 次。
- survey：接下來八個任務。看 `modules:` 行 8 份都在，audit 的 `survey-miss:` 不超過 1 題。基準是 8 題比對出 3 題。
- 兩個「would flip if」的門檻就是這兩組數字。

### 各選項今天做不做得到（槓桿讀者；我抽查了 lib/agentfile.js:16）

- `AGENT_KEY = /^agent\.([a-z][a-z0-9-]*)\.(model|effort)$/`：只能用 agent 名當鍵，沒有以站為鍵的設定。
- profile 現值：`stage.agents = survey,plan,build,verify,audit`；`design.mockup = opus`；`design.skill` 未設；沒有任何 `agent.fankeel-brain.*`。
- fankeel 沒有任何機制在某一站改主控的模型或 effort；skill 的 frontmatter 沒有 `model:` 或 `effort:`。
- Claude Code 官方文件（研究檔第 7、8、9 列）：skill frontmatter 支援 `model` 與 `effort`，效力是「當回合剩餘部分」；agent frontmatter 支援兩者，agent 執行期間有效；主控可用 `/effort`（滑桿按 `s` 只改本次 session）。
- 既有判決：2026-11-11 的 design-stage-agent-redesign 判 design 留在主對話；11-04、11-08、11-09 三份判 impeccable 只手動用、taste-skill 只用在 landing。本判決沒有推翻這些。

### 網路查證（研究檔 .fankeel/build/ask/84-research-1-design-empathy-effort-model-prompt.md，開了 11 個來源）

- 查不到：沒有任何打開過的來源說 Opus 5.5 medium 在創意、設計、同理上比 Opus 5 或 4.x 差，也沒有說 Fable 5.2 明顯較好。找到的只有兩篇廠商部落格的觀感，比的是別的版本，沒標 effort，也沒測同理。
- 查到：官方提示指南寫 "If you want Claude to do more than the task strictly requires, explicitly request it"，適用範圍含 Opus 5.5 與 Fable 5.2。Fable 5.2 的頁面有一句話的框架把某行為從不到一成拉到約七成五的實測。這是「明講」這個槓桿最強的公開依據，但沒有一頁專門測「替使用者著想」，所以是類推。
- 我核對的是研究檔的列與讀者摘要一致；我沒有網路工具，沒有回頭對網頁原文。

### 抽查結果

九個讀者各抽一處，原文都和讀者說的一致：SKILL.md:45、:81、:268-272；survey SKILL.md:361；lib/stages.js:791；plan-handover spec 第 22 行；transcript 4ace4d5d 裡「少了語音輸入 STATION」；transcript 的 `"effort":"medium"`；commit 549f65d93 的 diff；2026-11-03 判決第 76-78 行；lib/agentfile.js:16；研究檔第 7 列。

兩處要補充：

- git 讀者說 11-07 兩個瘦身 commit（4a80fb334、1c48567c3）的文字沒讀。我讀了，只是縮短句子，`users:` 列與「gate 前先審一次」的規則都還在。
- 我第一次用 Grep 找 survey.md 的 `users:` 行回傳零筆，原因是 `.fankeel/build` 被 git 忽略。改用 Bash 的 grep 才找到：11 月的 62 份 survey.md 有 48 份帶 `users:`，三個 UI 任務的三行都是 none。以 Bash 的結果為準。

冷讀：讀者能正確復述問題、兩個選項的後果與問使用者的理由，但說不出「設計站」和「規則」指什麼。我改寫一次，在題目開頭補上這兩個詞的白話說明，並把句子切短。

### 已寫進 context.md 的事實（六條）

skills/fankeel-design/SKILL.md:45；skills/fankeel-survey/SKILL.md:361；lib/agentfile.js:16；agents/fankeel-mockup.md:5；lib/prices.js:52；.fankeel/build/task-20261111T232250/survey.md:49。設計規則讀者自己那次 `context.js add` 被權限擋下，沒有寫入；上面六條是我寫的。

### 相關檔案（絕對路徑）

- F:\ymlab\fankeel\skills\fankeel-design\SKILL.md
- F:\ymlab\fankeel\skills\fankeel-design\design-guide.md
- F:\ymlab\fankeel\skills\fankeel-design\rules\operate.md
- F:\ymlab\fankeel\agents\fankeel-mockup.md
- F:\ymlab\fankeel\agents\fankeel-render-reviewer.md
- F:\ymlab\fankeel\skills\fankeel-survey\SKILL.md
- F:\ymlab\fankeel\lib\stages.js
- F:\ymlab\fankeel\lib\agentfile.js
- F:\ymlab\fankeel\lib\prices.js
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-12-controller-fable-medium-cost.md
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-03-saas-design-workflow.md
- F:\ymlab\fankeel\docs\99-archive\2026-11-11-plan-handover-design.md
- F:\ymlab\fankeel\.fankeel\build\ask\84-research-1-design-empathy-effort-model-prompt.md
- F:\ymlab\fankeel\.fankeel\build\task-20261112T021517\context.md

## 人類的回答

answered: 2026-11-12T03:01:26.006Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 設計關卡是 fankeel 流程裡動工前的那一關：它決定做法，並畫一張假畫面（示意頁）給你看。這次要先改這一關的說明書，讓它畫圖前先寫出誰在用、什麼時候用、一步一步怎麼走。說明書改完後，要不要再做一次並排比較？做法是同一個畫面用三種設定各畫一張，三張擺在一起給你挑。三種設定是現在的 Opus 5.5 medium、Opus 5.5 調到 high、換成 Fable 5.2 medium。medium 和 high 是思考力道，也就是模型每一步願意花多少力氣想；調高會比較慢、比較貴。 | 不比，只改說明書，接下來五個有畫面的任務照常做 | 做一次並排比較 | 先改說明書；等每週用量重置後，同一個畫面用三種設定各畫一張；你挑出最懂使用者的那張，再依結果決定設計關卡要不要長期調高思考力道或換模型 |
decision: 照 做一次並排比較 → 先改說明書；等每週用量重置後，同一個畫面用三種設定各畫一張；你挑出最懂使用者的那張，再依結果決定設計關卡要不要長期調高思考力道或換模型

## 後續紀錄

followup: 2026-11-15，design 模型並排比較（[design-16](../todo/design-16.md)），在任務 task-20261115T061851（TODO 全表盤點）的 design 關做。

做法：同一份 brief（Desktop 右側 Pane 每個可按目標的四種狀態，F1 到 F5 五條流程），三個設定各畫一張示意頁，盲測標 A、B、C，使用者挑完才揭曉哪張是哪個設定。

| 標記 | 設定 | 示意頁 |
|---|---|---|
| A | Opus 5.5 medium（現況） | .fankeel/build/2026-11-15-pane-states/mockup-a.html |
| B | Opus 5.5 high | .fankeel/build/2026-11-15-pane-states/mockup-b.html |
| C | Fable 5.2 medium | .fankeel/build/2026-11-15-pane-states/mockup-c.html |

結果：使用者看了三張，說感受不出差異，Pane 的樣子挑 A。三張的 render reviewer 走查 F1 到 F5 全部 ok（讀截圖與 HTML，沒有在瀏覽器裡真的點），三張都判 polish（.fankeel/build/task-20261115T061851/mockup-review.md）。

為什麼差不多：brief 把顏色、字型和圓盤都綁在現有程式上，所以三張只差細節。A 的圓盤和現有程式一模一樣；B 改了 brief 釘住的黑色（INK 用 #121212，brief 釘 #000000）；C 寬度寫死（Pane 固定 576px，320px 與約 280px 時整塊橫捲）。規則模組列出的三張共同問題有十條（例如邊框對比不到 3:1、灰字不到 4.5:1、選中的 tab 和 Open station 同一個實心底色、圓盤掃描線無限轉），各張多出的只有兩到七條。

決定：維持現況。design 關照舊用 Opus 5.5 medium，不調高 effort，也不換 Fable 5.2。

仍然有效的：上面第一條 `would flip if`（規則改完後的五個有畫面任務，使用者仍在兩個以上的 design gate 提醒「給誰用、怎麼走」）不變。這次只比了一個畫面，而且 brief 釘得緊，比到的是同一份規格下的細節；到那時再比，brief 只給 `## Use` 與資料表，不釘顏色與元件。
