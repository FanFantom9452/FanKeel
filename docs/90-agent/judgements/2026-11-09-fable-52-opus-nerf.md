---
judged: 2026-11-09T21:03:29.627Z
model: fable 5.1
agent: fankeel-judge
task: "每個模型都顯示實際版本（Fable 5.1／5.2，不只 fable）：派工標題、面板、判決紀錄；補 prices.js 的 claude-fable-5-2；歸檔判決 fable-52-opus-nerf"
session: 74139e7c-d39f-4826-8882-8d6a83229d7d
stage: survey
human: yes
---

# 70 — fankeel 能不能叫 Fable 5.2，以及 Opus 5.5 是否該換回 Opus 4.6

## Question

# 70 — fankeel 能不能叫 Fable 5.2，以及 Opus 5.5 是否該換回 Opus 4.6

html: yes

## 問題

使用者原話（語音輸入，已還原明顯誤字：OPS → Opus，up → Opus）：

> 幫我看看現在我們這個 skill 有沒有辦法 call fable 5.2 這樣子，然後或者是說我們這個 skill 啊，因為我前陣子有看到一篇文章說 Opus 5.5 model 有被削弱，然後有些人覺得 Opus 4.6 比較好。

要判的是兩件事，合成一個 pick：

1. fankeel 現在能不能派工給 Fable 5.2？不能的話，差什麼？
2. fankeel 裡用 opus 的位置（`design.mockup`、architectural 任務的 floor、判官的 reader 等），要不要因為「Opus 5.5 被削弱」改走 Opus 4.6？

## 選項

- A. 不動：維持別名 `fable`／`opus`，由 Claude Code 解析到當下的版本。
- B. 讓 profile 能指定完整 model id（例如 `judge.model claude-fable-5-2`、`claude-opus-4-6`），fankeel 不再只收四個別名。
- C. 只把某些位置釘到指定版本（說明哪些位置）。
- D. 其他你查證後認為更好的做法。

## 背景（已經確認的）

- `lib/profile.js:25,29,30` 的 `dispatch.floor`、`judge.model`、`design.mockup` 只收 `sonnet / opus / fable / haiku`（`design.mockup` 另有 `false / auto`）；`lib/profile.js:447` 的 `MODEL_RANK` 也只排這四個。
- `agents/fankeel-judge.md:5` 寫 `model: fable`。
- Claude Code 的 Agent tool 的 `model` 參數目前也只列 `sonnet / opus / haiku / fable` 四個別名。
- `lib/prices.js:44-50` 有 `claude-fable-5-1`、`claude-fable-5`、`claude-opus-5-5`、`claude-opus-5`、`claude-opus-4-8`，**沒有** `claude-fable-5-2`；是否有 `claude-opus-4-6` 請自行確認。
- 本 session 的環境資訊列出的最新型號是 Fable 5.1（`claude-fable-5-1`）、Opus 5.5（`claude-opus-5-5`）。Fable 5.2 是否存在**尚未證實**；這份環境資訊可能落後，不能當成「不存在」的證據。
- 使用者提到的文章**沒有網址，內容未讀過**。「被削弱」目前只是轉述，不是事實。

## 要讀的路徑

- `lib/profile.js`（key 定義、`MODEL_RANK` 及其使用處）
- `lib/prices.js`（未知 model id 怎麼處理，新型號會不會算成 $0 或報錯）
- `agents/*.md` 的 `model:` 行
- `skills/fankeel-ask/SKILL.md`、`scripts/judge.js:153`
- `lib/title.js`、`hooks/pane-agents.ts:20`（model id 的解析與顯示）
- `docs/90-agent/reference/subagents.md`（模型選擇的既有準則）
- `.fankeel/` 底下既有的判決若談過模型別名或版本釘選，一併參考

## 要查證的外部事實（只有外面的世界答得了，請派 `fankeel:fankeel-researcher`）

