---
judged: 2026-11-25T07:07:04.048Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: f84f20c1-b477-499f-b24a-6ec7bedb88bc
stage: ask
human: yes
sources: antigravity.google/@2026-11-25
---

# Brief 116 — re-judge: how many Antigravity/Gemini account-suspension cases are there, how easily is scripted use caug…

## Question

record: docs/90-agent/judgements/2026-11-25-other-cli-subscription.md
sources: https://antigravity.google/@2026-11-25

# Brief 116 — re-judge: how many Antigravity/Gemini account-suspension cases are there, how easily is scripted use caught, and should agy be wired?

html: yes

## Question

Judgement 115 (`docs/90-agent/judgements/2026-11-25-other-cli-subscription.md`, read pick, ask human, Summary whole) picked: add a second transport (vendor CLI child process) to 114's `foreign.*` design; wire OpenAI's Codex CLI first; leave Google's Antigravity CLI (`agy`) off the list because its terms (section 6) name third-party software/tools as a suspension ground and one 2026-11-03 post reports a ban after a single scripted run. It asked two things.

The user answered:
- Q1 (which plans they pay for): **ChatGPT 付費方案和 Google AI 方案都有** — the assumed option; Codex goes first as 115 picked.
- Q2 (wire agy?): outside every option, verbatim:

> 網路上目前有多少案例? 是很容易被抓到嗎? 還是甚麼?

supplement: none.

So the user wants the evidence before deciding: **how many suspension cases exist publicly, what exactly those users did, and how detection seems to work** — and then a recommendation on agy that follows from it.

Options to converge on (pick one as `pick:`):
1. Keep agy off (115 as is): the evidence shows real, non-trivial risk for this usage pattern.
2. Wire agy behind the explicit risk-confirm described in 115's Q2 option 2 (listed after Codex): the evidence shows bans concern a different pattern (e.g. reusing the OAuth token in a third-party client like OpenClaw, abuse volumes), not the official binary driven headless at low volume.
3. Wire agy only in a narrower form, named (e.g. a separate throwaway Google account, a volume cap per day, only `--print` text mode, only after the user asks Google support in writing).

Closed question on evidence, then a pick. Do not swap nouns for verbs; no other-field candidates required (one is welcome if it decides the pick — e.g. how ops teams estimate enforcement risk from public incident reports).

## What only the outside world answers (send researchers; date every source; current to 2026-11-25)

Count and classify every public report you can actually open (Google support forums / issue trackers, GitHub issues on google-gemini/gemini-cli and any Antigravity repo, Reddit r/Bard r/GeminiAI r/google_antigravity etc., Hacker News, X posts quoted in articles, news coverage of the "OpenClaw" wave). For each case: date, source URL, what the user ran (official `agy`/`gemini` binary vs third-party client reusing OAuth, e.g. OpenClaw, opencode, cline, proxies), volume/pattern if stated (one run vs heavy automation, parallel, 24/7), which account (consumer Google AI Pro/Ultra vs Workspace vs free), what got suspended (Antigravity only, Gemini, whole Google account), whether reinstated, whether Google replied. Separate **verified/first-hand** from **hearsay/reposts**; don't double-count one case reposted. Then:
- How many cases involve the **official binary driven by the user's own script**, as opposed to third-party clients/token reuse? This is the deciding number.
- Any official Google statement (blog, docs, support reply, staff comment on GitHub/forum) on what triggers enforcement, or saying headless `agy -p` / automation of the official CLI is allowed or not. Quote verbatim where opened.
- Detection: what is publicly known or credibly reported (client fingerprint/user-agent, OAuth client id, request patterns, rate). Mark speculation as such.
- Comparable: OpenAI Codex CLI with a ChatGPT plan — any suspension reports for scripted `codex exec`? (One line, for contrast with what 115 already picked.)

The prior research files say this much already — read them first, don't refetch what they cover: `F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\115-google-web.md` (terms section 6, the 2026-11-03 post, OpenClaw mention), `115-codex-web.md`; `F:\ymlab\fankeel\.fankeel\build\ask\115-workflow-result.json`.

