---
judged: 2026-11-05T10:22:09.389Z
model: fable
agent: fankeel-judge
task: "判官：評價最近幾個 FanKeel 優化 session（away 入口、skill 瘦身、tune、design 規則模組、審查報告），半成品還要調整"
session: b9fb969f-e8fd-4413-95aa-e2e35bc90983
stage: survey
human: yes
---

# 判官 brief：六個 FanKeel 優化 session 重判（帶使用者對上一份判決的回答）

## Question

# 判官 brief：六個 FanKeel 優化 session 重判（帶使用者對上一份判決的回答）

html: yes

record: docs/90-agent/judgements/2026-11-05-recent-optimizations-review.md

## 問題

上一份判決（上面 record 那份，請整份讀，含 frontmatter 後的 `answered:` 段）評了 11-04～11-05 六個優化 session，pick 是「away：真實 auto mode 實測硬停 decider＋修 away-1」，並問了使用者兩題。使用者原話：「六個 FanKeel 優化 session 再幫我做一次判決看看」，兩題的回答如下（逐字）：

1. 「你願不願意現在在自己的 Claude Code 開 auto mode，實際跑一次 away 流程…？」→ **現在做**（即上一份的假設選項）。
2. 「主 skill 的瘦身目標，30000 bytes 還是硬目標嗎？」→ 不在選項內，逐字：「應該說 有些流程就是固定呼叫腳本 然後有些文字敘述如果不重要 那就該拿掉 移走 就是我希望這些注入的文字都是需要的時候再注入」

請帶著這兩個回答重判：六個 session 的評分與建議調整有沒有要改，尤其 S2（skill 瘦身）與 S4（design 規則模組）在「注入的文字只在需要時才注入」這個目標下怎麼評；以及下一步的排序（away 實測已確定要做，它之後或與它並行的第二件該是什麼）。

## 第 2 題回答要你具體化的地方

使用者的目標不是位元組數，而是「每回合注入的文字都必要」。請把它拆成可做的形狀：

- **固定流程改成腳本**：哪些 SKILL.md／stage rules 裡的段落其實是「照順序呼叫某支腳本」，可以由腳本自己印下一步（例如 `task.js start` 已經印出 stage rules），文字就不用常駐。
- **不重要的敘述拿掉或移走**：哪些是給人看的理由（rationale）而不是 agent 要遵守的規則。
- **需要時才注入**：哪些內容該從「每個 prompt 都由 hook 注入」改成「到了那一站、那個情境才注入」。
- 本 session 就是一個現成的例子：UserPromptSubmit hook 每回合注入的 `FANKEEL ACTIVE` 區塊，裡面 `seen:` 列了四十多個 `.fankeel/tmp/vcfg/.../subagents/agent-*.jsonl/.meta.json/.prefix.json` 路徑（標 `weak: from git, no writer`），加上整段 stage rules 每回合重複。請找出這個注入的來源（`F:/ymlab/fankeel-dist/hooks/` 下的 inject／prompt hook 與它呼叫的 lib），量一下一般 session 每回合注入多少字元，哪些可以去掉或改成按需。
- 主 SKILL.md（`skills/fankeel/SKILL.md`，44,043 bytes）實際上何時被讀進 context：是 skill 觸發時讀一次，還是每回合？stage rules 的來源與大小？`docs/90-agent/todo` 裡的 skills-6（主 skill 壓到 30000 的詳細設計）該怎麼改寫成「按需注入」的版本。

## 要讀的

- 上一份判決全文（record 路徑）與它引用的各決策頁、TODO（away-1/2/3、skills-6、guard-3/4/5、eval-2、brief-9）。
- `F:/ymlab/fankeel-dist/hooks/`（尤其 UserPromptSubmit／PostToolUse 注入那支）、`lib/` 裡組 `seen:`、`touched:`、stage rules 的程式。
- `skills/fankeel/SKILL.md` 與各 stage skill；`tests/skill-size.test.js`；`scripts/input-check.js`（量每回合讀入的東西）。
- `docs/03-decisions/2026-11-05-skill-slim.md`、`docs/03-decisions/2026-11-04-design-rule-modules.md`、`docs/90-agent/reference/subagents.md`。
- 本 session transcript：`C:\Users\user\.claude\projects\F--ymlab-fankeel\b9fb969f-e8fd-4413-95aa-e2e35bc90983.jsonl`（可用 `node F:/ymlab/fankeel-dist/scripts/conversation.js` 讀），看 hook 注入實際長什麼樣。
- 程式在 `F:\ymlab\fankeel`（同一份裝在 `F:\ymlab\fankeel-dist`）。

## 什麼算答案

- 更新後的逐 session 評分表（標出和上一份不同之處與原因）。
- 一張「每回合注入清單」：來源（path:line）、大約字元數、建議（保留／改由腳本印／移到 reference／改成按需注入／刪），按省下的量排序。
- `pick:` 是 away 實測之外下一件最該做的事，具體到任務與第一步。
- 只有使用者能決定的取捨放 `ask human:`；每個選項都要有 `(assumed)` 或 `→ pick 改為「…」` 分支。

## 答案的形狀

