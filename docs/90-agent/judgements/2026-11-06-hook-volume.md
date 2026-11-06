---
judged: 2026-11-06T08:47:45.252Z
model: fable
agent: fankeel-judge
task: ""
session: 07ee6544-29d7-436c-8d57-ba157f81a937
stage: init
human: no
---

# Brief — 主控 session 的 hook 注入量與 skill 內容，哪些該砍

## Question

# Brief — 主控 session 的 hook 注入量與 skill 內容，哪些該砍

html: yes

## Question

在 profile `stage.agents = survey,build,verify`（階段交給 fankeel-brain 跑、主控只轉路徑）之下，
主控 session 仍然收到大量 hook 注入，skill 也很大。哪一個改動最值得先做，能明顯減少主控每輪 context，
又不丟掉 fankeel 靠注入維持的紀律（gate、stage rules、shape）？另外：哪些 skill 內容對主控或 brain 是不必要的？

## Options

- **A. 依觸發來源分流 inject.js**：UserPromptSubmit 若是機器事件（subagent hand-back「peer」訊息、task-notification），只注入一行 stub（task @ stage、「規則未變」），完整區塊只在真人 prompt、stage 變更、gate 回答後給。
- **B. 內容沒變就不重送**：inject.js 記下上次注入區塊的 hash（per session），相同就注入一行；變了才給全文。不分來源。
- **C. 受控段（stage.agents 內）主控只拿精簡 controller 區塊**：檢查目前受控段主控實際收到的是不是完整 stage rules（下面實測顯示 build 段是 `FANKEEL ACTIVE … @ build` 平均 3.1k 字元），若是，縮成 controller 專用的幾行。
- **D. 先砍 skill**：`skills/fankeel/SKILL.md`（44k 字元，每次 /fankeel 全文進對話且留在歷史）與 `skills/fankeel-build/SKILL.md`（42k）等，把長篇說明移到 reference 頁、skill 只留程序。
- **E. 組合**（說明哪幾個、順序）或 **都不做**（說明為什麼量不值得）。

## Background — 實測（2026-11-06，transcript `~/.claude/projects/F--ymlab-fankeel/<id>.jsonl`）

Session 38b2fdf8（任務「Station 能否偵測 mobile/desktop/CLI 與跨帳號 session」，architectural，主模型 claude-opus-5-5，391 輪）：

- hook_additional_context 共 85 筆：UserPromptSubmit 74 筆 / 222,793 字元；PostToolUse:AskUserQuestion（resume.js）11 筆 / 24,899 字元。
- 依第一行分：`@ build` 55 筆 / 169,926 字元；`@ verify` 12 / 32,406；`@ design` 7 / 20,461；`@ survey` 6 / 12,174；`@ plan` 4 / 11,390；INIT 1 / 1,335。
- UserPromptSubmit 74 筆的觸發來源（找鄰近的 user 訊息的 `origin.kind`，啟發式）：**task-notification 30 筆 / 91,285 字元；peer（subagent hand-back）29 筆 / 89,456；真人 1 筆；無法判定 14 筆 / 40,717**。也就是約 80% 的注入是機器事件觸發的，不是使用者打字。
- Session 98589126（bounded 任務「併回 suite --wait 修正」）同樣：peer 22 / 60,703；task-notification 19 / 52,907；真人 1；未判定 10。
- 主控 context：survey 進段 72,564 → design 98,345 → plan 138,514 → build 162,517，build 第 335 輪到 316,747 被自動壓縮成 70,315。build 段 270 輪、Bash 88 次（await.js ×28、commit.js ×15、ledger.js ×11）、brain ×8、SendMessage ×18。
- 第一輪底座 69,259 tokens：工具定義 73,706 字元、/fankeel SKILL.md 44,402、Claude Code 系統提示 28,829、技能清單 26,612、agent 清單 12,027；hook INIT 只有 1,519。
- Subagent（同一任務）：fankeel-brain sonnet ×10，第一輪 17,372 → 最後 59,859；implementer opus ×13；reviewer sonnet ×18，第一輪 15,038。brain 系統提示 `agents/fankeel-brain.md` 16,490 位元組。
- Skill 位元組：fankeel 44,043；fankeel-build 42,698；fankeel-land 25,312；fankeel-survey 24,796；fankeel-plan 20,305；fankeel-audit 19,906；fankeel-verify 18,571；fankeel-design 16,318。
- 實際讀 skill 的情形：主控在 design 段只 `head -150` 讀了 fankeel-design；plan 段只 grep 了 fankeel-plan 幾段；受控段由 brain 讀。