## Background in this repo

- 115's design: `foreign.via` closed values `http|codex`; `agy` refused by validation; vendor CLI runs in an empty temp dir, read-only, stdin prompt, masked, timeout, provenance mark, results dropped if the CLI used a tool; shadow→on bench gate. What would wiring agy add (its row in 115's capability matrix: no read-only flag found, stdin only stream-json, Windows unknown, quota unknown).
- The user's Google account is a personal consumer account they care about (it holds a paid Google AI plan); losing it costs more than the experiment gains. 115 noted the tasks that can be handed out are small and save little Claude quota.

## What counts as an answer

A case table where every row has an opened URL and date, a count by category, and a pick that follows from the deciding number. "Many people say" is not a count. If fewer than three first-hand cases can be opened, say so plainly and let that decide.

## Shape

The seven fields, `ask human:` last (`nothing` if none). Then `## 白話` (≤600 chars, 繁體中文): how many cases, what those people did, how likely this usage is to be caught, and what to do about agy. Then `## Summary`: the case table (date | source | what was run | volume | account type | what was suspended | reinstated | first-hand?), counts by category, Google's own words, detection (known vs speculated), the Codex contrast, and what changes vs 115.

## Answer

pick: 1 — agy 維持不接。Google 自己的常見問題頁寫明「把 agy 包進第三方程式助手或應用程式，個人方案不支援」並點名 Claude Code；公開打得開的本人貼文裡，程式或助手去叫官方工具後被停用的有 9 列（約 8 人），其中 1 人只跑了一次。
why: 五個場地共約 229 則打得開的本人貼文：第三方工具借登入 121、沒說做了什麼 59、只手動用官方工具 33、程式或助手叫官方工具 9（清楚 5、較弱 4）、其他原因 7。agy 那 8 列全落在 2026-11-01 到 11-24，沒有一列確認解封。
  Google 的原文我在 2026-11-25 用 curl 逐字核對過：「Wrapping `agy` inside third-party coding agents or applications, or automating account rotation, is not supported under consumer plans.」fankeel 是 Claude Code 外掛，提示又由助手產生，落在不支援那一邊。
  多容易被抓算不出來，因為沒有分母。已知的是用量小不保險（一次執行、兩次提示都有人被停）、Google 不公開判定方式、申訴只有一次、再犯永久。
  選項 2 的前提（被停的都是另一種用法）不成立。選項 3 列的縮小做法沒有一項落在 Google 允許的那一邊，備用帳號還撞上「automating account rotation」那句。
  讀者摘要有兩處對不上：論壇那份分類加總 71、總列數寫 70（一列裡多算一位轉述者）；中文場地「沒說」一類回報 6、檔案寫 7。兩處都不影響那 9 列。
would flip if: Google 把常見問題頁改成允許個人方案把 agy 包進自己的應用程式，或員工公開明講「本機程式啟動、提示由助手產生」可以，而且 11-03 那則被解封並說明是誤判 → 改成風險確認後才接。
  agy 補上唯讀旗標仍是 115 留下的另一個條件。
unread: nothing。簡報點名的四個路徑和 antigravity.google 都有人讀過；打不開的網頁列在 Summary 第 9 節。
delegated: docs/90-agent/judgements/2026-11-25-other-cli-subscription.md、docs/90-agent/reference/plain-language.md（sonnet）
  .fankeel/build/task-20261125T050102/scratch/115-google-web.md、115-codex-web.md、.fankeel/build/ask/115-workflow-result.json（sonnet）
  網路研究七份，都寫在 .fankeel/build/task-20261125T050102/scratch/：116-web-github.md（opus）、116-web-google-forums.md（opus）、116-web-reddit.md（opus）、116-web-official.md（opus）、116-web-hn-x-blogs.md（sonnet）、116-web-chinese.md（sonnet）、116-web-news.md（sonnet，含 Codex 對照）
  冷讀 ask human 區塊（sonnet）
