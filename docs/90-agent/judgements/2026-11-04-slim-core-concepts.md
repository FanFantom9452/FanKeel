---
judged: 2026-11-04T14:44:36.069Z
model: fable
agent: fankeel-judge
task: "skill 文字瘦身：主 SKILL.md 只留程序與 gate，敘事搬 reference，樣板單一來源"
session: 96f9bdc4-941c-4301-a668-e3183c575759
stage: build
human: no
---

# Brief: 三個任務的 skill 瘦身，有沒有刪到 fankeel 的核心概念？刪了什麼、會不會出問題？

## Question

# Brief: 三個任務的 skill 瘦身，有沒有刪到 fankeel 的核心概念？刪了什麼、會不會出問題？

html: yes

## Question

使用者原話：「幫我分析 這個任務和 前兩個 FANKEEL 任務 瘦身 有沒有弄到 核心的概念 刪去的事什麼 可以寫給我看嗎? 分析一下 會不會有問題」

三個任務：
- **A（本任務）task-20261104T121931「skill 文字瘦身」**：在 worktree `F:/ymlab/fankeel/.claude/worktrees/bold-clarke-b6690a`、branch `claude/gracious-faraday-bf2ee7`。目前只 build 了 Task 1（新增 eval 案例，commit 887c1e04）；Task 2 before 基準正在跑。**刪除尚未發生，是計畫中的**，所以 A 要評的是計畫：`docs/90-agent/plans/2026-11-04-skill-slim.md`（15 tasks）與 spec `docs/90-agent/plans/2026-11-04-skill-slim-design.md`。
- **B task-20261104T110310「審查修正」**（已 land 到 main，0.161.1 e3fc22d1）：七個小修正，其中有改到 skill 文字（例：51f9c2ea「main skill names land's extra options; land drops a stale count」）。
- **C task-20261104T110354「提煉 71 個設計 skill 進 fankeel-design」**（已 land 到 main，2c367888）：為了讓 `skills/fankeel-design/SKILL.md` 進位元組上限而刪過文字，2c224612「design skill gets back four rules the byte-cap trim dropped」補回四條。

「前兩個」我（controller）判斷是 B、C，因為它們和 A 從同一個 session 同時開出，而且 B、C 都改過 skill 文字。如果你讀 records 後認為使用者指的是另外兩個任務，請說明理由並改評那兩個。

要回答：
1. 每個任務**刪掉或搬走了什麼**（A 是計畫要刪的），逐項列出，並分類為「核心概念」或「敘事／量測／重複樣板」。核心概念指：gate 形狀（AskUserQuestion 三選項、option one 是核准、暫停不可省）、不變量（registry 六條）、安全邊界、stage 程序與 Done when、dispatch 模型下限（`dispatch.floor`、architectural ≥ opus）、scope guard、路線與 class 的 ratchet、`(Recommended)` 規則、One path／No fallback／missing script。
2. 對每個被刪的核心項：它是否**仍有另一個載體**（script 會檢查或拒絕、`lib/stages.js` 的注入規則、template 欄位、測試）？只活在被刪段落的規則，就是真正的遺失。
3. **會不會有問題**：列出具體風險，至少要評下面這些：
   - A 把 One path 三段從十個 stage skill 移到主 SKILL.md 的 `## Script paths`，加上 brain brief 渲染。風險是：直接輸入 `/fankeel-ask`、`/fankeel-retro-all`，或在 compaction 之後的 in-session stage，可能沒讀主 skill。
   - A 把三份 `rationale.md` 搬到 `docs/90-agent/reference/`。風險是：stage skill 的「Not a defect」表與「Why each rule is what it is」連結的可達性；reviewer 會不會因此少讀成因。
   - A 主 skill 從 66,714 B 刪到 ≤ 30,000 B，Calibration 成因表、Subagents 量測、registry 欄位、文件角色都搬走了。主 session 在 `/fankeel` 讀主 skill 時，會不會少了做判斷需要的規則？
   - A 從七個 stage skill 刪掉 `context.js add` 那句，改靠 brief 與 `task.js stage` 的提示。in-session 的 stage 還記得要記事實嗎？
   - C 的 byte-cap trim：2c224612 補回四條之後，還有沒有沒補回的？請對照 C 開始前與 land 後的 `skills/fankeel-design/SKILL.md` diff。
   - B 的 skill 文字改動有沒有改掉規則的意思。