## Paths to read

- `hooks/inject.js`（UserPromptSubmit；看它拿得到 hook input 的哪些欄位、能否分辨 peer / task-notification、已有的去重或 controller 邏輯）
- `hooks/resume.js`、`hooks/budget.js`
- `lib/render.js`（render、renderResume、controlBlock、cap）與 `lib/stages.js`（每段 rules、controller 區塊）
- `lib/handoff.js`（stage.agents 的控制判斷）
- `skills/fankeel/SKILL.md`、`skills/fankeel-build/SKILL.md`、`agents/fankeel-brain.md`
- `docs/90-agent/reference/subagents.md`（`## Dispatching from the main session — measured`）、`docs/03-decisions/2026-09-13-no-output-styles.md` 若相關
- 為什麼每句都重注入的原始理由：搜 `docs/03-decisions/` 與 `docs/90-agent/reference/registry.md` 的 `## While the mode is on`
- 可選：`.fankeel/build/explain-html/inputs.json`（每段每筆原文，1.7MB，只抽樣）

## What counts as an answer

- 一個 pick（A–E 之一），附：預估每個受控 build 段能省多少字元（用上面的數字算）、它會破壞哪條既有規則或測試（點名檔案與測試）、最小實作落點（path:line）。
- 對 skill：列出最多 5 段「主控或 brain 讀了也用不到」的具體章節（檔案 + 標題），每段說理由與建議去處；不要泛泛說「太長」。
- 明說哪些數字無法驗證（例如 hook input 是否帶 origin）。

## Answer shape

七欄（`pick:` 開頭，`ask human:` 最後），接 `## 白話`（≤600 字元，繁體中文），再接 `## Summary`；Summary 放一張「改動 / 省下字元 / 風險 / 落點」比較表。

## Answer

pick: A — 依觸發來源分流 `hooks/inject.js`，但 stub 不是一行：受控段的機器事件（`<task-notification>`、subagent hand-back）送「標題 + ALWAYS 常駐規則 + 該事件要用的那一條 controller 規則」約 700 字元；真人 prompt、換站、gate 答完（resume.js 不動）、壓縮後第一句、每第 10 次機器事件仍給全文。
why: 受控 build 段 55 次注入裡幾乎全是機器觸發（全 session 真人只 1 筆），每次重送平均 3,090 字元的 controller 區塊；A 每個 build 段省約 94k–118k 字元（55–70%，≈25–30k tokens）。
C 已經做了：`lib/render.js:217` 在 `controlling()` 為真時早就以 `stages.js:757` 的 `controlRules` 取代站規，實測 inputs.json 裡 build 注入就是 controller 區塊（10 條 bullet），不是完整站規；剩的只是 `touched:/seen:/also in progress:` 等狀態行。
B 整塊 hash 省 0：48 筆 build 注入 48 個不同 hash（狀態行每次變）；只 hash 規則段才省約 70k（41%），仍低於 A，且同樣在 hand-back 那一輪抽掉規則。
D 的 44k 只進一次（≈11k tokens 固定前綴），不隨輪數累積；值得做但排第二。
最小落點：`hooks/inject.js:309-314`（`notice`、`mine`、`profile`、`sessionId` 都在 scope），在 `lib/render.js:474` `renderResume` 旁加 `renderMachine`，計數器掛在 `inject.js:345` `registry.touch`。
would flip if: hook 的 `payload.prompt` 在 hand-back 那一輪不帶 `Another Claude session sent a message:` / `[Subagent hand-back]` 前綴（只在 transcript 看到，hook 端未驗）→ A 只能靠 `<task-notification>`（30/74，省約 40%），其餘改用 B 的「只 hash 規則段」補。
unread: nothing（inputs.json 依 brief 只抽樣；`lib/handoff.js` 讀了，但 controlled 判斷其實在 `lib/stages.js:784`）
delegated: `hooks/inject.js` — opus；`hooks/resume.js` + `hooks/budget.js` — sonnet；`lib/render.js` + `lib/stages.js` + `lib/handoff.js`（含 `task.js profile show`）— opus；`skills/fankeel/SKILL.md` — sonnet；`skills/fankeel-build/SKILL.md`（+ grep `agents/fankeel-brain.md`、`agents/fankeel-reviewer.md`）— sonnet；`agents/fankeel-brain.md` — sonnet；`docs/90-agent/reference/subagents.md`、`docs/03-decisions/2026-09-13-no-output-styles.md`、`docs/90-agent/reference/registry.md`、`docs/03-decisions/*` grep — sonnet；`.fankeel/build/explain-html/inputs.json` + `extract.js` — sonnet；`tests/{inject,resume,render,stages,away-hold}.test.js` — sonnet；researcher（code.claude.com/docs/en/hooks）— sonnet → `F:\ymlab\fankeel\.fankeel\build\ask\1-hook-volume-research-userpromptsubmit.md`
checklist: 1 inject.js 欄位/來源判斷/去重 — answered（只讀 `session_id`、`cwd`、`prompt`、`transcript_path`；:272 僅辨 `<task-notification>`；無 hash/stub）；2 resume.js/budget.js — answered（resume 每次答完都 `renderResume`，無抑制；budget 只管 subagent 預算）；3 render/stages/handoff 的 controller 分支 — answered（已存在，`render.js:148/217/231`、`stages.js:757-788`）；4 skills/fankeel 可砍段 — answered；5 skills/fankeel-build 可砍段 — answered；6 brain 讀什麼、回什麼 — answered（讀 brief 指的 stage skill；回純路徑或 `commit <path>`）；7 每句重注入的原始理由 — answered（`2026-09-04-stage-division-design.md:119-123` 21 探 20 漏；`registry.md:781-784` 「長是故意的」）；8 inputs.json 抽樣 — answered（build 注入是 controller 區塊；48/48 不同 hash；hook 項不帶 prompt 欄位）；9 會紅的測試 — answered（見 Summary）；10 上游 hook 是否帶 origin — answered（否；但 UserPromptSubmit 確實會在 subagent 回報與跨 session 訊息時觸發）
ask human: nothing

## 白話

先做 A：hook 注入前先看這句話是人打的還是機器送來的，機器送來的只給精簡版。

像每次門鈴響都把整本住戶手冊從頭唸一遍，不管按鈴的是快遞還是鄰居——build 段 55 次注入幾乎沒有一次是你打字觸發的，都是 subagent 回報或背景工作通知，卻每次重送約 3 千字的主控須知。

改法：機器觸發時只送標題、四條常駐規則、這件事要用的那一條（回報來了就讀 gate 問你；通知來了就跑 await），約 700 字；人打字、換站、gate 答完、壓縮後、每第十次機器事件才給全文。估每個 build 段省 9 萬到 12 萬字元（55–70%）。

C 其實已經做了：主控現在拿的就是 controller 區塊，不是完整站規。B 整塊比 hash 省不到，55 次沒有兩次相同。D 砍 skill 值得做，排第二。

## Summary

### 比較表

