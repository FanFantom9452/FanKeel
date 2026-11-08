---
judged: 2026-11-08T12:32:14.633Z
model: fable
agent: fankeel-judge
task: "TODO 全表盤點 11-08 (2)"
session: a14cabe8-4598-4d7a-a2dd-b32479f93a46
stage: build
human: no
---

# 判官提問：主 skill 與 brain brief 的壓縮是否維持品質

## Question

# 判官提問：主 skill 與 brain brief 的壓縮是否維持品質

task: TODO 全表盤點 11-08 (2)（task-20261107T230812），stage build
inflight: unlimited

## 問題

這輪把主 skill `skills/fankeel/SKILL.md` 從 44096 字元壓到 37986（`CAPS.fankeel` 降到 38000），接著還要把 brain brief 縮到 `BRIEF_MAX` 9500 以內（目前 9504，這輪又多 2 字；使用者選了縮 brief、不調高上限）。使用者問：這樣壓縮沒問題嗎？品質有沒有同時維持？

「品質」在這裡指：壓縮後，session 與 stage agent 在每一站仍拿得到它們需要的規則，沒有哪條會被執行到的規則（load-bearing rule）只存在被搬走或刪掉的那段文字裡、而新位置不會在需要時被讀到。

## 選項

- A. 主 skill 的壓縮可以保留；brief 照計畫縮到 9500 以內。
- B. 主 skill 的壓縮可以保留；brief 不該再縮，改調高 `BRIEF_MAX`（說明理由與新數字）。
- C. 主 skill 的壓縮有問題：列出必須搬回或補上 pointer 的段落；brief 照 A 或 B 處理。
- D. 兩邊都有問題，兩邊各列出要改的地方。

## 背景

- 設計：`docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md`（`後續 build` 一節定下搬到哪裡）；計畫：`docs/90-agent/plans/2026-11-08-patrol2-c-skill.md`。
- 主 skill 的兩筆 commit：`dcf8f053b`（細節搬到 `docs/90-agent/reference/subagents.md`、`statusline.md`）、`1b83a7198`（scanner 與 orient 細節搬出、`CAPS` 調整）。`git diff b9a60a19d 1b83a7198 -- skills/fankeel/SKILL.md` 是整段差異（+9 −117 行）。
- 哪條規則放哪一層，原則在 SKILL.md 的「One skill per stage」：script > 模板/stage 規則錨點 > skill > registry；「Nothing load-bearing lives only in a skill」。每站注入的規則在 `lib/stages.js`。
- brain brief：`lib/render.js` 的 `renderBrief`、`BRIEF_MAX`、`sizeAtReference`；檢查在 `tests/brief.test.js`（:133、:390、:420、:584）。brief 在 b9a60a19d 之前就已經是 9504（3 個測試紅），這輪多出的 2 字來自題幹決定句的規則改動（`lib/stages.js` ALWAYS）。
- 主 session 讀主 skill 的時機：使用者打 `/fankeel` 時讀一次；搬到 reference 頁的內容，要有人去 Read 那頁才會讀到。

## 要讀的檔

- `git diff b9a60a19d 1b83a7198 -- skills/fankeel/SKILL.md`
- `docs/90-agent/reference/subagents.md`、`docs/90-agent/reference/statusline.md`、`docs/90-agent/reference/registry.md` 裡新接收的段落
- `docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md`
- `lib/stages.js`（ALWAYS 與各站規則）、`lib/render.js`（`renderBrief`、`BRIEF_MAX`）、`tests/brief.test.js`、`tests/skill-size.test.js`
- 現在的 `skills/fankeel/SKILL.md`

## 什麼算答案

一個 pick（A–D），加上：
- 主 skill：刪掉或搬走的每一段，要嘛指出它現在的位置與讀到它的路徑（注入規則、script、stage skill、或 SKILL.md 裡的 pointer），要嘛判定它是 load-bearing 而且已經沒有被讀到的路徑——後者要附段落原文與 diff 行號。
- brief：從 `renderBrief` 的輸出裡，指出可以拿掉而不損失行為的具體字句，至少要省下 4 字以上；或者論證 9500 這個上限本身設錯了，並給出新數字。
- 只回答品質（規則有沒有丟），不評論文風。

