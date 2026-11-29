---
label: verify
title: 禁用寫法表｜自己先開 task 層
description: 現在：交件聯鎖 11-16 落地後沒有任何專案宣告 task 層，fankeel 糾正 agent 寫法的出口只有文字，registry 的鎖規矩只寫在註解裡、曾被繞過九次。 缺什麼：一張逐行比對的禁用寫法表與跑它的腳本，fankeel 自己的 task 層，retro 能提表的一列。 不補會怎樣：同一個寫法錯誤只靠 reviewer 的模型判斷或下一句規則文字擋，交件聯鎖也一直沒有真任務使用。
state: blocked
link: lib/registry.js
group: 禁用寫法表 30 天檢討
timing: on: 12-25
stamp: 2026-11-26
accept: 7f87097c437d7b53ae11e203086e51f5acaa854fe37095d45464031c46ce8a2b
---

來源：2026-11-25 判決 slop-four-slogans（docs/90-agent/judgements/2026-11-25-slop-four-slogans.md）。使用者貼 Threads 貼文（@pbw2049）把 Lauren Tan〈All Code Is Slop〉濃縮成四句：刪註解與 markdown、七成 token 花在驗證、禁難用對的 API、難處用 TLA／Lean。判官 pick：只做第三句，先用在 fankeel 自己身上；第一、二、四句這次都不做成功能。

判決要點（做之前先讀判決全文 docs/90-agent/judgements/2026-11-25-slop-four-slogans.md ）：
- 為什麼是這句：交件聯鎖 11-16 落地（0.230.0，c513917a9，見 verify-10）九天，沒有任何專案宣告 task 層。fankeel 的 .fankeel/suite.json 只有 nightly 與 docs；Trovara 的只有 clean:false 與一條 daily vitest（11-17 adbdd4a7）。紀錄零次真實觸發，build 紀錄寫「none（沒有 task tier）」（records/task-20261118T155556/build.md:17，判官未親開）。
- fankeel 自己的 useEffect：lib/registry.js:409-414 的註解寫明鎖是勸告性的、沒有東西強制，scripts/task.js 曾有九處直接用 writeSession 繞過。
- retro 違反演講 09:10「every time we correct our agents, it turns into one of these deterministic checks」：agents/fankeel-retro.md:52-56 只出文字 diff，需要程式的只是一行 backlog:。第一份判決 2026-11-15-all-code-is-slop-pyramid.md:305（docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:305） 說的候選 C（backlog 行改成必答能不能做成檢查）沒開 TODO；本條是它的窄版。
- 規則現況：docs/90-agent/reference/enforcement.md 63 條注入規則，hook 強制 7、script 強制 4、跑了才查 12、只有文字 40。
- 借的做法（判決 §6，docs/90-agent/judgements/2026-11-25-slop-four-slogans.md ）：職業安全的控制層級（消除＞替代＞工程控制＞行政控制，一句規則是行政控制）；藥廠矯正預防措施（「再訓練」不算矯正，要排有效性檢查，即完成條件 6）；複式簿記（每條規則一句話加一個強制者，tests/enforcement.test.js 已是試算表）。

要做（判決 §7，docs/90-agent/judgements/2026-11-25-slop-four-slogans.md ）：
1. 一支零相依腳本與一張表，放外掛裡任何專案可用。每列四欄：寫法（逐行比對樣式）、只准在哪些路徑用、該改用什麼、出過什麼事（提交或紀錄）。每找到一處印一行並附「該改用什麼」，有任何一處非零結束。
2. fankeel 自己第一個用：.fankeel/suite.json 加 task 層一條 {dir: ".", run: <那支腳本>}。頭兩列：writeSession(（現在 lib/registry.js 3 處、lib/migrate-pack.js 1 處、scripts/task.js 0 處，起點綠，防再犯）；renameSync(（lib/registry.js 1 處是收攏後的 writeAtomic，另 9 檔 11 處，起點紅，用聯鎖「不准變多」；哪些正當由設計判，8f74caabf 曾收五處）。第三列以後由設計從歷史找，每列要有事故依據。
3. retro 的 diff 多一個合法目標：寫法類糾正可以提成表的一列，走既有「提 diff、使用者核可」；retro 仍不寫 hook 或腳本。
4. 設計要堵的洞：改表本身要算「改檢查設定」。lib/lenses.js:100-115 的分級與 scripts/suite.js:586-598 的拒絕現在都不認得這張表；不堵上，agent 刪一列就過。

不做（判決明寫，docs/90-agent/judgements/2026-11-25-slop-four-slogans.md ）：
- 不刪 markdown：追蹤中 3,404 份，規則類只 71 份（2%），其餘是紀錄、佇列、封存；句子在有了程式強制者之後才縮成指標，解釋搬進「該改用什麼」欄。
- 註解全禁仍不採用（2026-11-13-ai-engineer-summit-2026.md:206，與本庫「註解寫為什麼」相反）。
- 七成 token 不當目標：實測帶型別的 14 筆共 $822.38，檢查類 9.3%、產生類 41.2%、主對話 30.5%；只看寫程式對查程式那圈檢查 38.2%（10-19 週 45.9%）。確定性檢查不花 token，只當讀數。
- TLA+／Lean 不引進（Node 以外工具鏈、模型與程式脫節）；白話版窮舉測試排下一件，不併本條。
- 不做寫入當下就擋（records/2026-11.md:1854 已放棄）；不改 lib/suite.js、不加新層或新鍵，task 層一條仍是 {dir, run}（lib/suite.js:176、:194）；不替 Trovara 寫列（屬已排給使用者的驗收，records/2026-11.md:1857）；不取代 linter，看語法樹的規則（import 邊界、React hooks）仍交專案自己的 linter——這仍是「交給外部工具」的判定，依長期方向點明。

原完成條件，以下六條都要有證據，任一沒發生即未完成（1、2、4、5 已落地，3 與 6 由下面的 ## 驗收 接手）：
1. 暫存分支在 scripts 檔種一行 registry.writeSession(，suite.js --task 印 task-check: red 並以 1 結束，ledger.js complete 拒絕該範圍。
2. 起點就紅的 renameSync( 列：多一處擋、少一處放行。
3. 落地後 fankeel 接下來 10 個 build 任務的紀錄都有 task 檢查判定，再出現「none（沒有 task tier）」即失敗。
4. 缺「該改用什麼」或「出過什麼事」的列，腳本自己拒絕。
5. 整張表在 fankeel 上跑不超過 5 秒。
6. 30 天檢討：表不到三列且紀錄裡沒有一次紅或變多，就拆掉。

would flip：設計找不到三列各有事故依據的寫法，或 30 天後不到三列且零次紅 → 改做第四句白話版（guard 指令判定、換站路線、存活判定的窮舉測試；lib/guard.js 自 9 月 96 次提交約 70 次修補）。使用者要先在 Trovara 驗 → 改成跑完 Trovara task 層驗收，沒有新功能。

判官列的另開候選（不併本條）：guard／換站／存活窮舉測試；scripts/spend.js 加分型別檢視並釐清 brain 派出的 agent 記在誰名下；lib/ledger.js:137-153 先讀再覆寫無鎖；enforcement.md 的 last_verified 2026-11-13 比最後提交 11-24 舊。

判決裡的否定句逐行對應（docs/90-agent/judgements/2026-11-25-slop-four-slogans.md）： docs/90-agent/judgements/2026-11-25-slop-four-slogans.md:232 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:25 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:34 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:35 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:36 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:100 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:146 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:147 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:152 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:158 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:161 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:166 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:168 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:177 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:186 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:192 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:193 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:260 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:262 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:299 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:352 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:371 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:383 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:384 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:385 docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:28 docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:32 docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:36 docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:53 docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:80 docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:100 docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:222 docs/90-agent/judgements/2026-10-19-weekly-token-composition.md:37 docs/90-agent/judgements/2026-10-19-weekly-token-composition.md:40 docs/90-agent/judgements/2026-10-19-weekly-token-composition.md:60 docs/90-agent/judgements/2026-10-19-weekly-token-composition.md:64 docs/90-agent/judgements/2026-10-19-weekly-token-composition.md:190。
- :60 brief 的「必讀，不要重判）」：本條沿用 11-16 的 task 層、基準與跳過註解分級，原樣不動。
- :73 演講的「禁止高複雜度 API」只准在框架底層用——本條的「只准在哪些路徑用」欄就是這個；writeSession( 只准在 lib/registry.js。
- :74 演講的「Lint 規則禁止跨區非法調用 (6:12-6:55)」——import 邊界要看語法樹，仍交專案自己的 linter，見「不做」。
- :100 brief 規定口號 2 不可用引述代替——判官已實測，見「不做」第三條。
- :115、:156、:232、:234 花費量測：有分型別花費的 14 筆紀錄共 $822.38；分 agent 型別的花費（`hooks/leave.js:71-75`）；分型別的花費 11-19 才開始記，11-16 到 11-19 的 $763.57 不能分；reader 寫「15 筆任務」，判官重算是 14 筆，金額相同。
- :140 白話「這個寫法不准用、要改用哪個」——即表的「寫法」與「該改用什麼」兩欄。
- :199 演講原話是「把糾正做成確定性檢查，不要再加一行規則」——本條的出發點；「刪掉大部分 markdown 檔」在查得到的字幕裡沒有。
- :215 紀錄類 markdown 像批次紀錄，不放產線但不能燒——所以不刪紀錄。
- :280（docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md ）第一份判決的「能不能做成一條每任務檢查」必答題那張 TODO 沒開；本條只做寫法類的窄版，必答題本身不在本條。
- :298 c07bcf014 補上「gate 沒答不能往前」——是口號 4 窮舉測試的依據，不在本條。
- :354 fankeel 把聯鎖交給別的專案之前，自己沒在真任務上跑過——完成條件 3 就是在補這件事。
- :379 判官不能寫檔，§10 只是候選——那些候選見最後一段，不併本條。
- :382 scripts/spend.js 加分型別的檢視——另開候選，不在本條。

## 判決細節逐節補齊（docs/90-agent/judgements/2026-11-25-slop-four-slogans.md）

為什麼表的一列（:114）：retro 今天沒有「會執行、又跟一句話一樣便宜」的出口，表的一列是第一個。白話比喻（:141）：貼一張「請小心」的告示，不如裝一個手伸不進去的護罩。

沒查到的（:116、:119、:199、:234、:365）：
- 「刪 markdown」與「70%」在前判引到的字幕裡都沒有原話；字幕原檔在 11-15 暫存目錄 `.fankeel/build/task-20261115T200411/scratch/98-video/`，已刪、無法重查，四句原話只能引前判轉述。「TLA／Lean」同樣查不到原話。
- Threads 貼文要登入，未讀；它的第一句是貼文者自己的濃縮。
- 14 筆紀錄的日期判官沒有自己核對（reader 說是 11-20 到 11-25）。
- brief 誤以為 `records/2026-11.md:106`（$29.23）是最近一次，實為 11-02（那份檔由舊到新排）；brief 也誤以為 Trovara 有 task 層。

三件新事實（:155-157）：docs/90-agent/records/2026-11.md:1855 自己寫「沒驗過：條件 7（Trovara 真實專案驗收）」；Trovara 的 lint 設定自 11-16 起沒有提交；口號 4 前判從沒看過 fankeel 自己的程式，第一份判決 `2026-11-15-all-code-is-slop-pyramid.md:306`（docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md:306） 寫 statechart「是下一個值得另開判決的題目」。

四句對照補充（:163-167）：
- 1a：演講 08:20「ban 99% of comments」，理由是會過期、沒人讀、是逃生口、無法強制（rejudge.md:129）。現況 implementer 只准寫「為什麼」（`agents/fankeel-implementer.md:82-84`）；lib 與 scripts 共 28,375 行，註解 5,739 行，佔 20.2%；沒有檢查限制註解，只有跳過檢查的註解會分級。
- 1b：最接近的原話是 03:12「make that a deterministic check instead of adding another line to your rules」（rejudge.md:131）；前判沒判過刪 markdown。
- 2：前判只引到 02:03–02:59「Verification, both runtime and formal, are great tools to layer on」，第 15 列判「講者引述，不當依據」（pyramid.md:283）。
- 3：`useEffect` 在產品程式碼被禁、只准在 Dune 內部 API 用，靠 lint，05:52（轉述）。fankeel 沒有宣告禁用寫法的現成方式；hook 不看寫入內容；fankeel 沒有任何 linter。11-13 判給專案自己的 linter（docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:205、`:268`）。
- 4：guard、stages、live、registry、ledger 這幾塊共 822 個測試案例，沒有一個窮舉狀態、產生隨機輸入或模擬兩個 session 交錯；`package.json` 零相依。前判拒絕理由：專案特定（pyramid.md:277）、轉寫成本高於讀一遍（summit-2026.md:264）。

markdown 分類（:201-214），追蹤中 3,404 份：skills 29 份／6,088 行；agents 18／2,194；`docs/90-agent/reference` 24／8,050；judgements、records、reports、decisions 1,457／約 109,000；todo、plans 826／約 31,700；`docs/99-archive` 870／510,521；guide、architecture 15／3,469。規則類 71 份約 16,300 行。沒有 CLAUDE.md；每回合注入上限 2,400 字元，由程式從 `lib/stages.js` 組出，不讀 markdown。

規則執行（:220-226）：`enforcement.md:14` 自己寫跑了才查的腳本沒有東西讓它跑；交件聯鎖另有 7 列沒編號，其中 4 列純文字；pyramid.md:288 已說 42 條只有文字、約 23 條可機械判定，「那是一串小項目，不是一件設計」，判斷不變；`enforcement.md:18`：規則沒列、列的不見、強制者路徑不存在都會紅；另有 `docs-check.js`、`cite-check.js`、`skills-check.js`、`todo-check.js`、`version.js` 對文件與程式。

花費全表（:238-264，docs/90-agent/judgements/2026-11-25-slop-four-slogans.md:238 ）：產生 $338.83 41.2%（planner 122.77、implementer 121.02、mockup 91.95、fixer 2.88、writer 0.21）；主對話 $250.70 30.5%，分不出在寫還是在查；沒歸類 $104.65 12.7%（brain 64.95、unknown 34.03 等）；檢查 $76.73 9.3%（reviewer 58.83、render-reviewer 15.24、verifier 2.22、mutator 0.44）；讀與判 $51.46 6.3%（judge 34.86、reader 15.90、researcher 0.70）。按站：build 33.3%、plan 19.9%、design 18.0%、ask 11.2%、survey 7.3%、land 4.7%、verify 4.6%、audit 1.0%；verify 加 audit 5.6%。verifier 10 月那週 $51.40，這 14 筆只有 $2.22（可能 brain 代跑沒歸類，也可能真的驗得少）。資料偏向產生：主對話不分、brain 與 unknown 約 $99 沒歸類、suite.js 不花 token。不當目標的另兩個理由：分類太敏感（同一批錢 9% 也可以 38%）；70% 是貼文者的數字。真正該看結果：落地後幾天內的修補提交數、verify 退回次數，這次沒量。前兩份 token 判決都沒算過產生對檢查。

禁用寫法現況（:270-280）：在 lib、scripts、hooks、skills 搜 ban、forbid、deny、restricted、disallow，只找到 guard 的拒絕模式與 `lib/sensitive.js`（給機密用的純字表，在提交時查）；hook 只看路徑、工具、指令字串，不讀寫入內容；fankeel 沒有 eslint、biome，`package.json` scripts 只有 test、test:fast、clean；Trovara 的 eslint 沒有 `no-restricted-*`、自訂規則或 import 邊界，只有 `no-explicit-any`，根目錄沒有 CLAUDE.md 或 AGENTS.md。retro 沒有一步問「這條能不能由程式擋」，backlog 行要使用者開口才變 TODO；過去案例 retro 產出的全是文字修改；todo 目錄 retro 類最高號是 3，講別的事。

fankeel 自己的難處（:297-315）：guard 指令判定 `lib/guard.js:330-718` 對字串是純函式，96 次提交約 70 次修補，多是引號、heredoc、cd、mktemp 的漏洞與誤擋（只看標題）；換站路線與 gate `lib/stages.js:221`、`scripts/task.js:1191-1193`，7 站加 gate 約 100 格；存活判定 `presumedGone`（lib/live.js:178）時間可注入、三種結果，4e53289c4 修過 pid 重用；registry 鎖綁檔案系統與時鐘、勸告性、等不到鎖時靜靜放棄這次寫入，修過寫入遺失、群組號重用、第二次離開覆蓋第一次。出事最多的兩塊（字串解析、Windows 檔案系統）模型檢查幫不上。白話版用 `node --test` 零相依：換站約 100 格逐格斷言不變量；guard 用蛻變關係（前面加 `cd x &&`、包括號、換引號，判定必須相同）；成功條件先驗：還原過去 10 個 guard 修補，窮舉表要自己抓到至少 7 個，不到一半就放棄。排第二：演講順序是先規範層再驗證層。

借的做法補充（:319、:322）：每個糾正先試最高一層，試不成才寫句子，並寫下為什麼試不成；編譯器測試的蛻變測試借給 guard。

pick 補充（:334、:346、:354、:358-360）：影片沒說檢查在寫入當下跑（rejudge.md:127）；沒在擋東西的檢查比沒有更糟，因為讓人以為有人把關；聯鎖落地兩天後光靠審查就補了五個缺口；逐行比對的禁用表不需要 linter，Python 與 TypeScript 都能用；禁用表活過 30 天檢討後，才討論要不要自己做邊界檢查。

另開候選補充（:381）：窮舉測試那條的成功條件是上面的回溯驗證（還原 10 個 guard 修補抓到至少 7 個）。

第二輪冷讀補齊：
- 使用者原話（:30）：「深度分析這個……不一定要全部都參考 和我們」——不必照單全收，要跟 fankeel 對照。
- 演講其餘內容（:78-81），本條不做：執行時期驗證（Chrome DevTools、Feature Map，fankeel 已有 render.js 與 `.fankeel/verify/`）；屬性測試 Bombadil（前判第 10 列，專案可自己列進檢查層）；建立順序：改善 codebase → 嚴格 lint 與架構規範 → 大部分 token 投入驗證 → 基礎穩固後才建外迴圈。本條屬第二步。
- brief 的借用候選（:43）：名詞換動詞（刪 markdown→讓規則只有一個會執行的家；禁 API→在寫的當下拒絕；TLA／Lean→窮舉狀態而非抽樣）；brief 舉的航空檢查表對互鎖、晶片形式等價檢查判官沒採，採的是上面四個。
- 45.9% 出處（:250）：`docs/90-agent/judgements/2026-10-19-weekly-token-composition.md:107-120` 的列相加，同樣算法。
- 判官沒讀到的（:130、:371、:373）：`hooks/gate.js` 內部與 `taskCheckRefusal` 本體；Trovara `docs/agent/architecture/*.md` 有沒有寫法規則；`CONTRIBUTING.md:41` 只看到點名 new dependency 那一行。設計階段要補讀。

2026-11-26 TODO 全表盤點（task-20261126T144538）：四項都已落地，suite 已跑 ban-check.js，等 2026-12-25 的 30 天檢討，從 Ready 移到 Blocked。

## 要做的
- .fankeel/suite.json — 2026-12-25 的 30 天檢討：數 bans 的列數，查紀錄裡 task-check 紅過或「不准變多」擋過幾次；不到三列且零次紅，就拆掉 bans 與 task 層那一條，改做第四句白話版（另開條目）。
- scripts/ban-check.js — 檢討的結果是拆掉時一併刪除；留下時不動。
- agents/fankeel-retro.md — 檢討時確認寫法類糾正提成表一列的路還在（:52-56 的 diff 目標）。

## 驗收
- user: docs/90-agent/todo/verify-11.md 「禁用寫法表｜自己先開 task 層」

## 不算完成
- touch: lib/suite.js
- touch: lib/lenses.js

驗收改過：2026-11-29 改成三段驗收
