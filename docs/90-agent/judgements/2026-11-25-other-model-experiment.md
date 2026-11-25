---
judged: 2026-11-25T05:53:05.268Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: f84f20c1-b477-499f-b24a-6ec7bedb88bc
stage: ask
human: yes
sources: cablate/model-relay@96fa1868869d39fbf40a545386324dde8f3702e1
---

# Brief 114 — re-judge: an opt-in, default-off way to run a few tasks on non-Claude or other-account models

## Question

record: docs/90-agent/judgements/2026-11-25-model-relay-adopt-risk.md
sources: cablate/model-relay@96fa1868869d39fbf40a545386324dde8f3702e1@2026-11-25

# Brief 114 — re-judge: an opt-in, default-off way to run a few tasks on non-Claude or other-account models

html: yes

## Question

Judgement 113 (`docs/90-agent/judgements/2026-11-25-model-relay-adopt-risk.md`, read its pick, ask human and Summary whole) picked: do not install model-relay; borrow (1) a quota-near-limit reminder before dispatch and (2) a "connection rerouted" check. Its `ask human:` asked whether the user wants some work done by non-Claude models. The user answered outside every option, verbatim:

> 有想嘗試讓某些模型來做事 甚至是 開源的QWEN3.8 27B 自己部屬的 這樣感覺 或是其他帳號的 MODEL 這樣 不過可以用的任務一定很少 只是實驗功能 可以透過 PROFILE 開關 預設關閉

supplement: none.

So the user wants, as an **experiment**: a few narrow tasks run on (a) a self-hosted open model such as Qwen3.8 27B, or (b) a model on **another account** (another Claude subscription/API key, or another provider account); switched on by a **fankeel profile key, default off**. The question: how should this be done, and does it change 113's pick?