checklist: 1. 115 判斷的 pick、agy 那一題、能力表、外部工具的限制 — answered
  2. 115-google-web.md 已有的案例、條款第 6 條、OpenClaw — answered
  3. 115-codex-web.md 已有的 Codex 停用報告與 OpenAI 用語 — answered（沒有任何停用報告）
  4. 115-workflow-result.json 關於 agy 的內容 — answered（沒有新增案例）
  5. 網路：GitHub 案例 — answered
  6. 網路：Google 自家論壇案例與員工回覆 — answered（只開了 37 串，另約 57 串只看到標題）
  7. 網路：Reddit 案例 — answered（只能走存檔站，多個版沒查到）
  8. 網路：Hacker News、X、部落格 — answered（X 打不開）
  9. 網路：中文場地 — answered（linux.do、知乎全部被擋，所以這一格偏弱）
  10. 網路：新聞報導的規模與員工說法 — answered（沒有任何報導給出帳號數）
  11. 網路：Google 官方文字與偵測方式 — answered（偵測方式 Google 沒公開）
  12. 網路：Codex 對照 — answered
  cold read: 重寫一次（冷讀把三個選項都講對了，但有四個詞是用猜的，所以補上說明）
ask human:
  - q: Google 在 Antigravity（它的程式助手產品，agy 是這個產品的命令列版）的常見問題頁寫了兩句規定。第一句：agy 有一個不開對話畫面、跑一次就結束的模式，那是給使用者自己直接寫腳本用的。第二句：把 agy 包進別家的程式助手或應用程式裡，個人付費方案不支援。同一頁還點名 Claude Code 是第三方軟體，而 fankeel 正是跑在 Claude Code 裡面。網路上打得開的本人貼文有九則（大約八個人），都說讓自己的程式或別的助手去叫官方工具之後被停用，其中一位只跑了一次。看完這些，agy 要不要接進 fankeel？
    option: 不接 agy (assumed)
      pro: 你的 Google AI 方案不會因為 fankeel 被停用。
      con: 你付的 Google AI 方案額度用不到 fankeel 的工作上。
    option: 不接 agy，另外記一條待辦去評估 API 金鑰 → agy 維持不接；多開一條待辦，評估把 Google AI Studio 的 API 金鑰接上去。API 金鑰是向 Google 申請的一串密碼，程式拿它透過網路直接呼叫 Gemini 模型；前一份判斷已經替 fankeel 定了一條「用網路請求呼叫別家模型」的做法，金鑰會接在那條做法上
      pro: 這是 Google 在常見問題頁指給第三方工具走的路，所以你的帳號不會因為這樣用被停用。
      con: API 金鑰的用量和你付的 Google AI 方案分開計算，所以方案額度還是用不到；它要花多少錢這次沒有查。
    option: 還是要接，啟用前先看風險說明再確認 → agy 排進要做的清單。前一份判斷已經定了先接 Codex CLI（OpenAI 的命令列程式助手），所以 agy 排在它後面。你在設定裡啟用 agy 時，畫面先列出常見問題頁那兩句規定和這九則貼文的摘要，你再確認一次才生效，之後隨時可以關掉
      pro: Google AI 方案的額度可以拿來跑幾種小工作。
      con: Google 可能停用你帳號裡的 Antigravity 和 Gemini CLI（Google 另一個命令列程式助手，和 agy 共用同一套停用機制）；被停用的人只能申訴一次，再被判違規一次就是永久停用。
    reason: Google 已經寫明這種用法不支援，剩下的只有你願不願意拿自己的付費帳號去試；這是你的決定，沒有檔案或網頁能代答。

## 白話

建議 Google 的命令列工具 agy 還是不要接進 fankeel。
這就像健身房會員卡只准本人刷，你卻讓別人拿卡代刷。Google 在常見問題頁寫明：把 agy 包進別家程式助手或應用程式，個人方案不支援，同一頁還點名 Claude Code。
案例有多少：這次打開大約 229 則本人貼文，一半以上是用第三方工具借 Google 登入。讓自己的程式去叫官方工具而被停用的有 9 則，大約 8 個人，幾乎都在今年 11 月。
容不容易被抓：機率算不出來，因為沒人知道多少人這樣用卻沒事。不過用得少也可能被停，因為有人只跑一次就被停，Google 也不公開怎麼判定。
被停之後：Google 員工說停的是 Antigravity 和 Gemini CLI，Gmail 這類服務不受影響。申訴只有一次，再犯就永久停用，那 9 則沒有一則確認救回來。
想在 fankeel 用 Google 模型，Google 自己指的路是另外申請 API 金鑰，費用和你的方案分開算。

## Summary

```chartroom
{"chartroom":1,"title":"打得開的本人停用貼文，約 229 則","root":"main"}
{"view":"main","title":"打得開的本人停用貼文，約 229 則","dir":"LR"}
{"node":"all","in":"main","label":"五個場地 約 229 則本人貼文"}
{"node":"third","in":"main","label":"第三方工具借 Google 登入 121"}
{"node":"unknown","in":"main","label":"沒說做了什麼 59"}
{"node":"hand","in":"main","label":"只手動用官方工具 33"}
{"node":"prog","in":"main","label":"程式或助手叫官方工具 9"}
{"node":"other","in":"main","label":"其他原因 7"}
{"node":"clear","in":"main","label":"講得清楚 5：一次執行、Claude Code 代跑、背景腳本、助手當工具、排程"}
{"node":"weak","in":"main","label":"較弱 4：沒說誰啟動、之前被停過、只剩標題、摘要轉述"}
{"edge":"e1","in":"main","from":"all","to":"third","label":"53%","arrow":"end"}
{"edge":"e2","in":"main","from":"all","to":"unknown","label":"26%","arrow":"end"}
{"edge":"e3","in":"main","from":"all","to":"hand","label":"14%","arrow":"end"}
{"edge":"e4","in":"main","from":"all","to":"prog","label":"4%","arrow":"end"}
{"edge":"e5","in":"main","from":"all","to":"other","label":"3%","arrow":"end"}
{"edge":"e6","in":"main","from":"prog","to":"clear","label":"5","arrow":"end"}
{"edge":"e7","in":"main","from":"prog","to":"weak","label":"4","arrow":"end"}
```

### 1. 案例有多少（只算研究員真的打開讀過的本人貼文）

| 場地 | 程式或助手叫官方工具 | 只手動用官方工具 | 第三方工具借登入 | 其他原因 | 沒說 | 本人合計 | 轉述 |
|---|---|---|---|---|---|---|---|
| GitHub（gemini-cli、antigravity-cli 等） | 2 | 5 | 48 | 0 | 5 | 60 | 5 則提及，不算人 |
| Google 自家論壇 discuss.ai.google.dev | 4 | 15 | 30 | 3 | 17 | 69 | 2 |
| Reddit（經存檔站） | 2 | 11 | 38 | 3 | 31 | 85 | 1 |
| Hacker News | 1 | 2 | 3 | 0 | 0 | 6 | 1 |
| 中文場地 | 0 | 0 | 2 | 1 | 6 | 9 | 2 |
| 合計 | 9 | 33 | 121 | 7 | 59 | 229 | 6 |

這張表要這樣讀：

- 這是「打得開的樣本」，不是全部。Google 論壇有數百串申訴，研究員開了 37 串，另約 57 串只看到標題。
- 跨場地沒有去重。同一個人在兩個場地各貼一次會被算兩次。
- GitHub 那 48 則第三方案例裡，約 35 則是從討論串的上下文判定的，貼文本身沒有逐一寫明工具。
- 新聞只有一波：2026-02-11 起的 OpenClaw、OpenCode 借登入事件，2026-02-27 Google 貼出處理辦法，約 2026-03-05 全面自動解封。沒有任何報導或 Google 來源給出帳號數，看得到的最大數字是一串留言裡「大約十幾個人」。
- 11 月沒有新聞，只有個別貼文。但這個月出現兩件新事：程式叫官方 agy 的案例集中出現；11-12 新模型上線當天，一批自稱只用官方程式的人被停，其中幾位幾小時內恢復。

### 2. 決定性的那一類：程式或助手去叫官方工具，9 列，約 8 人