4. 三個任務合起來看：有沒有「每個都只刪一點、但合起來把某條規則刪光」的累積效應？

## Options

- `pick: 沒問題` — 三者都沒刪到沒有第二載體的核心概念，A 的計畫照走。
- `pick: A 計畫要改` — 列出要改哪幾個 task、怎麼改（例如某段必須留在 stage skill，或必須先加 stages.js 規則或測試才能刪）。
- `pick: B 或 C 已造成遺失` — 列出遺失的規則與要補的位置（建議記成 TODO 或做一個 fix）。
- 可以組合，例如「A 要改＋C 有一條遺失」。

## Background

- 判決 `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-04-review-findings-pstack-compose.md`（S1-S4、S8、D3，Summary「D 具體會改哪些檔」）是 A 的依據。判官建議路線和 hook 都不動，只替說明書減重。
- 主 skill 自己寫的分工原則：「Nothing load-bearing lives only in a skill, this one included.」規則的載體依序是 script、anchor（template 欄位或 stage 的 `Read the fankeel-<stage> skill on entry:` 行）、skill、registry（`skills/registry.json`）。見 `docs/02-architecture/pipeline.md` 的表。
- 使用者已選「瘦身」，不選 pstack 形式；PLUGIN_PATH 的落點也是使用者在 plan 站親自選的（主 SKILL.md 一段，加常數渲染進 brain brief），不重新議論這點，只評它的風險與緩解。
- A 的 Task 10 到 13（主 skill、land、design）原本在等 B、C land，現在兩者都已 land。

## Paths to read

- A：`F:/ymlab/fankeel/.claude/worktrees/bold-clarke-b6690a/docs/90-agent/plans/2026-11-04-skill-slim.md`、`…/2026-11-04-skill-slim-design.md`
- 現行文字（worktree，等同 A 動手前）：`…/bold-clarke-b6690a/skills/fankeel/SKILL.md`、`skills/fankeel-*/SKILL.md`、`skills/fankeel-{audit,build,plan}/rationale.md`、`lib/stages.js`（ALWAYS、各 stage rules）、`lib/render.js`（renderBrainBrief :600-700、renderBrief :843）、`hooks/inject.js:30-50`（INIT 何時注入）
- B、C 的 diff（在主樹 `F:/ymlab/fankeel`）：`git log main --format='%h %s' -120`，挑出 B、C 的 commit；`git diff 01314c1a^ 2c367888 -- skills/ agents/`（C 的區間，請自行確認起點）；B 的 skill 改動用 `git show 51f9c2ea` 等。records：`F:/ymlab/fankeel/docs/90-agent/records/task-20261104T110310/`、`…/task-20261104T110354/`
- 載體：`docs/02-architecture/pipeline.md`、`skills/registry.json`、`tests/skills.test.js`、`tests/skill-size.test.js`、`scripts/skills-check.js`、`hooks/gate.js`

## What counts as an answer

每個被刪或要刪的核心項都要有 `path:line`，並寫出它的第二載體（或「無」）。風險要寫成「情境 → 會發生什麼」，不寫「可能有風險」。沒讀到的就寫 unverified。

## Answer shape

七個欄位（`pick:` 在內，`ask human:` 最後），接著 `## 白話`（≤ 600 字元，繁體中文，給使用者看），接著 `## Summary`。Summary 裡要有一張表：`| 任務 | 刪／搬了什麼 | 核心？ | 第二載體 | 風險 |`，三個任務都要涵蓋；如果能畫，再附一張 chartroom 圖，畫出規則從 skill 移到哪些載體。全部用繁體中文。

## Answer

pick: A 計畫要改（Task 3、9/13、11、12、14 各一處小修，瘦身照走）＋ B、C 沒有遺失
why: 九項核心概念在 A 之後每一項都仍有 script 或測試載體：gate 形狀在 lib/stages.js:125 每回合注入、gate.js 強制；不變量、安全邊界、scope guard、路線程序留在主 skill 保留段，且各有 guard.js／task.js；dispatch floor 的「architectural ≥ opus」有 lib/profile.js:415,423。
真正只活在被刪段落的只有程序句 `context.js add`：in-session stage 刪後僅剩 scripts/task.js:1035-1036 的「事後」提醒（上一站零事實才印），而 tests/skills.test.js:157-160 仍要求 survey／design 含完整指令，計畫沒有任何 task 動這個測試 → Task 9、13 會紅。
直接輸入 `/fankeel-ask`、`/fankeel-init`、`/fankeel-retro-all` 沒有任何注入（hooks/inject.js:39-40 只認 `/fankeel`），One path 刪掉後這些 skill 不再自述 `<plugin>` 在哪。
B 只增補說明、刪過期數字；C 除 2c224612 補回四條外，只少了「because…」理由句與一句「copy each one」，規則都在。
worktree 落後 main 27 個 commit，不含 B 的 51f9c2ea；Task 12 要改的 land:202「eighteen places」B 已在 main 改掉，Task 10 之前要先合併。
would flip if: Claude Code 的 Skill 載入器本就印出 skill 的 base directory（直入 `/fankeel-ask` 的 `<plugin>` 風險消失，指向句不必帶解析）；
使用者接受「首站事實晚一站才被提醒」（則 Task 9/13 只需改寫 tests/skills.test.js:157-160，不必加 task.js 行）。
unread: nothing（brief 列的路徑全部經 reader 讀過；判決檔只在主樹 F:/ymlab/fankeel，worktree 無副本）
delegated: docs/90-agent/plans/2026-11-04-skill-slim.md、2026-11-04-skill-slim-design.md — opus；skills/fankeel/SKILL.md — sonnet；skills/fankeel-*/SKILL.md 15 份 — sonnet；lib/stages.js、hooks/inject.js、hooks/gate.js — sonnet；lib/render.js、scripts/task.js — sonnet；docs/02-architecture/pipeline.md、skills/registry.json、tests/skills.test.js、tests/skill-size.test.js、scripts/skills-check.js — sonnet；主樹 git C 區間 d2b02ea6..2c367888、2c224612、records/task-20261104T110354 — opus；主樹 git B 的 commit、51f9c2ea、records/task-20261104T110310 — sonnet；skills/fankeel-{audit,build,plan}/rationale.md、judgements/2026-11-04-review-findings-pstack-compose.md — sonnet；worktree 與 main 的祖先關係（git merge-base）— sonnet
checklist: 1 plan＋spec：15 task 各刪／搬什麼 — answered；2 主 skill 九項核心各在哪行 — answered；3 十個 stage skill 的 One path／context.js add／rationale 連結 — answered；4 stages.js／inject.js／gate.js 載體 — answered；5 render.js brief 與 task.js stage 提示 — answered；6 pipeline.md 載體表、registry、三份測試 — answered（registry.json 無不變量，六條在主 skill :214-239，brief 前提有誤）；7 C 的 diff 與未補回項 — answered；8 B 的 skill 改動 — answered；9 rationale 只在裡面的細則、判決要動哪些檔 — answered
ask human: nothing

## 白話

結論：三個任務都沒有把 fankeel 的核心規則刪到只剩一份；A 的瘦身可以照走，但計畫要先補四個小洞。
好比搬家前先確認每把鑰匙都有備份：gate 要問三個選項、六條不變量、安全邊界、模型下限、scope guard 這些，在程式碼或測試裡都還有一把，刪掉說明書那份不會被鎖在門外。
真正只有一把鑰匙的是「記事實」那句：刪掉後，同一視窗跑的 stage 要等到下一站才會被提醒，而且現有測試還要求 survey、design 留著這句，照計畫做會紅燈。
另一個洞是直接打 `/fankeel-ask` 這類入口：沒有任何東西告訴它外掛在哪，刪掉「One path」後它會找不到路，指向句要順便說「外掛在本檔上兩層」。
B 只加了說明、刪了過期數字；C 補回四條後，少的只是「為什麼」的句子，規則都在。
另外 worktree 落後 main 27 個 commit，動主 skill 前要先合併，否則會和 B 改過的同一段撞到。

## Summary

### 範圍
「前兩個」照 controller 判斷為 B（task-20261104T110310）與 C（task-20261104T110354）：records 顯示兩者與 A 同日開出且都改過 skill 文字，沒有理由改評其他任務。

### 九項核心概念的載體（A 之後）

| 核心 | 主 skill 現況 | A 之後 | script／測試載體 |
|---|---|---|---|
| gate 形狀（三選項、option one 核准、暫停） | skills/fankeel/SKILL.md:357-399（在保留段 :251-448） | 留 | lib/stages.js:125 ALWAYS 每回合注入；hooks/gate.js:408-416 → lib/handoff.js:286-315 formatProblem、:317-339 ruleProblem；eval gate-shape（A Task 1） |
| `(Recommended)` 在 label | 主 skill 無此規則 | 不變 | lib/stages.js:125「mark it (Recommended), never moved」；gate.js:186 只用於 preanswer，不強制；land:266、survey:420 |
| 六條不變量 | :214-239（brief 說在 registry，實際 registry.json 無） | 留（D:30） | tests/skills.test.js:1144-1151 錨第六條；主 skill :203 說 task.js 強制 |
| 安全邊界 | :241-249 | 留 | hooks/guard.js（B 的 193ae7a6 加 brain git 拒絕）；render.js RETURN_RULES :557-558 |
| stage 程序／Done when | 各 stage skill `**Done when**` | 不動 | tests/skills.test.js:234-239；registry.json stop_condition；stages.js 各站 rules |
| dispatch floor、architectural ≥ opus | :982-983、:989 | 留一句（P:999） | lib/profile.js:415、:423；render.js:74,99；stages.js:290；handoff.js:325-337 |
| scope guard | :1074 起 | 留 | lib/guard.js、hooks/guard.js |
| 路線／class ratchet | :284-290 | 留 | stages.js:231；task.js route（stages.js:494-498） |
| One path／No fallback／missing script | 十個 stage skill（如 fankeel-audit/SKILL.md:23-34） | 刪，改 PLUGIN_PATH（P:491）+ 主 skill `## Script paths` + brain brief :643 下一行 | tests/plugin-path.test.js（P:369）；skills-check 拒複本（P:1204-1210）；in-session 每回合注入已帶 SCRIPTS 替換後的絕對路徑 |
| 分工原則「Nothing load-bearing lives only in a skill」 | :547-553 | 計畫 P:1035 只說「留第一段、刪表」，未明說 | docs/02-architecture/pipeline.md:422-427 |

### 三任務總表