## 答案的格式

judge 的七個欄位，`ask human:` 放最後（沒有就寫 `nothing`），接著 `## 白話`（≤600 字，繁體中文），然後 `## Summary`。

## Answer

pick: A — 主 skill 的壓縮保留；brief 不必再縮：main 上 b07857529 已把它壓回 9467（≤9500），worktree 同步到 main 即可
why: dcf8f053b 的 7 段與 1b83a7198 的 9 段，每段都在 subagents.md / statusline.md / registry.md 找到新位置，且 SKILL.md 保有指向句；行為性規則另有 script、stages.js 或 stage skill 承載（見 Summary 表）。
category (e)（只剩 reference 頁、無人會讀到）為 0；兩條 borderline（「shape 未被規則點名→offer 不 launch」、「多專案時傳 --root」）都有 host 對話框或 truncation 提示兜底，不是必修。
brief 的前提已過期：main HEAD 6c35335c0 上 tests/brief.test.js 83/83 全綠，最大 brain brief 9467；9504/9506 來自落後 main 的 worktree agent-a7a40（0073f96b7）。
BRIEF_MAX 9500 的理由在 render.js 註解（實測 10,000 上限留 margin），數字沒設錯，不選 B。
would flip if: 若某個測試或 hook 只從 SKILL.md 讀「offered, not launched」或「多專案 --root」那兩句（grep 未見）→ C；若 parent 的樹無法取回 b07857529 → 仍 A，改刪 render.js:718 / :756 的兩個括號說明（共約 64 字）。
unread: nothing
delegated: a1e9e25c (opus): git show dcf8f053b, skills/fankeel/SKILL.md, docs/90-agent/reference/subagents.md, statusline.md, skills/fankeel-plan/SKILL.md, skills/fankeel-build/SKILL.md, hooks/dispatch-gate.js, lib/profile.js, lib/plantasks.js, agents/fankeel-brain.md, lib/stages.js | aded38d3 (opus): git show 1b83a7198, SKILL.md, registry.md, skills/fankeel-survey/SKILL.md, scripts/task.js, scripts/survey.js, lib/stages.js, tests/skill-size.test.js, tests/skills.test.js | aa989871 (opus): lib/render.js, lib/stages.js, tests/brief.test.js, node --test tests/brief.test.js, .claude/worktrees/agent-a7a40fcb6d5d7334d, agent-a22e023c433a844c8 | a0a79e6e (sonnet): docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md, 2026-11-08-patrol2-c-skill.md, SKILL.md, tests/skill-size.test.js | a9f14c82 (sonnet): lib/stages.js, lib/render.js, hooks/inject.js, hooks/brief.js, scripts/task.js, SKILL.md
checklist: 1 dcf8f053b 各段去向與讀取路徑 — answered | 2 1b83a7198 各段去向與讀取路徑、CAPS 變更 — answered | 3 三個 reference 頁接收段落位置 — answered（併入 1、2） | 4 設計「後續 build」與計畫 c-skill 是否被照做 — answered | 5 SKILL.md「One skill per stage」分層規則與 pointer 清單 — answered | 6 tests/skill-size.test.js CAPS 與現況 — answered（38000，現 37986 B，餘 14 B） | 7 lib/stages.js ALWAYS 與各站注入規則 — answered | 8 renderBrief / BRIEF_MAX / brief.test.js 現況與可刪字句 — answered（main 已過關；備用刪法列於 Summary）
ask human: nothing

## 白話

結論：主 skill 這次搬家沒有把規則弄丟，可以保留；brief 也不用再縮，因為 main 上已經有一筆 commit 把它壓回上限以內，你手上那份算出 9504 的是還沒跟上 main 的工作副本。

比喻：像把家裡說明書從客廳搬進書房，每本搬走的地方都貼了一張「在書房第幾格」的便條；而真正會出事的那幾條（例如一次最多派幾個人、使用者說過不派就不派），本來就另外寫在門口的規定牌和自動檢查的機器裡，不是只靠說明書。我們逐段對過：16 段全部有便條、重要規則全部有第二個載體。