| 日期 | 來源 | 跑了什麼 | 用量 | 帳號 | 被停的範圍 | 解封 | 本人貼文？ |
|---|---|---|---|---|---|---|---|
| 2026-11-03 | https://discuss.ai.google.dev/t/appeal-request-antigravity-cli-suspended-no-third-party-oauth-client/197943 | 官方 agy 1.4.11，由本機另一個程式啟動：`agy --print … --mode accept-edits --add-dir … --output-format json --print-timeout 20m` | 一次，另跑過 `agy models`、`agy agents` | 沒說 | Antigravity、Gemini CLI、Code Assist | 沒有。到 11-25 該串仍只有 1 則貼文 | 是，清楚。我逐字核對過 |
| 2026-11-12 | https://discuss.ai.google.dev/t/appeal-submitted-antigravity-cli-403-after-headless-reviews-run-by-my-ai-assistant-all-automated-agy-use-removed/199919 | Claude Code 透過本機腳本跑 `agy -p` 審查程式碼 | 數個同時跑 | Ultra | agy（403） | 沒有，申訴中 | 是，清楚 |
| 2026-11-01 | https://discuss.ai.google.dev/t/197297 | 其他本機助手把 agy 當工具直接執行 | 不到每週額度的 20% | 沒說 | 帳號第二次被停，之前解封過一次 | 沒有 | 是，清楚 |
| 2026-11-12（11-04 被停） | https://github.com/google-gemini/gemini-cli/issues/20813 | 個人腳本在背景跑 `agy -p`，也從 Claude Code 叫 agy，另有每晚批次和 Telegram 轉接 | 背景排程 | Google AI Pro | agy（403） | 沒有，申訴沒人回 | 是，清楚 |
| 2026-03-02 | https://github.com/google-gemini/gemini-cli/issues/20813 | Gemini CLI 放進 cron 排程（不是 agy） | 每 30 分鐘一批，後來每小時 12 到 15 次、最多 4 個同時 | 沒說 | Gemini CLI | 解封一次，之後又被停 | 是，清楚 |
| 2026-11-24 | https://discuss.ai.google.dev/t/204485 | 用了 `agy -p`，沒說是誰啟動的 | 沒說 | Pro | Antigravity | 沒有，申訴超過 7 天 | 是，較弱 |
| 2026-11-24 | https://www.reddit.com/r/PiCodingAgent/comments/1y4f8qj/ | 自己的工作管理流程叫原生 agy；之前因為用 Pi 借登入被停過 | 沒說 | 沒說 | agy | 沒有 | 是，較弱（有前科混在一起） |
| 2026-11-23 | https://www.reddit.com/r/google_antigravity/comments/1y3sz35/ | 只剩標題：「simply for running my own task-to-dev workflow」；很可能和上一列是同一人 | 沒說 | 沒說 | Antigravity | 沒說 | 是，較弱（內文已被移除） |
| 2026-11-12 | https://news.ycombinator.com/item?id=50474230 | 自稱「just using agy on the command line」；抓取摘要說他其實是從 opencode 叫 agy | 沒說 | 當天從 Pro 升 Ultra | agy | 申訴後又被停 | 是，較弱（細節不是原文） |

簡報問「少於三則就照實說」。答案是不少於三則：清楚的有 5 則，其中 4 則是 agy。

和 fankeel 的用法最像的是第一列：本機程式啟動官方 agy、只跑一次。它和 115 的設計仍有一個差別：那次執行帶了准許改檔的模式和一個附加資料夾，115 設計的是純文字進出。這個差別能不能救，沒有任何來源能回答。

可能還有漏掉的：GitHub 有一位只說「只用 Gemini CLI 的無頭模式」，沒說誰啟動的（2026-04-09，同一串）；Reddit 有兩位提到官方 agy 但沒說手動還是腳本；linux.do 有一串標題是「正常用agycli也给封号了」，被擋下打不開，沒有算進去。

### 3. 其他類別各舉幾列

完整的約 220 列在七份研究檔裡，這裡每類舉幾列有網址和日期的：