| 改動 | 每個受控 build 段省下字元（以 55 筆 / 169,926、均 3,090 計） | 風險 | 落點 |
|---|---|---|---|
| **A 依來源分流**（stub = 標題 + ALWAYS + 事件那條，≈700） | 機器事件 44–54 筆 × ≈2,400 = 106k–130k；扣每 10 次補全文 ≈12k → **94k–118k（55–70%，≈25–30k tokens）** | hand-back 那一輪正是主控最需要「印路徑→讀 `json gate`→AskUserQuestion」的時刻，所以 stub 必含那條（`stages.js:775`）而非一行；壓縮後規則可能只剩記憶，需「壓縮後第一句給全文」或計數器下限；peer 前綴在 hook 端未驗 | `hooks/inject.js:309-314` 加分支（`notice` 在 :272，旁邊加 peer regex）；`lib/render.js:474` 旁加 `renderMachine`；計數器經 `inject.js:345` `registry.touch` |
| **B 內容沒變就不重送** | 整塊 hash：**0**（inputs.json 48 筆 build 48 個 hash，`touched:/seen:/next:/also in progress:` 每次變）；只 hash 規則段（≈1,300 固定）：≈54 × 1,300 ≈ **70k（41%）** | 與 A 同樣在 hand-back 輪抽掉規則，省得較少；無來源啟發式是唯一優點 | 同 A 的落點，另需 per-session 上次 hash（registry entry 一欄） |
| **C 受控段只給精簡 controller 區塊** | **已做**（`render.js:217` `control ? control.rules : rulesFor(...)`）；最小 entry 實測受控 build 1,907 vs 未受控 2,294；殘餘可砍的是狀態行（`seen:`、`also in progress:`、`facts:`）≈400–600 × 55 ≈ **22–33k（13–19%）** | 砍狀態行動到 `render.test.js:733`（touched 上限五筆）與 collisions 用的 `seen:`；收益小 | `lib/render.js:301-349`，受控時跳過 `seen:`/`also in progress:` |
| **D 先砍 skill** | 主控：`skills/fankeel/SKILL.md` 四段 ≈25.8k **一次性**（≈6.5k tokens 固定前綴，不隨輪數累積）；brain：`fankeel-build` 五段 ≈4.9k × 每次 brain 派發（本 session ×10）= 49k，落在 brain 不在主控 | 搬動需同步 `docs/90-agent/reference/*` 連結與 docs-check；對主控 peak context 幫助最小 | 見下「skill 可砍段」 |
| **E 都不做** | 0 | build 段 270 輪、第 335 輪 316k 自動壓縮；`docs/03-decisions/2026-10-09-workflow-review.md:15` 原本要求受控臂主控峰值低 30% 才把 build/verify 加回 `stage.agents`，現在 profile 已是 `survey,build,verify` 但量到的峰值沒達標——A 正是達標的槓桿 | — |

順序建議：A → D（主控四段 + brain 五段）→ C 殘餘狀態行。B 不做（整塊 hash 省 0；規則段 hash 是 A 的 fallback）。

### 各 reader 發現與 spot-check

- **`hooks/inject.js`**（opus）：:87-92 只讀 `session_id`、`cwd`（經 `registry.rootFor`）、:106/:117/:272 `payload.prompt`、:317 `transcript_path`。:272 `const notice = /^\s*<task-notification>/.test(String(payload.prompt || ''))` 只用來擋 `back`/`queued`/`clearAway`，不改 render 呼叫；無任何 peer/hand-back 判斷；無 hash、計數、stub。:317 每句都 `render({...})` 全文；`render.js:747 BLOCK_CAP = 2400` 只由測試量，runtime 不截。spot-check :268-319 屬實——stub 分支放 :309-314 之間最自然。
- **`hooks/resume.js` / `budget.js`**（sonnet）：resume :81 `renderResume(...)` 每次 AskUserQuestion 答完都送，:39/:108 之外無抑制；:136 `controlling(mine.stage, ...)` 只用來把答案寫進 handoff，不影響注入長度。budget 只管 subagent 的 SOFT/HARD。spot-check :78-89 屬實。這 11 筆 / 24,899 字元是真人 gate 答案觸發，A 不動它。
- **`lib/render.js` + `lib/stages.js` + `lib/handoff.js`**（opus）：無 `cap` 函式、`controlBlock` 未匯出（brief 的名稱不準）。受控分支在 `render.js:148` `controlling(stage, values)`、:217 規則替換、:231 template 替換、:361 受控時不給 gate 連結。`controlling` 在 `stages.js:784`（不在 handoff.js）；`controlRules` 在 `stages.js:757-778`，所有受控站共用一套，無「每站短版」。實測 `render()`：受控 build 1,907 / 未受控 2,294；`blockSizes` 參考根 build 2,184。spot-check `stages.js:755-790` 屬實。
- **inputs.json 抽樣**（sonnet）：hook 項只有 `kind,label,text,ts,cmd,len`，**不帶觸發 prompt**；build 48 筆不同文字、均 3,053、min 2,214、max 3,553，內容就是 controller 區塊（`You are the controller for build…`、`Dispatch one Agent…`、`On commit <file>…`、`Print a returned path…`）。48/48 不同 md5；相鄰兩筆差在 `touched:` 與插入的 `A build stage agent is running for group 2` bullet。transcript user 訊息裡 36 筆 `<task-notification>`、31 筆 `Another Claude session sent a message:\n<agent-message from=…>\n[Subagent hand-back]`。spot-check `extract.js:44-47`：peer/task-notification 分類來自 transcript 的 `o.origin.kind`，這欄 hook 拿不到。
- **上游 hooks 文件**（researcher）：UserPromptSubmit 輸入 = 共同欄位（`session_id, prompt_id, transcript_path, cwd, scratchpad_dir, permission_mode, effort, hook_event_name`）+ `prompt`（+ `session_title`），**無 origin 類欄位**；文件明說它「也會在 background subagent 回報、另一 session 的訊息時觸發，payload 相同」。subagent 身份只在 `SubagentStop`（`agent_id, last_assistant_message`）；SubagentHandback 的報告可由 PostToolUse 的 `tool_input.message` 拿到。spot-check 研究檔第 9-11 列屬實。→ 分辨只能靠 `prompt` 文字前綴（已有先例 :272）或改掛 PostToolUse on Agent/SubagentHandback 設旗標。
- **docs 理由**（sonnet）：`registry.md:775-784` 「before every prompt … long on purpose … 唯一的限制是還讀不讀得到最後」；`2026-09-13-no-output-styles.md:19` 每句重送是因 output shape 隨站變；`2026-09-04-stage-division-design.md:119-123` 只放 skill 的程序 21 探 20 漏——理由是「skill 讀一次就忘」，不是「每句都要全文」；:217-219 「After a compaction it beats memory」須留。`2026-10-16-stage-prints-rules.md:23` 拒絕過「另寫一份精簡規則」（會分家）→ A 的 stub 必須從 `controlRules` 的同一陣列抽條，不另寫文字。`2026-10-05-inject-gate-mod.md:9` 的「節流併進 inject-3」是指 `station.write` 的時間節流，與注入內容無關。spot-check `2026-10-09-workflow-review.md:15` 屬實。
- **測試**（sonnet）：A 直接動到的只有 `tests/away-hold.test.js:81-84`（送 `<task-notification>` 給 inject.js，斷言不出現 `the user is back`——stub 分支沿用 `back = !notice && …` 即可）。`tests/inject.test.js:91-96`、`tests/resume.test.js:133-139` 只跑單句一般 prompt，不受影響。`tests/render.test.js:783-815` 釘住受控區塊必含 `fankeel:fankeel-brain`、commit 句、`< 2400`——`renderMachine` 另成一函式就不碰它。`tests/stages.test.js:59` ALWAYS ≤ 4 條，是 stub 該保留的那幾條。需新增：受控段 hand-back 得精簡版、typed 得全文、第 N 次機器事件得全文、精簡版上限。spot-check `render.test.js:783-815` 屬實。
- **`agents/fankeel-brain.md`**（sonnet）：:25-27 brain 讀 brief 指的 stage skill（`render.js:667` 「Before anything else, Read …/skills/fankeel-<stage>/SKILL.md」）；:203-204 回傳只有 handoff 路徑或 `commit <path>`；主控在中間要做的事（commit.js、Workflow、hands）散在 :148-174。spot-check :201-205 屬實。
- **會破的既有規則/文件**：`docs/90-agent/reference/registry.md:775-779`（「before every prompt」要改成「機器輪給該輪那條」）、:781-784；`docs/03-decisions/2026-09-13-no-output-styles.md:19` 加一句註；`docs/03-decisions/2026-09-04-stage-division-design.md:217-219` 的壓縮句不動，用「壓縮後第一句全文」守住。

### skill 可砍段（最多五段，主控或 brain 讀了也用不到）

1. `skills/fankeel/SKILL.md` `### Dispatch by default, never the filtering`（:575-712，8,716）— 寫給自己做工的 session；受控段由 brain 做；內容已在 `docs/90-agent/reference/subagents.md:226`（When to dispatch）、:596（stage agent）、:1053（measured）。→ 搬去 subagents.md，留三行 stub（含 :688「Delegate a job inside a stage; never the stage itself」）。
2. `skills/fankeel/SKILL.md` `## The stages, and the route through them`（:120-315，11,521）— 逐站說明與 gate 形狀；受控站由 brain 跑，主控的 gate 轉送規則已在注入的 `controlRules`。→ 各站 skill（survey/build/verify）與 `docs/90-agent/reference/station.md`；只留 route 一行與 gate 形狀。
3. `skills/fankeel/SKILL.md` `## Calibration`（:521-560，2,156）— 全是「為什麼」；`subagents.md:1040` 已有 `## Calibration — why each always-on rule exists`。→ 併過去，skill 只留祈使句。
4. `skills/fankeel/SKILL.md` `## The registry`（:25-75，2,818）— `registry.md:645` `## The registry, field by field` 重複；:23、:365 已連結。→ 留「用 `scripts/task.js`、永不手改」兩行。
5. `skills/fankeel-build/SKILL.md` `## Common rationalizations`（:702-709，701）+ `## What delegation costs` 的理由段（:641-647，約 1,000）— 日期事故表；2026-09-23 polling 事故已在 `agents/fankeel-brain.md:244-246`。→ `docs/90-agent/reference/` 的 rationale 頁（reader 未確認 `rationale-build.md` 是否存在），保留 :661-665 的「誰的發現誰修」迴圈規則。

### 無法驗證的數字

- hook 端 `payload.prompt` 在 subagent hand-back 那一輪是否帶 `Another Claude session sent a message:` / `[Subagent hand-back]` 前綴：只在 transcript 的 user 訊息看到；上游文件說 payload 與 typed 相同但沒寫文字內容。`<task-notification>` 那半（30/74）有 `inject.js:272` 與 `away-hold.test.js:81` 為憑。
- brief 的 build 55 筆 / 169,926 與 inputs.json 的 48 筆不同文字 / 63 次 / 192,731 對不上（inputs.json 按「每站每種文字」去重且含 A、B 兩個任務）；估算用 brief 的數字算比例、用 inputs.json 看組成。
- 14 筆「無法判定」來源；本估算以 80% 為下限、54/55 為上限。
- `hooks/compact.ts` 是否留下 inject.js 可讀的旗標（「壓縮後第一句給全文」靠它或靠計數器）：未讀。
- 字元→token 換算為粗估（區塊以 ASCII 為主，約 4 字元/token）。
- 未附 chartroom 圖：未讀 `lib/chartroom/` 的行格式，不猜。
- 未執行 `context.js add`：dispatch 未給 session id。