Options to converge on (pick one as `pick:`; you may refine):
1. Keep 113's pick unchanged; the experiment is not worth building now (say why, and what evidence would change it).
2. Build it into fankeel, per-dispatch and never global: a profile key (default off) naming an endpoint per role or per task kind; fankeel runs that one task as a separate child process (e.g. `claude -p` with `ANTHROPIC_BASE_URL`/`CLAUDE_CONFIG_DIR` set only in the child's env, or a direct HTTP call from a node script like `scripts/security-local.js` does with ollama) and returns the result as a reader/worker would. Name which tasks qualify, the key's shape, the guard rails (no secrets in the task, egress only to the named endpoint, results marked as from a foreign model, spend/limits rows not polluted), and the first edit.
3. Use model-relay only in an isolated `CLAUDE_CONFIG_DIR` (113's limited install), driven by fankeel via a profile key; say what fankeel must add.
4. Something else, named.

This is open-ended. Restate the user's want as verbs (e.g. "find out which of fankeel's narrow tasks a 27B local model can do acceptably", "use spare quota on another account", "keep the main account's quota for the judge and controller") and check each against what fankeel already has. Add one or two candidates from another field, naming the practice borrowed (e.g. feature flags / dark launch with a kill switch; canary traffic split with shadow comparison — run the foreign model alongside the Claude reader and diff, before trusting it). A practice, not a role-play. Converge to one `pick:`.

## Evidence already gathered (read, do not re-fetch)

- 113's full reader results: `F:\ymlab\fankeel\.fankeel\build\ask\113-workflow-result.json` (16 readers: model-relay auth/egress/RC proxy/setup/hooks, and fankeel's model pins, prices, guard, station, phone, judgements, TODOs). Reuse what applies; send new readers only for what it does not cover.
- 113's web research: `F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\113-model-relay-web.md` (terms, Remote Control, providers).
- model-relay clone (read only, never run): `F:\ymlab\fankeel\.fankeel\build\ask\src-model-relay`.

## New things to read in fankeel (`F:\ymlab\fankeel`)

- Precedent for a default-off local-model profile key: `lib/profile.js:106-110` (`security.local`, "一個 ollama 模型名稱"), `:406`, and `scripts/security-local.js` whole — how it calls ollama, what it sends, how its output is trusted, how verify uses it (`lib/stages.js`, `lib/render.js` grep `security.local`). This is the closest existing shape; say whether the new key should generalise it.
- How fankeel dispatches and checks agents: `hooks/guard.js` (model required on dispatch, ~:384), `hooks/dispatch-gate.js`, `scripts/fanout.js`, `agents/fankeel-reader.md`, `docs/90-agent/reference/subagents.md`. Can a Workflow/Agent dispatch target a different endpoint at all, or must a foreign-model task be a node script / child `claude -p`?
- Whether fankeel already spawns `claude` children and with what env: `scripts/` grep `spawn(`, `claude -p`, `CLAUDE_CONFIG_DIR`; memory note: a terminal inheriting `CLAUDE_CODE_CHILD_SESSION` writes no transcript.
- Spend/limits attribution for a foreign run: `lib/prices.js:60-81`, `scripts/spend.js`, `lib/quota.js`.
- Multi-account: does fankeel already know several Claude accounts? `station.accounts`, `station.configDirs` profile keys (`lib/profile.js`), `scripts/station.js`, `scripts/sessions.js`.
- Open TODOs: `docs/90-agent/todo/` (anything on local models, ollama, other accounts).

## Constraints that decide the answer

- Default off; nothing global (no user-level `ANTHROPIC_BASE_URL`, no TLS proxy) — 113's top risks must not come back.
- Remote Control and the main account's sessions must be untouched when the key is on.
- Egress: a task sent to a foreign endpoint carries only what that task needs; say how fankeel keeps secrets/file contents it does not need out of it. Self-hosted = no third-party egress; other-provider account = egress, say so.
- Terms: using a second Claude account's credentials from fankeel — mark what is known vs unknown; don't guess.
- "可以用的任務一定很少": name the candidate tasks concretely (fankeel roles/scripts), and how fankeel would measure whether the foreign model did them well enough (an eval with a pass line, not taste).

## Shape

The seven fields, `ask human:` last (`nothing` if none). Then `## 白話` (≤600 chars, 繁體中文): what to build (or not), and how it stays off by default. Then `## Summary`: verbs table (verb | fankeel today (path) | gap), the design (profile key shape, which tasks, how dispatched, guard rails, how measured), what changes vs 113's pick, the first edit and the TODO(s) to open, and the unknowns.

## Answer

pick: 2（修訂）— 做進 fankeel、不裝 model-relay：加一把預設 off 的 profile 開關 `foreign.mode`（off｜shadow｜on）；外部模型只走獨立 node 腳本直連（自架、別家公司）或 `claude -p` 子行程（另一個 Claude 帳號），每件工作先在 bench 全對才放行；113 的「不安裝＋借兩個做法」不變。
why: Agent／Workflow 派工帶不了端點：fanout 每個 item 都是宿主 agent() 加一個 model 字串（lib/workflow-fanout.js:22-24,47-49），guard 只要求有寫 model（hooks/guard.js:384-386），所以外部模型只能是腳本或子行程。
同形狀的先例已在線上：`security.local`（lib/profile.js:110）加 scripts/security-local.js 直連 ollama，輸出只當候選、失敗照原流程（skills/fankeel-verify/SKILL.md:294-302）；它缺逾時、遮金鑰、位址檢查、來源標記（scripts/security-local.js:60-66,90,105）。
量測也現成：`bench.js role --arms` 同題同 seed、n/n 才算過（lib/bench.js:466,742-744），只是 arm 寫死 Claude id（lib/bench.js:537），子行程 env 有掛點（scripts/bench.js:217）。
model-relay 對這個需求沒有加分：它一樣要 Anthropic 相容端點（README.md:291）、沒有多帳號憑證庫、還要多顧一個不會自己結束的 router；Ollama、vLLM、llama.cpp、LM Studio 自己就有 /v1/messages（114 網頁研究第 9–14 列）。
抽查 15 段：13 段相符，2 段行號差 1–2 行、內容相符（hooks/leave.js 實為 :131，lib/sensitive.js 的 SHAPES 實為 :43）。這台沒裝 ollama，這次一題都沒實際跑過。
would flip if: bench 上 27B 模型在每件候選工作都過不了 n/n → 只留開關與傳輸層，不放行任何工作（等同選項 1）。
宿主的 Agent 工具開放每次派工指定端點 → 改走 Agent 派工；Anthropic 明文禁止一人用兩個訂閱帳號 → 拿掉「其他帳號」那一段。
unread: 網頁我自己開不了，只核對研究檔的列；研究檔裡條款的引句是抓取工具的摘要，不是逐字。lib/render.js 的 `security.local` 對應只有 grep；lib/stages.js 只看 :355、:471；scripts/station.js、lib/station.js、scripts/sessions.js、scripts/spend.js 沒有整份讀；tests 沒有整份開；docs/90-agent/todo 766 檔只讀命中的；model-relay clone 只讀 113 的條目加 4 次 grep。沒跑過的：ollama（沒裝）、對別的端點或別的設定資料夾的 `claude -p`、bench。brief 寫的 lib/profile.js:106-110 現在在 :110，:406 在 :406-413。
delegated: 全部 sonnet。docs/90-agent/judgements/2026-11-25-model-relay-adopt-risk.md、docs/90-agent/reference/plain-language.md；.fankeel/build/ask/113-workflow-result.json（fankeel 條目與 relay 條目各一位）；.fankeel/build/ask/src-model-relay（tools/setup.mjs、router/router.js、router/logic.js、hooks/、README.md、model-relay.example.json）；.fankeel/build/task-20261125T050102/scratch/113-model-relay-web.md；lib/profile.js、scripts/security-local.js、lib/stages.js、skills/fankeel-verify/SKILL.md、agents/fankeel-reviewer.md、tests/security-local.test.js；hooks/guard.js、hooks/dispatch-gate.js、scripts/fanout.js、lib/workflow-fanout.js、agents/fankeel-reader.md、docs/90-agent/reference/subagents.md；scripts/eval.js、scripts/drive.js、scripts/bench.js、lib/bench.js、bench/roles/reader/、docs/03-decisions/2026-10-08-haiku-bench-roles.md、記憶檔 child-session-marker-no-transcript.md；lib/prices.js、scripts/spend.js、lib/spend.js、lib/quota.js、lib/usage.js、hooks/leave.js、hooks/pane-limits.ts；scripts/station.js、scripts/sessions.js、lib/live.js、.fankeel/profile.json、scripts/task.js:1588-1601；docs/90-agent/todo/、scripts/todo.js、另兩份 2026-11-25 判決的 pick 與 why；agents/*.md；lib/sensitive.js、lib/bundle.js、scripts/ci-status.js、lib/peers.js、lib/stall.js、lib/remote.js；lib/chartroom/、lib/judgepage.js、lib/askhuman.js、lib/plain.js、scripts/judge.js。sonnet（researcher）— 網頁 19 頁，寫入 F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\114-other-model-web.md。sonnet — ask human 區塊的冷讀。
checklist: 1 113 的 pick、ask human、限定安裝 — answered。2 113 reader 的 fankeel 條目 — answered。3 model-relay 隔離安裝要補什麼 — answered（沒跑）。4 113 網頁研究的已知與未知 — answered。5 `security.local` 先例 — answered。6 派工能不能指到別的端點 — answered：不能。7 fankeel 有沒有開 `claude` 子行程、帶什麼 env — answered。8 有沒有帶及格線的量測 — answered：有，n/n，只認 Claude。9 花費與額度落點 — answered。10 多帳號與 profile 鍵的慣例 — answered。11 相關 TODO — answered：沒有現成的，113 借的兩件也還沒開。12 候選工作 — answered。13 遮秘密與對外連線 — answered。14 chartroom 格式 — answered，下方的板子用 lib/board.js 的 checkBoard 驗過 0 problems。15 網頁：子行程 env、本地端點、條款、Qwen、shadow 做法 — answered，條款的兩點列為未知。cold read: 通過（問題與四個選項都複述正確；它標出幾個沒解釋的詞，我事後改了問句與兩個選項的用字，改後沒有再讀一次）。
ask human:
  - q: 這次的實驗分兩段：一段是你自己架的開源模型，一段是「其他帳號」的模型，後者只拿來跑「只讀檔案、不改東西」的查資料工作。你說的「其他帳號」是哪一種？
    option: 我自己的另一個 Claude 訂閱帳號 (assumed)
      pro: 查資料的工作會改扣那個帳號的額度，主帳號的週額度留給判官和主控對話。
      con: Anthropic 的條款沒有寫明一個人可不可以用兩個訂閱帳號分攤額度，這一段會附上「條款未明」的說明，要你自己決定開不開。
    option: Anthropic 的 API 金鑰，也就是用多少付多少的那種 → 其他帳號這一段改成用 API 金鑰：金鑰只交給 fankeel 為那一件工作另外啟動的 Claude Code，你平常的視窗拿不到；條款上沒有疑問，可以和自架模型那一段同時動工
      pro: 條款明文允許程式用 API 金鑰，花費頁也會照一般 Claude 模型的價錢算出金額。
      con: 每一次呼叫都另外收錢，用不到任何訂閱額度。
    option: 別家公司的帳號，例如 GLM 或 DeepSeek → 其他帳號這一段改成和自架模型共用同一支送出腳本，只把網址換成那家公司；哪些工作可以送過去，要你在開關裡一件一件指名
      pro: 你不用自己準備顯示卡，就能試別家模型做得好不好。
      con: 那件工作的文字會離開你的電腦送到那家公司，花費頁也算不出它花了多少錢。
    option: 先不做其他帳號，只做自架模型 → 其他帳號這一段整個拿掉，只開自架模型的 TODO
      pro: 要做的東西最少，也完全不碰條款的問題。
      con: 主帳號的週額度快滿時，還是沒有別的帳號可以分攤。
    reason: 這問的是你手上有哪一種帳號、想用哪一種，只有你自己知道，專案裡的檔案和指令都查不到。

## 白話
要做，但做在 fankeel 裡面，不裝 model-relay。做法是加一個預設關著的開關，外部模型只拿得到 fankeel 挑給它的小工作。
這像請工讀生幫忙：不給辦公室鑰匙，只遞一張寫好的題目出去。他交回的答案要正職對過才算數。
開關有三段：關、試跑、啟用。試跑時外部模型照做，答案只拿來對照，沒有人採用。沒設就是關，其他視窗、手機遙控和主帳號都不受影響。
第一批只放安全初篩這類工作：一段文字進去，幾行字出來。每件工作先在固定題庫全對，才能從試跑升到啟用。
自架模型那一段可以先動工。其他帳號那一段，要先知道你指的是哪一種帳號。
這台電腦沒有裝 ollama，所以這次一題都還沒實際跑過。

## Summary

```chartroom
{"chartroom":1,"title":"外部模型實驗：一件工作怎麼走","root":"main"}
{"view":"main","title":"外部模型實驗：一件工作怎麼走","dir":"LR"}
{"node":"key","in":"main","label":"讀開關 foreign.mode（預設 off）"}
{"node":"claude","in":"main","label":"照原本的 Claude 流程"}
{"node":"build","in":"main","label":"腳本只取這件工作要的文字，遮掉金鑰"}
{"node":"send","in":"main","label":"送到開關指名的那一台"}
{"node":"check","in":"main","label":"格式檢查，標上外部模型"}
{"node":"log","in":"main","label":"shadow：只記錄比對，不採用"}
{"node":"confirm","in":"main","label":"on：Claude 逐條確認才算數"}
{"edge":"e1","in":"main","from":"key","to":"claude","label":"off"}
{"edge":"e2","in":"main","from":"key","to":"build","label":"shadow 或 on"}
{"edge":"e3","in":"main","from":"build","to":"send"}
{"edge":"e4","in":"main","from":"send","to":"check"}
{"edge":"e5","in":"main","from":"send","to":"claude","label":"逾時或失敗"}
{"edge":"e6","in":"main","from":"check","to":"log"}
{"edge":"e7","in":"main","from":"check","to":"confirm"}
{"edge":"e8","in":"main","from":"log","to":"claude","label":"Claude 照常做"}
```

### 1. 使用者要的事，逐個動詞對現況

| 動詞 | fankeel 現在有的（路徑） | 缺口 |
|---|---|---|
| 讓自架開源模型做幾件小工作 | `security.local`（lib/profile.js:110，預設 null）→ scripts/security-local.js 直連 ollama `/api/generate`（:62、:105），只收符合格式的行（:26），結果只是候選、reviewer 逐條確認（agents/fankeel-reviewer.md:214），失敗照原流程（skills/fankeel-verify/SKILL.md:300-302） | 只有一件工作；沒有逾時、不遮金鑰、不查位址、輸出不標模型（:60-66，唯一上限是 :90 的 64MB）；這台 `ollama: command not found`；上線後沒量過 |
| 用其他帳號的模型 | `station.accounts`、`station.configDirs` 只顯示（lib/profile.js:75、:80）；bench 與 eval 會開 `claude -p` 子行程，env 整份繼承（scripts/eval.js:129），bench 有 `ctx.env` 掛點（scripts/bench.js:217） | 沒有程式用別的 CLAUDE_CONFIG_DIR 開工作；沒有任何一處清掉 CLAUDE_CODE_CHILD_SESSION；條款未明 |
| 把主帳號額度留給判官與主控 | lib/quota.js 的 readings() 與按帳號分的 accountsOf（:165）；額度用完只記一筆（hooks/stop-failure.js:10） | 派工前不看額度（113 借的第一件，還沒有 TODO）；沒有「這件改走別的帳號」的路 |
| 弄清楚哪些工作外部模型做得來 | `bench.js role <role> --arms`：同題同 seed、check.sh 對標準答案，`runs > 0 && valid === runs && passed === valid` 才算乾淨（lib/bench.js:466），reader 有 12 題（bench/roles/reader/items/） | arm 寫死兩個 Claude id（lib/bench.js:537）；純文字腳本型工作沒有題庫 |
| 用 profile 開關、預設關 | KEYS 是扁平表，`values` 加 `builtin`；`dispatch.workflow` 是 true/false 預設 false（lib/profile.js:42）；`station.remote=true` 要 `--confirm`（scripts/task.js:1588-1601） | 沒有實驗用的群組；沒有物件值，清單型的鍵要各寫 parser（lib/profile.js:646-659） |
| 不讓秘密外流 | lib/sensitive.js 的 maskText（:52）遮 PEM 私鑰、sk-ant-、sk-、AKIA、GitHub 與 Slack token 形狀（:43-50）加使用者字表；本機位址正則（lib/remote.js:14） | 只有匯出 bundle 在用；沒遮 .env 的 KEY=VALUE、密碼、JWT；沒有主機白名單，也沒有任何 hook 管對外連線 |
| 不弄髒花費與額度 | 花費在 session 結束時從它自己的 transcript 算（hooks/leave.js:127-131，lib/usage.js:120）；非 claude id 列 unpriced、$0（lib/prices.js:80） | 腳本直連 HTTP 不寫 transcript，所以完全不出現，也沒地方記；沒有腳本可寫的用量列 |

### 2. 能不能用 Agent 或 Workflow 派到別的端點

不能。fanout 的 item 只有 label、prompt、agentType、model、effort，產出的腳本對每個 item 呼叫宿主的 agent()（lib/workflow-fanout.js:22-24、:37、:47-52），沒有 shell 指令型的 item。guard 對 model 只檢查「有沒有寫」（hooks/guard.js:384-386）。我這個 session 自己拿到的 Agent 工具，model 是 sonnet、opus、haiku、fable 四個別名的列舉，沒有端點欄位；宿主工具的原始碼沒人開過。dispatch-gate 只數 Agent 與 Task，不數 Bash，所以一支 node 腳本直連 HTTP 今天就能跑，security-local.js 正是這樣。

### 3. 設計

**開關（鍵名是提議）。** 新群組 `foreign.*`，全部只讀機器層 profile（`.fankeel/profile.json` 有進 git，端點網址不該跟著 commit；`station.*` 已是這個做法）。
- `foreign.mode`：`values: ['off','shadow','on']`，`builtin: 'off'`。封閉值，lib/profile.js:659 的通用分支就能驗，不用新 parser。改回 off 就是一鍵全關。
- `foreign.url`：一個網址，預設 null。本機位址直接收；非本機要 `--confirm`，照 `station.remote` 的做法。
- `foreign.model`：模型名，沿用 parseModelName（lib/profile.js:410）。
- `foreign.tasks`：逗號分隔，只能填程式裡列出的工作名；一個名字要先在 bench 全對，才由改程式加進名單。
- 第二段才加 `foreign.account`：一個絕對路徑，另一個帳號的設定資料夾。
- `security.local` 不動、照舊有效。要一般化的是傳輸層，不是這把鍵；實驗活下來再併。

**哪些工作夠格。**
- 腳本型，給 27B 自架模型：(a) 安全初篩，已存在，第一個量；(b) TODO 重複初查：問題文字加未結 TODO 的標題與描述，回一個 id 或「沒有」，id 必須存在，todo-writer 照舊自己確認（agents/fankeel-todo-writer.md:31）；(c) 規則段落成對判斷，給「規則文字去重」那張 ready 的 TODO 用，回三個固定詞之一。三者都是一段文字進、短答案出、腳本驗格式、Claude 再確認。
- 角色型，要呼叫工具：只有 fankeel-reader。給「另一個 Claude 帳號」用時模型相同，要驗的只是接線；給 27B 模型只在 bench 裡當延伸測試，因為 Qwen3.8-27B 的模型卡沒寫工具呼叫，Ollama 的相容端點也不支援 tool_choice。
- 永不放行：判官、主控、planner、implementer、fixer、writer、mover、mutator、verifier、reviewer、researcher、mockup。

**怎麼派。**
- 自架或別家公司：stage 的 skill 用 Bash 跑一支 node 腳本，和 verify 今天跑 security-local.js 一樣。腳本自己組 prompt，外部模型沒有工具，拿不到沒遞給它的檔案。
- 另一個 Claude 帳號：沿用 spawnClaudeAsync（scripts/eval.js:125-141），env 是 process.env 加 CLAUDE_CONFIG_DIR、拿掉 CLAUDE_CODE_CHILD_SESSION（記憶檔記過：帶著它不寫 transcript），只給唯讀工具、設預算上限與逾時。fankeel 不讀也不複製任何憑證檔。

**護欄，對應 brief 的限制。**
- 預設關、不留全域痕跡：網址只在 fankeel 的 profile，env 只在子行程，永不寫 settings.json。113 借的「連線被改道」檢查順便當絆線：開關不是 off 時，session 的 env 出現 ANTHROPIC_BASE_URL、HTTPS_PROXY 或 NODE_EXTRA_CA_CERTS 就說一聲。
- 手機遙控與主帳號不動：直連 HTTP 根本不經過 Claude Code。遙控只在該 session 自己的 ANTHROPIC_BASE_URL 指到別處、或帶了 API 金鑰時才關（113 網頁研究第 2、7 列）。「只設在子行程就不影響別的視窗」是從「啟動時讀 env」推出來的，文件沒有這句話。
- 外流：送出前過 maskText。自架在本機＝沒有第三方外流；自架在區網另一台＝離開這台電腦、走明文 http、仍在自己的機器上；別家公司＝送到第三方，`profile set --confirm` 時要講明，命中任何遮蔽就整件不送、照原流程。
- 標記：輸出檔第一行寫模型與主機，交給確認者的 brief 寫明「外部模型的候選」。外部結果不能關 gate、不能寫進工作樹。
- 花費：直連不會進 Claude 的列；另記一份 foreign.jsonl（工作、模型、主機、毫秒、成功或退回），花費頁只顯示次數，不算錢。另一個帳號的子行程，額度列本來就帶 account（hooks/pane-limits.ts:7）。
- 失敗：逾時（要新加）、非 200、格式不對 → 非零結束，照原流程，和 `security.local` 現在的規則相同。

**怎麼量，及格線不是感覺。**
- 離線：bench 加一個 foreign arm，env 走 `ctx.env`。reader 12 題乘預設 5 輪共 60 次，沿用現成規則全對才算過。腳本型工作要新開埋雷題庫：每題埋的每一條都出現在候選裡、每行都過格式正則、5 輪全中。bench/review-planted 也許能沿用，我沒開它。
- 線上 shadow：外部模型照跑，輸出存起來，事後和 reviewer 確認的結果比，漏一條就記一筆。我提議「連續 10 次真實 verify 零漏報」才升 on；這個 10 是本判決提的，兩份來源都沒給數字。
- 另一個 Claude 帳號是同一個模型，要驗的是接線：bench reader arm 在那個帳號下全對，而且額度列落在那個帳號。

**借自別的領域的做法。**
- 功能旗標加暗發布：先讓旗標以關閉狀態上線，一鍵可關 → `foreign.mode` 預設 off，先落鍵與傳輸層。
- 影子部署（AWS SageMaker shadow variants：請求複製一份給影子，只回正式那份的答案）→ shadow 這一段。
- 冠軍與挑戰者（Minitab Model Ops：同樣流量，挑戰者比較好才升）→ bench 的雙 arm。

### 4. 四個選項怎麼收斂

- 選項 1 不採：使用者明講要試，而 fankeel 已經做了一件同形狀的事，補齊的成本小。
- 選項 3 不採。隔離是做得到的：model-relay 的設定與 router 都跟著 CLAUDE_CONFIG_DIR 走（tools/setup.mjs:35，router/router.js:20），base-URL 模式是本機明文 http、不攔 TLS（router.js:635）。但 fankeel 得另寫啟動、健康檢查、用 pid 殺掉（它沒有關閉路由，也不會閒置自退）、寫設定檔、每個資料夾配一個埠；它還是需要 Anthropic 相容的上游（README.md:291），也沒有多帳號憑證庫。plugin 在全新設定資料夾裡載不載得起來，沒人試過。
- 選項 2 採用，修訂三處：先量再信、三段開關、其他帳號另成一段。

### 5. 對 113 的 pick 改了什麼

- 「不安裝 model-relay」不變。
- 113 的 would flip if 寫「改用自架或 API key 的上游 → 轉 3」，這個條件現在成立了一半，我沒有照著轉。理由：那一行寫的時候沒人查過自架伺服器自己會不會講 Anthropic 的格式；現在查到會，model-relay 不必當翻譯，它剩下的功能（額度用完自動換手、對話中切供應商）正是使用者說不要的大範圍。
- 借的兩件都留，而且變重要：「連線被改道」成為這個實驗的絆線，「週額度快滿先提醒」成為改用其他帳號的時機。兩件都還沒有 TODO。
- 新增：`foreign.*` 開關、共用傳輸層、bench 的 foreign arm、其他帳號的啟動器。

### 6. 第一個 edit 與要開的 TODO

第一個 edit：先在 tests/security-local.test.js 加一個失敗的測試——「ollama 接了連線卻不回話，要在逾時內以非零結束」；再把 scripts/security-local.js 的 post() 與取回覆那段抽到 lib/foreign.js，加逾時、maskText、位址檢查、來源標記。這一步就算實驗不做也有用：現在 ollama 卡住，verify 會跟著卡。第二個 edit 才是 lib/profile.js:110 旁邊加 `foreign.mode` 與 tests/profile.test.js 的對應測試。

要開的 TODO，我是唯讀、沒有開，標題照「對象｜狀態」：
1. 外部模型傳輸｜沒有逾時也不遮金鑰（ready）。
2. 外部模型開關｜還沒有（ready）。
3. 外部模型量測｜bench 只認 Claude（ready）。
4. 另一個帳號跑唯讀工作｜沒有啟動器（decision，等上面那一題的答案）。
5. 週額度快滿｜派工前沒提醒（113 借的第一件）。
6. 連線被改道｜沒有檢查（113 借的第二件）。

### 7. 條款：已知與未知

已知：
- Claude Code 文件寫明每個設定資料夾有自己的登入；`claude -p` 與 `claude setup-token` 是給腳本與 CI 用的。
- 消費者條款禁止把帳號登入資訊分享給別人，所以那個帳號必須是使用者自己的。
- 文件禁止的是第三方替使用者轉送訂閱憑證；用 API 金鑰跑腳本明文允許。
- 自架模型完全不碰 Anthropic 的服務。

未知，不猜：
- 一個人能不能持有兩個付費訂閱，消費者條款與商用條款都沒寫。
- AUP 有一句禁止「開多個帳號來規避偵測或產品限制」，研究檔拿到的是摘要、不是逐字；拿第二個帳號分攤額度算不算，沒有任何一頁講。

我的推論，不是條款的話：fankeel 用另一個設定資料夾啟動官方未修改的程式，和使用者自己另開一個終端機做的是同一件事。風險在「有兩個帳號」本身，不在啟動器。

### 8. 其他未知

- 這台能不能跑 27B 模型沒查。4-bit 檔案 16.6–17.7 GB 是第三方量化檔的大小，不是記憶體需求。
- Qwen3.8-27B 存在：2026 年 8 月、Apache-2.0、原生 262,144 context。它的模型卡沒寫工具呼叫；前一版 Qwen3.6-27B 有寫。
- 帶 plugin 與子代理的 `claude -p` 對非 Claude 端點行不行，沒跑。官方文件說「不支援把 Claude Code 經閘道接到非 Claude 模型」，是不支援，不是禁止。
- 另一個設定資料夾下的子行程會不會觸發 fankeel 的 hook、在花費頁留一列，沒跑。
- `profile set` 經 parseValue 驗值，是 reader 推論的。

### 9. 各 reader 找到什麼、抽查結果

- 113 判決：pick、flip 條件、ask human 三個選項與使用者的原話都在（:78、:85、:91-102）。抽查 :78-102 相符。
- 113 的 fankeel 條目：模型釘選、guard、站台只讀 bridgeSessionId、花費額度都只是顯示。抽查 lib/profile.js:34、:43 相符。
- model-relay 隔離：見第 4 節。抽查 setup.mjs:35、router.js:20、:635、README.md:291 相符。
- 113 網頁研究：閘道頁、遙控頁、消費者條款各一列。抽查第 1、4、5、6、7 列相符；ollama、自架、Qwen 在那份檔裡沒有。
- security-local：抽查 :22、:26、:60-66、:90、:105-119 與 lib/profile.js:110、:406-413 相符；沒有逾時是我在 post() 裡親眼確認的。
- 派工路徑：抽查 lib/workflow-fanout.js:20-27、:37-52 相符。
- claude 子行程：抽查 scripts/eval.js:123-142、scripts/bench.js:217、:246 相符。Claude Code 版本 2.1.332。
- 量測：抽查 lib/bench.js:466、:537、:742-744 相符。另一位 reader 把 :744 寫成 :743。
- 花費：抽查 hooks/leave.js:125-131、lib/usage.js:120 相符，summariseTree 那行實際在 :131。
- profile 與帳號：抽查 :42、:75、:80、:646-659 相符。專案層與機器層 profile 都沒設 `security.local`、`station.accounts`、`station.configDirs`。
- TODO：抽查「規則文字去重」（ready，第 12 行寫這台沒裝 ollama）與「渲染審查」（watch，第 14 行 moondream2）相符。沒有任何未結 TODO 提到 qwen、其他帳號、model-relay。
- 候選工作：抽查 agents/fankeel-todo-writer.md:29-32、:79-86 相符。除了 security-local.js，沒有任何腳本呼叫非 Claude 模型，也沒有 agent 釘 haiku。
- 遮蔽與外連：抽查 lib/sensitive.js:39-70、lib/remote.js:14 相符，SHAPES 實際在 :43。
- chartroom：抽查 fields.js:85-92、judgepage.js:14-15 相符。
- 網頁研究：抽查研究檔第 14、20、22-25、27 列與結論第 35-60 行，與回報一致。

三位 reader 的回報被 harness 標了「像指令的字樣」，內容是引用程式碼裡的 `bypassPermissions` 與 settings.json，我當引文看，沒有照做任何事。

一件沒照規定的事：這個 shell 把超過約 8,000 字元的指令截斷，我只好把 reader 的題目分成五個暫存檔再合成一個，寫在這個任務的 scratch 資料夾（j114-items-1.json 到 j114-items-5.json、j114-items-all.json），只當 fanout.js write 的輸入，沒有刪。另外我用 context.js add 記了六條事實。

相關路徑：
- F:\ymlab\fankeel\.fankeel\build\ask\114-other-model-experiment-brief.md
- F:\ymlab\fankeel\.fankeel\build\ask\114-workflow-result.json
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\114-other-model-web.md
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\context.md
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-25-model-relay-adopt-risk.md
- F:\ymlab\fankeel\scripts\security-local.js
- F:\ymlab\fankeel\lib\profile.js
- F:\ymlab\fankeel\lib\workflow-fanout.js
- F:\ymlab\fankeel\lib\bench.js
- F:\ymlab\fankeel\scripts\bench.js
- F:\ymlab\fankeel\lib\sensitive.js

## 人類的回答

answered: 2026-11-25T05:55:15.190Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 這次的實驗分兩段：一段是你自己架的開源模型，一段是「其他帳號」的模型，後者只拿來跑「只讀檔案、不改東西」的查資料工作。你說的「其他帳號」是哪一種？ | 我自己的另一個 Claude 訂閱帳號 | 有自架模型 可能是走 API 這樣 或是 GEMINI 的 AI 帳號 看是用 AGY 還是甚麼 或是 CODEX? 這些雲端訂閱帳號額度 並非 API CREDIT | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-25T05:56:27.944Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