- 第三方工具借登入：2026-02-19，https://www.reddit.com/r/google_antigravity/comments/1r8qool/ （Roo Code 加代理，兩次提示就被停）。2026-01-29，https://www.reddit.com/r/google_antigravity/comments/1qqmlk6/ （OpenCode，自稱整個 Google 帳號被停，未證實）。2026-02-23，https://news.ycombinator.com/item?id=47116469 （Ultra，OpenCode，沒解決）。2026-03-01，https://laplusda.com/posts/antigravity-unban-update/ （OpenClaw，後來自動解封）。
- 只手動用官方工具：2026-11-12，https://news.ycombinator.com/item?id=50473530 （「Haven't done anything, worked fine before update, now after.」）。2026-02-20，https://discuss.ai.google.dev/t/124508 （Pro，重度使用一個月，只停 Antigravity）。2026-09-04，https://news.ycombinator.com/item?id=49560462 （幾天後恢復）。
- 「我什麼都沒做」只是自述。Reddit 有一位先說正常使用，後來承認用過 OpenClaw。
- 其他原因：論壇兩則是 VPN、一則是重試迴圈；中文場地一則是買來的帳號。

### 4. Google 自己的話

我在 2026-11-25 用 curl 直接抓原頁、逐字核對過的：

- 常見問題頁 https://antigravity.google/docs/faq.md （頁面沒有日期）：
  - 標題：「Why can't I use third-party software (such as Claude Code, OpenClaw, or OpenCode) with my Antigravity login?」
  - 「Using third-party software, tools, or services to access Antigravity is a violation of our Terms of Service and severely degrades the experience for legitimate product users. Such actions can result in suspension or termination of your account. To use a third-party coding agent with Gemini, we recommend using a Gemini Enterprise or Google AI Studio API key.」
  - 「Antigravity CLI headless mode (`agy -p`) is intended for direct scripting and CI workflows. Wrapping `agy` inside third-party coding agents or applications, or automating account rotation, is not supported under consumer plans.」
- 條款 https://antigravity.google/terms 第 6 條（頁面沒有更新日期）：「Using third party software, tools, or services to access the Service (e.g. using OpenClaw with Antigravity OAuth) is a breach of this Agreement. Such actions may be grounds for suspension or termination of your Antigravity and/or Gemini CLI accounts.」
- GitHub antigravity-cli 第 1411 號議題的回覆（2026-11-06）：「Direct scripting and CI workflows using agy -p on a single personal account are officially supported under consumer plans」；「For third-party agents or unattended automation, use a Google AI Studio API key (GEMINI_API_KEY) or Vertex AI.」
- 同一個專案第 1493 號議題的回覆（2026-11-12）：「Having another agent, autonomous loop, or background task queue generate prompts and drive agy acp or agy -p programmatically is not permitted on consumer OAuth, nor is overriding Antigravity's system identity instructions or automating account rotation.」
- 這兩則 GitHub 回覆的文字我核對過，但回覆者的身分沒有。研究員說對方掛的是協作者徽章，不能證明是 Google 員工。

沒有逐字核對、來自抓取摘要的：

- Varun Mohan（DeepMind），2026-02-22 前後的 X 貼文，經 The Register 2026-02-23 轉引：「It is not intended to use the Antigravity backend as a proxy for other products」；「we have purely blocked usage of the Antigravity product for these users」；「All your other Google services (and Google AI services) are unaffected.」
- gemini-cli 維護者，2026-02-27，https://github.com/google-gemini/gemini-cli/discussions/20632 ：一次性自動解封；之後被標記的人會收到信，填表重新承諾；「If an account is flagged for a second violation of ToS, it will be permanently banned.」
- 論壇上掛 Google 頭銜的員工，2026-11-16 到 11-19：「We also do not have visibility into internal enforcement triggers」；「Repeat violations after a previous reinstatement result in a permanent suspension.」
- antigravity-cli 第 1701 號議題，2026-11-23：「We don't share specific detection rules.」

Google 的文字有兩處互相拉扯，都是常見問題頁那句勝出，因為它專講個人方案：

