---
judged: 2026-11-25T06:21:20.541Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: f84f20c1-b477-499f-b24a-6ec7bedb88bc
stage: ask
human: yes
sources: cablate/model-relay@96fa1868869d39fbf40a545386324dde8f3702e1
---

# Brief 115 — re-judge: "other account" means other vendors' subscription CLIs (Gemini / Antigravity / Codex), not API …

## Question

record: docs/90-agent/judgements/2026-11-25-other-model-experiment.md
sources: cablate/model-relay@96fa1868869d39fbf40a545386324dde8f3702e1@2026-11-25

# Brief 115 — re-judge: "other account" means other vendors' subscription CLIs (Gemini / Antigravity / Codex), not API credit

html: yes

## Question

Judgement 114 (`docs/90-agent/judgements/2026-11-25-other-model-experiment.md`, read pick, ask human, Summary whole) picked: build into fankeel a default-off `foreign.mode` (off|shadow|on) key; foreign models only via a standalone node script (self-hosted / other provider over HTTP) or a `claude -p` child (another Claude account); every task passes bench n/n before `on`; 113's "don't install model-relay + two borrows" stands. Its `ask human:` asked which kind "other account" means. The user answered outside every option, verbatim:

> 有自架模型 可能是走 API 這樣 或是 GEMINI 的 AI 帳號 看是用 AGY 還是甚麼 或是 CODEX? 這些雲端訂閱帳號額度 並非 API CREDIT

supplement: none.

Reading: (a) the self-hosted model would be reached over an API (an HTTP endpoint — 114's script path); (b) "other account" = the user's **cloud subscription quotas at other vendors**, used through those vendors' own tools — Google's Gemini subscription via Gemini CLI or Antigravity (`agy`, the user is unsure which), or OpenAI's ChatGPT subscription via Codex CLI — explicitly **not** pay-per-token API credit. Not a second Claude account (114's assumed option).

The question: how should fankeel run a few narrow read-only tasks on those subscription CLIs, opt-in and default off, and what does this change in 114's design?

Options to converge on (pick one as `pick:`; you may refine):
1. Keep 114 as is, self-hosted only; drop "other account" for now (say why and what would change it).
2. Extend 114: a second transport beside the HTTP script — fankeel spawns the vendor CLI headless (`codex exec …`, `gemini -p …`, `agy …` or whichever has a non-interactive mode) as a child process for one task, read-only/sandboxed, prompt in, text out, through the same `foreign.*` key, mask, timeout, provenance mark, shadow→on bench gate. Name which CLIs qualify, their headless flags, sandbox/approval flags, how auth with the subscription works headless, the key shape, and the first edit.
3. Something else, named (e.g. an MCP bridge one of those CLIs exposes; driving them through their own SDKs).

Open-ended: restate as verbs (e.g. "spend the Gemini/ChatGPT subscription quota I already pay for on fankeel's cheap reading work", "keep the Claude weekly quota for the judge and controller", "compare another vendor's model on a fixed bench") and check each against what fankeel has. Add one or two candidates from another field, naming the practice borrowed (e.g. CI runners abstracted behind one job interface; multi-cloud broker with per-provider adapters and a capability matrix). A practice, not a role-play. Converge to one `pick:`.

## Evidence already gathered (read, do not re-fetch)

- 114's reader results: `F:\ymlab\fankeel\.fankeel\build\ask\114-workflow-result.json`; 114's web research: `F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\114-other-model-web.md`; 113's: `113-workflow-result.json`, `scratch\113-model-relay-web.md`.
- Task facts: `F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\context.md`.
- On this machine: `which codex gemini agy` → none of the three is installed (checked 2026-11-25). Claude Code 2.1.332; Node present; no ollama.

## What only the outside world answers (send a researcher; official vendor docs first, current as of 2026-11)

- Codex CLI: headless mode (`codex exec`?), sandbox / approval flags for read-only, ChatGPT-plan sign-in usable headless, quota of each ChatGPT plan for CLI use, whether terms allow scripted/automated use of the subscription, Windows support, output format (JSON?).
- Gemini CLI: `-p`/non-interactive flags, read-only / sandbox, sign-in with a Google AI subscription (Google One AI Pro/Ultra) vs API key, quota per plan, terms on automation, Windows.
- Antigravity (`agy`): what it is, whether it has a CLI/headless mode at all, its quota model.
- For each: does a non-interactive run write a transcript/usage fankeel could read for a usage row; does it read project instruction files (AGENTS.md, GEMINI.md) or run tools on its own that would widen egress beyond the prompt.

## New things to read in fankeel (`F:\ymlab\fankeel`)

- 114's proposed transport seam: `scripts/security-local.js`, `lib/profile.js:110` and around, `scripts/eval.js:123-142` (spawnClaudeAsync), `scripts/bench.js:217` (`ctx.env`), `lib/bench.js:466,537,742-744` (arms hard-coded to Claude ids).
- Windows child-process patterns fankeel already uses (spawn with `shell`, `.cmd` shims for npm-installed CLIs, windowsHide, timeouts): grep `scripts/` and `lib/` for `spawn(`, `execFile`, `windowsHide`, `.cmd`.
- Usage/quota attribution: `lib/quota.js`, `hooks/pane-limits.ts`, station spend page — could a foreign-CLI row fit, or only a count (114 proposed `foreign.jsonl`)?
- Open TODOs: `docs/90-agent/todo/` (codex, gemini, antigravity, foreign).

## Constraints that decide the answer

- Default off; nothing global; the user's main Claude sessions, Remote Control and settings untouched.
- Read-only tasks only; a vendor CLI is an agent with its own tools — say how fankeel keeps it from editing files, running commands, or reading beyond what the task hands it (sandbox flags, a temp working directory with only the task's text, no project checkout).
- Egress: anything sent leaves to Google / OpenAI; say so at `--confirm`, mask first, refuse on a mask hit (as 114).
- Terms: subscription used by a script — mark known vs unknown per vendor, don't guess.
- Measurement: same bench gate as 114 (n/n offline, shadow online before `on`).
- None of the CLIs is installed: the first edit must be testable without them (a fake CLI in tests).

## Shape

The seven fields, `ask human:` last (`nothing` if none). Then `## 白話` (≤600 chars, 繁體中文): what changes, which CLI first, how it stays off and read-only. Then `## Summary`: verbs table, a per-CLI capability matrix (headless flag | read-only/sandbox | subscription auth headless | quota | terms on automation | Windows | known/unknown), the transport design and key shape, what changes vs 114, first edit, TODOs to open, unknowns.

## Answer

pick: 2（修訂）— 在 114 的傳輸層加第二條路：fankeel 自己開別家命令列工具的子行程，文字從 stdin 進、答案出來。第一個只接 OpenAI 的 Codex CLI（`codex exec -`、唯讀沙箱、空的暫存資料夾、專用的登入資料夾）；Google 訂閱現在歸 Antigravity CLI（agy），條款把第三方工具列為停權理由，先不接；114 的「另一個 Claude 帳號」與 `foreign.account` 拿掉，自架模型照 114 走 HTTP 腳本。
why: 這些訂閱額度只能經各家自己的工具用到，而 fankeel 派工帶不了端點（lib/workflow-fanout.js:24）；現成的子行程寫法已有 stdin 送字、Windows `.cmd` 重試、可注入的 spawn，只是程式名寫死成 claude（scripts/eval.js:125-158），抽出來就是第二條路。
Codex CLI 要用的每個控制點官方文件都有：`codex exec -`、預設唯讀沙箱、`--ephemeral`、`--skip-git-repo-check`、`web_search="disabled"`、CODEX_HOME、沿用已存的 ChatGPT 登入、Windows 原生（115-codex-web.md:9-23）。
Google 這邊，Gemini CLI 的 README 寫個人方案已在 2026-06-18 移到 Antigravity CLI（115-google-web.md:11）；agy 有 `-p` 無頭模式，但沒找到唯讀旗標、stdin 只收 stream-json、官方頁沒寫 Windows，條款第 6 條把第三方軟體與工具列為停權理由，另有一則 11-03 的停權貼文（115-google-web.md:18,20,23）。
條款兩家都標未知、不猜：OpenAI 的文件建議程式用 API 金鑰，但也寫存取權杖是給受信任的腳本與私人 runner 用的，法律條款頁沒開到（115-codex-web.md:18）；Google 那一句包不包含「自己的腳本叫官方工具」，沒有官方說法（115-google-web.md:44）。
抽查 10 位各一處：8 位相符；spawn-and-fakes 有兩個行號差 11–12 行（實為 scripts/eval.js:156、:158），114-judgement 把板子數成 8 個節點（實為 7 個），內容都相符。網頁引句是抓取工具的摘要、不是逐字；三支工具這台都沒裝，一題都沒實際跑過。
would flip if: OpenAI 的使用條款明文禁止用訂閱登入跑腳本，或實測 `codex exec` 在唯讀沙箱下會自己去讀暫存資料夾以外的檔案而且關不掉 → Codex 也不接，退回選項 1（只做自架）。
Google 明講「自己的腳本叫官方 agy」不算第三方、而且 agy 有了唯讀旗標 → agy 進名單當第二個；宿主的 Agent 工具開放指定外部程式 → 改走派工。
unread: 我自己沒有整份開任何檔，只抽查；網頁我開不了，只核對兩份研究檔的列。沒有人開的：lib/chartroom/ 與 lib/judgepage.js（這位 reader 因指令長度被我拿掉）；OpenAI 的 Terms of Use 頁；Google 的 OpenClaw 停權討論串（只有搜尋片段）；agy 的額度頁；lib/profile.js 只讀 60–200 行；docs/90-agent/todo 只讀 grep 命中的；station 讀的是 station-ui/src，沒讀打包後的檔；tests/bench.test.js 沒整份開；機器層 profile 存在哪沒讀。沒跑過的：codex、gemini、agy（都沒裝）、bench、任何一次外送。brief 要 Gemini CLI 與 Antigravity 分開查，我併成一位 researcher；brief 寫的 scripts/eval.js:123-142 現在是 :125-158。
delegated: 全部 sonnet。docs/90-agent/judgements/2026-11-25-other-model-experiment.md、docs/90-agent/judgements/2026-11-25-model-relay-adopt-risk.md；.fankeel/build/task-20261125T050102/context.md、.fankeel/build/ask/114-workflow-result.json；.fankeel/build/task-20261125T050102/scratch/114-other-model-web.md、113-model-relay-web.md、.fankeel/build/ask/113-workflow-result.json；scripts/security-local.js、lib/sensitive.js、lib/profile.js:60-200、scripts/task.js 的 --confirm 兩處、tests/security-local.test.js、tests/profile.test.js、docs/01-guide/profile.md；scripts/eval.js:100-175、scripts／lib／hooks 的 spawn grep、tests/eval.test.js、tests/drive.test.js、tests/browsers.test.js、package.json；scripts/bench.js、lib/bench.js、tests/bench.test.js 與 tests/drift.test.js 的命中行；lib/quota.js、hooks/pane-limits.ts、lib/spend.js、lib/station.js、lib/intercepts.js、station-ui/src/components/Spend.tsx、Session.tsx、Review.tsx、scripts/spend.js；docs/90-agent/todo/ 的 grep 命中、scripts/todo.js、docs/90-agent/reference/plain-language.md、docs/90-agent/reference/improvement-brief.md。sonnet（researcher）— OpenAI 官方頁，寫入 F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\115-codex-web.md。sonnet（researcher）— Google 官方頁 13 頁，寫入 F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\115-google-web.md。sonnet — ask human 區塊的冷讀。
checklist: 1 114 的設計（鍵、傳輸、遮蔽、及格線、第一個 edit、TODO）— answered。2 114 的 reader 已確立的事實 — answered。3 context.md 全部事實 — answered（原 8 條，我加 7 條）。4 先前的網頁研究有沒有講到別家 CLI 或它們的條款 — answered：零筆。5 model-relay 怎麼碰訂閱帳號、113 借的兩件 — answered。6 security-local.js 與 maskText 的接點 — answered。7 profile 鍵怎麼宣告、驗證、要確認才生效 — answered。8 fankeel 在 Windows 怎麼開子行程 — answered。9 bench 的 arm 要改哪裡 — answered。10 沒裝工具時怎麼測 — answered：主流是注入 spawn，沒有現成的假執行檔；假的 http 伺服器有（tests/security-local.test.js:37-46）。11 用量進不進得了花費頁 — answered：進不了，只能另記帳本。12 相關 TODO 與既有立場 — answered：沒有。13 白話規則 — answered。14 chartroom 格式與 record 的檢查 — not answered（沒派 reader）；板子照 114 那塊的行格式寫，用 lib/board.js 的 checkBoard 驗過 0 problems，故意改壞的一份會報 bad-ref；record 的檢查碼沒讀。15 網頁：Codex CLI — answered，六項標未知。16 網頁：Gemini CLI — answered：個人方案已不走它。17 網頁：Antigravity — 部分 answered：無頭模式與條款有；額度、Windows、唯讀旗標、指示檔沒查到。cold read: 通過（兩題與五個選項都複述正確；它指出兩題的先後關係沒講、「打開」指什麼要猜，我事後改了三個選項的用字，改後沒有再讀一次）。
ask human:
  - q: 這次要接的是別家公司自己出的「命令列工具」，也就是在終端機打一行字就能問模型的程式。OpenAI 的叫 Codex CLI，扣 ChatGPT 付費方案的額度；Google 的叫 Antigravity CLI（指令是 agy），扣 Google AI Pro 或 Ultra 的額度。你現在有在付費的是哪幾個？
    option: ChatGPT 付費方案和 Google AI 方案都有 (assumed)
      pro: 第一個接的是 Codex CLI，安全初篩（先讓便宜的模型圈出可疑的程式碼，再交給 Claude 確認）這類小工作會改扣 ChatGPT 的額度。
      con: Google 那份額度這一輪還用不到，要看下一題怎麼決定。
    option: 只有 ChatGPT 付費方案 → 只接 Codex CLI；Google 那一段整個不做，也不留待辦事項
      pro: 要做的東西最少，完全不碰 Google 的停權條款。
      con: 以後你買了 Google 方案，要再回來補做一次。
    option: 只有 Google AI 方案 → 先只做「開別家工具、送字、收答案」這段共用程式，用一支假的小程式冒充工具來測；真的工具一家都不接，agy 接不接看下一題
      pro: 不會做出一個你沒有帳號可用的 Codex 接法。
      con: 下一題如果也選先不接，這一輪做完還沒有任何訂閱額度能拿來跑 fankeel 的工作。
    reason: 你付了哪幾家的月費只有你知道，專案裡的檔案和指令都查不到帳單。
  - q: Google 的使用條款寫著：用第三方的軟體或工具去存取它的服務，帳號可能被停用。11 月 3 日有一位使用者貼文說，他讓自己的程式叫官方的 agy 跑了一次，帳號就被停了，Google 沒有回那則貼文。「自己的腳本去叫官方工具」算不算在內，Google 沒有講清楚。agy 要不要接？
    option: 先不接 agy，等 Google 講清楚，或你自己問過 Google 客服 (assumed)
      pro: 你的 Google 帳號不會因為這個實驗被停用。
      con: Google AI 方案的額度這段時間用不到 fankeel 的工作上。
    option: 要接，啟用前先看風險說明再確認 → agy 也排進要做的清單，你有 ChatGPT 方案就排在 Codex CLI 後面，沒有就排第一個。你在設定裡啟用它時，畫面會先列出那條停權條款和那則貼文，要你再確認一次才生效，之後隨時可以關掉
      pro: Google AI 方案的額度可以拿來跑安全初篩這類小工作。
      con: 你的 Google 帳號有可能被停用，停用後救不救得回來沒有人能保證。
    reason: 要不要拿自己的帳號冒這個險是你的決定；條款那句話包不包含這種用法只有 Google 能回答，官方網頁上查不到。

## 白話

別家訂閱先只接 OpenAI 的 Codex，Google 的先不接。「另一個 Claude 帳號」那一段拿掉。
這像請隔壁公司的人幫忙看一張紙：只把那張紙遞過去，人不進辦公室。fankeel 會在一個空資料夾裡叫 Codex 的命令列工具，只給它那件工作的文字，設成只能讀、不能上網、不留紀錄。
開關預設是關的，要你自己打開並確認一次。送出前先遮金鑰，遮到東西就整件不送。逾時、失敗、或它自己動用了工具，結果都丟掉，照原本的 Claude 流程走。
Google 的訂閱額度現在要經 Antigravity 的工具（agy）才用得到。它的條款寫著用第三方工具可能停權，還有人貼文說跑一次就被停，所以先不接，等你決定。
能交出去的只有安全初篩這類小工作，省下的 Claude 額度不多。每件工作要先在固定題庫全對才放行。
三支工具這台都還沒裝，這次一題都沒實際跑過。

## Summary

```chartroom
{"chartroom":1,"title":"別家訂閱 CLI：一件工作怎麼走","root":"main"}
{"view":"main","title":"別家訂閱 CLI：一件工作怎麼走","dir":"LR"}
{"node":"key","in":"main","label":"讀開關 foreign.mode（預設 off）"}
{"node":"claude","in":"main","label":"照原本的 Claude 流程"}
{"node":"mask","in":"main","label":"只取這件工作的文字，遮金鑰"}
{"node":"via","in":"main","label":"看 foreign.via 指哪一條路"}
{"node":"http","in":"main","label":"http：自架模型的網址（114 原案）"}
{"node":"codex","in":"main","label":"codex：空資料夾、唯讀，開 Codex CLI"}
{"node":"agy","in":"main","label":"agy：條款有停權條文，不在名單"}
{"node":"check","in":"main","label":"查格式、查有沒有動用工具，標來源"}
{"node":"log","in":"main","label":"記一筆到外部模型帳本，只算次數"}
{"node":"confirm","in":"main","label":"shadow 只比對；on 由 Claude 逐條確認"}
{"edge":"e1","in":"main","from":"key","to":"claude","label":"off"}
{"edge":"e2","in":"main","from":"key","to":"mask","label":"shadow 或 on"}
{"edge":"e3","in":"main","from":"mask","to":"claude","label":"遮到東西就不送"}
{"edge":"e4","in":"main","from":"mask","to":"via"}
{"edge":"e5","in":"main","from":"via","to":"http"}
{"edge":"e6","in":"main","from":"via","to":"codex"}
{"edge":"e7","in":"main","from":"via","to":"agy","label":"不開放"}
{"edge":"e8","in":"main","from":"http","to":"check"}
{"edge":"e9","in":"main","from":"codex","to":"check"}
{"edge":"e10","in":"main","from":"codex","to":"claude","label":"逾時、失敗或用了工具"}
{"edge":"e11","in":"main","from":"check","to":"log"}
{"edge":"e12","in":"main","from":"log","to":"confirm"}
```

行號沒有另外註明的，是 reader 回報的；我親自開過的列在第 10 節。

### 1. 使用者要的事，逐個動詞對現況

| 要做的事 | fankeel 現在有什麼 | 缺什麼 |
|---|---|---|
| 把已經付錢的 ChatGPT／Google 訂閱額度花在 fankeel 的便宜工作上 | 沒有任何一條路會叫 Codex、Gemini 或 Antigravity：lib、scripts、hooks、agents 裡 grep 零筆。待辦「多平台交付｜等第二平台再定」（docs/90-agent/todo/entry-1.md:2-7，state: watch）講的是把 fankeel 裝進別的宿主，是另一件事 | 第二條傳輸 |
| 把 Claude 的週額度留給判官和主控 | 讀得到 Claude 自己的額度（lib/quota.js:18），派工前不檢查（hooks/stop-failure.js:10）；113 借的「快滿先提醒」還沒開 TODO | 提醒照 113 做。能交出去的三件都是小工作，省下的不多（見第 4 節末） |
| 自架模型走 API | scripts/security-local.js 直連 ollama（:60 的 post、:105 呼叫），沒逾時、沒遮蔽 | 114 的第一個 edit，不變 |
| 在固定題庫上比別家模型 | arm 就是 Claude 模型名（lib/bench.js:537）；沒有 transcript 就記成錯誤（scripts/bench.js:255-257）；全對才算過（lib/bench.js:466） | runJob 多一條不靠 transcript 的 runner 分支 |
| 預設關、一鍵關 | 預設關的先例 dispatch.workflow（lib/profile.js:42）；封閉值走通用驗證（lib/profile.js:662-664）；「要確認才生效」的先例是 station.remote（scripts/task.js:1594-1596） | `foreign.mode`、`foreign.via` |
| 秘密不外流 | maskText 經呼叫者給的 counts 回報命中數（lib/sensitive.js:52-57），目前只有匯出在用 | 送出前呼叫，命中就不送 |
| 看得到用了多少 | 花費列沒有供應商欄（lib/spend.js:85-101）；花費頁把 0.005 美元以下的整組丟掉（station-ui/src/components/Spend.tsx:256）；額度卡只認 Claude | 另記帳本、只顯示次數。別家還剩多少額度，fankeel 看不到 |

### 2. 每支工具的能力表

| 工具 | 無頭旗標 | 唯讀／沙箱 | 訂閱登入能否無頭 | 額度 | 條款對自動化 | Windows | 結論 |
|---|---|---|---|---|---|---|---|
| Codex CLI（OpenAI） | `codex exec -` 把 stdin 當整段 prompt；`--json` 出 JSONL；`-o` 存最後一則；`--ephemeral` 不留紀錄；`--skip-git-repo-check`（已知，官方） | exec 預設唯讀；`sandbox_mode=read-only`、`approval_policy=never`；網路預設關；`web_search="disabled"` 拿掉搜尋（已知）。唯讀仍可讀檔、跑不寫入的指令，兩頁官方文件說法不一；讀不讀得到工作資料夾以外：未知；AGENTS.md 沒有文件記載的關法：未知 | `codex login` 後憑證在 CODEX_HOME 的 auth.json；exec「沿用已存的登入」；`--device-auth` 是 beta（已知） | Plus／Business：每 5 小時一個範圍，官方寫不是固定數字；Pro 目前沒有 5 小時上限；可能另有週上限。exec 算不算、額度用完時的結束碼：未知 | 文件：「程式化流程請用 API 金鑰」「存取權杖是給受信任的腳本、排程與私人 CI runner」。個人方案能不能這樣用的合約條文：未知（條款頁沒開） | 原生 PowerShell 加 Windows 沙箱；沒做提權設定時不支援「禁止讀取路徑」（已知）。npm 裝出來是不是 `.cmd`：未知 | 夠格當第一個 |
| Antigravity CLI（agy，Google） | `-p`／`--print`、`--output-format text|json|stream-json`、`--print-timeout`（已知，官方）。stdin 只收 `--input-format stream-json` | 沒找到唯讀旗標；要核准而拿不到的動作會被軟性拒絕、結束碼仍是 0；另有一個「全部核准」旗標，絕對不能傳 | 互動登入一次後沿用快取；自動化可用 ADC（已知） | 官方頁沒寫：未知 | 條款第 6 條：用第三方軟體、工具或服務存取，可停用 Antigravity 與 Gemini CLI 帳號（已知）。自己的腳本叫官方 agy 算不算：未知；一則 2026-11-03 貼文說跑一次就被停（社群，Google 沒回） | 安裝頁與無頭頁都沒寫：未知 | 現在不夠格 |
| Gemini CLI（Google） | `-p`，會接在 stdin 後面；JSON 輸出（已知） | `--approval-mode plan` 是唯讀；policy 的 deny、`tools.exclude`；無頭時要問人的一律拒絕；`GEMINI_CLI_HOME` 可隔離（已知） | 個人的 Google AI Pro／Ultra 已在 2026-06-18 移到 Antigravity CLI；Gemini CLI 現在給 Code Assist 授權用（README，主要來源） | 不適用 | 條款頁：直接存取其背後服務是違規，點名用它的 OAuth 接 OpenClaw（已知） | 支援 | 形狀最合，但吃不到你的訂閱 |

使用者問「GEMINI 的 AI 帳號看是用 AGY 還是甚麼」：照研究檔，答案是 agy。

### 3. 傳輸設計與鍵的形狀（鍵名是提議）

同一個 `lib/foreign.js`，同一個入口 `send({ via, task, prompt, timeoutMs })`，工作本身不知道走哪條路。

鍵，全部只讀機器層 profile（沿用 114）：
- `foreign.mode`：off｜shadow｜on，內建 off。不變。
- `foreign.via`（新）：`values: ['http','codex']`，內建 `http`。封閉值，通用驗證就夠，不用新 parser。設成 `codex` 要 `--confirm`，寫在 station.remote 那個檢查旁邊（scripts/task.js:1594）。`agy` 不在名單裡，`profile set foreign.via agy` 會被「key is one of」擋掉。
- `foreign.url`：只有 via 是 http 時用。不變。
- `foreign.model`：via 是 codex 時當模型旗標傳，沒設就用工具自己的預設（旗標名我沒查，落地時看 `codex exec --help`）。
- `foreign.tasks`：不變。
- `foreign.account`：拿掉。
- 專用的登入資料夾不設鍵：放在機器層設定旁邊的固定位置，只以 CODEX_HOME 放進子行程的 env。使用者自己在終端機對那個資料夾登入一次；fankeel 不讀、不複製 auth.json（114 的原則）。fankeel 在裡面寫一份 config.toml：唯讀沙箱、approval never、搜尋關、不存歷史、憑證存檔案；沒有 MCP、沒有 AGENTS.md。`-c` 旗標只在設定頁看到、沒在指令參考頁確認（115-codex-web.md:47），所以走設定檔。

工具表（一列一支工具）：程式名、固定旗標、stdin 形式、設定資料夾的環境變數、怎麼從輸出取答案、廠商名。Codex 那一列的固定旗標是 `exec - --json --ephemeral --skip-git-repo-check --sandbox read-only`。

一次呼叫的流程：
1. maskText 帶 counts 物件；任何命中就回「沒送」，不開子行程（lib/sensitive.js:52-57；不帶 counts 會在第一次命中時丟例外）。
2. 在專案外開一個空的暫存資料夾當 cwd。放在專案裡的話，Codex 會往上找到 git 根目錄讀 AGENTS.md（115-codex-web.md:15）。
3. env 用白名單：PATH 與系統必要變數加 CODEX_HOME；拿掉 `OPENAI_API_KEY` 這類金鑰變數，免得悄悄改扣 API 額度。使用者明講不要 API 額度；工具會不會優先用環境變數裡的金鑰我沒查，拿掉無害。
4. prompt 只走 stdin，argv 全是常數。Windows 上 `.cmd` 會退到 cmd.exe 重試（scripts/eval.js:158），那時組進指令列的只有常數，不會有使用者文字。
5. 逾時就殺。現有寫法是 `child.kill()`（scripts/eval.js:140），經 cmd.exe 時殺不到真正的程式；要照 lib/suite.js:755、scripts/station.js:227 用 `taskkill /T /F`。
6. 讀 JSONL：只認白名單裡的事件；出現任何指令執行、工具或搜尋事件，或不認得的事件，整個結果丟掉、記成「用了工具」。事件名稱要等真的跑過才知道（115-codex-web.md:21）。
7. 非零結束、空輸出、格式不對 → 照原本的 Claude 流程。額度用完長什麼樣沒有文件（115-codex-web.md:20），一律歸這一類，stderr 尾巴遮過後記進帳本。
8. 輸出第一行標模型、廠商、走哪條路；帳本一列：工作、路、廠商、模型、毫秒、結果。帳本的先例是每天一檔的 JSONL（lib/intercepts.js:18、lib/station.js:551）。

`--confirm` 要講的三句：這件工作的文字會送到 OpenAI；扣的是你 ChatGPT 方案的額度，和你自己用 Codex、ChatGPT 共用；OpenAI 的文件建議程式改用 API 金鑰，個人方案能不能這樣用沒有查到明文。

### 4. 怎麼守住唯讀，以及守不住的地方

防得住的：寫檔（唯讀沙箱）、指令連網（預設關）、搜尋（設成 disabled）、MCP（新資料夾裡沒有）、使用者自己的 Codex 設定與全域指示檔（專用資料夾）、專案的指示檔（cwd 在專案外）、留下對話紀錄（`--ephemeral`）。

防不住、只能事後發現的：Codex 是帶工具的 agent，唯讀沙箱下仍可讀檔、跑不寫入的指令；讀不讀得到 cwd 以外沒有文件，Windows 沒提權時連「禁止讀取」規則都不生效（115-codex-web.md:12,23）。它真的去讀了別的檔，內容在 fankeel 丟掉結果之前就已經送到 OpenAI。所以交出去的只限「一段文字進、短答案出」的工作，prompt 自己帶齊內容；也所以啟用前要使用者確認。這一點要在裝好 Codex 之後實測，過不了就退回選項 1。

角色型的工作（讓 Codex 當 reader 讀專案）不做：那等於把整個 checkout 交給別家 agent，brief 的限制不允許。這也是省額度有限的原因：真正吃 Claude 額度的是 reader 的大量派工，交不出去；交得出去的是 114 列的三件（安全初篩、TODO 重複初查、規則段落成對判斷）。

### 5. 怎麼量

及格線照 114：離線每件工作的埋雷題庫全對，線上 shadow 連續 10 次零漏報才升 on（10 是 114 提的）。差別：
- bench 的 foreign arm 不能只換 env。runJob 現在一定要 transcript（scripts/bench.js:255-257），所以要加「有 runner 就直接呼叫、把文字寫進 result.txt、照跑 check.sh」的分支，並改 ROLE_ARMS（lib/bench.js:537）、判定那一行（lib/bench.js:743）、`--arms` 的檢查（scripts/bench.js:416）。這種 arm 沒有金額。
- 每跑一次都扣使用者的方案額度，Plus 每 5 小時的範圍又不固定（115-codex-web.md:19）。codex arm 要一題一題依序跑、題數小；被額度擋下的那次算無效不算失敗，照現有規則那個 arm 就不乾淨，改天重跑。
- 114 給「另一個 Claude 帳號」準備的 reader 題庫 60 次，不需要了。

### 6. 借自別的領域的做法

這三個出自我對這些領域的了解，這一輪沒有另外查出處。
- CI 的 runner 把不同執行環境藏在同一個 job 介面後面（GitLab Runner 的 shell、docker、kubernetes executor 跑同一份 job）→ 工作只呼叫 `send()`，`foreign.via` 選執行者；加一支工具是加一列，不動工作。
- 多雲仲介的能力表：某家具備全部必要能力才會被排進去 → 工具表的必要欄是無頭、stdin 收純文字、唯讀旗標、可隔離的設定資料夾、官方支援 Windows、條款不禁止。Codex 六項過五項，條款一項是「不禁止但不建議」；agy 有四項不過。
- 密封式建置（Bazel 的沙箱動作只看得到宣告的輸入）→ 空的暫存資料夾加專用設定資料夾，唯一的輸入是那段 prompt。

### 7. 三個選項怎麼收斂

- 選項 1 不採：使用者明講這些是已付費的訂閱額度；Codex 的控制點文件齊全，補上的成本是一個工具表加一個假工具測試。它留作退路。
- 選項 3 不採。MCP 橋：官方 SDK 頁寫 `codex mcp-server` 已移除（115-codex-web.md:25，另一頁可能還沒改）；而且 MCP 伺服器是整個 session 的設定，主對話裡每個 agent 都叫得到，繞過遮蔽與開關，違反「不留全域痕跡」。SDK：要多一個相依套件和常駐的 app-server，只為了一進一出的呼叫。
- 選項 2 採用，修訂三處：只接 Codex；agy 留在名單外；工具用了任何工具就丟掉結果。

### 8. 對 114 改了什麼

- 拿掉：`claude -p` 子行程跑「另一個 Claude 帳號」那一段、`foreign.account`、它的啟動器 TODO、reader 題庫那 60 次，以及跟著它的未知（兩個付費帳號、AUP 多帳號那句、別的設定資料夾下的花費列）。114 的 would flip if「Anthropic 明文禁止一人用兩個訂閱帳號」不再相關。
- 新增：`foreign.via`、工具表、專用登入資料夾、事件白名單、Windows 的整棵樹終止、env 白名單。
- 不變：`foreign.mode` 三段、`foreign.url`／`model`／`tasks`、遮蔽命中就不送、來源標記、帳本只算次數、shadow 的 10 次、113 的「不安裝 model-relay」與借的兩件、114 的第一個 edit。

### 9. 第一個 edit 與要開的 TODO

順序：
1. 114 的第一個 edit 照舊先做：tests/security-local.test.js 加「接了連線不回話要在逾時內非零結束」，沿用那個假的 http 伺服器（:37-46）；把 post() 抽到 lib/foreign.js。
2. 這份判決自己的第一個 edit：新測試檔先寫、先看它失敗。(a) 用注入的 spawn，照 tests/eval.test.js:308-352 的寫法，斷言：程式名來自工具表、argv 等於固定旗標且不含 prompt 文字、prompt 從 stdin 進、cwd 是專案外的空資料夾、env 有 CODEX_HOME 且沒有金鑰變數。(b) 一支約 20 行的假工具：寫進暫存資料夾的 node 腳本，由 `process.execPath` 執行，模式有正常、卡住（逾時內非零結束而且程序不在了）、吐出指令事件（結果被丟掉）、非零結束；prompt 帶一段金鑰形狀的字時根本不啟動。假工具不要編造額度用完的輸出。然後才寫程式：把 spawnClaudeAsync 的本體（scripts/eval.js:125-158）搬成吃程式名的通用函式，spawnClaudeAsync 變成傳 `claude` 的一行，tests/eval.test.js 不用改。
3. profile 鍵 `foreign.mode`、`foreign.via` 加在 lib/profile.js:110 旁邊，測試照 tests/profile.test.js:579-593 的寫法；說明頁的表由 profileTable() 產生（lib/profile.js:185）。

要開的 TODO，我是唯讀、沒有開，標題照「對象｜狀態」。`foreign` 這個 TODO 標籤已被「別專案試跑」用掉（docs/90-agent/todo/foreign-1.md:2-6），要換一個標籤。
1. 外部模型傳輸｜沒有逾時也不遮金鑰（114 原有，ready）。
2. 外部模型開關｜還沒有（114 原有，多一把 `foreign.via`）。
3. 外部模型量測｜bench 只認 Claude（114 原有，改成 runner 分支）。
4. 別家命令列工具傳輸｜還沒有，先接 Codex（取代 114 的「另一個帳號」那張；等第一題的答案）。
5. Codex 唯讀實測｜沒跑過（blocked：要先裝 Codex 並登入）。要回答第 11 節 Codex 那幾項。進 shadow 之前要過。
6. Antigravity CLI｜條款未明，先不接（decision，等第二題或 Google 的官方說明）。
7. 外部模型帳本｜花費頁顯示不了。
8. 週額度快滿｜派工前沒提醒（113 借的第一件）。
9. 連線被改道｜沒有檢查（113 借的第二件）。
10. 派工腳本的寫入｜Windows 上項目一長就被截斷。這次我用 stdin 送 14 個項目約 27,000 字元，Bash 工具兩次都回「unexpected EOF」；砍到 10 個項目約 6,500 字元才過。`--items` 能收檔案（scripts/fanout.js:16），但判官不能寫檔。

### 10. 各 reader 找到什麼，抽查看到什麼

- 114-judgement：pick、ask human、鍵、護欄、及格線、第一個 edit、六張 TODO。抽查 :68-97、:104-127、:143-204 相符；它說板子 8 個節點，實為 7 個。
- prior-readers：context.md 的 8 條、114 的 15 位 reader 的重點；確認那 15 份結果完全沒提 codex、gemini、antigravity。抽查 lib/profile.js:110 相符。
- prior-web：三份舊檔對 Codex、Gemini、Antigravity 零筆；先前查過的條款只有 Anthropic 的。我 grep 兩份舊研究檔，零筆，相符。
- seam：security-local.js 沒有 `--confirm`，那個旗標只在 scripts/task.js:244、:1594；輸出 :129 只匯出四個名字；maskText 的簽名。抽查 lib/sensitive.js:48-71 相符。
- spawn-and-fakes：scripts/eval.js:129 的 spawn、`.cmd` 重試、可注入；整個 repo 沒有共用的 spawn 輔助，也沒有覆寫 claude 路徑的環境變數；測試以注入函式為主。抽查 scripts/eval.js:94-173：內容相符，但 `stdin.end` 在 :156、重試在 :158，它寫 :167、:170。
- bench：scripts/bench.js:246-248、:255-257 與最小改法。抽查相符。harness 在這份回報上標了「像指令的字樣」，我看過，是引用 bench 自己傳給 claude 的權限參數（lib/bench.js:150），不是對我下的指令。
- usage：花費列的欄位、花費頁丟掉小額、帳本先例、額度卡只認 Claude。抽查 Spend.tsx:248-257 相符。
- todos：沒有任何 TODO 講別家模型的訂閱；entry-1 是另一件事；白話規則 12 條。抽查 entry-1.md:1-12 相符，state 是 watch。
- web-codex：18 列。抽查 115-codex-web.md:9-24，與它的摘要相符；條款那一列（:18）就是上面引的三句。
- web-google：開了 13 頁。抽查 115-google-web.md:11、:17、:18、:20、:23、:35-44，與摘要相符。harness 也標了這份，是引用 agy 那個全部核准旗標的名字；設計上那個旗標永遠不傳。

### 11. 未知

- Codex：使用條款的法律文字；exec 算不算方案額度；額度用完時的結束碼與訊息；唯讀沙箱讀不讀得到 cwd 以外；AGENTS.md 能不能關；JSONL 的事件名稱與有沒有 token 數；npm 在 Windows 裝出來的形式；`-c` 與模型旗標；遙測。定價頁的模型名稱在兩次抓取間不一致，數字只當參考。
- Google：自己的腳本叫官方 agy 算不算第三方；agy 在 Windows；agy 的額度；agy 有沒有唯讀旗標、讀不讀指示檔、留不留紀錄；「stdout 不是終端機就不印」只有搜尋片段；OpenClaw 大量停權的報導沒開；輸入會不會拿去訓練，官方條款沒講死。
- 「個人方案 6 月 18 日移到 Antigravity CLI」來自研究員抓到的 README 摘要。我開不了網頁，我自己的知識也早於那個日期，無法另外證實。
- 這台：三支工具都沒裝，沒有任何實測；使用者有沒有 ChatGPT 付費方案；機器層 profile 存在哪。

相關檔案：
- F:\ymlab\fankeel\.fankeel\build\ask\115-other-cli-subscription-brief.md
- F:\ymlab\fankeel\.fankeel\build\ask\115-workflow-result.json
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\115-codex-web.md
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\115-google-web.md
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\context.md（我加了第 9–15 條）
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-25-other-model-experiment.md
- F:\ymlab\fankeel\scripts\eval.js、F:\ymlab\fankeel\scripts\security-local.js、F:\ymlab\fankeel\lib\sensitive.js、F:\ymlab\fankeel\lib\profile.js、F:\ymlab\fankeel\scripts\bench.js

## 人類的回答

answered: 2026-11-25T06:22:19.701Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 這次要接的是別家公司自己出的「命令列工具」，也就是在終端機打一行字就能問模型的程式。OpenAI 的叫 Codex CLI，扣 ChatGPT 付費方案的額度；Google 的叫 Antigravity CLI（指令是 agy），扣 Google AI Pro 或 Ultra 的額度。你現在有在付費的是哪幾個？ | ChatGPT 付費方案和 Google AI 方案都有 | ChatGPT 付費方案和 Google AI 方案都有 | 照 pick: |
| Google 的使用條款寫著：用第三方的軟體或工具去存取它的服務，帳號可能被停用。11 月 3 日有一位使用者貼文說，他讓自己的程式叫官方的 agy 跑了一次，帳號就被停了，Google 沒有回那則貼文。「自己的腳本去叫官方工具」算不算在內，Google 沒有講清楚。agy 要不要接？ | 先不接 agy，等 Google 講清楚，或你自己問過 Google 客服 | 網路上目前有多少案例? 是很容易被抓到嗎? 還是甚麼? | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-25T06:22:42.169Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