| 任務 | 刪／搬了什麼 | 核心？ | 第二載體 | 風險 |
|---|---|---|---|---|
| A | 主 skill :18-240 registry 欄位、Where the files are → reference/registry.md（P:929） | 敘事 | 不變量 :214-239 留；task.js 強制 | 低 |
| A | 主 skill :449-526 audit 段、:555-595 文件角色表 → documents.md（P:932-933） | 敘事 | fankeel-audit skill；docs.json；docs-check | 低 |
| A | :596-653 Task memory 長段、:787-844 While the mode is on → registry.md（兩欄句、路由表、note/next 段保留 P:996） | 敘事 | tests/stages.test.js:1177-1178、tests/skills.test.js 錨句 | 低 |
| A | :857-903 Calibration 成因表 → subagents.md，五條粗體規則留（P:998） | 敘事（規則留） | stages.js:124-129 每回合注入 | 低 |
| A | :904-1073 Subagents 量測 → subagents.md；dispatch 規則留 :982-983 一句 | 核心（floor） | profile.js:415,423；render.js:99；stages.js:290 | 低 |
| A | :527-553 One skill per stage 刪表（P:1035） | 核心（:547-553 分工原則） | pipeline.md:422-427 | 中：實作者可能連 :547-553 一起刪 → Task 11 要明寫保留 |
| A | 十個 stage skill One path 三段 → lib/stages.js PLUGIN_PATH；主 skill `## Script paths`；brain brief（P:363,491,504,513） | 核心 | plugin-path.test.js；skills-check；每回合注入的絕對路徑 | 中：直入 `/fankeel-ask`／`-init`／`-retro-all` 無注入（inject.js:39-40），指向句（D:23）沒說 `<plugin>` 是哪裡 → 第一個 `node <plugin>/scripts/task.js` 就要猜 |
| A | 七個 stage skill `context.js add` 段（audit:306、build:721、design:298、land:438、plan:428、verify:339、survey:310）→ render.js:761 標頭（P:505） | 程序，非核心 | render.js:759-760 context.md 空時不印；task.js:1035-1036 僅上一站零事實才印；agents/*.md（tests/context-facts-required） | 高（計畫內）：tests/skills.test.js:157-160 要 survey／design 含完整指令，計畫沒有 task 動它 → Task 9、13 紅；in-session 首站無人提醒，事實晚一站才記 |
| A | rationale.md ×3 → docs/90-agent/reference/rationale-{audit,build,plan}.md（P:664,699-754） | 敘事（含數條只在 rationale 的細則：audit/rationale.md:57「It never deletes」、:114「Run the one whose manifest is there」、:125「Do not write this one」；plan/rationale.md:43 `Task <n>:` 冒號；build/rationale.md:165、:313） | 連結改指新路徑（P:676,723,762）；tests/rationale.test.js 存在＋標題鏡像（P:586）；`## Not a defect` 表留在 SKILL.md（8 份，計畫未碰） | 低：可達性仍是一跳；細則搬家不消失 |
| A | stage skill 的 dispatch 複述（plan 「architectural raises to opus」P:769、survey「sonnet default」P:859、verify、audit）→ 只引 `dispatch.floor` | 核心 | lib/profile.js:415-423 自動抬 floor；render.js:99 | 低 |
| A | land `since 2026-10-09` 刪（P:1080）、plan 三則軼事、survey／verify 量測 → subagents.md、design 兩則軼事 → pipeline.md `### design`（P:1125） | 敘事 | — | 低 |
| B | 51f9c2ea 主 skill :377 加「Land's gate also carries 匯出並回顧 and 暫停」；:408-412 末站用詞改寫 | 核心（gate 形狀）但是增補 | stages.js:404,407；fankeel-land/SKILL.md:263-274；render.js:174-176 endOfRoute | 無 |
| B | 51f9c2ea land:202「eighteen places」→「every place it finds」 | 量測 | scripts/version.js:4,7,17 | 無 |
| B | 1102b201、c133d5a3、85ed09ac、193ae7a6、2d2218e3：只動 code／hook；f15936ad registry.json prompt_bytes 2502→2461 | — | stage-registry.js 生成 | 無 |
| C | 28cd6fdf 裁 fankeel-design/SKILL.md（+33/-49）；2c224612 補回四條 | 核心（設計站程序）已補回 | worktree design:148 已含 | 無 |
| C | 未補回：「copy each one」（design.skill 每項抄進 mockup prompt），改成「every entry when the profile sets it (the injected mockup rule names them all)」 | 程序細節 | lib/profile.js:709-717 注入規則列出全部 | 低：session 只抄部分 → mockup 少載 skill |
| C | 其餘六句皆「because…」理由（舊 :88-89、:106、:122、:136、:174） | 敘事 | 無（規則本體皆在） | 低：design 是唯一沒有 rationale 頁的 stage，why 最少 |

### 風險逐條（情境 → 會發生什麼）
1. One path 搬走：使用者在沒有 active task 的視窗直接打 `/fankeel-ask` → inject.js:39-40 regex 不匹配、無 INIT 無 stage rules → ask skill 只剩「見 fankeel skill 的 `## Script paths`」一句，沒有「`<plugin>` 是本檔上兩層」→ 模型要先開主 skill 才知道路徑，或直接猜。in-session 的七個站不受影響：inject.js:287-292 每回合 render() 已把 `node {{SURVEY}}` 等替換成絕對路徑；compaction 後下一回合即重注。
2. rationale 搬到 reference：reviewer 開 stage skill → 連結指向 `../../docs/90-agent/reference/rationale-audit.md` → 多一層目錄，仍一跳可達；只在 rationale 的細則跟著搬，不消失。pipeline.md:1123、development.md:301、sources.md:48,60、subagents.md:240 由 Task 8 改。
3. 主 skill 砍到 ≤30,000：`/fankeel` 主 session 讀主 skill → 路線與 gate 程序 :251-448、入口與提問 :654-785、不變量、安全、scope guard 全在；Calibration 五條規則留、成因表走；dispatch 一句留。少的是「為什麼」與量測，不是判斷規則。唯一要補字的是 :547-553。
4. `context.js add` 刪掉：in-session survey 從頭跑、context.md 還是空的 → render.js:760 不印標頭、task.js:1035 要到下一站才說「no facts recorded」→ survey 的事實晚一站才記，design 重讀一次。而且 tests/skills.test.js:157-160 直接紅。
5. C 的 byte-cap：d2b02ea6..2c367888 的 fankeel-design/SKILL.md 刪減逐條對過，四條已補回（2c224612），其餘是理由句；只有「copy each one」是從明示指令變成隱含。
6. B：51f9c2ea 在主 skill 多說一條例外（land 四選項），不是削弱「Nothing else ships a fourth」；land:202 把 repo 狀態數字換成指令，正合判決 S8。

### A 具體要改
- Task 3：`scripts/task.js` openingLines（:806-829，:828 結尾句前）加一行印完整 `context.js add "<fact>" --at <path:line> --session <id>`——它是指令輸出、不受 BLOCK_CAP 限制；tests/skills.test.js:157-160 改指這行（或保留 survey／design 那句）。這樣 D:25「task.js stage 已印出提示」才在站入口成立。
- Task 3／D:23：十個 skill 的指向句改成「`<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`」，約 30 B 一份。
- Task 11：明寫 `## One skill per stage` 的 :547-553（tier 順序與 Nothing load-bearing 句）保留。
- Task 12：刪掉「:202 eighteen places」項與 `grep -c → 1` 預檢（B 已在 main 改）；Task 10 之前先 merge main（worktree HEAD 23bacd17 與 main fef6598a 的 merge-base 是 4304247b，落後 27 commit；主 skill :374-412 是 B 改過的範圍，P:508 已知）。
- Task 14：P:1200-1201 註解「printed into the init block」與 P:367／D:22「不進 INIT」矛盾，改成「every stage agent's brief and skills/fankeel/SKILL.md `## Script paths`」。
- 可選：C 的「copy each one」記一行 TODO，不必開 fix。

### 累積效應
三者重疊處只有兩個：(i) 主 skill :374-412——B 增補、A 保留，無刪除；(ii) fankeel-design/SKILL.md——C 刪理由句、A Task 13 刪樣板與兩則軼事，規則本體都在，但這份會成為 why 最少且沒有 rationale 頁的 stage skill。dispatch floor 的複述被 A 砍到只剩主 skill一句，但 profile.js:415,423 是程式載體。沒有任何一條規則被三個任務合起來刪到零載體。

### 抽查
- P:367 vs P:1200-1201 矛盾：屬實。P:491 PLUGIN_PATH 文字不含「One path, never a search」，所以主 skill `## Script paths` 不會被新 skills-check 誤判（skills-check.js:55-59 掃 skills/**/SKILL.md 與 lib/stages.js）。
- lib/stages.js:124-129 ALWAYS 四條與 reader 引文逐字相同。
- lib/render.js:636、:643、:757-765：pushContext 在 `!ctx` 時 return null，標頭確實不印。
- scripts/task.js:1034-1036：提醒只在 `!text.trim()` 時印。
- tests/skills.test.js:157-160：survey、design 必含完整指令，屬實；grep 計畫全文，無 task 提到此測試。
- skills/fankeel-audit/SKILL.md:23-34、:305-306：三段與 context.js add 句位置屬實。
- skills/fankeel/SKILL.md:547-553、:374-379：屬實；:377 沒有 B 的句子。
- audit/rationale.md:57、:114、:125：屬實；audit/SKILL.md 只有 :263「never apply a cut unasked」的一般形。
- main:skills/fankeel-design/SKILL.md:128-129 vs d2b02ea6:125：「copy each one」確實消失。
- skills/fankeel-land/SKILL.md:202 worktree 仍「eighteen places」；git merge-base 證實 51f9c2ea、2c367888、e3fc22d1 都不是 worktree 祖先。
- reader 6 修正 brief 前提：skills/registry.json 是 54 行 stage registry（name、entry_condition、stop_condition、prompt_bytes、prompt_byte_budget），沒有不變量。

```chartroom
{"chartroom":1,"title":"skill 瘦身：規則搬到哪","root":"main"}
{"view":"main","title":"規則從 skill 移到的載體","dir":"LR"}
{"node":"main","in":"main","label":"skills/fankeel/SKILL.md 66.7KB → ≤30KB"}
{"node":"stage","in":"main","label":"十個 stage SKILL.md"}
{"node":"rat","in":"main","label":"rationale.md ×3"}
{"node":"stages","in":"main","label":"lib/stages.js PLUGIN_PATH + ALWAYS"}
{"node":"render","in":"main","label":"lib/render.js brain brief"}
{"node":"ref","in":"main","label":"docs/90-agent/reference/*.md"}
{"node":"tests","in":"main","label":"tests: plugin-path / rationale / skills-check"}
{"node":"taskjs","in":"main","label":"scripts/task.js stage（建議加 context.js add 行）"}
{"node":"code","in":"main","label":"既有程式載體 gate.js / guard.js / profile.js"}
{"edge":"e1","in":"main","from":"main","to":"ref","label":"registry 欄位、文件角色、Calibration 成因、量測","arrow":"end"}
{"edge":"e2","in":"main","from":"stage","to":"stages","label":"One path 三段 → PLUGIN_PATH","arrow":"end"}
{"edge":"e3","in":"main","from":"stages","to":"render","label":"渲染進 brain brief","arrow":"end"}
{"edge":"e4","in":"main","from":"stages","to":"main","label":"## Script paths 逐字同","arrow":"end"}
{"edge":"e5","in":"main","from":"stage","to":"render","label":"context.js add → brief 標頭（context.md 非空才印）","arrow":"end"}
{"edge":"e6","in":"main","from":"stage","to":"taskjs","label":"in-session 缺口：建議補一行","arrow":"end"}
{"edge":"e7","in":"main","from":"rat","to":"ref","label":"rationale-{audit,build,plan}.md","arrow":"end"}
{"edge":"e8","in":"main","from":"stage","to":"code","label":"dispatch 複述刪；規則在 profile.js:415","arrow":"end"}
{"edge":"e9","in":"main","from":"tests","to":"main","label":"斷言 Script paths = PLUGIN_PATH","arrow":"end"}
```

### 未能寫進 context.md 的事實
judge 的 Bash 被 PreToolUse hook 以「read-only agent 不得寫入」擋下（連 git merge-base 也被擋），`context.js add` 無法執行。以下請 controller 代記：
- hooks/inject.js:39-40 — startsFankeel 只認 `/fankeel`；`/fankeel-ask` 等直入無任何注入
- lib/render.js:759-761 — pushContext 在 context.md 空時不印 context.js add 標頭
- scripts/task.js:1035-1036 — stage 的 context.js add 提醒只在上一站零事實時印
- tests/skills.test.js:157-160 — survey、design 必含完整 context.js add 指令；計畫無任務改它
- lib/profile.js:415,423 — architectural 類自動抬 floor 到 opus、effort high
- skills/fankeel-land/SKILL.md:202 — worktree 仍「eighteen places」；B 的 51f9c2ea 不在 worktree，落後 main 27 commit
- docs/02-architecture/pipeline.md:422-427 — 四層載體表 script/anchor/skill/registry
- skills/registry.json 無不變量；六條在 skills/fankeel/SKILL.md:214-239