兩個小瑕疵（不必修、修了更好）：「沒被規則點名的 Workflow 只能提議不能直接開」和「多專案時要加 --root」這兩句只剩便條指過去，但前者有系統自己的確認視窗兜底，後者有掃描結果過大時的提示兜底。

## Summary

### 1. 主 skill — dcf8f053b（subagents / statusline 細節）

Reader a1e9e25c 逐段追蹤 7 段移除文字（SKILL.md 舊行號 174、311、597、651、657、666、670/678、695）：

| 移除段落 | 現在位置 | 讀到它的路徑 | 性質 |
|---|---|---|---|
| 進度條軼事「A fixed route made the progress indicator lie」(舊 L174) | docs/90-agent/reference/statusline.md:104 | (a) SKILL.md:168 指向句 | 描述 |
| 「When they advance, run task.js stage」statusline 顯示 (舊 L311) | statusline.md:108 | (a) SKILL.md:261；指令本身仍留在 SKILL.md | 描述 |
| 使用者本 session 說不派 + Workflow 五種開法 (舊 L597) | subagents.md:1075（舊文 :235、:243 本來就有） | (a) SKILL.md:540；(d) skills/fankeel-plan/SKILL.md:301、skills/fankeel-build/SKILL.md:465 | 行為規則 |
| dispatch.inflight 八個預設 (舊 L651) | subagents.md:1087 | (c) hooks/dispatch-gate.js:168 + lib/profile.js:296；(d) agents/fankeel-brain.md:80、fankeel-survey/SKILL.md:208、fankeel-audit/SKILL.md:223；(a) SKILL.md:584 | 行為規則 |
| 有 plan 時 groups 不是猜的 (舊 L657) | subagents.md:1093 | (c) lib/plantasks.js:401；(d) fankeel-build/SKILL.md:114、agents/fankeel-brain.md:132；(a) :584 | 行為規則 |
| surface 是 batch shape 不是 implementer 決定 (舊 L666) | subagents.md:1102 | (d) fankeel-build/SKILL.md:144；(a) :584 | 行為規則 |
| inflight 唯一例外：fan-out 餵 fan-out 用 Workflow pipeline (舊 L670) | subagents.md:1106 | (a) :584；(b) lib/stages.js:339、:368「the chain is one workflow」 | 描述+規則 |
| 「A shape no rule names is offered, not launched」(舊 L678) | subagents.md:1114（舊文 :407 本來就有） | (a) :584 一般指向句，未點名此句；無 script / stages.js 承載 | 行為規則 — **borderline** |
| stage.agents → fankeel-brain，gate 原文照問 (舊 L695) | subagents.md:1124 | (a) SKILL.md:593；(b) lib/stages.js:776、:773 COMMIT_RULE | 行為規則 |

Spot-check：我開了 subagents.md:1106-1120 與 SKILL.md:584，內容與 reader 所引一致。:1114 後兩行寫明「the host's own run dialog is where the spend is authorised — it lists the phases and the agent count before anything runs」，所以即使 agent 忘了「offer 不 launch」，host 自己的確認視窗仍擋在前面；且 subagents.md:407 在搬家前就有同一段，並非這輪新造的單點。判定：非必修。若要補強，SKILL.md:584 那句可加五個字「offered, not launched」。

### 2. 主 skill — 1b83a7198（scanner / orient 細節、CAPS）

Reader aded38d3 逐段追蹤 9 段（SKILL.md 舊行 68、72、176、185、196、200、206、214、397），全部落在 docs/90-agent/reference/registry.md:855-912：

| 移除段落 | 現在位置 | 讀到它的路徑 | 性質 |
|---|---|---|---|
| start/task/stage/route/guard/adopt/down 設 badge (舊 L68) | registry.md:855 | (a) SKILL.md:68 | 描述 |
| clear 不設 badge、要據實說 (舊 L72) | registry.md:859 | (a) :68；(c) scripts/task.js:1592 執行 clear 時自己印「That badge is down. This one is not…」 | 行為規則 |
| Before the terms, the tree (舊 L176) | registry.md:873 | (a) SKILL.md:170；(d) fankeel-survey/SKILL.md:109、:122；(b) lib/stages.js:230「Scope from the tree before the first term」 | 行為規則 |
| survey 帶 scanner 而非搜尋指令 (舊 L185) | registry.md:882 | (a) :170；(b) stages.js:225「run and quote node {{SURVEY}}」 | 描述 |
| 多專案時傳 --root (舊 L196) | registry.md:893 | (a) :170 點名 `--root`；(b) stages.js:230「a truncated walk needs --root」；(c) survey.js:60 過大時印「Narrow it: --root」；(d) fankeel-survey/SKILL.md:184、:210 | 行為規則 — **borderline**（多專案理由未在 runtime 文字重述） |
| 每次讀工作樹、無 index (舊 L200) | registry.md:897 | (a) :170 | 描述 |
| 報告說用了哪個 source，要重複 (舊 L206) | registry.md:903 | (d) fankeel-survey/SKILL.md:144「Repeat the source: line」（本 commit 新加）、:141；(c) survey.js:413 | 行為規則 |
| name 優先、每節 25 列上限 (舊 L214) | registry.md:912 | (d) fankeel-survey/SKILL.md:154；(c) survey.js:385；(b) stages.js:230「A capped scan re-runs with --all」 | 描述+規則 |
| orient 報告內容 (舊 L397) | registry.md:865 | (a) SKILL.md:349；(c) orient.js 執行時自己印 | 描述 |

Spot-check：registry.md:893-895、lib/stages.js:230、fankeel-survey/SKILL.md:137 與 SKILL.md:170 內容如 reader 所引。我另 grep fankeel-survey/SKILL.md：:184「A truncated walk is narrowed with --root」、:210「entry that is a root of its own: --root at it」——後者已涵蓋「某子目錄本身是一個專案」的情形，加上 orient 會列出專案數，判定非必修；若要補，fankeel-survey/SKILL.md:184 附近加一句「registry 有多個專案而題目只關一個時也傳 --root」即可。

CAPS：tests/skill-size.test.js:18 `'fankeel': 44100 → 38000`，同 commit `'fankeel-survey': 24900 → 25200`；斷言 :51 `s.bytes <= CAPS[name]`。現況 wc -c 37986 B，餘 14 B，很緊——下次任何加字都會撞上，但這是 cap 的設計本意（設計 :73「向上取到 100 的倍數」）。

git log b9a60a19d..1b83a7198 -- skills/fankeel/SKILL.md 只有這兩筆 commit，diff 範圍無遺漏。

### 3. 設計與計畫是否照做

Reader a0a79e6e：設計 :69「主 skill 留一行指向句」、:13「新上限…量到的數字向上取到 100 的倍數」、搬移表 :48/:52/:58/:62 的四組目的地（registry.md、statusline.md、fankeel-survey/SKILL.md、subagents.md）與 1、2 兩表的實際落點一致。計畫 c-skill :186、:362 列出不可刪的區段（inflight 表與六個 bullet、title-hook 句、class 表、`<plugin>` 句、Script paths、gate 區）——reader a9f14c82 的 grep 顯示 SKILL.md:535-537 `run_in_background` 段、:584 inflight 句、:593 stage agent 句仍在。計畫 :9 說 18 條「留」規則的 carrier 行都不在搬移範圍。我執行 tests/skills.test.js、skill-size、inflight-text、surface-threshold-prose、brief 五檔：212 pass / 0 fail，重新錨定的測試都綠。

分層原則（SKILL.md:277-283，我親自讀）：script > anchor（模板槽 / stage 規則行）> skill > registry，「Nothing load-bearing lives only in a skill, this one included」。依此原則，原本只在主 skill 的段落本就不該是唯一載體；上表顯示每條行為規則都至少有一個 (b)/(c)/(d) 載體，與原則相符。

### 4. 各站注入規則（lib/stages.js）

Reader a9f14c82：ALWAYS 在 lib/stages.js:125-128 四句（我親自讀，與 reader 一致）；ALWAYS 經 rulesFor（stages.js:612）→ lib/render.js:244 → hooks/inject.js:326 進主 session，也經 renderBrainBrief 的 rulesLines（render.js:760）進 brain brief。各站規則中與四個搬出主題相關的：survey :225/:226/:230（scanner、--root、--all、reader per lens）、design :260、plan :290/:291、build :313/:317、controller :738（run_in_background 只用於 await）/:771（dispatch brain 的 model）。statusline 與 inflight 上限在 stages.js 沒有規則句——前者本就是描述性內容，後者由 hooks/dispatch-gate.js 強制。

### 5. brain brief

Reader aa989871 的關鍵發現，我在 main 上親自驗證：
- HEAD 6c35335c0，`node --test tests/brief.test.js` 全綠（五檔合計 212/212）。最大 brain brief（build brain + group）9209 字、reference size 9467。
- 9504/9506 的來源是 `.claude/worktrees/agent-a7a40fcb6d5d7334d`，HEAD 0073f96b7（落後 main），其未提交的 lib/stages.js 只做了「. Use」→「:」一處（省 4）。
- main 的 b07857529「fix: the gate-stem rule keeps its fixture, docs quote and size budget」已改 lib/stages.js:125「silently or in prose. Use AskUserQuestion」→「silently or in prose: AskUserQuestion」(−4) 與 :127「conflict」→「clash」(−3)，共 −7，並同步 docs/02-architecture/pipeline.md 與 tests/drive.test.js。我用 `git show b07857529 -- lib/stages.js` 確認。
- 所以「brief 照計畫縮到 9500 以內」在 main 上已完成；parent 應把 worktree 同步到 main（或丟掉重複的未提交編輯），而不是再剪一次。

若日後還需要剪，從 renderBrainBrief（lib/render.js:691-762）輸出中可無損拿掉的具體字句（我親自開過每行）：
- :718 ` (profile \`dispatch.inflight\`)` 約 30 字——只是說數字從哪來，「at most N in one response」仍在。
- :756 `: every call re-sends your context` 34 字——只是理由，規則「Run independent commands in one Bash call」仍在。
- :694 `: the stage's procedure` 23 字——標籤，同句已說 Read SKILL.md。
不建議：:727 ` — in-session tasks`（界定 floor model 適用範圍）；ALWAYS 再剪（tests/cjk-rule.test.js:13、enforcement.test.js:24 釘住，且同時餵主 session）；重複的 `<plugin> = ROOT`（render.js:253 經 :760 與 :695 各一次，約 71 字）需改 rulesLines，render.test.js:215/222 釘住其他區塊，變動面大、沒必要。

BRIEF_MAX：lib/render.js:827-840 註解寫明 2026-10-09 實測 9,950 inline、10,050 變檔案，上限 10,000，9,500 是 margin；brain 固定規則已移到 agents/fankeel-brain.md 讓 bare brief 低於 7,500。數字有據，不選 B。

### 6. 沒做到的事

- context.js 寫入被 PreToolUse hook 擋下（判官是 read-only agent type，context.js 視為寫檔），所以沒能把「main 上 brief 已 9467 / b07857529 已剪 ALWAYS」與「兩條 borderline」記進 context.md；parent 若需要請自行加：`brief 在 main 6c35335c0 已 9467≤9500，b07857529 剪了 ALWAYS 7 字` --at lib/stages.js:125；`dcf8f053b/1b83a7198 16 段皆有 pointer，borderline 僅 subagents.md:1114 與 registry.md:893` --at skills/fankeel/SKILL.md:584。
- 沒有開 scripts/orient.js 確認它印出的內容與 registry.md:865 一字不差（reader 亦未開）；此段為描述性，不影響 pick。
- 沒有逐一驗證 brief.test.js :390/:420/:584 各用哪個 fixture；只確認它們全綠且斷言形式為 `sizeAtReference(text) <= BRIEF_MAX`（:133/:390/:584）與 `text.length <= BRIEF_MAX`（:420）。