- 論壇版主 2026-10-07 說官方 agy 在本機無頭執行、個人使用是允許的，只要不同時開多個、不跑高頻的無人迴圈。115 引用的那則「這是支援的用法」是非員工的回覆。
- 無頭模式的說明頁寫它可以給「applications that dynamically determine the next prompt」用，沒有附帳號類型的條件。

所以 115 留下的那個未知（自己的腳本去叫官方 agy 算不算）現在有答案：使用者自己直接寫的腳本算支援；包在別的助手或應用程式裡、由另一個助手產生提示，不算。fankeel 的用法是後者。

### 5. 多容易被抓：已知和猜測

已知：

- Google 不公開判定方式，員工也說自己看不到觸發原因。
- 用量小不保險。一次執行、兩次提示、不到每週額度 20% 都有人被停。
- 誤判存在。33 位自稱只手動用官方程式的人被停，其中 6 位集中在 11-12 新模型上線當天，幾位幾小時內恢復。
- Gemini CLI 是開放原始碼，查得到它送出的資訊：用戶端名稱帶版本和介面種類；使用統計開著時，每筆事件都標記「是不是互動模式」和登入方式。它不記錄是誰啟動它的。

猜測：

- agy 是不公開原始碼的程式，它送什麼沒有文件。它會不會像 Gemini CLI 一樣回報「這次是無頭執行」，沒人能證實。
- OpenClaw 當初是因為「登入標頭對不上」被抓，這是 OpenClaw 維護者的說法，Google 沒證實。
- 「行為模式本身就是觸發條件」是從那幾則案例倒推的，沒有證據。

機率為什麼算不出來：手上只有分子（貼文的人），沒有分母（這樣用卻沒事的人），貼文的人又是自己選擇來貼的。這是我自己的推論，不是研究員查到的。碰到只有事故報告、沒有總數的資料，能問的只有兩件事：有沒有一則乾淨的事故，以及有沒有明文禁止。這裡兩件都成立，所以要把風險當成真的。

### 6. 被停之後會怎樣

- Google 員工的說法是只停 Antigravity；維護者補充，同一套機制也會連帶擋住 Gemini CLI 和 Code Assist。Reddit 上有三位自稱整個 Google 帳號或 Gmail 被停，沒有證實。
- 所以 115 那一題寫的「你的 Google 帳號有可能被停用」要改得更準：會失去的是付費方案裡的程式助手功能，不是整個 Google 帳號。這一點降低了損失，但失去的正好是付錢買的東西。
- 每個帳號只有一次申訴；解封後再被判違規就是永久。上表 9 列沒有一列確認解封，兩列是解封後又被停。

### 7. Codex 對照

- 把停用歸因於腳本執行 `codex exec` 的本人報告：0 則。
- 但 2026 年 6 月 OpenAI 社群有四串、約 17 則 ChatGPT 帳號在用 Codex 期間被停的報告（串之間有沒有重複沒查），多數沒說執行方式，停的是整個 ChatGPT 帳號。OpenAI 對其中一些回覆：「We have determined that we incorrectly deactivated your account access.」
- OpenAI 的文件沒有把第三方包裝列為停權理由，寫的是建議：「Use API key authentication for programmatic Codex CLI workflows, such as CI/CD jobs.」OpenAI 的使用條款頁這兩輪都沒打開。
- 所以 115「先接 Codex」站得住。但啟用 Codex 時的風險說明該補一句：6 月有過一批誤停，停的是整個 ChatGPT 帳號，官方建議自動化改用 API 金鑰。

### 8. 和 115 比，改了什麼

- 結論不變，agy 不接；理由從「條款語意不明加一則貼文」換成「Google 明文寫不支援並點名 Claude Code，加九列案例」。
- 115 的翻盤條件「Google 明講自己的腳本叫官方 agy 不算第三方」已經有了答案，而且對 fankeel 這種用法是否定的。新的翻盤條件寫在上面的 would flip if。
- 115 設計裡，`foreign.via` 設成 agy 會被擋下。擋下時的說明文字可以直接引用常見問題頁那一句，使用者就知道不是 fankeel 自己保守。
- 多了一條 Google 自己指的路：AI Studio 的 API 金鑰，走 114 已經定下的 HTTP 那條做法。它不吃付費方案額度，價格這次沒查，114 的設計接不接得上也沒查，所以只列成 ask human 的一個選項和一條待辦，沒有改 pick。
- 被停範圍的說法改準確（第 6 節）；Codex 的風險說明補一句（第 7 節）。

### 9. 抽查結果和沒查到的

我對每位讀者各開了一處：

- 115 判斷第 100 到 107 行、115-google-web.md 第 23 行：和讀者回報一致。
- 七份研究檔各查了決定性的列（GitHub 檔 17 到 19 行與 61、62 行；論壇檔 17 到 20 行與 88 到 93 行；Reddit 檔 49、50 行與 135 到 139 行；Hacker News 檔 14 行；中文檔 46、60 行；新聞檔 13、38、41 行；官方檔 46、55、56 行）：內容都和回報一致，除了下面三處數字。
- 論壇檔：分類加總是 69 位本人加 2 位轉述共 71，檔案寫「70 列」，差的那一位是某一列裡順帶提到的第二個帳號。
- Reddit 檔：表裡寫 11-12 當天 7 位，研究員回報時更正為 6 位，檔案沒改。
- 中文檔：「沒說」一類檔案寫 7、回報寫 6；我用 6。
- 另外用 curl 發了五個不帶任何個人資訊的請求，核對了常見問題頁、條款、兩則 GitHub 回覆和 11-03 那則論壇貼文，文字全部對得上。
- 讀 115 研究檔的那位讀者，回報被系統標記了一次，原因是裡面出現 agy「全部核准」旗標的名稱。那是 115 研究引用的旗標名，不是指令，沒有任何東西照它執行；115 的結論本來就是這個旗標絕對不能傳。

沒查到的，照實列出：

- 除了上面五個請求，所有引文都來自抓取工具的摘要，不是逐字核對。
- X 全部打不開，所以 Varun Mohan 的原貼文、以及「Google 已處理 11-12 那批誤停」的那則都沒讀到。
- linux.do 和知乎全部被擋，中文場地的「0 則」是沒查到，不是證明沒有。
- Reddit 本站拒絕抓取，只能走兩個存檔站；r/Bard、r/GeminiAI、r/LocalLLaMA 等版沒查到，兩則關鍵貼文的內文已被移除。
- support.google.com 和 issuetracker.google.com 搜不到任何結果，沒有深入查。
- 條款第 6 條在 2 月和 11 月有沒有改過字，沒有存檔可比。
- agy 沒有安裝在這台機器上，它實際送出什麼沒辦法看。
- 上表 9 列沒有任何一列得到 Google 員工的回覆，所以沒有一則被 Google 證實是因為「程式去叫」才被停。

相關檔案：

- F:\ymlab\fankeel\.fankeel\build\ask\116-agy-ban-evidence-brief.md
- F:\ymlab\fankeel\.fankeel\build\ask\116-workflow-result.json
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\116-web-github.md
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\116-web-google-forums.md
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\116-web-reddit.md
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\116-web-hn-x-blogs.md
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\116-web-chinese.md
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\116-web-news.md
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\scratch\116-web-official.md
- F:\ymlab\fankeel\.fankeel\build\task-20261125T050102\context.md（這次加了四條事實）
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-25-other-cli-subscription.md

## 人類的回答

answered: 2026-11-25T07:11:12.337Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| Google 在 Antigravity（它的程式助手產品，agy 是這個產品的命令列版）的常見問題頁寫了兩句規定。第一句：agy 有一個不開對話畫面、跑一次就結束的模式，那是給使用者自己直接寫腳本用的。第二句：把 agy 包進別家的程式助手或應用程式裡，個人付費方案不支援。同一頁還點名 Claude Code 是第三方軟體，而 fankeel 正是跑在 Claude Code 裡面。網路上打得開的本人貼文有九則（大約八個人），都說讓自己的程式或別的助手去叫官方工具之後被停用，其中一位只跑了一次。看完這些，agy 要不要接進 fankeel？ | 不接 agy | 不接 agy | 照 pick: |
decision: 照 pick:

