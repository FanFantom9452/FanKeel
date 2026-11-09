---
judged: 2026-11-09T09:46:31.206Z
model: fable
agent: fankeel-judge
task: "判斷：FANKEEL 能否全部交由 AI 管理評估"
session: 8ad9b25d-70e1-4d0c-8253-b9effba0f4bb
stage: survey
human: yes
---

# Brief 69 — FANKEEL 能不能全部由 AI 管理、評估

## Question

# Brief 69 — FANKEEL 能不能全部由 AI 管理、評估

html: yes

## What the user said (verbatim)

> 深度分析當前所有 FANKEEL 有辦法全部由你管理評估嗎? 不清楚的和我討論

The sentence is short and has real ambiguity. Do not silently pick one reading. "你" is the AI running the session (the controller, plus judges, reviewers, retro). "全部" and "管理評估" are unspecified. Likely readings:

1. **Run it**: the AI operates the fankeel product day to day — every task, TODO, session and release — with the human no longer answering gates.
2. **Govern it**: the AI decides what fankeel should become — which TODOs live or die, what gets cut, which outside tools to borrow, and whether a change was worth it.
3. **Assess it**: the AI can measure and judge fankeel's whole current state — is it healthy, are its parts earning their cost — and report, with the human still deciding.

"不清楚的和我討論" means: whatever cannot be settled from the repo must come back through `ask human:`, as real questions. Use them for what only the user knows (what is tiring them, what they want to stop doing, what risk they accept). Do not use them for anything the repo answers.

## Question

As fankeel stands today (plugin 0.184.2), how much of managing and evaluating it can the AI actually take over — split by area — and what is the one next move?

## Options

A. **Full handover possible now**: the AI can manage and evaluate all of it; gates become optional.
B. **Handover by area**: name, area by area, what the AI can own now, what it can own after a named, buildable change, and what has to stay with the user — and why.
C. **Assess only**: the AI can evaluate everything and report, but management stays with the user.
D. **Not yet in any useful sense**: the evaluation signals are too weak; name what is missing first.
E. Something else.

## The areas to split by, at least

- Task flow: stages, gates, `away` / `preanswer`, hard stops
- Backlog: `docs/90-agent/todo/`, the TODO inventory
- Quality: suite, evals, bench, mutation, adversary review, render review
- Documents: audit, docs-check, the map
- Releases: version bump, plugin update, push to both remotes
- Spend and models: profile, model choice, station costs
- Parallel sessions: live neighbours, the shared checkout, stale entries
- Evolution: retro, retro-all, the many outside-idea judgements, what to adopt
- Taste: UI and design judgement, including what the AI cannot see

## The central test

Evaluating a thing requires evidence that does not come from the thing being evaluated. For each area, identify **who checks the checker**. Be strict about these:

- An AI wrote the code, an AI reviewed it, an AI wrote the tests, an AI judges the result: where is there a signal that is independent of the model? Which signals are mechanical (suite, mutation, lint, hook refusal, real usage counts, real money), and which are one model's opinion of another?
- Does fankeel have outcome data at all — did past changes actually help? Check what `evals`, `bench`, `docs/90-agent/reports`, `docs/90-agent/records` and `.fankeel/sessions` can really answer. Report the numbers you find. Do not assume they exist.
- Count how often the human actually changed the outcome at a gate, as far as the records show. How often did the user pick something other than the recommended option, and what did those overrides catch? If the data cannot say, state that, because that itself decides how much a gate is known to be worth.
- How many of the 124 judgements led to landed changes, and how many were later reversed? A sample is fine; say it is a sample.

## Material and where to read

Send `fankeel:fankeel-reader`s; group as you see fit (the brief's `inflight` line applies). The source tree is `F:\ymlab\fankeel` (working copy, has other sessions' uncommitted work). The installed plugin is `F:\ymlab\fankeel-dist`.

- Hard stops and handover machinery: `docs/90-agent/reference/enforcement.md`, `hooks/gate.js`, `scripts/gate-check.js`, `lib/stages.js`, `task.js away` / `preanswer`, `docs/90-agent/reference/drive.md`.
- Backlog: `docs/90-agent/todo/`, `docs/90-agent/reference/todo.md`, the live "TODO 全表盤點" session's output under `.fankeel/build/task-20261108T222758/`.
- Quality signals: `docs/90-agent/reference/evals.md`, `evals/`, `bench/`, `.fankeel/suite.json`, `.fankeel/audit.json`, `.fankeel/verify/`, `docs/90-agent/reference/sources.md`.
- Outcomes: `docs/90-agent/records/`, `docs/90-agent/reports/`, `docs/90-agent/judgements/` (with `git log`), `.fankeel/sessions/`, `.fankeel/bundles/`, `.fankeel/imports/`.
- Direction and reasoning: `docs/90-agent/reference/improvement-brief.md`, `docs/90-agent/reference/model-choice.md`, `docs/02-architecture/users.md`, `docs/01-guide/design.md`.
- Memories, for what the user has already told the AI (`C:\Users\user\.claude\projects\F--ymlab-fankeel\memory\`): `fankeel-release-every-change.md`, `fankeel-whole-suite-direction.md`, `fankeel-shared-checkout-branches.md`, `inflight-unlimited-agents-decide.md`.

Read-only. Seven other sessions are live in this checkout; do not stage, commit or run anything that writes. Use `git log` and the scripts' read verbs only, and do not start the station or run the full suite.

## Open-ended: widen before converging

Swap the nouns for verbs first: not "who manages fankeel" but "who notices a problem, who decides it matters, who changes the thing, who confirms it got better, who can stop it". Score the AI and the user on each verb.

Then add one or two candidates from another field, naming the practice borrowed. Two worth considering, or replace them with better ones:

- Aviation's autoflight modes and authority limits: the system flies, the crew monitors, and specific transitions always return to a human.
- Financial audit's separation of duties and independent auditor: the preparer may not be the sign-off, and sampling is declared.

Borrow the practice, not a role-play. The output still converges to one `pick:`.

## What counts as an answer

- A `pick:` among the options, with the area-by-area table in `## Summary`: area, who can own it now, what it rests on (mechanical signal or model opinion), what change would move it, what stays human.
- One named next move, buildable, with what would prove it worked or failed.
- Numbers cited with their source path; anything unmeasured labelled unmeasured.
- `ask human:` carrying the questions that only the user can answer, the reading question first. Each with an assumed option and what changes on another answer. Keep it to what truly changes the pick.

## Answer's shape

The judge's seven fixed fields, `ask human:` last, then `## 白話` in 繁體中文 of at most 600 characters, then `## Summary` of any length, in 繁體中文. Include a ```chartroom fence only if you use a figure that is better drawn than tabled.

## Answer

pick: B. 分區交接 — 「代跑」現在就能接大半（away/preanswer 答階段關卡，push/delete/merge/launch 與看畫面機器會停）；「代管方向」留給人；「評估值不值得」要先有結果帳才談得上。下一步：抽樣關卡帳（每 N 個階段關卡仍問人，記下建議／實選／抓到什麼）。
why: 代跑的機械骨架已在：preanswer/away 取 (Recommended)（scripts/task.js:1764-1833），guard 停 push/delete/merge/launch（lib/registry.js:765），land 無綠套件即拒（enforcement.md:84）。
  人在階段交接關卡與建議一致 1211/1316（92%），最近十個任務 23/23；全部 3999 次關卡則改掉 719 次（23%），多為打字指示、暫停、退修（.fankeel/sessions gates[]）。
  沒有任何欄位記錄一次選擇、一份 retro、一則判斷「後來有沒有幫到」（scripts/record.js:330 只存 at/turns/hunks；todo.md:36 只存處置）；evals 兩個快照、mutation 停在九月、無趨勢檔。
  品味與方向無機械之眼：mockup 由人核准（skills/fankeel-design/SKILL.md:179-181），無像素比對；「一整套」方向是使用者說的（memory）。
  故 A 過不了「誰檢查檢查者」；D 說過頭（代跑已可量）；C 把弱處弄反（弱的是評估，不是管理）。
would flip if: 抽樣 50 個階段關卡後每階段一致 ≥95% 且無一筆 caught 是套件漏掉的缺陷 → A；或抽樣顯示多數「一致」其實是未看就點（今日 879 筆無法判定）→ D。
unread: .fankeel/map.md（非 brief 指名，略）；improvement-brief.md:870-1252；bundles/ 內容未解壓；bench 兩份 2026-10-08 報告內文；scripts/todo.js 全文；skills/fankeel-land；records/2026-10.md 的 render 相關；sources.md 僅 grep。
delegated: sonnet — docs/90-agent/reference/enforcement.md, hooks/gate.js, scripts/gate-check.js, lib/stages.js, scripts/task.js, lib/registry.js, lib/guard.js, docs/90-agent/reference/drive.md, scripts/version.js, README.md
  sonnet — docs/90-agent/todo/（518 檔 frontmatter）, docs/90-agent/reference/todo.md, lib/todo.js, .fankeel/build/task-20261108T222758/{survey,plan,build,verify,land}.md
  sonnet — docs/90-agent/reference/evals.md, evals/, bench/, .fankeel/suite.json, .fankeel/audit.json, .fankeel/verify/, docs/90-agent/reference/sources.md（部分）, docs/90-agent/reports/2026-11-07-eval-baseline.md, .fankeel/build/task-20261108T2324*/
  opus — docs/90-agent/records/（263 md）, docs/90-agent/reports/（99）, .fankeel/sessions/*.json gates[], .fankeel/build/*/*-answer*.md, lib/gates.js
  sonnet — docs/90-agent/judgements/（124，抽 20）, git log, todo/records/reports/plans grep
  sonnet — .fankeel/sessions/, .fankeel/bundles/, .fankeel/imports/, lib/live.js, lib/prices.js, scripts/quota.js, .fankeel/build/limits/, task.js profile show, lib/overlap.js
  sonnet — docs/90-agent/reference/improvement-brief.md(1-762,840-870), model-choice.md, docs/02-architecture/users.md, docs/01-guide/design.md, subagents.md, collisions.md
  sonnet — memory 四檔, agents/fankeel-retro.md, skills/fankeel-retro-all/SKILL.md, scripts/record.js, records/2026-11.md, judgements/2026-10-20-retro-full-record.md, 六則外部構想判斷
  sonnet — agents/fankeel-render-reviewer.md, .fankeel/render.json, agents/fankeel-mockup.md, skills/fankeel-design/SKILL.md, lib/probes/a11y.js, memory gate-links-before-question.md
checklist: 1 任務流硬停／預答／發版 — answered
  2 待辦量、誰能關、盤點結論 — answered
  3 品質訊號機械／意見、數字、趨勢 — answered（趨勢：無）
  4 關卡否決次數與抓到什麼 — answered（次數有；「抓到什麼」無法由資料證明）
  5 判斷落地／翻案抽樣 — answered（抽樣 20；翻案偵測法弱）
  6 session／花費／並行 — answered
  7 方向文件、模型選擇、品味規則 — answered
  8 記憶與 retro 採納追蹤 — answered（追蹤：無）
  9 AI 看得見的畫面 — answered
ask human:
  - q: 「全部由你管理評估」你指的是哪一種？
    option: 代跑——每天的任務、關卡、版本號由 AI 答，你只看抽樣與硬停 (assumed)
      pro: 骨架已在，92% 的階段關卡你本來就按建議。
      con: 你會少看到每個階段的報告，出錯要靠抽樣與套件補抓。
    option: 代管方向——砍 TODO、決定 fankeel 要變成什麼 → pick 變 C：AI 只報告，方向留你
      pro: 48 個開放 TODO 與六則外部構想判斷可以由 AI 整理成一張取捨表。
      con: 現在沒有任何「做完有沒有用」的紀錄，AI 砍東西等於憑印象。
    option: 只要評估——給我一張健康表，不改運作 → pick 變 C，下一步換成趨勢帳而非抽樣
      pro: 不動流程，先把套件、evals、否決率、花費記成時間序列。
      con: 表會誠實寫出「未量測」占多數，短期看不到效益。
    reason: 這是你的意圖，不在任何檔案裡。
  - q: 你最想停止親手做的是哪件事？
    option: 階段交接時一直按「建議」 (assumed)
      pro: 這正是 away/preanswer 已能代答的，風險最低。
      con: 你會失去每階段順手糾正的機會（719 次否決中 180 次是打字指示）。
    option: 看 mockup、看手機畫面 → 這項無法交接；pick 不變，但表中「品味」整欄留人
      pro: 誠實：AI 只有 a11y／排版探針與模型看圖，沒有像素比對。
      con: 你仍得看每一張設計圖。
    option: 發版（bump、plugin update、push 兩邊） → bump 已自動；push 仍為硬停，需你改 PREANSWER_STOPS 才放
      pro: 版本號與套件檢查已是機械的。
      con: push 一旦放手，錯誤會直接進兩個遠端。
    reason: 這是你的疲勞點與偏好，資料只能顯示你在哪裡按得多，不能顯示你想不想按。
  - q: AI 代答出錯時，你能接受的最壞結果是什麼？
    option: 錯的東西可以 land 進 main，下個任務修回來 (assumed)
      pro: away 可以一路跑到 land，抽樣帳才收得到夠多資料。
      con: main 會短暫帶著錯誤，七個並行 session 會踩到。
    option: 可以改檔、可以 commit，但不能 land → pick 不變，away 止於 verify，land 關卡留人
      pro: land 的套件閘仍擋住紅燈，你只多按一次。
      con: 每個任務你還是得回來一次。
    option: 任何關卡都要我親自按 → pick 變 C
      pro: 現狀，不變。
      con: 這題的答案就成了「不能交」。
    reason: 這是風險承受度，是你對外（對自己的 main 分支）的承諾，不在 repo 裡。

## 白話

結論：可以分區交接，不是一次全交。日常跑任務這塊，AI 現在就能接大半；「值不值得」這種評估，資料還不夠，AI 只能報數字，不能說哪次改動真的有幫到。
比喻：像客機的自動駕駛——飛機自己飛，機師看儀表，起降和突發永遠交回人。FANKEEL 現在也是這樣：關卡 AI 可以代按，但推送、合併、刪除、看畫面這幾件事，機器會停下來等你。
數字：近四千次關卡裡你改掉建議的約兩成三；只看階段交接的關卡只有 8%，最近十個任務是 0 次。但沒有任何紀錄說這些改動後來對不對，也沒有紀錄說哪個 TODO 做完真的有用。
下一步：讓 AI 代答關卡，但每五個抽一個仍然問你，把「建議／你選／抓到什麼」記成一張表。五十次之後，數字會告訴我們哪些關卡該留給人、哪些可以放手。
有三件只有你知道的事列在 ask human，請回答。

## Summary

### 題意
使用者一句話有三種讀法（代跑、代管方向、只評估）。本判斷不替他選，第一題 ask human 就是問這個；下面的表以「代跑」為預設，另兩種讀法在表中各有一欄可對照。

### 每位 reader 找到什麼

**任務流與硬停**（sonnet）
- enforcement.md:16,30-83：大多數階段規則「none — prose only」；由程式擋的只有：gate.js/gate-write.js 的關卡格式與忠實度（:26-29）、task.js route 不能丟掉 class 必要階段（:36）、ledger.js complete 拒無筆記／UI 範圍無 render「disposition: ship」（:54）、task.js land 無套件紀錄／紅燈／fast／sha 過期即拒（:84）。
- hooks/gate.js:322-513：九種 refuse 全是格式與重問；「沒有人回答」不在其中——hook 只在 AskUserQuestion 觸發，controller 不呼叫就沒有關卡（推論，stages.js:125 為 prose）。
- scripts/task.js:1764-1833：`preanswer <stage>` 只能是 (Recommended) 或暫停；`away` 無參數＝此階段起每個關卡取建議。lib/registry.js:765 `PREANSWER_STOPS = ['push','delete','merge','launch']`，lib/guard.js:424,647-655 執行；人在場時問、離開時拒並排隊。
- gate.js:177-206 預答條件：是該階段的關卡、只有一題、選項與報告 json gate 一致、恰一個 (Recommended)；中途提問永不預答（stages.js:641）。
- drive.md:9-37：`drive.js` 每階段一個 `claude -p`，自己不答任何關卡，等 station 答案；停法有 rounds/usd/timeout/gate-wait(86400s)。
- version.js:4-22 只改 18 處版本號，「不 tag、不 commit、不 publish」；plugin update 與 push 是人手打（README.md:17-21）；repo 文件中找不到 gitea／push 兩邊規則，只在記憶裡。

**待辦**（sonnet）
- docs/90-agent/todo/ 518 檔：470 done（disposition 449 done／14 abandoned／7 measured-no-change），48 open（14 ready／8 blocked／26 watch）；首檔 2026-09-29；該目錄 784 次 commit。
- todo.md:83-103：建立與關閉全是腳本（todo.js new／done），找不到任何「人核准才能關或棄」的句子；唯一取捨規則是 watch 滿 60 天巡邏問要不要留（:76-77，抽查屬實）。todo-check.js 檢查格式、sha、引用，不判值不值得（:117-129）。
- 盤點 session task-20261108T222758：survey.md:3,7 讀完 44 筆；9 件 do-now、1 件要使用者（phone-qr-2）、3 件等事件、26 筆 watch 全 keep；沒有提議砍或合併任何一筆。land.md:3 套件 7345 pass／13 fail，13 筆歸因鄰居 session 的未追蹤檔；verify.md:16「adversary: 沒有派」。
- 結果追蹤：無。done 只存 disposition／sha／session／record 文字（todo.md:36,97-103）。

**品質訊號**（sonnet）
| 訊號 | 性質 | 最新數字 | 日期 | 有歷史？ | 出處 |
|---|---|---|---|---|---|
| 快速套件 | 機械 | 7192 pass／12 fail @ceadb01be | 11-09 | 每任務一快照，無趨勢檔 | .fankeel/build/task-20261108T232428/suite.json:1-7 |
| .fankeel/suite.json | 設定檔，非結果 | — | — | 否 | 210 bytes，一個 nightly 條目 |
| .fankeel/audit.json | 只有戳記 | {"last":"2026-11-01"} | 11-01 | 否 | audit.json:2 |
| evals 14 案 | tool_used／regex 機械；llm grader 跳過 | 14×3 跑，$4.35，sonnet；4 案 0/3（gate-shape、handoff、stage-skip-said、subagent-no-entry） | 11-07 | 兩快照（skill-slim 前後）＋baseline；從未進 CI | reports/2026-11-07-eval-baseline.md:13-28（抽查屬實）；evals.md:~107 |
| bench | 看起來機械（check.sh） | 僅兩份報告 | 10-08 | 否 | bench/add-feature/bench.json:1-6 |
| mutation | 機械 | 零散 txt，最近九月 | 09 | 無彙總 | .fankeel/build/2026-09-*/verify/mutations.txt |
| adversary review | 模型看模型 | 散文結論「4 of 5 holds」 | 11-09 | 不計數 | task-20261108T232428/verify.md:3 |
| .fankeel/verify/ | 文件 | status clean, last_checked 10-19 | 10-19 | 否 | station.md:1-7 |
最近三個任務都沒跑 mutation；adversary 與 render 結論是散文，沒有「它對不對」的紀錄，除了兩個 replay evals 重建過去 reviewer 漏掉的案子。

**關卡否決**（opus，這是決定 pick 的數字）
- records/ 263 份 md 有 json gate 與 Recommended，但 0 份記錄實選；實選在 .fankeel/sessions 281/540 筆的 `gates[]`（lib/gates.js:39 寫入，抽查屬實；:62 把離開題丟掉，所以 away 與否分不出來）。
- 全部 AskUserQuestion（09-18 到 11-09）：3999 次；與建議相同 2401；改掉 719（可判定 3120 之 23.0%）；無法判定 879（412 無答案、467 無 Recommended 標）。
- 只看階段交接答案檔 .fankeel/build/*/*-answer*.md：相同 1211／不同 105（8.0%）／無標 33；最近十個任務 23/23 相同。
- 719 的拆解（reader 以正則推論）：打字指示 180、打字提問 51、暫停 131、退修 67、選別的選項 275、預答模式題 15。
- 有「抓到東西」字樣的例子：0b58fe9c 10-01 verify 退回 build 修缺陷；5cd1d1c5 10-02 先修 model-choice.md 引文誤配；6e131cdb 10-04 先修過時行號；4ace4d5d 10-26 先修兩條引用再 land；15377bbe 10-02 否決注入式設計改要 per-role agents。
- preanswer：22 個 session、52 個階段標記；該些 session 246 列中 151 同、52 異。答案檔沒有自動標記（0/1188）。
- 資料說不了：否決對不對（沒有任何東西把一次選擇連到後來的 bug／revert）；「相同」的價值（點一下看不出有沒有看）；09-18 以前無資料。

**判斷落地**（sonnet，抽樣 20／124，每第 6 檔）
- 124 md、52 html，09-10 到 11-09，約 113 已 commit。front matter 有 judged/model/agent/task/session/stage/later human；110/124 有 pick: 行（我抽查 2026-10-18-main-session-cost.md 在行首找不到 `pick:`，此筆以 commit 2c143deba 與 todo/spend-6.md 判 LANDED，reader 的 110 數字未逐檔驗）。
- 結果：LANDED 10（6 推論、1 部分）／TODO-ONLY 7／NO-TRACE 3／REVERSED 0。REVERSED 0 是關鍵字找不到，不是證明沒有；翻案很少重用原標題字。
- `ask human:` 欄 10-30 起才有；24 檔 nothing；約 72 檔早於此欄。
- 沒有任何欄位記錄 landed／dropped／reversed。

**session、花費、並行**（sonnet）
- .fankeel/sessions/ 540 筆，7 筆 active:true，381 ended，360 有 spend 區塊（每模型每階段 token 數，無美元）。lib/prices.js 按需計價；scripts/quota.js 讀 .fankeel/build/limits/*.jsonl（91 檔，是方案額度百分比）校準 $/週寫到機器 profile。
- 活著的判定靠 OS pid（lib/live.js:1-20，抽查屬實：「idleness is a fact about a person and not about a process」）；STALE_MS 12h 仍在 registry.js:24。
- lib/guard.js 是機械擋（ask 模式），但 :13-15 自承漏第一次編輯；cherry-pick／分支規則是記憶與散文。
- profile：dispatch.inflight unlimited、judge fable、mockup opus、reader sonnet、mutator/mover/implementer haiku、stage.agents survey,build,verify、guard ask、worktree bounded、compact.at 350000。

**方向文件**（sonnet）
- improvement-brief.md 是掃描簡報，自承沒讀過 fankeel 原始碼（:14），沒有前後數字或使用量；唯一量法是 eval 式 baseline 比較（:852-855）且「無對應」（:864）。
- model-choice.md:19-27,99-100：模型由使用者用 profile 設，bench 只供參考，沒有後續迴圈檢查便宜模型夠不夠；fast mode 11-04 被使用者否決（:69-71）。
- users.md 只有 guest 一角：「哪個 session 現在需要我、它在問什麼」（:20）。
- design.md:169「只有四種會停：測試修不好、計畫對不上現實、需要產品判斷、碰到別人佔用的檔」（抽查屬實）；:95 mockup 由關卡核准；:316「時間大多花在等人，不是等機器」。
- 文件明確留給人的：各階段關卡（stand down／advance／guard 不可預答，improvement-brief.md:661-664）、模型與 effort 政策、使用者偏好與螢幕上的東西（subagents.md:171-173）。

**記憶與 retro**（sonnet）
- 記憶已授權：每次 land 都 bump、不 push（fankeel-release-every-change.md:30）；major 永不（:22）；inflight 不設上限（inflight-unlimited-agents-decide.md:11）；方向是「一整套」但「是方向不是現在要蓋」（fankeel-whole-suite-direction.md:11,15）。
- retro 產出 diff，使用者核准後交 fixer（agents/fankeel-retro.md:87-90）；retro-all 跨 bundle 排名（skills/fankeel-retro-all/SKILL.md:39-70）。
- 採納紀錄：judgements/2026-10-20-retro-full-record.md:139 提議在關卡記處置，scripts/record.js:330 實際只存 `{at, turns, hunks}`（抽查屬實）——設計了、沒做。
- 11-08／09 六則外部構想判斷（janm、ux-snacks×2、uxerflow×2、ux-dose）都寫了「採用什麼」，沒有一行寫「後來採了什麼」。

**畫面**（sonnet）
- render-reviewer 用模型看 PNG（agents/fankeel-render-reviewer.md:22,62-64），對照核准的 mockup，矩陣 match/adaptation/missing/contradicted/added，另給 quality ship/polish/rework；rework 交使用者。
- 機械的：lib/probes/a11y.js（320px 回流、焦點、對比、44×44、8px 間距、reduced-motion）、stress、states、lib/layout.js 溢出／重疊、design-lint。沒有 axe／pixelmatch／lighthouse。
- mockup 核准是人（skills/fankeel-design/SKILL.md:179-181，抽查屬實）；gate-links-before-question 記憶要求把頁面與手機連結印在關卡前——預設人會看。
- .fankeel/render.json 28 頁、單一 guest 角色。

### 抽查
九處 path:line 開了八處與 reader 所述一致；一處（2026-10-18-main-session-cost.md 的 `pick:` 行首）找不到，已於上文標明。

### 先換成動詞：五件事各由誰做
| 動詞 | AI 現在 | 人現在 | 根據 |
|---|---|---|---|
| 發現問題 | 套件、todo-check、docs-check、guard、巡邏、a11y／排版探針 | 螢幕與手機上看到的；鄰居造成的 13 筆紅燈要人（或模型）判定是誤報 | enforcement.md:54,84；land.md:3 |
| 判斷要不要緊 | 124 則判斷、adversary、render quality | 23% 的關卡改掉建議；但沒有資料說誰對 | sessions gates[]；record.js:330 |
| 動手改 | build 不問就做；todo 目錄 784 commit | 打字指示 180 次 | design.md:169 |
| 確認變好 | 無——只有 evals 一次前後比、7 筆 measured-no-change | 無 | eval-baseline.md；todo.md:36 |
| 喊停 | land 閘、guard、PREANSWER_STOPS、drive usd/timeout | 131 次暫停、硬停的本人回答 | registry.js:765；drive.md:12 |

「確認變好」這一列兩邊都是空的，這就是為什麼「評估」交不出去。

### 分區交接表
| 區 | 現在誰能擁有 | 靠什麼（機械／意見） | 什麼改變能往前移 | 留給人 |
|---|---|---|---|---|
| 任務流 | AI：階段關卡取建議（away/preanswer 已在） | 機械：gate.js 格式、land 套件閘、guard 硬停；人答不答是 prose | 抽樣關卡帳（下節） | push/delete/merge/launch；中途提問；stand down |
| 待辦 | AI：開、關、巡邏、格式；盤點 | 機械：todo.js／todo-check；取捨是意見 | 給 done 加「後來有沒有用」一欄；60 天規則延伸到 ready | 砍 TODO 與要使用者的事（phone-qr-2） |
| 品質 | AI：跑套件、evals、探針 | 機械但無趨勢；adversary／render 是意見且不計分 | 每次 land 追加一行 trend（pass/fail、eval 通過數、mutation 殺率）；mutation 進 verify 固定跑 | 4 個 0/3 的 eval 是案例錯還是技能錯，要人看一次 |
| 文件 | AI：docs-check、docs-moved、map | 機械；audit 只有戳記 | audit.json 記數不只記日期 | 無 |
| 發版 | AI：bump 18 處、land commit（記憶已授權） | 機械：version.js + contract test | 無需 | push 兩邊、plugin update、major |
| 花費與模型 | AI：記 token、算 $、校準額度 | 機械：prices.js、limits/*.jsonl；模型政策是意見 | 把 bench 結果與 profile 連成迴圈 | 模型／effort 政策、週預算、fast mode |
| 並行 | AI：live.js、guard、worktree bounded | 機械但 guard 漏第一次編輯；cherry-pick 是記憶 | 鄰居未追蹤檔造成的紅燈由套件自動標記而非人判 | 現在：誰先 land |
| 演化 | AI：retro 提 diff、判斷寫 pick | 全是意見；採納與結果都沒記 | 把 2026-10-20 判斷 :139 的處置欄真的做進 record.js | 核准 retro diff；採不採外部構想 |
| 品味 | AI：探針、排版、模型看圖 | 一半機械、一半意見；無像素比對 | 無可建之物能取代人眼；可加 pixelmatch 對 mockup | mockup 核准、tune、quality=rework |

### 誰檢查檢查者
- 與模型獨立的訊號：node --test 套件（決定性，雖然測試也是 AI 寫的）、evals 的 tool_used／regex grader、hook refusal、todo-check、guard、a11y／layout 探針、contract test、以及**真實使用**——3999 次關卡回答與 360 筆 token 紀錄。
- 模型看模型：adversary、render quality、judge、retro。沒有一個被對照過後來的結果。
- 結果資料：沒有欄位、沒有趨勢檔。唯一一次前後比是 11-04 skill-slim 的 evals 前後快照。470 筆 done 裡只有 7 筆 measured-no-change 是「做了沒差」的紀錄。
- 人改變結果的次數：有（23%／8%／0 in last 10），但沒有資料能說這些改變抓到了什麼——「抓到」只是人自己當時打的字。

### 借來的做法
- **航空自動飛行與權限界線**：fankeel 的 away/preanswer 就是自動駕駛模式，PREANSWER_STOPS 就是「永遠交回人」的轉換。缺的是兩樣：模式顯示器（station 沒有一眼看出哪些關卡正在被代答）與飛行紀錄器（沒有一張表把每次代答與後果記下）。
- **財務稽核的職責分離與聲明抽樣**：現在編製者與簽核者多半是同一家（AI 寫、AI 審、AI 判）；人簽每一張單。稽核不會每張都簽，而是宣告抽樣比例，抽到的才真查，並記下發現。這正是把「人答不答」從全有／全無變成可量的做法。

### 下一步：抽樣關卡帳
- 建什麼：(1) profile 鍵 `away.sample`（例 5），hooks/gate.js 預答路徑每第 N 個階段關卡不預答、照問人；(2) `record.js gate-audit` 在 land 時把該任務每個階段關卡寫成一行 `{task, stage, recommended, picked, agree, sampled, caught}` 到 `.fankeel/gate-audit.jsonl`，`caught` 由 ledger 的退修／打字指示帶出一句；(3) station 顯示每階段一致率。
- 成功：50 個抽樣關卡後，某階段一致 ≥95% 且沒有 caught 是套件沒抓到的缺陷 → 該階段預設 away。
- 失敗：某階段 caught 命名了套件漏掉的缺陷 → 該階段留人，並把那個缺陷寫成 eval。若 agree 算不出來（今日 879 筆無答案或無 Recommended 標）→ 帳本本身壞了，這就是第一個發現。

### 為什麼不是 A、C、D
- A：過不了中心測試——沒有任何獨立於模型的結果訊號說 AI 的選擇是對的；品味無機械之眼。
- C：弱的是「評估」不是「管理」。代跑已有機械骨架與 92% 的一致紀錄；評估反而沒有結果帳，AI 現在能給的健康表多數格子寫「未量測」。
- D：說過頭。否決率、套件、token 都是可讀的實數；缺的是把它們連到後果，而不是訊號不存在。

### 未做的事
- context.md 未寫（brief 要求唯讀且未給 session id）。
- 未開 .fankeel/map.md；未解壓 bundles；improvement-brief.md 後段未讀；REVERSED 計數只靠關鍵字。

## 人類的回答

answered: 2026-11-09T09:51:11.216Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 「全部由你管理評估」你指的是哪一種？ | 代跑——每天的任務、關卡、版本號由 AI 答，你只看抽樣與硬停 | 代跑——每天的任務、關卡、版本號由 AI 答，你只看抽樣與硬停 | 照 pick: |
| 你最想停止親手做的是哪件事？ | 階段交接時一直按「建議」 | 階段交接時一直按「建議」 | 照 pick: |
| AI 代答出錯時，你能接受的最壞結果是什麼？ | 錯的東西可以 land 進 main，下個任務修回來 | 錯的東西可以 land 進 main，下個任務修回來 | 照 pick: |
decision: 照 pick:

