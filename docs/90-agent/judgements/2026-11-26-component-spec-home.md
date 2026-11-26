---
judged: 2026-11-26T17:54:24.532Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: fa24b020-292b-4f21-bb92-111eca26a5e4
stage: ask
human: no
---

# 只講單一元件的設計規格，參考檔放哪、寫程式時怎麼查到

## Question

# 只講單一元件的設計規格，參考檔放哪、寫程式時怎麼查到

## Question

設計提煉裡有一批只講單一元件（按鈕、彈窗、表格、輸入框……）的規格。使用者在 census 判決的第 2 題選了：「主要幫畫設計稿：只講單一零件的規則留在參考檔，等寫程式做到那個零件時再查」——設計站不注入它們，也不把元件做成設計站的第三層。剩下兩件要決定：

1. 參考檔是一份，還是依元件分檔？放在哪個目錄？
2. 寫程式的時候（build 站、fankeel-implementer、mockup agent），用什麼訊號查到它？目前寫程式的階段沒有自動帶規則的機制。

2026-11-27 使用者把這條交給判官決定（原話「讓 判官決定嗎」）。

## Options（可以提別的）

- A：一份 `skills/fankeel-design/reference/components.md`，依元件分節；implementer 的 brief 在 plan 任務碰到 UI 檔時附一行「做到 <元件> 時讀 components.md 的 <節>」，由 plan 站寫。
- B：依元件分檔（`reference/components/<元件>.md`），由 `lib/designtraits.js` 一類的路由訊號，從任務的檔案或文字認出元件，自動附進 implementer／mockup 的 brief。
- C：不另做機制，只放檔，由 render reviewer 或 build 的 reviewer 在審查時對照，發現沒照做就回報。

## Background

- TODO 內文：docs/90-agent/todo/design-28.md。完成條件：選定位置與查法，寫成一份可驗證的設計；實作另開條目。
- 上層條目 design-21；census 判決選了 A（產品層 10 模組不動，加場景層，純元件規格留參考）。使用者四題的答案不重判（census 判決 :411 起）。
- 判決裡的禁止與限制，TODO 內文列了行號（census 判決 :26、:30、:47、:66、:142 等），逐行讀過再判。
- 已經有的機制：`lib/designtraits.js` 的路由訊號；`scripts/design-traits.js`；設計站 rules/*.md 10 檔；catalog/*.json；另一個 session 正在做 design-31（scenes 欄、封閉詞表、design-traits --scene），不要跟它的設計打架。
- ui-guide.md 的 368 條目前沒有任何 agent 載入（design-21 內文）。
- 重點是「寫程式做到那個零件時真的會被讀到」，同時不能讓每個 implementer 的 brief 都被塞滿；一個不會被讀到的參考檔等於沒有。

## Paths to read

- docs/90-agent/todo/design-28.md、docs/90-agent/todo/design-21.md、docs/90-agent/todo/design-31.md
- docs/90-agent/judgements/2026-11-26-design-extract-census.md（第二題、第六節第 11 條 :396、:26-:66、:142、:411 起）
- lib/designtraits.js、scripts/design-traits.js
- skills/fankeel-design/（design-guide.md、rules/、catalog/ 的檔案結構）
- agents/fankeel-implementer.md、agents/fankeel-mockup.md、agents/fankeel-render-reviewer.md（brief 怎麼組）
- skills/fankeel-plan/SKILL.md（plan 任務的 Dispatch／檔案欄怎麼寫）
- ui-guide.md（用 Glob 找它的實際路徑）

## What counts as an answer

一個 `pick:`：位置（路徑）、一份或分檔、查法（哪個角色、在哪一步、用什麼訊號），以及一條能驗證「做到那個元件時真的被讀到」的測試或檢查。實作要另開條目，所以 `pick:` 要寫成能直接開成 TODO 的設計。

## Answer shape

照 fankeel-judge 的七個欄位，`ask human:` 放最後；接著 `## 白話`（600 字以內）、`## Summary`。

## Answer

pick: D（B 的分檔 + A 的「plan 站點名」，改由 brief 產生器帶入）— 每個元件一張卡 `skills/fankeel-design/reference/components/<元件詞>.md`（至多 12 條，另有 `README.md` 列封閉詞表）；planner 在「新做或改動該元件」的 plan 任務寫 `**Components:** modal, table`（至多 3 個，沒有就寫 `none`）；build 站 `ledger.js brief <n>` 產生任務 brief 時把點名的卡片全文接在任務內文後；設計站、mockup、design-traits 都不讀它；驗證是一條 brief 測試（點名 modal 的任務 brief 含 modal 卡每一條，沒點名的任務 brief 逐位元組不變）加一條 plan lint（畫面任務缺 `**Components:**` 行或詞不在詞表就報錯）。
why: implementer 只讀 brief 點名的檔，brief 由 `ledger.js brief` 從 plan 任務內文組成，目前沒有任何設計輸入（`scripts/ledger.js:820-840`、`:165`，已抽查）；不靠記性的入口只有「plan 欄位 + brief 產生器」。
卡片直接印進 brief 就一定被讀到；build 的逐任務 reviewer 本來就拿 brief 對 diff（`skills/fankeel-build/SKILL.md:357-366`，已抽查），C 的事後對照不必另做。
分檔才能只帶點名的幾張（每任務上限 3 張 × 12 條）；合成一份只能整份帶，回到判決反對的「等於全載」（census `:133`、`:159`，已抽查）。
不選 B：路由只看產品性質與 surface，沒有元件訊號（`lib/designtraits.js:39-72`，已抽查），檔名也看不出元件；「寫程式階段自動帶上」是第 2 題沒被選的選項（census `:160-162`）；design-31 正在改同兩個檔（7ece3a32d，只在 fk/49e73102）。
不照 A 的寫法：plan 的 `Read:` 只收路徑（`skills/fankeel-plan/SKILL.md:198-203`），參考檔在外掛裡，路徑寫進專案的 plan 會綁死機器與版本；也不放 `rules/`，`tests/design-rules.test.js:16` 釘死那裡只有 10 個模組。
would flip if: 44+7 條依元件分完後，湊滿 3 條的元件不到 3 個 → 改成一份 `components.md`、整份接進畫面任務的 brief（那時全文也在 36 行內）。
試跑 5 份 plan 有 2 份以上 `**Components:**` 填錯或該填卻填 `none` → 撤掉欄位，改由 build 的 reviewer 依 diff 動到的元件對照卡片。
unread: `skills/fankeel-design/rules/` 其餘 9 檔、`catalog/exclude.json`、`direction.md` 的內文（只看結構與行數）；design-31 在分支 fk/49e73102 上的程式碼（只看紀錄檔與 commit 統計）；ui-guide.md 的 368 條沒有逐條依元件分類；design-traits 另外 4 個測試檔；`scripts/ledger.js:590-790` 與 build SKILL.md `:172-176`（無 plan 路線，reader 引述、沒抽查）；`tests/skill-size.test.js:25` 的上限數字；census 判決我自己只開了 `:128-163`、`:170-180`、`:234-264`、`:298-302`、`:339-422`，其餘靠兩位 opus reader。
delegated: opus — census 判決 `:1-170` 一位、`:120-422` 一位。sonnet — `docs/90-agent/todo/design-28.md`、`design-21.md`；`design-31.md` 與 `docs/90-agent/records/task-20261126T170645/` 三檔、git 紀錄；`lib/designtraits.js`、`scripts/design-traits.js`、`tests/design-traits-phone.test.js`；`skills/fankeel-design/` 目錄、SKILL.md、design-guide.md、`rules/a11y.md`、`catalog/include.json` 一筆、`tests/design-rules.test.js`、`tests/inventory.test.js`；`agents/fankeel-implementer.md`、`skills/fankeel-build/SKILL.md`、`scripts/ledger.js` 片段、`hooks/brief.js`；`agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`；`skills/fankeel-plan/SKILL.md`、`agents/fankeel-planner.md`、`lib/plantasks.js` lint、`tests/plantasks-shared-files.test.js`；`docs/90-agent/reference/ui-guide.md`（標題與條數）、`.fankeel/tmp/designmotionhq/`（目錄與一列）；`hooks/hooks.json`、`.claude-plugin/plugin.json`、`hooks/guard.js`、`hooks/touch.js`、`hooks/dispatch-gate.js`、`lib/render.js` 片段、`lib/situation.js`、`scripts/conversation.js`、`lib/conversation.js`、`tests/brief.test.js`、`tests/agents.test.js`、`tests/guard-entry-lines.test.js`。
checklist: 1 design-28 完成條件與限制行 — answered（reader 行號差 2，內容相符）；2 design-21 — answered；3 design-31 佔用的檔與旗標 — answered（分支程式碼沒開）；4 census `:1-170` 的限制 — answered；5 census 第 2 題、`:396`、`:411` 起 — answered；6 designtraits 路由 — answered；7 設計 skill 結構 — answered；8 implementer brief 怎麼組 — answered；9 mockup 與 render reviewer — answered；10 plan 任務格式與 lint — answered；11 ui-guide 路徑與結構 — answered；12 hooks 與讀檔證據 — answered；13 元件規格數量與分布 — 部分（總數 44+7 有，逐元件條數沒有任何檔案算過）；14 plain-language 與 map — 沒派（指令長度上限，改用我自己指示裡的白話規則）；cold read: 不適用（ask human 為 nothing）
ask human: nothing

## 白話

建議：每個零件（按鈕、彈窗、表格……）各寫一張不超過 12 條的小卡，收在設計規則旁邊的參考資料夾；排工作時，在「會新做或改到那個零件」的那一項工作上寫明零件名稱，系統產生那一項工作的說明書時，就把那幾張小卡直接印在說明書裡。
這像食譜卡：不是把整本食譜塞給每個廚師，而是點菜單上寫了哪道菜，那道菜的卡就夾在單子上一起送進廚房，廚師不可能沒看到。
為什麼不讓系統自己猜：從檔名猜不出這次做的是彈窗還是表格，猜錯就會把無關的規則塞給每個人；排工作的人本來就知道。
為什麼不只放著等人查：寫程式的角色只會讀說明書上點名的東西，沒寫上去就等於沒有這份資料。
畫設計稿的階段完全不讀這些小卡，照你第 2 題的選擇。
檢查方式：一條自動測試確認「點名了彈窗的工作，說明書裡真的有彈窗卡的每一條；沒點名的工作，說明書一個字都沒多」。

## Summary

### 一、可以直接開成 TODO 的設計

**位置與形狀**

- `skills/fankeel-design/reference/components/README.md`：封閉詞表，一行一個元件詞，寫明涵蓋什麼與觸發字。開頭一句寫明「設計站不讀，build 的 brief 產生器讀」。
- `skills/fankeel-design/reference/components/<詞>.md`：一張一個元件，條列至多 12 條，每條結尾帶來源標籤，沿用 `tests/design-rules.test.js:12` 的 TAGS（`ux-snacks`、`ux-dose` 已在裡面）。
- 卡片的收錄規則沿用場景卡那一套（census `:353-354`）：超過 12 條的留在 ui-guide.md，在來源去向表標「參考：超出上限」；挑選順序是兩個以上來源都講的、可驗證的、現有模組沒有的；禁止句保留否定（census `:66`）。
- 9 條待決的相反規則在定案前不進卡（census `:365-372`，第 4 題）。其中「送出後按鈕要不要停用」就是按鈕規則。
- 首批卡片：把 44+7 條（census `:262`）依元件分一次，湊滿 3 條的元件才開卡。元件詞不得與 design-31 的 14 個場景詞重複，`overlay` 已經是場景詞。
- ui-guide.md 留在 `docs/90-agent/reference/` 當原始語料，不搬。

**查法**

1. plan 站：planner 在「新做或改動某元件」的任務寫 `**Components:** modal, table`，至多 3 個；沒有就寫 `**Components:** none`。解析比照 `**Flows:**`（`lib/plantasks.js:32`、`:121`）。
2. 欄位說明寫在 `agents/fankeel-planner.md`（現在 2199 位元組）和 lint 訊息裡，不寫進 `skills/fankeel-design/SKILL.md`，它的位元組上限快滿了（census `:341`）。
3. build 站：`writeBrief`（`scripts/ledger.js:820-840`）在 `task.body` 之後接一節 `## Component specs`。第一行固定寫「已核准的設計稿或任務內文不同時，以它們為準」，其後是每張點名卡的條列全文。
4. 沒點名或寫 `none` 的任務，brief 與現在逐位元組相同，比照 `taskChecksLine` 的做法（`scripts/ledger.js:173-177`）。群組共用前綴 `prefix()`（`scripts/ledger.js:565`）不動，快取才不會失效。
5. 卡片檔不存在或詞未知時，`ledger.js brief` 以非零結束，不靜默丟掉（census `:345`、`:348` 對場景詞的同一條要求）。
6. 不動的檔：`lib/designtraits.js`、`scripts/design-traits.js`、`agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`、`skills/fankeel-design/SKILL.md`、所有 hook。

**plan lint**（加在 `lib/plantasks.js:885-974` 的 `lint()`，每條都能寫成會失敗的測試）

- 詞不在詞表：報錯。
- 超過 3 個詞：報錯。
- 畫面任務沒有 `**Components:**` 行：報錯，`none` 可解。畫面任務指帶 `**Flows:**`，或 `Modify:` 裡有 `lib/uidetect.js:8` 認得的 UI 檔。
- 任務文字出現觸發字而沒點名：提醒，比照 design-31 的 SCENE_WORDS。

**驗證**

- 主要那一條，`tests/brief-components.test.js`：暫存 plan 裡 Task 1 寫 `**Components:** modal`、Task 2 不寫。Task 1 的 brief 含 `## Component specs` 與 modal 卡每一條；Task 2 的 brief 不含該標題，內容與沒有這功能時相同。變紅條件：`writeBrief` 不接卡片。
- lint 四條各一個測試，寫法比照 `tests/plantasks-shared-files.test.js:22-37`。
- 釘住卡片：README 詞表等於目錄檔名；每張至多 12 條；每條有 TAGS 內的標籤；design-31 落地後再加「元件詞與場景詞不相交」。
- 釘住「設計站不讀」：`skills/fankeel-design/SKILL.md`、`design-guide.md`、`direction.md`、`agents/fankeel-mockup.md` 和 `design-traits.js` 的輸出都不含 `reference/components`。

**順序**：design-31 的 commit 7ece3a32d 只在分支 fk/49e73102，它也改 `lib/plantasks.js`（+50 行）。這份設計的實作排在它落到 main 之後。

### 二、為什麼是這個組合

- 第 2 題的答案是「留在參考檔，等寫程式做到那個零件時再查」（census `:154`、`:418`），判決的理由是「短條文隨身、細則到場才查」（census `:301`）。設計站不注入、元件不成為第三層（census `:130`）。
- 參考在那份判決裡的定義是「有檔案但沒有 agent 載入」（census `:30`，reader 引述）。只放檔不做查法（C）就維持這個狀態。render reviewer 的 brief 沒有多一份對照檔的位置，它對的是設計稿，而元件細節本來就不在設計稿上（census `:156`）。
- implementer 的規則是「Files 區塊沒點名的檔回報 blocked，不去找」（`agents/fankeel-implementer.md:21-22`、`scripts/ledger.js:165`）。所以元件規格要嘛被 plan 任務點名，要嘛不存在。
- 知道「這項任務做的是彈窗」的是 planner，它讀設計檔的流程表和檔案表。build 站只拿到檔名和任務文字。
- 用詞而不用路徑：plan 存在使用者的專案裡，卡片在外掛裡。詞由 `ledger.js` 依自己的位置解析，跟 design-31 用場景詞再解析成卡片路徑是同一個形狀。
- 印進 brief 而不是只附一行路徑：只附路徑的話，「真的讀了」只能事後翻逐字稿證明。`scripts/conversation.js --sidechain --tools` 印得出子代理的工具呼叫（`lib/conversation.js:141`），但目前沒有任何「某 agent 開過某檔」形式的測試。印進 brief 就能用一條確定性的單元測試釘住。
- 代價有上限：只有點名的任務多出至多 36 行，其餘任務一個位元組不多。

### 三、reader 找到什麼，抽查結果

- **design-28／21**：完成條件是「選定位置與查法，寫成一份可驗證的設計，實作另開條目」。reader 寫 `:17`，實際在 `docs/90-agent/todo/design-28.md:15`；它引的行號一律多 2，內容相符。TODO 列的 21 個限制行在 `:17`。
- **design-31**：只在分支，`git branch --contains` 抽查相符。它加 `SCENES` 常數、`scenes/README.md`、`--scene` 旗標、`lib/plantasks.js` 的 `sceneFindings`，沒有碰元件、參考檔或 implementer。
- **census `:1-170`**（opus）：`:130`、`:133`、`:136`、`:154-162` 我逐行開過，逐字相符。
- **census `:120-422`**（opus）：`:262` 的 `| 只講單一元件 | 44 | 0 | 7 |`、`:301`、`:396`、`:417-421` 抽查相符。判決沒有為元件參考檔指定路徑，「implementer」一詞出現 0 次。
- **designtraits**：`traits(dir, opts)` 只依 users.md 的 `nature:`、`kind:` 和旗標選模組，沒有任何元件字串，抽查 `lib/designtraits.js:39-72` 相符。它的輸出由 session 手動貼進 mockup prompt，沒有程式呼叫者。
- **設計 skill**：沒有任何 skill 有 `reference/` 目錄。`tests/design-rules.test.js:16` 抽查相符。
- **implementer／build**：brief 的組成抽查相符；現在沒有任何設計規則、設計稿路徑或設計 skill 進 implementer。畫面任務另派 render reviewer（`skills/fankeel-build/SKILL.md:472-491`，抽查相符）。
- **mockup／render reviewer**：mockup 先讀 design-guide，再讀 prompt 點名的模組（`agents/fankeel-mockup.md:55-65`，抽查相符；另一位 reader 寫 `:54`，差一行）。兩個檔都沒提元件規格或參考檔。
- **plan 格式**：`Read:` 的定義與 `lint()` 的規則抽查相符。reader 說缺 Dispatch 或 Interfaces 目前不會被 lint 抓到，這點我沒抽查。
- **ui-guide**：在 `docs/90-agent/reference/ui-guide.md`，460 行，12 個主題節，標題行號抽查相符。分節依主題不依元件，按鈕與操作 47 條、表單 44 條是節的條數，不是單一元件的條數。
- **hooks**：子代理開場那段由 `lib/render.js:1008` 起組成，抽查相符。它不讀派工 prompt，現有的依 agent 類型加行只給 judge 和 writer。沒有「子代理讀了哪些檔」的紀錄，`hooks/touch.js` 只記寫入。

### 四、已知缺口與沒查到的

- 沒有 plan 的小任務不經過 `ledger.js brief`，這份設計帶不到卡。依據是 reader 引述的 build SKILL.md `:172-176`，我沒抽查。
- 我只查了 `writeBrief` 寫的 brief 檔。`agents/fankeel-implementer.md:18-20` 說另有「前綴 + 任務文字接在 prompt 最後」的路線，實作時要確認那條路也接到卡片。
- 逐元件的條數沒有任何檔案算過。44 與 7 是去處表的數字（census `:262`）；同一判決的另一張表寫 49 與 8（`:245`、`:247`），兩者沒對帳。reader 另回報這些分類是單一 reader 的判斷、沒有複核（census `:199`，我沒開）。
- designmotionhq 的 513 條只有文字、沒有機器清單；60 篇抽樣裡 23 篇屬單一元件（census `:248`）。之後補進來時，卡片很可能頂到 12 條上限。
- 現有 10 個模組裡本來就有單一元件規則（census `:249-250`，47 與 55 條），設計站照舊讀。卡片不得重抄、不得相反；這一點沒有測試能自動檢查。
- plan 與 build 兩份 SKILL.md 有沒有位元組上限我沒確認，所以設計把說明放在 planner 的 agent 檔。

### 五、過程中的障礙

- fan-out 的 heredoc 第一次寫入失敗，原因是 Windows 的指令長度上限（約 8 千字元），這是從錯誤位置推的，沒有另外量測。
- 改成先經 `node -e` 再接管線後，guard 把 heredoc 內文當成 shell 讀，被 reader 提示裡的「git stash」擋下；改掉那句後，管線形式仍在 shell 包裝層解析失敗。
- 最後回到文件寫的直接 heredoc，把 reader 從 14 條 checklist 併成 11 位、提示縮短才寫進去。第 14 條（plain-language 與 map）因此沒派。

相關檔案：
- `F:\ymlab\fankeel\.fankeel\build\ask\3-component-spec-home-brief.md`
- `F:\ymlab\fankeel\docs\90-agent\todo\design-28.md`
- `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-26-design-extract-census.md`
- `F:\ymlab\fankeel\scripts\ledger.js`
- `F:\ymlab\fankeel\lib\plantasks.js`
- `F:\ymlab\fankeel\lib\uidetect.js`
- `F:\ymlab\fankeel\agents\fankeel-planner.md`
- `F:\ymlab\fankeel\tests\design-rules.test.js`
- `F:\ymlab\fankeel\docs\90-agent\reference\ui-guide.md`
- `F:\ymlab\fankeel\.fankeel\build\task-20261126T172956\workflow-ask-3.js`（11 位 reader 的 fan-out 腳本）
