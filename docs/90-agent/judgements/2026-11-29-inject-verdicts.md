---
judged: 2026-11-29T02:57:33.977Z
model: fable 5.2
agent: fankeel-judge
task: "TODO 全表盤點：逐條判定，再和使用者討論工作流相關條目"
session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
stage: survey
human: no
---

# 每站每輪注入的規則，reader 的逐條判定站不站得住？

## Question

每站每輪注入的規則，reader 的逐條判定站不站得住？
related: docs/90-agent/judgements/2026-11-26-todo-skill-injection.md, docs/90-agent/judgements/2026-11-06-hook-volume.md, docs/90-agent/judgements/2026-11-06-controller-vs-brain.md, docs/90-agent/judgements/2026-09-10-total-budget.md

## Question

fankeel 的 hook 每輪把一塊規則注入主 session（未受控的站），或在 survey、build、verify 交給 brain 站 agent 時，注入一塊主控規則（controller）給主 session、本站規則改給 brain。四位 fankeel-reader（sonnet）把每一條規則判成四種之一：

- 必要：流程少了它會壞
- 模糊：沒判準、沒有東西檢查
- 腳本可取代：可以改成腳本自動做或自動擋
- 已由腳本擋：hook／script 已經在擋，文字只是重複

這些判定，哪些站不住？特別要核：

1. 判「已由腳本擋」的每一條：那支 hook／script 真的會在規則被違反時擋下或代做嗎？還是只擋了一部分，文字仍有它擋不到的那一半？
2. 判「腳本可取代」的每一條：改成腳本後，有沒有一部分是判斷（腳本做不到），文字必須留？
3. 判「必要」的每一條：有沒有其實已由腳本擋、或是模糊的？反過來，判「模糊」的有沒有其實是必要的（拿掉會壞，且有過壞掉的紀錄）？

## Options

- A：判定大致成立，只有少數幾條要改判（列出來）
- B：判定有系統性偏差（例如「已由腳本擋」普遍高估），要重判一整類（說哪一類、為什麼）
- C：判定不夠可靠，要先實跑 hook 證明會擋，再談去留

## Background

- reader 的逐條表在下面 Paths 第一項（HTML，表格逐站列出，每列有規則摘要、判定、理由與 path:line）。基準 commit 955fc6372。
- reader 的限制：hook 只讀行號附近，沒逐支實跑；renderBrief 給 brain 的實際內容沒量。
- 判決 2026-11-26-todo-skill-injection 量過：每站每輪全文 2523–2708 字元、上限 2640、約五成是固定開銷。
- 使用者 11-24 原話：「SKILL 注入要縮短 不是每次都把長串規則弄進來 我希望拆的詳細 然後分段給 LLM 做判斷 但是又不能太多輪」。
- 規則原文：lib/stages.js（ALWAYS :124、INIT :158、STAGES :221 起、各 *_RULE 常數 :623–:985）；組裝：lib/render.js（controlFor :146 附近、renderBrief、rulesLines）。

## Paths to read

- F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/scratch/inject-breakdown.html
- lib/stages.js
- lib/render.js
- hooks/gate.js、hooks/guard.js、lib/guard.js、hooks/away-deny.js、scripts/task.js（stage 指令、foundRefusal :1047、suite.blocker :2165）、scripts/ledger.js、lib/plantasks.js、lib/gatereport.js
- docs/90-agent/judgements/2026-11-26-todo-skill-injection.md

## What counts as an answer

每一條改判都要附 path:line，證明 hook 擋或不擋（讀程式碼即可，能跑測試更好）。沒附證據的改判不算。

## Answer shape

pick: 給 A／B／C 之一。理由裡用表列出要改判的條目：`| 站 | # | reader 判 | 改判 | path:line 證據 |`。最後一句說整體可信度。

## Answer

pick: B — 「已由腳本擋」整類重判（8 列沒有一列是整句被擋：6 列只擋一半、2 列沒擋）；「腳本可取代」有同方向偏差，10 列改判；「必要」「模糊」大致成立
why: 「已由腳本擋」8 列：全擋 0、半擋 6、沒擋 2。design M 引的 hooks/guard.js:402 擋的是反方向；plan 5 的 lint 沒有「缺區塊」這種檢查（lib/plantasks.js:1200），專案自己的對照表也寫 none — prose only（docs/90-agent/reference/enforcement.md:50）。
C11–C14 只在進站印一次，C13、C14 在受控站根本不給主控（lib/stages.js:674），所以「砍這一類能省每輪字數」不成立。
「腳本可取代」的錯法相同：腳本存在，但只警告、只在 land 跑、或要手動跑。「進站讀 skill」同一句在六站被判成三種，而少了這句 lib/stage-registry.js:94 會 throw。
不選 C：reader 回報各 hook 的測試實跑全過（away-deny 10/10、gate-preanswer 24/24、guard-situation 6/6、suite 34/34），錯在涵蓋範圍，讀程式已能定。九處抽查都與 reader 所述相符；reader 讀的是 a53a88445，與基準 955fc6372 在 lib、hooks、scripts 無差異。
整體可信度：「必要」「模糊」兩類可直接用，「已由腳本擋」不能用，「腳本可取代」要逐列對 Summary 的改判表。
would flip if: 若把「已由腳本擋」放寬成「擋到後果那一半就算」，8 列有 6 列成立，只剩 design M、plan 5 要改 → A。
若 away-deny 在 Desktop 與 -p 的實測（away-16 還沒做）顯示 hook 沒被觸發，C11 變成沒擋，其他 hook 的實機行為也得先驗 → C。
unread: related 的三份判決（2026-11-06-hook-volume、2026-11-06-controller-vs-brain、2026-09-10-total-budget）沒開。hooks/gate.js、lib/guard.js、lib/gatereport.js、scripts/task.js 只讀了被引用的函式，沒有整支盤點每個拒絕點。brain 實收的 brief 沒量。HTML 的 survey 4、5、6 與 design 2、7 沒複核。原因：fan-out 指令太長會失敗，18 個 reader 縮成 9 個。
delegated: inject-breakdown.html L28–42、L43–60、L61–85、L86–107、L108–120、L121–145（各一個 sonnet）；同檔全部「已由腳本擋」列（opus）；同檔全部「模糊」列（sonnet）。lib/stages.js（全部 reader）。hooks/gate.js、hooks/guard.js、hooks/away-deny.js、scripts/task.js、lib/suite.js（sonnet 與 opus）。lib/handoff.js、scripts/orient.js、scripts/ledger.js、lib/plantasks.js、lib/gatereport.js（部分）、lib/stagegate.js、lib/stage-registry.js、scripts/survey.js、scripts/commit.js、scripts/land.js、lib/todo.js、scripts/await.js、lib/render.js :146–158、:243–271、:1010–1048、docs/90-agent/judgements/2026-11-26-todo-skill-injection.md、docs/90-agent/todo/escape-1.md、docs/90-agent/reference/enforcement.md（sonnet）。hooks/resume.js、.claude-plugin/plugin.json、各 hook 的 node --test（opus）。
checklist: 1 共通與開場 — answered；2 主控 — answered；3 survey — answered（4、5、6 沒複核）；4 design — answered（2、7 沒複核）；5 plan — answered；6 build — answered；7 verify — answered；8 audit — answered；9 land — answered；10「已由腳本擋」整類 — answered；11 gate 類 hook 的拒絕清單 — not answered（沒派成獨立 reader，只隨各列讀到）；12 guard 的拒絕清單 — not answered（同上）；13 task、ledger、plantasks 的拒絕清單 — not answered（同上）；14 render 組裝 — answered（brain 的 brief 沒量）；15 先前判決 — 11-26 answered，另三份 not answered；16、17「模糊」列的來源 — answered，但搜尋淺，plan 1、verify 1、land 9 沒追到；18 實跑測試 — answered（由 opus reader 代跑；design M 與 plan 5 沒有對應測試）；cold read: 不適用（ask human 沒有題目）
ask human: nothing

## 白話

選 B：標成「腳本已經在擋」的那一類要整類重判，其餘大致可信。
好比門口有警衛，就想把「進門要換證」的告示撕掉；查下來，警衛只查其中一種人，有兩個門根本沒有警衛。八條標「已擋」的規則，沒有一條是整句都被程式擋住：六條只擋一半，兩條（先畫設計稿、每個任務要寫三個區塊）完全沒擋。
標成「可以改成腳本」的也偏向同一邊，有十條要改或拆開：有腳本存在，不等於有東西逼它跑。
標「必要」的沒有一條被推翻；標「模糊」的只有兩條查得到出過事的紀錄。
不用先實跑：負責擋的程式都有測試，這次跑過全過；問題在「擋的範圍」，讀程式就能定。
另外，專案裡已有一張持續維護的「哪條規則由誰擋」對照表，重判時可以直接拿它當底。

## Summary

### 改判表

「已由腳本擋」整類（8 列，全部要改）

| 站 | # | reader 判 | 改判 | path:line 證據 |
|---|---|---|---|---|
| controller | C11 AWAY_RULE | 已由腳本擋 | 部分擋。離開模式設了之後 hook 才拒；「使用者要離開時去跑 task.js away」「不自己答 gate」仍靠文字。只在進站印一次，不是每輪 | hooks/away-deny.js:43-52（沒設 away 回 null）、:88（deny）；scripts/task.js:922 |
| controller | C12 PREANSWER_HOLD | 已由腳本擋 | 部分擋。預答由 hook 代答或拒；「規格沒指名的手段不用、要問」「跳過繼續」沒有檢查。只在有預答的任務進站時印 | hooks/gate.js:202；scripts/task.js:913；lib/stages.js:724 |
| controller | C13 gate 前寫 report | 已由腳本擋 | 部分擋，而且不是主控規則。受控站回 null，主控收不到；未受控站進站印一次。hook 只查檔案裡有 json gate 區塊，不查題目是否一致 | lib/stages.js:674；hooks/gate.js:775 |
| controller | C14 found 附 TODO id | 已由腳本擋 | 部分擋，同樣不是主控規則。只在往前換站時擋；沒寫進 found: 的問題擋不到 | scripts/task.js:1181-1182；lib/stages.js:674 |
| design | 1 先確認 Situation | 已由腳本擋 | 部分擋。只擋派 mockup 與前端編輯；沒有 mockup 時「先確認再給方案、等使用者說好」沒有檢查 | hooks/guard.js:401-404、:518 |
| design | M mockup 先畫 | 已由腳本擋 | 沒擋，改必要（design.mockup 開啟時才注入）。引用的那行擋的是反方向：Situation 沒確認不准派 mockup | hooks/guard.js:401-404；lib/stages.js:275 |
| plan | 5 Files／Interfaces／Dispatch | 已由腳本擋 | 沒擋，改必要。lint 範圍內唯一的 Files 檢查查的是程式碼區塊指到的檔案；缺 Files 只是警告並改成逐一執行；缺 Dispatch 不回報 | lib/plantasks.js:1200-1202；scripts/ledger.js:387-388；docs/90-agent/reference/enforcement.md:50 |
| land | 10 先跑 suite、紅燈停 | 已由腳本擋 | 部分擋。只在 task.js land 動詞擋；專案沒有測試指令時回 null；基準就紅的放行；不跑 land 動詞直接收工只提醒 | scripts/task.js:2165-2166、:1785；lib/suite.js:692、:695-701 |

「部分已擋」（2 列，判定留著，內容要改）

| 站 | # | reader 判 | 改判 | path:line 證據 |
|---|---|---|---|---|
| ALWAYS | A1 | 部分已擋 | 維持，但寫反了。header、題幹、選項一二有擋；「至少 3 個選項」在自己跑的站只是提醒。結尾必問與 (Recommended) 沒有檢查 | hooks/gate.js:828-831；docs/90-agent/reference/enforcement.md:26；lib/handoff.js:398（reader 引，我沒複查） |
| controller | C7 | 部分已擋 | 維持，引用行錯。:714 是 ask human 的檢查；原樣問靠 :854 代換；補連結只在巡查型 survey | hooks/gate.js:854、:628（reader 引，我沒複查） |

「腳本可取代」（10 列）

| 站 | # | reader 判 | 改判 | path:line 證據 |
|---|---|---|---|---|
| controller | C2 | 腳本可取代 | 拆開。主控寫檔已被 guard 拒（已擋）；「是不是新問題」是判斷（必要） | hooks/guard.js:333（reader 引，我沒複查） |
| controller | C4 | 腳本可取代 | 必要。腳本只列出可派的組，派不派是模型 | scripts/ledger.js:314（reader 標為推論） |
| plan | 4 | 腳本可取代 | 必要。換站只拒不在路線、gate、render、found；不查 intends、lint、reviewer。lint 要手動跑 | scripts/task.js:1204；scripts/ledger.js:1138 |
| build | 2 | 腳本可取代 | 必要。show 與 intends 有腳本，但沒有東西強制；reviewer 是判斷 | scripts/ledger.js:79 |
| build | 6 | 腳本可取代 | 一半必要。suite 的擋只在 land，不在 build 收尾；docs-check 沒有擋 | scripts/task.js:2165；lib/suite.js:692；lib/gatereport.js:45 |
| verify | 7 進站讀 skill | 腳本可取代 | 必要（結構性）。這句被解析成該站的進站條件，沒有就 throw；冒號後可以縮短 | lib/stage-registry.js:69、:94 |
| audit | 6 進站讀 skill | 腳本可取代 | 同上 | lib/stage-registry.js:69、:94 |
| land | 8 進站讀 skill | 腳本可取代 | 同上 | lib/stage-registry.js:69、:94 |
| audit | 4 | 腳本可取代 | 必要或模糊。是每次的判斷，找不到腳本 | lib/stages.js:377；docs/90-agent/reference/enforcement.md:72 |
| land | 1 | 腳本可取代 | 部分已擋。專案有設 commit.format 時才檢查；預設格式不查 | scripts/commit.js:236-238 |

「模糊」（3 列改，1 列只改理由）

| 站 | # | reader 判 | 改判 | path:line 證據 |
|---|---|---|---|---|
| ALWAYS | A4 CJK 直接寫 | 模糊 | 必要（有壞掉紀錄）。10-20 全機掃描量到跳脫字元問題後才加。是否已有 hook 攔，沒查 | docs/90-agent/todo/escape-1.md:43；commit 1f4b07a94 |
| controller | C10 任務清單 | 模糊 | 傾向必要（有來源判決），而且只在進站印 | docs/90-agent/judgements/2026-10-16-desktop-task-list.md:32；scripts/task.js:895 |
| plan | 6 進站讀 skill | 模糊 | 必要（結構性），同 verify 7 | lib/stage-registry.js:69、:94 |
| audit | 3 | 模糊 | 維持沒擋，理由要改。超過 14 天 orient 會印提醒，但沒有東西讓它跑 | scripts/orient.js:500、:508；docs/90-agent/reference/enforcement.md:71 |

「必要」：沒有一列被推翻。

合計約 82 列，改判 21 列、修引用 2 列，集中在「已由腳本擋」與「腳本可取代」。整體可信度：「必要」「模糊」兩類可直接用，「已由腳本擋」整類不能用，「腳本可取代」要照上表逐列看。

### 各 reader 的發現

- **共通與開場**（sonnet）：A1 與 I2 之外 13 列成立。I2 維持「腳本可取代」，但理由要改：orient 已經替模型挑好選項（scripts/orient.js:567、:576、:607），剩下的是組問題那一步。I1、I5、I6 找不到 hook。
- **主控**（sonnet）：14 列改 4 列（C2、C4、C11、C12），C7 修引用，C13、C14 放錯表。C3 維持必要，其中「派錯站」那一半有擋（hooks/guard.js:413，我沒複查）。C5、C9 維持但很弱：await 只印出指令（scripts/await.js:369、:573），腳本不能代送訊息。
- **survey 與 design**（sonnet）：只改 design 1 與 design M。survey 8 判定留著但理由錯，gatereport 不查長度（lib/gatereport.js:26）。design 5 比原判弱：ledger 的互斥檢查作用在既有計畫檔，不是設計表（scripts/ledger.js:360）。
- **plan 與 build**（sonnet）：改 4 列（plan 4、plan 5、build 2、build 6）。它自己的結論偏 B：四列是同一種錯，把「有腳本」當成「有強制」。
- **verify**（sonnet）：只改第 7 列。第 6 列維持必要，gate 只查對手那一行在不在（lib/stagegate.js:104，我沒複查），查不出有沒有真的派。
- **audit 與 land**（sonnet）：audit 2 的引用錯（land.js:36 只是 import，實際在 scripts/land.js:547，且是 land 時跑）。它把 audit 6、land 8 留在「腳本可取代」；我依 verify reader 找到的 registry 依賴改判，這是 reader 之間唯一的分歧。
- **「已由腳本擋」整類**（opus）：全擋 0、半擋 6、沒擋 2。它實跑了各 hook 的測試：away-deny 10/10、gate-preanswer 24/24、guard-preanswer 25/25、gate report 7/7、found 9/9、guard-situation 6/6、suite 34/34、suite-baseline 9/9。它還把一個三個區塊都沒寫的任務餵給 plantasks.lint，回傳空陣列。這些測試我沒有重跑。
- **「模糊」列的來源**（sonnet）：約 30 列中 4 列是出事後才加的。A4 與 C10 有文件；survey 6（90db4cfa1）與 verify 5（fee1e5c9f）只有 commit 內文提到，我沒改判。其餘多半是 08-21、08-22 初版規則，沒有失敗紀錄。它自己說搜尋很淺，「沒找到」不等於沒有。
- **先前判決與組裝**（sonnet）：11-26 判決量過每站每輪 2523–2708 字元，並記了「21 次探測有 20 次漏掉只寫在 skill 的規則」，所以不建議砍每輪規則本身（docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:207）。受控站的主控只收主控規則，本站規則只進 brain 的 brief（lib/render.js:243-271、:1010-1013）。

### 抽查

九個 reader 各開至少一處，全部與 reader 所述相符：

- hooks/gate.js:828-831：少於 3 個選項只放進訊息，不拒。
- lib/stages.js:673-675：受控站回 null。
- hooks/away-deny.js:43-52：沒設 away 回 null。
- hooks/guard.js:401-404：mockup 派出前查 Situation。
- scripts/ledger.js:387-388：缺 Files 只是報表裡的一句話。
- lib/plantasks.js 的 lint 範圍：只有 :1200、:1202 提到 Files，沒有 Interfaces 或 Dispatch。
- lib/stage-registry.js:69、:94：沒有進站讀 skill 那句會 throw。
- lib/suite.js:692 與 scripts/task.js:2165-2166、:1785。
- docs/90-agent/todo/escape-1.md:43、docs/90-agent/reference/enforcement.md:71、判決 :207、lib/stages.js:636-643。

兩處與 brief 不同：reader 讀的是 a53a88445，brief 寫 955fc6372，兩者在 lib、hooks、scripts、.claude-plugin 的 diff 是空的；「已由腳本擋」實際是 8 列加 2 列「部分已擋」，不是約 10 列。

### 為什麼是 B

- **不是 A**：錯不是零星的。「已由腳本擋」8 列全錯，而且錯法一致：hook 擋的是後果的一半，觸發條件與判斷仍靠文字。
- **不是 C**：hook 會擋的部分已有測試且實跑通過。爭議在 hook 的涵蓋範圍，這讀程式就能定。唯一還缺實機驗證的是 away-deny 在 Desktop 與 -p 的行為。
- **重判的做法**：docs/90-agent/reference/enforcement.md 已經逐條列出每條注入規則由誰擋（last_verified 2026-11-26，57 列是 prose only，tests/enforcement.test.js 保證與 lib/stages.js 對齊）。ALWAYS 與各站規則直接取它的「enforced by」欄。它不含開場與主控規則（:20），那兩塊以本表為準。

### 對 HTML 三個砍法的影響

- **砍法 1**（HTML :147，已擋的縮成一句）站不住。這一類沒有一條全擋；C11–C14 是進站印一次，縮了也不省每輪字數。
- **砍法 3**（HTML :149，把「進站讀 skill」搬進 skill）會撞到 lib/stage-registry.js:94，也違反 11-26 判決「搬走的規則要有第二個載體」。
- HTML 的 build 表搜不到「進站讀 skill」這一列，但 registry 要求每站都有，表可能漏列。

### 沒查到的

- gate.js、guard.js、task.js 沒有做獨立的拒絕點盤點，所以「必要」列裡是否還有其實已被擋的，只靠各站 reader 的 grep。
- brain 實際收到的 brief 內容與長度沒量。
- hook 沒有在真實 session 裡端到端跑過。
- survey 4、5、6 與 design 2、7 沒複核；plan 1、verify 1、land 9 的來源沒追到。
- related 的另外三份判決沒讀。

### 過程註記

judge 的 fan-out 指令在這台機器上有長度上限：約 44K 字元時 spawn 直接失敗（ENAMETOOLONG），約 20K 時 bash 回報引號不成對，約 3K 才寫成功。因此原訂 18 個 reader 縮成 9 個，prompt 只能指回 brief。這個上限值得另開一條 TODO。

相關檔案：
- F:\ymlab\fankeel\.fankeel\build\task-20261129T020731\scratch\inject-breakdown.html
- F:\ymlab\fankeel\docs\90-agent\reference\enforcement.md
- F:\ymlab\fankeel\lib\stages.js
- F:\ymlab\fankeel\lib\stage-registry.js
- F:\ymlab\fankeel\lib\plantasks.js
- F:\ymlab\fankeel\lib\suite.js
- F:\ymlab\fankeel\hooks\gate.js
- F:\ymlab\fankeel\hooks\guard.js
- F:\ymlab\fankeel\hooks\away-deny.js
- F:\ymlab\fankeel\scripts\task.js
- F:\ymlab\fankeel\scripts\ledger.js
- F:\ymlab\fankeel\.fankeel\build\task-20261129T020731\context.md（已加 7 條事實）
- F:\ymlab\fankeel\.fankeel\build\task-20261129T020731\workflow-ask-4.js