1. Fable 5.2 是否已發布？model id 是什麼？Claude Code 的別名 `fable` 目前解析到哪個版本？
2. Claude Code 能不能在 subagent 的 frontmatter 或 Agent 呼叫上用完整 model id（而不是別名）？有沒有環境變數或設定能改別名指向的版本？
3. Opus 4.6 現在還能用嗎？有沒有退役日期？價格多少？
4. 「Opus 5.5 被削弱」有沒有一手證據：Anthropic 的官方說明、事後檢討、公開 benchmark 的前後比較？區分「有量測」和「社群感覺」。

查不到就寫查不到，不要用推測補。每一項請標明來源與等級。

## 怎樣算回答

- 第 1 問有明確的「現在可以／不可以」，並指出是 fankeel 擋住、Claude Code 擋住，還是型號不存在。
- 第 2 問的 pick 建立在查到的證據上。若證據只有社群感覺，就直接這樣說，不把它寫成事實。
- 若建議改碼，列出要動的檔案與行，以及 `MODEL_RANK`、`prices.js`、title／pane 顯示會受什麼影響。
- 若這題要靠使用者才能定（例如需要那篇文章的網址），放進 `ask human:`。

## 答案的形狀

依 fankeel-judge 的七個欄位回答，`ask human:` 放最後（沒有就寫 `nothing`），接著 `## 白話`（繁體中文，600 字以內），再接 `## Summary`。Summary 內放一張對照表：每個選項的可行性、成本、風險。

## Answer

pick: A — 維持別名 `fable`／`opus`，fankeel 不改派工機制；只補 `lib/prices.js` 一列 `claude-fable-5-2`（$8/$40）；opus 的位置不換 Opus 4.6
why: Fable 5.2 已於 2026-11-09 發布（id `claude-fable-5-2`，$8/$40，比 5.1 的 $10/$50 便宜 20%），Claude Code 2.1.321 起別名 `fable` 直接解析到它；本機 `claude --version` = 2.1.321，且無任何 `ANTHROPIC_DEFAULT_*_MODEL`／`CLAUDE_CODE_SUBAGENT_MODEL` 覆寫。
但三個最新 session transcript 的 `version` 是 2.1.317／2.1.319（主模型 `claude-opus-5-5`）：正在跑的程序是舊版，2.1.257–2.1.320 把 `fable` 解析成 5.1，所以本判官今天跑在 5.1。重開 session 即得 5.2，fankeel 一字不改——擋住的不是 fankeel、不是型號不存在，是未重啟的舊程序。
fankeel 不擋：`judge.model=fable` 原樣傳到 Agent tool；而 Claude Code 的 Agent tool `model` 參數只收四個別名、不收完整 id（官方文件 + 本判官自己的工具 schema），所以 B「profile 收完整 id」在派工端走不通，只能靠 agent 檔 frontmatter 釘，而 fankeel 的 ask／floor 派工都明傳別名、會蓋過檔案釘（subagents.md:329-331）。
「Opus 5.5 被削弱」查了 35 個來源：LiveNerf 三個視窗 +0.007／−0.015／+0.028 全為 no change；AI Stupid Level 2026-11-09 無持續下滑，且 5.5 ≥ 4.6（Combined 94±2.3 vs 91±2.2，coding 第 5 vs 第 19）；Anthropic 無任何承認。有的只是論壇感覺與單一使用者紀錄，且多指向 Claude Code 客戶端而非模型；沒有任何已開的削弱文章拿 4.6 對照。
Opus 4.6 仍可用（$5/$25，不早於 2027-02-05 退役）但比 5.5 貴 25%。若使用者仍想試，`ANTHROPIC_DEFAULT_OPUS_MODEL=claude-opus-4-6` 是 Claude Code 原生做法、fankeel 零改，只需補 prices.js 列，否則家族 fallback 會用 5.5 的價 ($4/$20) 少算 20%。
would flip if: 使用者那篇文章或任何同題同 harness 的量測顯示 Opus 4.6 在編碼上勝過 5.5 → D：環境變數 `ANTHROPIC_DEFAULT_OPUS_MODEL=claude-opus-4-6` + `lib/prices.js` 補 `claude-opus-4-6` 列。
重開到 2.1.321 後判官仍回報 `claude-fable-5-1` → C：`agents/fankeel-judge.md:5` 釘 `model: claude-fable-5-2`，`skills/fankeel-ask/SKILL.md:69-73` 改為不傳 model。
unread: nothing — 簡報點名的每個路徑都派了 reader；reader 自己留下未讀的兩段（`lib/profile.js:506` 的 `parseModelName`、sub-agents 官方頁最後 16.7k 字元）在 Summary 說明，都不影響 pick。
delegated: `lib/profile.js`（repo+dist）、`scripts/task.js:1245-1257`、`skills/fankeel/SKILL.md:558-563`、`skills/fankeel-survey/SKILL.md:239`、`lib/stages.js:267,291`、`lib/settingsuggest.js:144` — reader, sonnet
`lib/prices.js`（repo+dist）、`lib/station.js`、`lib/detail.js`、`lib/session-cost.js`、`lib/spend.js`、`lib/spendrange.js`、`lib/compare.js`、`lib/conversation.js`、`lib/bench.js`、`hooks/dispatch-gate.js`、`tests/prices.test.js` — reader, sonnet
`agents/*.md`（repo+dist，16 檔）、`skills/fankeel-ask/SKILL.md`、`scripts/judge.js`、`skills/fankeel-{init,verify,land,plan,design,build}/SKILL.md` 的 dispatch 行 — reader, sonnet
`lib/title.js`、`hooks/pane-agents.ts`（repo+dist）、`lib/weekly-render.js:477-481`、`tests/title.test.js`、`tests/title-hook.test.js`、`tests/pane-agents.test.js` — reader, sonnet
`docs/90-agent/reference/subagents.md`、`.fankeel/**`、`docs/90-agent/judgements/**`、`docs/03-decisions/2026-09-29-agent-title.md`、`docs/90-agent/todo/**`、`CLAUDE.md`、`docs/README.md:203` — reader, sonnet
web：Fable 5.2 — researcher, opus → `F:\ymlab\fankeel\.fankeel\build\ask\70-research-1-fable-52.md`
web：Claude Code 完整 model id — researcher, opus → `F:\ymlab\fankeel\.fankeel\build\ask\70-research-2-claude-code-model-ids.md`
web：Opus 4.6 可用性／價格 — researcher, sonnet → `F:\ymlab\fankeel\.fankeel\build\ask\70-research-3-opus-46.md`
web：Opus 5.5 削弱證據 — researcher, opus → `F:\ymlab\fankeel\.fankeel\build\ask\70-research-4-opus-55-nerf.md`
checklist: 1 `lib/profile.js` key 定義／validator／`MODEL_RANK` 使用處／誰消費 judge.model、design.mockup、dispatch.floor — answered
2 `lib/prices.js` 有無 `claude-opus-4-6`；未知 id 的處理 — answered（無 4.6、無 5.2；家族 fallback 取同家族第一列並標 estimated，不會 $0 也不會 throw）
3 `agents/*.md` model 行；`skills/fankeel-ask/SKILL.md`、`scripts/judge.js:153` — answered
4 `lib/title.js`、`hooks/pane-agents.ts:20` 的解析與顯示 — answered（`claude-fable-5-2` → "fable 5.2"，`claude-opus-4-6` → "opus 4.6"，都不用改）
5 `docs/90-agent/reference/subagents.md` 準則；`.fankeel/`／judgements 既有判決 — answered（無既有釘版判決、無相關 TODO）
6 web：Fable 5.2 是否發布、id、`fable` 解析到哪 — answered [confirmed: official doc + changelog]
7 web：Claude Code 能否用完整 id；別名改向的環境變數 — answered [confirmed: official]（frontmatter 可、Agent tool 參數不可、`ANTHROPIC_DEFAULT_{FABLE,OPUS,...}_MODEL` 改別名指向）
8 web：Opus 4.6 可用／退役／價格 — answered [confirmed: official]
9 web：Opus 5.5 削弱一手證據 — answered（[measured] 無下滑；[official] 無承認；[perception] 有）
加做：`claude --version` 與三個最新 transcript 的 `version`／`model` — answered（裝的是 2.1.321，跑的是 2.1.317／2.1.319）
ask human:
  - q: 你前陣子看到那篇「Opus 5.5 被削弱」的文章，網址是哪一個？
    option: 研究員找到的三個候選之一：i10x.ai 2026-11-07、aicoder.com 2026-11-07（Theo 的 1,400 個 session）、whytryai.com 2026-09-24 (assumed)
      pro: 三篇都已開過，內容是社群感覺、單人紀錄或九題非科學測試，pick 不變。
      con: 若記錯篇，可能漏掉一篇真的有量測的文章。
    option: 另一篇，而且裡面有 Opus 5.5 對 4.6 同題同 harness 的量測數字 → pick 改為 D（`ANTHROPIC_DEFAULT_OPUS_MODEL=claude-opus-4-6` + `lib/prices.js` 補 4.6 列），先對該文重跑查證
      pro: 有一手數字就有換的理由，且環境變數做法 fankeel 零改。
      con: 4.6 貴 25%、2027-02 後可能退役，單篇量測仍得與三個追蹤器的「無下滑」對照。
    option: 找不到了 → pick 不變
      pro: 35 個來源已足以判，三個追蹤器與一個同日對照一致。
      con: 使用者的疑慮沒有被那篇文章正面回應。
    reason: 文章網址只在使用者自己的瀏覽紀錄裡，repository、指令或 reader 都拿不到。