照 fankeel-judge 的七欄，`ask human:` 最後；之後 `## 白話`（600 字內，繁體中文），再 `## Summary`（含上面兩張表，可附 ```chartroom 圖畫注入來源與大小）。全文繁體中文。

## Answer

pick: away 實測之後的第二件：「注入按需化」第一步——砍每回合注入的 `seen:` 行（`.fankeel/.gitignore` 加 `tmp/`、`lib/dirty.js` 跳過 `.fankeel/`、`lib/render.js:294` 只印前 5 條＋總數並限 300 字元、補測試、刪 11-04 留下的 `.fankeel/tmp/vcfg/projects` 連結）；第二步把 skills-6 從「壓到 30000」改寫成「主 SKILL.md 按需注入設計」，照 A 改腳本印 3.1k／B 移 reference 4.1k／D 按需 11.8k／E 刪 14k 的分類逐段列出觸發條件。
why: 每回合注入 5,980 字元，`seen:` 一行就 4,259（71%，42 條其中 36 條在 `.fankeel/tmp/`）；來源是 `git status -uall` 無過濾（dirty.js:82）加上 `.fankeel/.gitignore` 沒列 `tmp/`，而 `.fankeel/tmp/vcfg/projects` 是 11-04 建立、指向真正 `~/.claude/projects` 的連結，35,829 個檔全成 untracked。
主 SKILL.md 不是每回合注入：pipeline.md:427 寫 read once on entering the stage，本 session 載入 0 次；skill-slim.md:29「每一輪都在付錢讀為什麼」與事實不符，所以 30000 bytes 量錯了對象，使用者的「需要時才注入」正好指向 hook 這一層。
SKILL.md 43,736 字元裡 C 類（每回合要守）只約 10k，其餘 33k 可刪、搬、改腳本印或到站才注入；S4 的「依特徵載入」已經是這個做法。
六個評分不變，S2 與 S4 的缺口與理由改寫；S5 附帶的 guard-3 在本 session 又擋了一次 reader 的 `context.js add`。
would flip if: 使用者還在用 `.fankeel/tmp/vcfg`（→ 第一步只做 gitignore 與 dirty.js 過濾，不刪連結）；使用者不要模型看到鄰居碰過的路徑（→ `seen:` 整行改印筆數）。
unread: 上一份判決引用的 away-entrance.md、review-findings.md、open-design-compare.md、skill-slim-eval-before/after.md、design-skills-survey.md、od-design-checks.md——上一份已讀過並評分，本次新資訊只有兩個回答，不改那些頁的內容；`scripts/design-traits.js` 與五個模組檔的實際大小；`.fankeel/tmp/vcfg` 由哪個 session 建立（repo 程式碼與 git log 都沒有 vcfg，無法歸到六件中的哪一件）。
delegated: docs/90-agent/judgements/2026-11-05-recent-optimizations-review.md（opus）；docs/90-agent/todo/{away-1,away-2,away-3,skills-6,guard-3,guard-4,guard-5,eval-2,brief-9}.md（sonnet）；.claude-plugin/plugin.json、hooks/inject.js、lib/render.js、lib/dirty.js、lib/registry.js、lib/stages.js、scripts/task.js（opus）；skills/fankeel/SKILL.md（opus）；tests/skill-size.test.js、scripts/input-check.js、lib/chartroom/README.md、docs/02-architecture/pipeline.md（sonnet）；docs/03-decisions/2026-11-05-skill-slim.md、docs/03-decisions/2026-11-04-design-rule-modules.md、docs/90-agent/reference/subagents.md（sonnet）；C:\Users\user\.claude\projects\F--ymlab-fankeel\b9fb969f-e8fd-4413-95aa-e2e35bc90983.jsonl（opus）。
checklist: 1 上一份判決評分／pick／兩題／answered 段 — 答了；2 九條 TODO 狀態與 skills-6 現況 — 答了；3 hooks 哪支在 UserPromptSubmit 注入、注入什麼 — 答了（hooks.json 只是 modules，登記在 plugin.json:25-30）；4 render.js 各段來源、seen: 為何列 tmp 檔、stage rules 大小 — 答了；5 task.js start 印什麼 — 答了；6 SKILL.md 逐段分類 — 答了；7 skill-size 門檻與 input-check 輸出 — 答了；8 chartroom 格式 — 答了；9 SKILL.md body 何時進 context — 答了（pipeline.md:427）；10 三頁決策／reference — 答了；11 transcript 每回合注入實際量 — 答了；12 其他決策頁 — 未讀，見 unread。
ask human:
  - q: `.fankeel/tmp/vcfg`（11-04 建立，裡面 `projects` 是指向你真正 `C:\Users\user\.claude\projects` 的連結）還是你在用的東西嗎？
    option: 不用了，可以刪掉連結 (assumed)
      pro: 刪掉連結後 git 就不再把 35,829 個對話檔當成新檔案，`seen:` 的根因消失。
      con: 若某個你手動跑的 bench 或 verify 流程還靠它，刪了那個流程會找不到 session。
    option: 還在用 → pick 第一步改為「只加 `.fankeel/.gitignore tmp/` 與 dirty.js 過濾 `.fankeel/`，不動 vcfg」
      pro: 效果一樣省 4,259 字元，不碰你的外部流程。
      con: 連結留著，任何不經 git 的掃描（例如 `find`）仍會走進你整個對話資料夾。
    reason: repo 裡沒有任何程式碼或 commit 提到 vcfg，它是某個 session 在 shell 裡手動建的；只有你知道外面有沒有東西還依賴它。
  - q: 每回合注入的 `seen:`（git 看到、沒人認領的檔案清單）你要模型看到多少？
    option: 過濾掉 `.fankeel/` 後只印前 5 條＋總數，限 300 字元 (assumed)
      pro: 鄰居 session 碰了什麼仍看得到，一回合最多 300 字元。
      con: 超過 5 條時要靠 `task.js show` 才看得全。
    option: 整行只印筆數，例如 `seen: 12 files (git)` → pick 第一步改為「render.js:294 改印筆數」
      pro: 最省，guard 的 CLASH 判斷讀的是 registry 不是這行文字，功能不受影響。
      con: 模型完全看不到鄰居碰了哪些檔，要撞到 guard 才知道。
    option: 原樣全印，只修 gitignore → pick 第一步改為「只加 `.fankeel/.gitignore tmp/`」
      pro: 改動最小，一行。
      con: 下次任何 60 條以內的新 untracked 檔（例如 build 產物）還是會把這行撐回幾千字元。
    reason: 這行是給模型看的平行工作提示，要看多少是你對「知道鄰居在做什麼」的偏好，程式碼只說明它的用途（render.js:291-292），沒說要多長。

## 白話

away 實測照原計畫做；它之後第二件事，是先砍掉每回合塞進對話的「seen:」那一行——它佔每回合注入的七成，列了四十多個暫存檔路徑，像每次開會都把整本電話簿念一遍。原因是 11 月 4 日留下一個暫存連結，把你整個 Claude 對話資料夾映進專案，git 把三萬多個檔全當成新檔案。修法三行：忽略 tmp、過濾、限長。至於主 skill，它不是每回合讀，是進門時讀一次，所以 30000 這個數字量錯了地方；照你說的「需要時才注入」去拆，約四分之三能刪、搬、改成腳本印或到站才給，剩下約一萬字。design 規則模組「看專案特徵才載入」正是這個方向，六個分數都不變，只改 S2 與 S4 的缺口寫法。

## Summary

### 一、兩個回答怎麼改變判斷

第 1 題答「現在做」是上一份的假設選項，away 實測（含修 away-1）照 record :58 的 pick 進行，不再評。第 2 題答「分支外」：使用者要的不是位元組，而是「注入的文字都在需要時才注入」。這句話把焦點從「主 SKILL.md 檔案多大」移到「每回合有什麼被塞進 context」，兩者是不同的東西，而上一份判決與 S2 的決策頁都把它們混在一起。

**主 SKILL.md 何時進 context**：pipeline.md:427（已抽查）寫 skill 是「read once on entering the stage」；同表 :426 寫只有 anchor 層「re-sent every prompt」。本 session transcript（jsonl:4、:256）顯示 skill 只透過 slash command 載入 `fankeel-ask`（7,853 與 8,187 字元），`skills/fankeel/SKILL.md` 載入 0 次，`Skill` tool 呼叫 0 次。所以主 SKILL.md 的 44,043 bytes 是「/fankeel 時付一次」的成本；skill-slim.md:29（已抽查）寫「主 skill 每次載入都要讀……等於每一輪都在付錢讀『為什麼』」，前半對、後半不對——每一輪付錢的是 hook。

**每回合真正付的錢**：`hooks/inject.js` 掛在 UserPromptSubmit（plugin.json:25-30），每個 prompt 呼叫 `lib/render.js` 的 `render()`（:264-356）全量重印，沒有「只在第一回合」或「stage 變化時」的條件（inject.js:115 只檢查有 active 非 init 的 entry）。render.js:91 寫明理由：「Said once by `task.js start` and never again, which is the decay this block exists to defeat」。本 session 三個帶區塊的回合（jsonl:148、:195、:259）各 5,826／5,826／5,980 字元，148 與 195 逐字相同，259 只差 `seen:` 多了三條。

### 二、每回合注入清單（按省下的量排序）

| 來源 | path:line | 字元／回合 | 建議 | 省下 |
|---|---|---|---|---|
| `seen:` 行 | render.js:294 印；資料來自 dirty.js:82 `git status --porcelain -z -uall`（無路徑過濾）→ dirty.js:186-193 逐條 `addSeen`；`.fankeel/.gitignore` 沒列 `tmp/` | 4,259（42 條：3 條 `.claude/agents/`、5 條 `.fankeel/tmp/*.md`、1 條本 session 的 jsonl、30 條 `vcfg/.../subagents/agent-*.{jsonl,meta.json,prefix.json}`、3 條 docs） | 改成按需：gitignore 加 `tmp/`；dirty.js 跳過 `.fankeel/`；render.js:294 只印前 5 條＋「… N more」並限 300 字元；補 tests（現有 render.js:744-750 的 `blockSizes` 樣本沒有 seen） | ≈4,000 |
| `stage rules:` | 自己跑：stages.js:224-:415 各站 1,367–1,842 ＋ ALWAYS :124-129 共 805；交給 stage agent：`controlRules` :757，1,420 | 1,422（本 session，controller 版）；一般 2,115–2,206 | 保留——render.js:91 的「對抗遺忘」是設計；ALWAYS 的 805 字元中 [0] 與 [1] 只在 gate 時需要，可考慮移到 PreToolUse AskUserQuestion 的 gate.js 注入，但這是第二步、要先量 gate 漏掉的次數 | 0（第二步可能省 ~500） |
| header、`route:`、`<plugin> =`、`touched:` | render.js:88-89、:289 | ≈250 | 保留 | 0 |
| `output shape:` | stages.js:779 `CONTROL_TEMPLATE` 68；自己跑 201–687 | 68–687 | 保留 | 0 |
| PostToolUse AskUserQuestion 重印 | hooks/resume.js | 1,766／次（jsonl:222） | 保留（答題後重印是設計，無 seen/touched） | 0 |
| PreToolUse Agent 改寫 | hooks/dispatch-gate.js、brief.js | 541–604／次（jsonl:131、:295），不進 context | 無關 | 0 |

**`seen:` 膨脹的根因（本次新發現，上一份沒看到）**：`.fankeel/tmp/vcfg/projects` 是 2026-11-04 建立的連結，指向 `/c/Users/user/.claude/projects`（`ls -ld` 已查）。`.fankeel/tmp/vcfg/` 下另有 `fankeel/profile.json`、`index.html`、`notify-failed.log`，像是某個流程把 `CLAUDE_CONFIG_DIR` 指到這裡跑過一次（lib/profile.js:177、lib/live.js:29 都讀這個變數）。repo 的 lib/hooks/scripts/tests 沒有任何「vcfg」字樣，git log 也沒有，所以它是 shell 裡手動建的，無法歸到六件中的哪一件。結果是 `git status -uall` 走進連結，35,829 個對話檔全成 untracked；dirty.js:184 的「單次超過 60 筆整批拒收」擋住了大批，但每次新派幾個 subagent、新出現的 `.jsonl/.meta.json/.prefix.json` 不到 60 筆就逐條進 `seen`（registry 上限 60 筆先進先出，沒有字元上限）。render.js:834 的「… N earlier」截斷只用在 subagent brief 的 `fit()`，不作用在 `render()`。

`scripts/input-check.js` 沒有量這一層：它只加總 CLAUDE.md 與 MEMORY.md（:81-103），`--skills` 只列 SKILL.md 大小並標「each read once on entering its stage」（:182-207），不 require render.js。本機輸出只有 MEMORY.md 1,298 bytes。

### 三、主 SKILL.md 的「按需」分類（一次載入，不是每回合）

讀者 D 把 747 行、43,736 字元切成 31 段，類別合計（INFERRED，我抽查了 :132 與 :468-471）：

| 類 | 定義 | 字元 | 代表段落 | 建議 |
|---|---|---|---|---|
| C | 每回合都要守 | 9,973 | Invariants :83-109、Security boundary :110-119、Script paths :76-82、Calibration :521-560、Dispatch 例外表 :585-588、六條派遣規則短版 | 保留 |
| E | 與 stages.js 每回合注入或 stage skill 重複 | 13,970 | 階段結束 gate :226-310（stages.js:125-128 ALWAYS 已每回合注入、hooks/gate.js 檢查）、Asking :418-472（檔案自己說「INIT in lib/stages.js … This section is the long form」:468-471）、survey 掃描器 :178-221（fankeel-survey/SKILL.md:110-191 已有）、Before offering look :388-417（INIT :158-162 已有）、plan 分組 :657-668 | 刪 |
| D | 只在某站／情境需要 | 11,787 | Class/route :140-176（只在 /fankeel Start 與 survey）、Task memory :343-367（暫停或擱置時）、On /fankeel :368-387、五個選項表 :473-500、Workflow 例外 :670-686、stage agent／judge :688-711、scope guard :713-747（guard 拒絕時） | 改按需注入：INIT 已在 /fankeel 注入短版；guard.js 拒絕時印 scope guard 段；task.js next／todo.js 印 Task memory 規則 |
| B | 給人看的理由 | 4,062 | Where the files are :18-24、Stages 注入機制 :120-139、One skill per stage :323-337、Voice :509-520、Subagents 開頭 :561-574（hooks/brief.js 已注入） | 移 reference 或刪 |
| A | 照順序呼叫腳本 | 3,137 | The registry 14 行 task.js 指令 :38-51、前進到下一階段 :311-315（task.js stage 已印）、onboard :493（task.js 已印） | 改由腳本印（task.js help／錯誤訊息），只留「Never write that file by hand」:35 |

保留 C 加 frontmatter 803，約 10.8k；30000 不是硬目標，但照使用者的分法自然落到三分之一以下。skills-6.md:5 現在 `state: decision`，內文只有「哪些規則可改由程式碼承載、哪些段落能拆出去」兩個方向、沒有段落清單、沒有「按需注入」字樣（skills-6.md:9，已抽查）；上表就是它該改寫成的樣子。D 類的機制需要新 hook 邏輯，而 todo 裡已有 inject-2「提示 hook 在負載下超時」、inject-4「注入改函式 hook 加節流」，設計時要一起看。

### 四、六個 session 重判

| # | session | 上次 | 這次 | 差異與原因 |
|---|---|---|---|---|
| 1 | away 入口 0.164.0 | B | B | 不變。使用者答「現在做」，實測照 pick；分數等實測結果。 |
| 2 | skill 瘦身 0.163.0 | B | B（缺口改寫） | 上次缺口是「30000 未達、沒量注入量」。這次：主缺口改成「量錯了對象」——主 SKILL.md 是 /fankeel 載入一次（pipeline.md:427），每回合付錢的是 hook 注入，而 skill-slim.md:29 的理由句與此不符；但「程序留、敘事搬」的方向與使用者的 B 類「移走」一致，A:24 的 CLASH 指示跟著 `<< overlaps:` 條件式印出也是「需要時才注入」的雛形，所以不降到 C。建議調整由「先量 token」改為「skills-6 改寫成按需注入設計」。 |
| 3 | tune 0.161.2／0.162.0 | A | A | 不變。 |
| 4 | design 規則模組 0.161.0 | B（有過頭風險） | B（過頭風險解除） | design-rule-modules.md:15（已抽查）的「依 render.json／surface／--motion 載入」與 :21「拆成模組依特徵載入，只讀需要的部分」正是使用者這次說的目標；181 條規則不是每次都進 context。剩下的缺口縮成兩點：a11y 與 data-extremes 每次都載、五個 reviewer 與整件事還沒真跑過。建議不變：真跑一次 mockup＋審查。 |
| 5 | 審查報告 0.161.1 | A | A | 不變。附帶：guard-3（context.js 讀檔被當寫入）在本 session 再擋了一次——讀者 C 回報 `context.js add` 被權限擋下；我自己後來跑成功，差別可能是 reader 的權限集合。guard 寬度討論的優先度上升一格，仍是便利不是安全。 |
| 6 | Open Design 0.160.0 | B | B | 不變。 |

未歸屬的發現：`.fankeel/tmp/vcfg` 連結是六件之外、11-04 的某個 shell 操作留下的，是 `seen:` 膨脹的直接原因。

### 五、下一步排序

1. away 實測＋修 away-1（已定）。
2. **與 1 並行可做**：`seen:` 行瘦身——gitignore 一行、dirty.js 一個 `startsWith('.fankeel/')` 過濾、render.js:294 截斷、tests 補 seen 樣本、刪 vcfg 連結（刪連結本身，不要 `rm -r` 走進去——它指向真正的對話資料夾）。省 4,259／5,980。
3. skills-6 改寫為「主 SKILL.md 按需注入設計」，用第三節的表當底；順帶改 tests/skill-size.test.js:8-15 的註解（它仍寫 30000 bar）與 skill-slim.md:29 那句。
4. S4 真跑一次 mockup＋審查。
5. guard-3/4/5 合成一次討論。

### 六、抽查結果

每個讀者各開一處，全部與讀者所述一致：record :105-110（評分表）與 :178-179（answered 段逐字）；skills-6.md:5（state: decision）與 :9；dirty.js:82（`-uall`）、:184（>60 拒收）、:186-193（addSeen）；render.js:294；stages.js:124-129（ALWAYS 四條）；SKILL.md:132、:468-471；skill-size.test.js:8-17；pipeline.md:426-427；skill-slim.md:29；design-rule-modules.md:15；jsonl:259 的 `seen:` 行肉眼數到 42 條、30 條 subagent 檔。另外自己查到：`git status --porcelain -uall` 35,837 行、35,829 行在 `.fankeel/tmp/`；`.fankeel/.gitignore` 無 `tmp/`；`.fankeel/tmp/vcfg/projects -> /c/Users/user/.claude/projects`（2026-11-04）。讀者 C 在行程內呼叫 `render()` 量到 6,035 字元（touched 126），讀者 G 在 transcript 量到 5,980（touched 66），差在 registry 後來多了 brief 2 的 claim，兩者一致。

三條事實已寫進 `.fankeel/build/task-20261105T094037/context.md`（render.js:294、dirty.js:82、SKILL.md:468）。

```chartroom
{"chartroom":1,"title":"每回合注入與一次載入","root":"main"}
{"view":"main","title":"每回合注入 vs 一次載入（字元）","dir":"LR"}
{"node":"turn","in":"main","label":"每回合注入 5,980","shape":"round"}
{"node":"seen","in":"main","label":"seen: 4,259（71%）→ 砍到 ≤300"}
{"node":"rules","in":"main","label":"stage rules 1,422 → 保留"}
{"node":"rest","in":"main","label":"header/route/touched/shape ≈300 → 保留"}
{"node":"once","in":"main","label":"主 SKILL.md 43,736（/fankeel 載入一次）","shape":"round"}
{"node":"c","in":"main","label":"C 每回合要守 10k → 保留"}
{"node":"e","in":"main","label":"E 重複 14k → 刪"}
{"node":"d","in":"main","label":"D 到站才需要 11.8k → 按需注入"}
{"node":"b","in":"main","label":"B 理由 4.1k → 移 reference"}
{"node":"a","in":"main","label":"A 固定腳本流程 3.1k → 腳本印"}
{"edge":"t1","in":"main","from":"turn","to":"seen","arrow":"end"}
{"edge":"t2","in":"main","from":"turn","to":"rules","arrow":"end"}
{"edge":"t3","in":"main","from":"turn","to":"rest","arrow":"end"}
{"edge":"o1","in":"main","from":"once","to":"c","arrow":"end"}
{"edge":"o2","in":"main","from":"once","to":"e","arrow":"end"}
{"edge":"o3","in":"main","from":"once","to":"d","arrow":"end"}
{"edge":"o4","in":"main","from":"once","to":"b","arrow":"end"}
{"edge":"o5","in":"main","from":"once","to":"a","arrow":"end"}
```

### 七、沒能查的

- `.fankeel/tmp/vcfg` 是哪個 session、哪個指令建的——repo 與 git log 無線索。
- `scripts/design-traits.js` 與五個模組檔的實際 bytes、一個 design session 載入幾字。
- 讀者 D 的 E 類重複是用關鍵句 grep 比對，不是逐句；D 類的觸發條件是我依段落內容推的，skills-6 改寫時要逐段再確認。
- Claude Code 是否把 hook 的 additionalContext 留在後續回合的 context（讀者 G 每次注入只算一次）。
- subagent 的 transcript 沒開，SubagentStart 的 `FANKEEL —` 注入量未量。

## 人類的回答

answered: 2026-11-05T10:48:14.338Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| `.fankeel/tmp/vcfg`（11-04 建立，裡面 `projects` 是指向你真正 `C:\Users\user\.claude\projects` 的連結）還是你在用的東西嗎？ | 不用了，可以刪掉連結 | 不用了，可以刪掉連結 | 照 pick: |
| 每回合注入的 `seen:`（git 看到、沒人認領的檔案清單）你要模型看到多少？ | 過濾掉 `.fankeel/` 後只印前 5 條＋總數，限 300 字元 | 過濾掉 `.fankeel/` 後只印前 5 條＋總數，限 300 字元 | 照 pick: |
decision: 照 pick:

