---
judged: 2026-11-25T08:26:51.704Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 2dc50c12-521f-49d2-b8ef-82b53a435bed
stage: ask
human: no
---

# 流程表的入口畫面怎麼接到 render.json 的頁面，以及 Pane 怎麼顯示 survey 讀了什麼、結論、下一站

## Question

# 流程表的入口畫面怎麼接到 render.json 的頁面，以及 Pane 怎麼顯示 survey 讀了什麼、結論、下一站

## Question

兩題，同一個根：fankeel 的「從使用者出發」鏈有一段只靠 AI 讀文字，沒有程式能驗證的連結；survey 的產出只寫在報告裡，使用者在 Pane 上看不到。

**題 A：流程表的入口要不要、怎麼接到一個具體的頁面／路由？**
design 的 `## Use` → 流程表 `F<n>`（欄位 `| # | role | most frequent task | steps | entry screen | screens on the flow | largest block | done when |`）→ `## Situation` 的 `Q<n>` → render reviewer 的 `walk F<n>` 與 `answer Q<n>`。其中：
- `Q<n>` 已接到畫面區塊：render reviewer 回 `answer Q<n>: <data-block>`。
- `done when` 已接到一個 `data-action`（例如 `mark-node`），reviewer 用 `render.js --act` 真的點它。
- **`entry screen` 是自由文字**（例：本 session 寫的「站台 gate 頁」），沒有對到 `.fankeel/render.json` 的 `pages[].name` 或 `url`，也沒有程式檢查。render reviewer 自己讀這句話決定從哪頁開始走。使用者的話：「這個 user story 要 connect 到某一個 route 或 page，才明確指向什麼事情，後面才可以做 review 或事實驗證」。

**題 B：Pane 要怎麼讓使用者看到 survey 讀了什麼、要做哪個任務、結論與下一站？**
使用者的話：「開一個任務之後……survey 階段要去掃說他現在要做什麼任務，像是我今天做 TODO 全表盤點，那他 survey 要往下進一個階段，可能直接進 build、design 或 plan。那我要知道他到底讀到什麼東西，或是說他今天到底要做什麼任務，我希望 FanKeel 的 panel 可以顯示出來。」
現況：
- Pane 的 tasks 分頁有「本輪 TODO」塊（`picksBlock`，`hooks/pane-status.ts:503`），列出 registry entry 的 `todo` id、標題、是否 done；plan 寫好後換成計畫步驟。`hooks/pane-status.ts:931` 只在 `tab !== 'overview'` 時畫。
- 總覽分頁有 task 名與 route 時間線（`lib/overview-fields.json`：gate, clash, away, task, limits, summary, spend, foot）。
- survey 的 `reads:`、結論句、`not found:`/`unknown:`/`skipped:`、`class:`、`route:` 只在 `.fankeel/build/task-<started>/survey-<n>.md` 與站台 gate 頁（`GatePage.tsx` 的 `gateTodosOf` 列 survey 的 TODO 列）。

## Options（不限於這些）

題 A：
- A1 `entry screen` 改成必填 render.json 的 page name（或 `name#hash`），`ledger.js lint`／`lib/situation.js` 檢查它存在；新頁面先在 render.json 登記一列 `planned`。
- A2 流程表加一欄 `page`（render.json name），`entry screen` 留作人話。
- A3 不在 design 綁，由 plan 的 task `**Flows:**` 綁頁面（plan lint 已讀流程表，`bde6590ff`）。
- A4 維持現狀（reviewer 讀文字就夠）。

題 B：
- B1 總覽分頁加一個 survey 塊：結論一句、這輪 TODO 數、`route:` 下一站，按下開 tasks 分頁或站台 gate 頁。
- B2 tasks 分頁的「本輪 TODO」塊上方加 survey 的 `reads:` 清單（可折疊）與結論。
- B3 Pane 不加，只在站台做（Pane 已有一鍵開 gate 頁）。

## Background

- 使用者要的是「事實驗證」：一條使用情境能被程式對到一個頁面，review 與 verify 才不是 AI 自圓其說。相關記憶：design 必須從使用者出發（2026-11-24），使用者覺得 code-first 的設計「拚拚湊湊」。
- 2026-11-25 的 TODO「工作流從使用者出發」（`docs/90-agent/todo/design-19.md`，done 287741b32）沒有加文字 user story，而是補完 `## Use`→流程表→Situation→walk 這條鏈，加 `volume:`／`budget:`；判決 `docs/90-agent/judgements/2026-11-24-workflow-users-first.md`。
- `docs/02-architecture/users.md` 已有一行 `roles ↔ render.json: match`，`## Roles` 寫每個角色的入口、步驟、步數。
- `lib/shots.js` 的 `renderFileRefusal` 檢查 render reviewer 的回報有沒有走完每條宣告的 flow（`0ddfe1aac`）；`lib/plantasks.js` 的 plan lint 要求流程表與預算（`bde6590ff`）。
- Pane 的 picks 塊是 2026-11-24 加的（`271c1e181`，`tests/pane-picks.test.js`）；同一輪 `7ecff2712` 讓站台 gate 頁列出 survey 的 TODO 列。
- 本 session 的實例：`.fankeel/build/task-20261125T045906/design-2.md`（流程表 F1–F4，入口寫「站台 gate 頁」「判決 HTML」）、`survey-2.md`（有 `reads:`、結論、`class:`、`route:`）。
- 使用者不寫程式細節，回覆用繁體中文。

## Paths to read

- `F:/ymlab/fankeel/skills/fankeel-design/SKILL.md`（step 3 的 `## Use` 與流程表）、`F:/ymlab/fankeel/skills/fankeel-design/direction.md`
- `F:/ymlab/fankeel/agents/fankeel-render-reviewer.md`（`## Walkthrough`）
- `F:/ymlab/fankeel/lib/situation.js`、`F:/ymlab/fankeel/lib/shots.js`（`renderFileRefusal`、`mobileDeclared`）、`F:/ymlab/fankeel/lib/plantasks.js`（flow table lint）
- `F:/ymlab/fankeel/.fankeel/render.json`（pages 的 name、url、src、ready、act）
- `F:/ymlab/fankeel/docs/02-architecture/users.md`（`## Roles`、`roles ↔ render.json`）
- `F:/ymlab/fankeel/hooks/pane-status.ts`（`picksBlock`、`statusRows`、`OVERVIEW`）、`F:/ymlab/fankeel/hooks/pane.ts`（`todosOf`、picks 怎麼接）、`F:/ymlab/fankeel/lib/overview-fields.json`
- `F:/ymlab/fankeel/skills/fankeel-survey/SKILL.md`（報告的 `reads:`、結論、`route:`、patrol）
- `F:/ymlab/fankeel/station-ui/src/components/GatePage.tsx`（`gateTodosOf`）
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-24-workflow-users-first.md`
- 實例：`F:/ymlab/fankeel/.fankeel/build/task-20261125T045906/design-2.md`、`survey-2.md`

## What counts as an answer

- 題 A：入口要綁到什麼（render.json 的哪個欄位、或別的東西），在哪一站綁、哪支程式檢查、檢查失敗時擋什麼；一個還不存在的新頁面怎麼辦。
- 題 B：Pane 上放什麼、放在哪個分頁、資料從哪裡來（survey 報告的哪幾行）、survey 還沒結束時顯示什麼。
- 兩題各給最小的第一刀：改哪個檔、大約幾行、哪個測試先失敗後通過。
- 題目是開放的：先把名詞換成動詞（例如「入口畫面」→「從哪裡開始走」、「顯示 survey」→「讓人在 survey 結束前看到它要往哪走」），再從別的領域借一到兩個做法當候選，寫明借的是哪個做法（例如需求追溯矩陣、BDD 的 Given 綁到具體 URL、手術查核表的停頓點），最後收斂成一個 `pick:`，兩題都含在裡面。

## Answer shape

七個欄位，`ask human:` 最後（沒有要問就寫 `nothing`），然後 `## 白話`（600 字內），然後 `## Summary`（長度不限）。`delegated:` 說哪個 reader 讀了什麼。

## Answer

pick: 題 A 採「A1 改良版」——流程表 `entry screen` 那格開頭必填一個 `.fankeel/render.json` 的 `pages[].name`（反引號包住，後面照樣寫人話；還沒有的頁寫 `new:<name>`），由 `lib/plantasks.js` 的 plan lint 檢查；題 B 採「B2 為主、加 B1 的一行」——tasks 分頁「本輪 TODO」上方加可折疊的 survey 塊（讀了什麼、結論、class、下一站），總覽在既有 task 塊裡加一行，不新增總覽欄位。
why: 入口現在沒有任何程式讀：`flowRows` 只取編號和任務兩格（`lib/plantasks.js:719`），render reviewer 自己讀文字決定從哪頁走（`agents/fankeel-render-reviewer.md:110-111`），walk 回報行只有 `F<n>`、沒有頁名（`lib/shots.js:223`）。
本 session 的實例已經對不上：F1–F3 的「站台 gate 頁」對得上 render.json 十二個以上的頁，F4 的「判決 HTML」一頁都對不上（`.fankeel/build/task-20261125T045906/design-2.md:11-14`）。
`planned` 列放不進 render.json：每頁必須有 `url`（`lib/shots.js:93`），所以新頁改在設計寫 `new:<name>`、由 plan 派一個 task 補登記。
Pane 完全不讀 survey 報告，task 目錄裡只讀待答 gate 檔（`hooks/pane.ts:1005-1010`）；總覽的 task 塊已有一行 picks 的先例（`hooks/pane-status.ts:541`），再加一行不必動 `lib/overview-fields.json` 和它的對照測試。
簡報有兩處與檔案不符：流程表的檢查不在 `lib/situation.js` 而在 `lib/plantasks.js`；`done when` 沒有被程式接到 `--act`，是 reviewer 看最後一張畫面判定（`agents/fankeel-render-reviewer.md:120-121`）。
would flip if: 多數流程的起點其實不是「一頁」而是「同一頁的某個狀態」（同一 url、不同資料），那綁的對象要從頁名改成「頁名加操作步驟檔」，第一刀就不夠。
若 survey 之後改成一開始就把要讀的清單寫到磁碟，Pane 在 survey 還沒結束時就不該只顯示「讀取中」，而是直接列那份清單，第一刀要連 survey skill 一起改。
unread: 簡報點名的路徑都有 reader 讀；其中 `skills/fankeel-design/direction.md` 只 grep、沒整份讀，`lib/plantasks.js` 只讀了 700 行之後，`hooks/pane.ts` 與 `GatePage.tsx` 只讀了點名的函式。借鏡的三個外部做法出自一般知識，沒派 researcher 查來源。
delegated: 十個 reader 全部 sonnet。design-skill：`skills/fankeel-design/SKILL.md`（80-224）、`direction.md`（grep）。render-reviewer：`agents/fankeel-render-reviewer.md`、`scripts/render.js`（grep）。situation-lint：`lib/situation.js`、`lib/plantasks.js`（700 起）、`scripts/ledger.js`（grep）、`tests/plantasks-flow-budget.test.js`。flow-checks：`lib/shots.js`、`lib/plantasks.js`、`tests/render-walk-claimed.test.js`、commit 0ddfe1aac 與 bde6590ff 的 stat。renderjson-instance：`.fankeel/render.json`、`design-2.md`、`lib/shots.js` 的 parseTargets。docs-history：`docs/02-architecture/users.md`、`docs/90-agent/judgements/2026-11-24-workflow-users-first.md`、`docs/90-agent/todo/design-19.md`、`tests/users-doc.test.js`。pane-status：`hooks/pane-status.ts`、`lib/overview-fields.json`、`tests/pane-picks.test.js`、`tests/overview-parity.test.js`。pane-data：`hooks/pane.ts`、`hooks/pane-gate.ts`、commit 271c1e181 的 stat。survey-skill：`skills/fankeel-survey/SKILL.md`、`survey-2.md`、`lib/render.js:758`、`lib/handoff.js:831`。gate-page：`station-ui/src/components/GatePage.tsx`、`lib/gatereport.js`、`station-ui/src/lib/route.ts:115`、commit 7ecff2712 的 stat。
checklist: 1 design skill 的 entry screen 是不是自由文字——answered（是）。2 reviewer 怎麼選起點——answered（自己讀文字）。3 situation.js 讀流程表哪幾格——answered（它不讀；讀的是 plantasks.js，只取兩格）。4 shots.js 的 walk 行要什麼——answered（只要 `walk F<n>: ok`）。5 plan lint 對 Flows 的要求——answered（每條流程要有 task 認領，task 沒有頁面欄位）。6 render.json 的頁與實例對應——answered。7 `roles ↔ render.json: match` 是程式算的嗎——answered（手寫，只有一支測試比角色名）。8 上一份判決有沒有談過綁頁——answered（沒有談）。9 Pane 的塊與總覽怎麼組——answered。10 Pane 在 survey 期間讀什麼——answered（不讀報告）。11 survey 報告的行——answered。12 有沒有共用的報告解析——answered（lib 有，但 Pane 不能載入 lib）。cold read: 不適用（ask human: nothing，沒有題目可冷讀）。
ask human: nothing

## 白話

兩題都做：設計表裡每條使用情境「從哪裡開始」那格，開頭要填一個已登記的頁面名字，填不出來計畫階段就不放行；Pane 的任務分頁加一塊，列出 survey 讀了哪些檔、結論一句、下一站，總覽多一行。
這像寄包裹：現在地址欄寫的是「公司那邊」，送貨的人自己猜哪一棟。這次的設計就是這樣，「站台 gate 頁」一句話對得上十幾個登記過的頁面，「判決 HTML」一頁都對不上。改填門牌（頁面名），程式才查得到，之後的檢查才知道是不是真的從那一頁走。
還沒蓋好的新頁先寫「new:名字」，計畫必須排一件工作去登記它，否則同樣不放行。
Pane 那邊像機場看板：survey 還在讀的時候顯示「讀取中」和這輪 TODO；報告一寫好，也就是等你回答的那一刻，就列出它讀了什麼、結論、接下來去 design、plan 還是 build。
第一刀都小：入口檢查約四十行，Pane 約一百五十行，各有一個先失敗後通過的測試。目前沒有任何程式讀「入口」這一格，走完流程的回報也不記從哪頁開始。

## Summary

### 先把名詞換成動詞

- 「入口畫面」換成「這條情境從哪一頁開始走，程式打不打得開那一頁」。
- 「顯示 survey」換成「在我回答 survey 的 gate 之前，看得到它讀了什麼、判斷是什麼、接下來往哪一站」。

### 借來的三個做法（出自一般知識，沒有開網頁查證）

1. 需求追溯矩陣：每列需求有一欄寫對應產物的編號，另有一支檢查列出「沒有對應的需求」和「指向不存在編號的連結」。借來做題 A 的主體：流程列指到頁面名，lint 列出指不到的。
2. BDD 的 Given 綁到具體網址，加上「pending step」：情境的第一句由程式綁到一個打得開的位址；還沒實作的步驟標成 pending，情境在它被實作前不能算通過。借來處理「還不存在的新頁」。
3. 手術查核表的停頓點：下刀前全隊先說出對象、術式、部位，結束時再唸回清點結果。借來做題 B：gate 前把「讀了什麼、結論、下一站」唸回給人看（第一刀），開始讀之前先說要做什麼（第二刀）。

### 題 A：reader 找到什麼

- 設計 skill 的流程表表頭在 `skills/fankeel-design/SKILL.md:96`，`entry screen` 沒有任何格式規定；`done when` 只寫「目標一次點擊，控制項標 `data-action`」（:98-100）。設計報告本身沒有 lint，只有 mockup 頁有。
- render reviewer：`agents/fankeel-render-reviewer.md:110-114` 寫「從該列的 entry screen、以該列的角色開始」，要點擊的步驟用 `--act` 跑「簡報指名的步驟檔」。`done when` 是看最後一張畫面判定（:120-121）。`scripts/render.js` 沒有用頁名選頁的旗標，`--act` 只收單一網址。
- 流程表唯一的解析器是 `lib/plantasks.js:701` 的 `flowRows`，用表頭前三欄認表，只留編號與任務（:719）。`lib/situation.js` 不讀流程表，也不讀 render.json；它的拒絕是擋 mockup 派發（`hooks/guard.js:485-491`）。
- plan lint 由 `scripts/ledger.js:1049` 呼叫 `plantasks.lint(planText, designText, root)`，有發現就以 1 結束（:1060）。現有規則：流程沒 task 認領、有 Situation 沒流程表、budget 沒認領。task 沒有任何頁面或路由欄位。
- `lib/shots.js:235` 的 `renderFileRefusal(file, claimed)` 只檢查每條被認領的流程有 `walk F<n>: ok`，不讀 render.json。`scripts/task.js:1147` 呼叫時沒傳 claimed，那條路不檢查流程（`design-19.md:47` 已列為未做）。
- `.fankeel/render.json` 有 51 頁、一個角色 guest。載入器 `parseTargets` 要求每頁有 `name` 與 `url`（`lib/shots.js:92-93`），頁上的未知欄位會被忽略，沒有「已宣告未建」的概念。
- 實例 `design-2.md:11-14`：F1–F3 入口都寫「站台 gate 頁」，reader 推定對得上 `f-board`、`f-board-412`、`f-board-drill`、`f-board-lanes`，以及 `f-gate*`、`work-gate`；F4「判決 HTML」沒有任何登記頁。角色欄寫的是「你」，render.json 與 users.md 的角色名是 `guest`，同一種毛病。
- `docs/02-architecture/users.md:52` 的 `roles ↔ render.json: match` 是手寫句；`tests/users-doc.test.js:19-21` 只比對角色名並確認那句字面存在。reader 另指出 users.md:58 寫 gate 頁是 `#/s/<id>/gate`，render.json 的 `work-gate` 是 `#/work/<id>/gate`、`f-gate` 是 `/f/<id>/gate`，三個位址都叫 gate 頁（這一點我沒抽查）。
- 上一份判決（2026-11-24）沒有談入口或綁頁；它綁的是「流程→task→walk」，明確不加文字 user story。

### 題 A：怎麼收斂

- A4（維持現狀）被實例否定：一句話對到十幾頁或零頁。
- A3（由 plan 綁）：綁定發生在使用者核准設計之後、由 planner 決定，design gate 上看不到「情境→頁面」。不採，但 plan 要負責補登記新頁。
- A2（加一欄）：表已八欄，再加一欄更難讀，而且人話和頁名分兩格容易各寫各的。
- A1 原案的 `planned` 列做不到：render.json 每頁必須有 url。

採用的做法：
- 綁到什麼：`.fankeel/render.json` 的 `pages[].name`。不用 url，因為 url 帶埠號和測試用 session 編號；name 已由載入器保證唯一。
- 在哪一站綁：設計第 3 步的流程表，`entry screen` 格寫成「`f-board` 站台 gate 頁」，使用者在 design gate 就看得到。
- 哪支程式檢查：`plantasks.lint`（經 `ledger.js lint`）。專案沒有 render.json 時不檢查，舊測試的假資料不受影響。
- 失敗擋什麼：`ledger.js lint` 以非零結束。reader 說 plan 靠這個擋，但我沒有查是哪一段規定 lint 不乾淨就不能出 plan gate。
- 新頁怎麼辦：格子寫 `new:<name>`；plan lint 要求至少一個 task 的 Modify 含 `.fankeel/render.json`。先例是「設計要手機頁而 render.json 沒有時，由 plan 補一頁」（`skills/fankeel-design/SKILL.md:180-181`，reader 引述，我沒抽查）。不是伺服器路由的入口（像判決 HTML）也能登記：reader 回報 `now-error` 那頁的 url 就是檔案路徑。

題 A 的第一刀：
- 改 `lib/plantasks.js` 約 35–45 行：`flowRows` 多回傳入口格、取格內第一個反引號名字、`lint` 對每條流程比對 render.json 的頁名。
- 測試加在 `tests/plantasks-flow-budget.test.js`（仿 :57 那條），約 45 行。先失敗後通過的那條：「入口沒有寫出 render.json 頁名的流程，lint 出一行並點名該流程」。
- 另改三處文字各兩三行：設計 skill :96-101、reviewer :110、plan skill。
- 規模參考：bde6590ff 兩條規則是 `plantasks.js` +86。

題 A 的後續兩刀（不在第一刀）：
- walk 行帶頁名（例如 `walk F1 @f-board: ok`），`renderFileRefusal` 比對，擋 `ledger.js complete --render` 的記錄。這一刀做完，「真的從那一頁走」才有程式證據。
- 把同一個檢查提前到設計的 mockup 派發守門，並把角色欄一併比對 render.json 的角色名。

### 題 B：reader 找到什麼

- Pane 每 250 毫秒看一次，task 目錄裡只讀「目前這一站的待答 gate 檔」（`hooks/pane.ts:1005-1010`，目錄算法在 `hooks/pane-gate.ts:9-14`）。完全不讀任何階段報告。
- 這輪 TODO 來自登記檔的 `todo` 欄；reader 推定任務開始時就寫入，所以 survey 進行中就有（推定，沒追到底）。
- tasks 分頁的 `picksBlock` 在 `hooks/pane-status.ts:503-537`，:931 只在非總覽時畫；總覽改用 `picksLine`（:541-549），是 task 塊裡的一行，點了跳到 tasks 分頁。
- 總覽欄位清單被 `tests/overview-parity.test.js:53、:57、:68` 釘死。reader 推定新增一個總覽欄位要動八處左右（陣列、JSON、顯示清單、排序、跳轉表、測試字面值、pane-svg 的卡片碼、語言字串）。
- Pane 的引擎不能載入 lib/（`hooks/pane-gate.ts:1-3`、`hooks/pane.ts:821`）；既有做法是在 Pane 這邊重寫規則，再用測試釘住每一份。
- survey 報告：skill 的輸出樣板沒有 `reads:` 也沒有結論句的欄位；`reads:` 來自 controller 簡報（`lib/render.js:758`，最多 8 行）。`lib/gatereport.js:74-76` 把「第一句散文」當結論，`class`、`route` 取最後一次出現的那行（:41、:66-73）；`reads:` 由 `lib/handoff.js:831` 的 `readsOf` 另外解析。
- 實例 `survey-2.md`：`class:` 在 :62、`route: unchanged` 在 :63、`reads:` 在 :67 起共 7 行。
- 站台 gate 頁今天只顯示 survey 的 TODO 列和 gate 的 route，不顯示結論、class、reads。Pane 跳站台要有站台網址，沒有就什麼都不發生（`hooks/pane.ts:796-799`，reader 引述）。
- skill 沒有「開始讀之前先說要做什麼」這一步，最接近的是在對話裡宣告範圍與派發（`skills/fankeel-survey/SKILL.md:115`）。

### 題 B：怎麼收斂

- B3（Pane 不加）不採：使用者明說要 Pane 顯示，而且站台 gate 頁現在也沒有這些欄位。
- B1 若做成新的總覽欄位，要動的地方多；但「在既有 task 塊加一行」有 `picksLine` 先例，幾乎免費。
- B2 是內容真正放得下的地方。

採用的做法：
- 放什麼、放哪：tasks 分頁「本輪 TODO」上方一個可折疊的 survey 塊，內容是結論一句、`class`、下一站、「讀了 N 個檔」與最多 8 行「路徑 — 原因」；有 `not found:`、`unknown:`、`skipped:` 時各列一行數量。總覽的 task 塊加一行「survey：<class> → 下一站 <站名>」，點了跳 tasks 分頁。
- 資料來源：task 目錄下最新一份 `survey.md` 或 `survey-<n>.md`。取第一句散文、最後一行 `class:`、最後一行 `route:`、最後一個 `reads:` 區塊。`route: unchanged` 時，下一站取登記檔 route 裡目前這站的下一個。
- survey 還沒結束時：站在 survey 且報告檔還不存在，顯示一行「survey 讀取中，報告寫好後列在這裡」，下面照常是本輪 TODO。報告一落地（gate 在等人回答時）就顯示全部。gate 答完後這塊留著，折成兩行。

題 B 的第一刀：
- `hooks/pane-gate.ts`（或新檔）約 35 行：找最新報告檔名、解析四個欄位。
- `hooks/pane.ts` 約 15 行：讀檔並比照既有的「修改時間加大小」快取。
- `hooks/pane-status.ts` 約 60–70 行：survey 塊、總覽那一行、折疊鍵、字串。
- 新測試 `tests/pane-survey.test.js` 約 110 行，仿 `tests/pane-picks.test.js:19` 的 `status()` 與 :49 那條。先失敗後通過的那條：「tasks 分頁在本輪 TODO 上方列出 survey 讀了什麼、結論與下一站」。再加一條把 Pane 這份解析釘到 `parseReport` 與 `readsOf` 對同一份假報告的結果。`tests/overview-parity.test.js` 應維持不動且通過。
- 規模參考：271c1e181 是 `pane-status.ts` 126 行、`pane-svg.ts` 5 行、測試 126 行。

題 B 的後續：survey skill 加「停頓點」——派 reader 之前先把這輪要做的任務和打算讀的清單寫到磁碟，Pane 在讀取中就能列出來。這要改 skill，不放第一刀。

### 抽查結果

十個 reader 各抽一處以上，全部與原文相符：`SKILL.md:96-101`、`fankeel-render-reviewer.md:108-124`、`plantasks.js:698-722`、`shots.js:222-251`、`shots.js:91-94`、`users-doc.test.js:13-22`、`pane-status.ts:926-952` 與 `:539-550`、`pane.ts:1004-1011` 與 `:818-823`、`survey-2.md:58-75`、`gatereport.js:38-81`、`pane-gate.ts:1-32`、`design-2.md:9-14`。沒有發現 reader 說錯的地方。

### 沒查的

- `hooks/pane-svg.ts` 畫卡片的那段沒人讀，新增的列在 SVG 版 Pane 上要不要另外處理不知道。
- plan 階段是哪一條規定「lint 不乾淨不能出 gate」沒查。
- 沒有跑任何測試。
- 登記檔的 `todo` 在 survey 進行中是否一定已寫入，只是 reader 的推定。

### 過程中遇到的兩個工具問題（與判決內容無關，但下一個 judge 會再碰到）

- 第一次送 reader 清單被 `hooks/guard.js:183` 擋下。原因在 `lib/guard.js:677`：heredoc 接到 `node` 時，內文被當成 shell 指令檢查，而提示文字裡的 `F<n>`、`task-<started>` 含有 `>`，被 `lib/guard.js:330` 認成寫檔的重導向。把提示裡的角括號拿掉後同一支 `fanout.js write` 就通過。
- 第二次約一萬八千字元的指令以 bash 引號錯誤失敗；縮到約六千五百字元後成功。看起來像指令長度被截斷，但我沒有驗證真正原因。

六條後續階段會再用到的事實已寫進這個 task 的 context.md：
F:/ymlab/fankeel/.fankeel/build/task-20261125T080438/context.md