## 白話

結論：fankeel 不用改程式，只要把 Claude Code 關掉重開，判官就會跑在 Fable 5.2；Opus 的位置不要換回 4.6。
Fable 5.2 在 11 月 9 日上市，Claude Code 2.1.321 起「fable」這個名字就直接指向它。你電腦已裝了 2.1.321，但現在開著的視窗還是 2.1.317／319 的舊程序——就像手機 App 更新好了，要重開才會生效。重開後判官就是 5.2，而且比 5.1 便宜兩成。
至於「Opus 5.5 被削弱」：查了 35 個來源，三個長期追蹤器都沒測到下滑，唯一同一天同一套題的對照反而是 5.5 略勝 4.6；有的只是論壇感覺和幾位使用者自己的紀錄，而且多半指向 Claude Code 程式本身，不是模型。
Opus 4.6 還能用、2027 年 2 月前不會下架，但比 5.5 貴 25%。沒有證據就不值得多花錢換。
真要試，在自己電腦設一個環境變數就能把 opus 指到 4.6，fankeel 不必動。
唯一要補的是價格表加一列 Fable 5.2，否則重開後成本會被多算 25%。

## Summary

### 第 1 問：fankeel 現在能不能派工給 Fable 5.2？

**可以，但要先重開 session。** 三層逐一排除：

- **型號存在。** 研究員（opus）開了 7 個官方／changelog 來源：`platform.claude.com/docs/en/models/fable-5-2/overview` 寫 "Latest. Released November 9, 2026"，id `claude-fable-5-2`，status "Active (latest)"；release notes 同日條目；Anthropic 部落格 "Introducing Claude Fable 5.2 and Claude Mythos 5.2"；CHANGELOG 2.1.321 "Added Claude Fable 5.2 (`claude-fable-5-2`), now the default Fable model"。定價頁：Fable 5.2 $8/$40，Fable 5.1 $10/$50（研究 3）。[confirmed: official]
- **Claude Code 不擋。** `fable` 別名自 2.1.321 起解析到 5.2；2.1.257–2.1.320 解析到 5.1；Claude apps gateway session 例外解析到 Fable 5（與本機 CLI 無關）。本機 `claude --version` = `2.1.321 (Claude Code)`，環境無 `ANTHROPIC_DEFAULT_*_MODEL`／`CLAUDE_CODE_SUBAGENT_MODEL(_FORCE)`／`ANTHROPIC_MODEL`。
- **fankeel 不擋。** `lib/profile.js:28` `judge.model` 收 `fable`；`skills/fankeel-ask/SKILL.md:69-73` 叫 session 把 `judge.model` 原樣傳給 Agent tool（抽查屬實）；`scripts/judge.js:153` `const model = opts.model || 'fable'` 只是記錄用的 pass-through，無驗證（抽查屬實）。`agents/fankeel-judge.md:5` `model: fable`。沒有任何一行把別名對應到版本。
- **為什麼本判官卻是 5.1？** 本判官的環境區塊說 `claude-fable-5-1`。我讀了 `C:\Users\user\.claude\projects\F--ymlab-fankeel\` 最新三個主 session transcript：`version` 分別是 2.1.317、2.1.319、2.1.317，主模型都是 `claude-opus-5-5`。正在跑的 Claude Code 程序比裝好的 2.1.321 舊，而舊版把 `fable` 解析成 5.1。不是研究 2 提到的「同家族別名取父 session 精確型號」規則（父 session 是 opus 家族）。重開 session 後，下一次 `/fankeel-ask` 就在 5.2 上。

**唯一受影響的 fankeel 程式：`lib/prices.js`。** reader（sonnet）與我的抽查：`lib/prices.js:43-54` 的表沒有 `claude-fable-5-2` 也沒有 `claude-opus-4-6`；`:57` `familyOf` 取 `claude-<word>`；`:59-70` `rateFor` 先精確比對、再去日期比對、最後 `:66-69` 取**同家族第一列**並標 `estimated: true`，不回 $0、不 throw（`tests/prices.test.js:93-110` 已測這條路）。所以重開後 `claude-fable-5-2` 會被估成 `claude-fable-5-1` 列（`:45`，$10/$50），比真價 $8/$40 **多算 25%**，status pane／land record／weekly 都會顯示 estimated。要補的改動：

- `lib/prices.js:45` 之**上**插入 `'claude-fable-5-2': { input: 8, output: 40, cacheRead/cacheWrite5m/cacheWrite1h: 依定價頁 }`（`:66` 的註解說家族內「newest-first」，fallback 取第一列，所以順序有意義；reader 也指出現表其實沒嚴格排序——`claude-opus-5-5` 在 `claude-opus-5` 前是對的，但 `claude-fable-5-1` 在 `claude-fable-5` 前也剛好對，不要再往後放）；`:41` `verified` 戳記更新；`tests/prices.test.js:97` 旁加一個 `claude-fable-5-2` 精確命中的 case。
- `docs/90-agent/reference/subagents.md:575-581` 成本段寫 "Fable 5.1 bills $10/$50 … 2.5 times Opus 5.5's $4/$20"，5.2 之後是 2 倍，一行文字要改。
- **不用動的：** `lib/profile.js:447` `MODEL_RANK`（仍是別名）；`lib/title.js:15,163-164` `parseModel('claude-fable-5-2')` → `fable 5.2 · <effort>`；`hooks/pane-agents.ts:23-25` → `fable 5.2`；`lib/weekly-render.js:477-481` → `Fable 5.2`（抽查 title.js:157-166 與 pane-agents.ts:22-26 屬實；repo 與 `F:\ymlab\fankeel-dist` 四檔皆 byte-identical）。`docs/03-decisions/2026-09-29-agent-title.md:20` 當初就定了「沒有版本表，新型號不用改程式」，這次驗證成立。

### 第 2 問：opus 的位置要不要改走 Opus 4.6？

**不要。** 研究員（opus）開了 35 頁（official 7、measured 13、press 12、forum 3）：

- [measured] LiveNerf 以 0.584 基線（9/24）量三個視窗：+0.007±0.018（10/4）、−0.015±0.018（10/14）、+0.028±0.023（10/24），皆 "no change"。AI Stupid Level 2026-11-09："no sustained decline detected"。NerfBench 僅經新聞轉述 94.2%–105.8%（10/16 前），在其 90–110% 正常帶內。
- [measured] 唯一同日同 harness 的 5.5 vs 4.6：AI Stupid Level 2026-11-09，Combined 94±2.3 vs 91±2.2，Coding 並列第 5 vs 並列第 19（26 個模型），Reasoning 並列第 1。推理持平、編碼偏向 5.5。研究員自己標了限制：LiveNerf 是釘住舊 CLI、無工具的推理題組，看不到 6.6 分以下的下滑、也看不到 Claude Code 端的退化；涵蓋 11/3 的第四視窗未完成；Aider 無兩者條目；LMArena、LiveBench 無分數。
- [official] Anthropic 沒有任何關於 Opus 5.5 的 regression 聲明。status feed 只有 10/6、10/24、10/25 的 "Elevated errors"。最近一篇品質事後檢討是 2026-04-23（範圍 Claude Code／Agent SDK／Cowork，影響 Opus 4.6／Sonnet 4.6／Opus 4.7，"The API was not impacted"），早於 Opus 5.5。
- [perception] HN 約 10/1（926 分、394 則）、GitHub #99572（thinking token 從 196 降到 63，一台機器）、#105112（單一使用者 5,738 筆 5.2% vs 900 筆 25.4% 被更正，作者自列多個干擾因素、無官方回覆）、Theo 1,400 個 session 的 11/3 轉折說（原始資料未公開，歸因於 reasoning summarizer 變更）。這些指向 Claude Code 客戶端或 harness 的程度不低於模型，且**沒有一篇拿 4.6 對照**。唯一把 4.6 排前面的是 9/24 一篇九題、作者自稱 "entirely unscientific" 的 vibe check——早於任何削弱說。
- [unconfirmed] 使用者那篇文章無法辨識；候選三篇列在 `ask human:`。

成本面（研究 3，[confirmed: official]）：Opus 4.6 $5/$25，Active、列在 "Legacy models (still available)"，未列入 deprecation，tentative retirement "Not sooner than February 5, 2027"，至少 60 天通知；Opus 5.5 $4/$20。換到 4.6 多付 25%，且三個月後起隨時可能收到退役通知。

**就算要換，fankeel 也不是對的地方。** 研究 2 [confirmed: official]：sub-agents 官方頁說 frontmatter `model:` 收 "`sonnet`, `opus`, `haiku`, `fable`, a full model ID such as `claude-opus-5-5`, or `inherit`"，但 "On an Agent tool call, that parameter takes a model alias … Claude can't pass a full model ID or `inherit` on that call"——本判官自己的 Agent tool schema 也是 enum `sonnet/opus/haiku/fable`。而 `docs/90-agent/reference/subagents.md:305-308`（抽查屬實）規定 fankeel 每次派工**明傳** model，`:329-331` 說明傳蓋過檔案釘；所以 fankeel 端能釘完整 id 的只有「派工時不傳 model」的位置——目前只有 mockup（`skills/fankeel-design/SKILL.md:107-109` 在 `design.mockup` 不是 `opus` 以外的值時不傳）和不傳 model 的 reviewer／verifier／brain／fixer（`subagents.md:194-202`）。Claude Code 原生的 `ANTHROPIC_DEFAULT_OPUS_MODEL=<full id>` "control the model names that the aliases map to"，適用於 frontmatter 寫別名的 subagent，是使用者層級一個設定就涵蓋所有 opus 位置的做法。另有一個開放 issue #91890（2.1.259，frontmatter 完整 id 被靜默忽略，單一回報、改到一半的 session、無官方回覆）——若真走 frontmatter 釘，要在新 session 用 `/tasks` 驗一次。

### 對照表

| 選項 | 可行性 | 成本 | 風險 |
|---|---|---|---|
| **A 不動（pick）** | 可行。Fable 5.2：重開 session 即得。Opus：維持 5.5 | 程式 0；`lib/prices.js` 補一列 + 一個測試 + `subagents.md:575-581` 一行 | 別名跟著 Claude Code 浮動（`2026-09-29-agent-title.md:14` 記錄 09-29 當天 sonnet 從 5 跳 5.5）——這是現行設計的本意，title／pane 已能顯示正確版本 |
| B profile 收完整 id | 半可行。Agent tool 參數不收完整 id，只能走 frontmatter；fankeel 的 ask／floor 派工明傳別名會蓋過檔案釘，要連派工規則一起改 | 中：`lib/profile.js:24-30`（values）、`:466-476`（agent.<name>.model）、`:513`（parseValue）、`:447-452`（MODEL_RANK：完整 id indexOf = −1 被當最低、architectural 強制 opus）、`lib/settingsuggest.js:144`（同樣 fall through 到 opus）、`skills/fankeel-ask`／`fankeel-design`／`fankeel` 三個 SKILL.md 的派工文字、`subagents.md:304-312`、`lib/prices.js` 每個新 id 一列、測試 | #91890 未證實的靜默忽略；`CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` 環境下 frontmatter 與參數都失效；為「釘舊版」付出整套 schema 變更，而今天沒有釘舊版的證據 |
| C 只釘特定位置 | 僅 mockup 可行（design skill 已不傳 model）；judge／floor 不可行（明傳別名） | 低（`agents/fankeel-mockup.md:5` 一行 + prices 一列） | 無證據支持 4.6 較好；4.6 貴 25%、2027-02-05 後可退役；同一 agent 檔 repo 與 dist 要同步 |
| D 使用者環境變數 `ANTHROPIC_DEFAULT_OPUS_MODEL=claude-opus-4-6` | 可行、Claude Code 原生、fankeel 零改 | 程式 0；`lib/prices.js` 補 `claude-opus-4-6` 列（否則 fallback 用 `claude-opus-5-5` 列 $4/$20，**少算 20%**） | 同 C 的證據問題；影響該使用者所有 opus 呼叫，不只 fankeel；僅在證據翻轉時才值得 |

### 抽查結果

每個 reader 各抽一處，全部與 reader 所述一致：`lib/profile.js:447-452`（MODEL_RANK 與 dispatchFor）、`:512-514`（parseValue 以 `spec.values.includes` 擋非別名）；`lib/prices.js:56-70`（undated／familyOf／rateFor 三段 fallback）；`scripts/judge.js:153`；`skills/fankeel-ask/SKILL.md:69-73`；`lib/title.js:155-166`；`hooks/pane-agents.ts:18-26`（第 20 行是註解，程式在 22-26，reader 已指出）；`docs/90-agent/reference/subagents.md:304-312`；`docs/03-decisions/2026-09-29-agent-title.md:14,19-20`。四個研究檔各抽一列來源表：研究 1 第 2、3、4、7 列（fable-5-2 overview／release notes／部落格／CHANGELOG）；研究 2 的官方引文（frontmatter 收完整 id、Agent tool 只收別名、`CLAUDE_CODE_SUBAGENT_MODEL_FORCE`）與 #91890 列；研究 3 第 1-3 列（models overview／deprecations／pricing）；研究 4 第 4、5、21、32、33 列與結論段。無一處與 reader 摘要相違。

### reader 自己留下未讀、但不影響 pick 的兩段

`lib/profile.js:506` `parseModelName`（只給 `security.local` 用，與派工 model 無關）；sub-agents 官方頁最後 16.7k 字元（可能含 plugin agent 的特殊規則；就算有，也只影響 B／C 的 frontmatter 路線，不影響 A）。

### 其他

- 本判官沒有拿到 session id，未執行 `context.js add`；若 session 要留事實，建議記兩條：「`claude --version` 2.1.321 但 transcript version 2.1.317/319，重開後 `fable` → 5.2」與「`lib/prices.js:66-69` 家族 fallback 取同家族第一列，新列要插在舊列之上」。
- 未附 chartroom 看板：對照表已在上方，而我未驗證 `lib/chartroom/` 的行格式，不冒產生壞板子的險。
- 研究檔：`F:\ymlab\fankeel\.fankeel\build\ask\70-research-1-fable-52.md`、`70-research-2-claude-code-model-ids.md`、`70-research-3-opus-46.md`、`70-research-4-opus-55-nerf.md`。

## 人類的回答

answered: 2026-11-09T21:04:23.269Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你前陣子看到那篇「Opus 5.5 被削弱」的文章，網址是哪一個？ | 研究員找到的三個候選之一：i10x.ai 2026-11-07、aicoder.com 2026-11-07（Theo 的 1,400 個 session）、whytryai.com 2026-09-24 | 研究員找到的三個候選之一：i10x.ai 2026-11-07、aicoder.com 2026-11-07（Theo 的 1,400 個 session）、whytryai.com 2026-09-24 | 照 pick: |
decision: 照 pick:

