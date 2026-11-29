---
judged: 2026-11-29T14:46:44.924Z
model: fable 5.2
agent: fankeel-judge
task: "盤點分段注入、完整工作流、任務卡、stage、redesign 設計的完成度，挑出可交棒的"
session: 75b346b5-ee60-4607-b2d0-6813056b6048
stage: design
human: no
---

# 任務卡怎麼改，才能讓使用者看懂一個任務發生了什麼

## Question

任務卡怎麼改，才能讓使用者看懂一個任務發生了什麼

related: docs/90-agent/judgements/2026-11-11-task-closing-card.md, docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md

## Question

任務卡（`lib/taskcard.js` 產生的 `docs/90-agent/records/task-<started>/card.md`，station 與 gate 頁也讀它）要怎麼改，才能讓使用者讀了就知道這個任務發生了什麼、做到哪、還欠什麼？

使用者原話（2026-11-29）：「全部問判官 要怎麼設計可以改進 更好 然後幫到使用者了解」。同一輪使用者也說：「我覺得我近期一個月 感覺跟你講你好像都沒有特別把我要的功能完成或者是做了一半結果只做了一些模糊的定義而已」——卡片是使用者事後看任務有沒有真的做完的主要地方，這是背景裡最重要的一句。

要回答：
1. 卡片要先回答使用者哪些問題（依重要性排）。
2. 哪些欄位要加、要改、要拿掉。
3. 什麼時候寫卡（land 前、land 後、down 時、每站結束）。
4. 下面三個已知缺口各怎麼做。

## Known gaps

1. 卡在 land.md 寫完前產生，land 列還寫「land.md（還沒寫）」。例：docs/90-agent/records/task-20261129T081904/card.md、docs/90-agent/records/task-20261129T020731/card.md。task-20261129T022603 則是 land 後再 commit 一次（4a5943c61 → 0cd6c629a 只改 3 行）。
2. 2026-11-25 判決 docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md 選了「設計重來次數」上卡，`lib/taskcard.js` 沒有對應欄位。design-32（場景卡試跑）要用這個數字量成效。
3. 沒走到 land 就 down 的任務沒有卡：11-10 以後 84 個任務只有 15 個有 land.md；11-23 以後至少 15 個停在 verify。使用者看不到這些任務停在哪、為什麼停。

另一個相關缺口（survey 發現）：很多 TODO 標 done 只留一個 sha，沒有實跑或使用者看過的紀錄。卡片要不要呈現「哪些承諾有驗收證據、哪些只有 commit」，請一併判斷。

## Options（不限於這些）

- A 只補三個缺口，欄位不動。
- B 補三個缺口，並在卡片最上面加一段「做到了沒」：使用者原本要的每一項 → 做完（附證據）／做一半／沒做。
- C 卡片改成每站結束都更新的活文件，down 時也寫，land 後定稿。

## Paths to read

- lib/taskcard.js
- tests/task-card-schema.test.js
- docs/90-agent/reference/task-card.md
- docs/90-agent/judgements/2026-11-11-task-closing-card.md
- docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md
- docs/90-agent/records/task-20261129T081904/card.md
- docs/90-agent/records/task-20261129T022603/card.md
- docs/90-agent/records/task-20261129T020731/card.md
- scripts/land.js（寫卡的呼叫端，約 :296）
- scripts/task.js（down 與寫卡，約 :2207-2211）
- scripts/record.js
- lib/station-v3-card.js、lib/gatepage.js（卡片怎麼顯示）
- docs/02-architecture/users.md（使用者是誰）

## What counts as an answer

一個 pick（A、B、C 或另一個具名做法），附：卡片要回答的問題清單（最多 6 條，依序）；欄位加／改／拿掉的表，每列指到 lib/taskcard.js 的位置；寫卡時機；三個缺口各一行做法；每項的驗收（一條現在會紅、改完會綠的測試或檢查）。把名詞換成動詞想一次（卡片在幫使用者「確認」「追問」「接手」什麼），再借一兩個別的領域的做法（例如醫院交班單、飛航事故後的報告、PR 描述），只借做法，不角色扮演，最後收斂成一個 pick。

## Shape

七個欄位，`ask human:` 放最後（沒有就寫 `nothing`），然後 `## 白話`（600 字內），然後 `## Summary`。

## Answer

pick: B 加一塊——卡片最上面逐項寫「做到了沒」（每項分 有實跑／只有 commit／沒做／劃掉），補三個缺口，寫卡時機改成 land 一次、每次 down 再寫一次、land.js clean 照舊；不做每站更新的活文件
why: 三張實卡都答得出「花多久、問過什麼、改哪些檔」，答不出「哪幾項做完、憑什麼、還欠什麼」；卡上沒有任何一節在對帳。
  逐項對帳的料 11-28 已建好（design.md 的 R 編號 → plan 的 Covers → 驗證表的 R 欄），但沒有東西讀它，112 份計畫 0 份用到；卡片當第一個讀者，沒列承諾就照實寫。
  三個缺口同一個根：寫卡綁在 land 那一刻。down 只在停於 land 站時寫卡（scripts/task.js:1863），已 land 的 down 不重寫；還留有 build 資料夾的 119 個任務裡，records 有 51 張卡卻只收到 12 份 land 報告。
  不選 C 全套：任務跑到一半的狀態 station 即時在畫，而且不讀 card.md；每個任務結束都會經過的是 down，寫在那裡就夠。
  不選 A：TODO「任務卡｜格式、架構圖、分層」標了 done、留一個 sha，它列的驗證證據與設計重來次數卻沒上卡；只補洞不改第一屏，卡片照樣分不出「有跑過」和「只有 commit」。
would flip if: 使用者要在任務還在跑的每個關卡就看到逐項表 → 改成 C（同一段程式在換站時也寫）。
  拿一個真有 design 站的任務試數，對話紀錄數不出「留在 Design」的次數 → 缺口 2 改數「退回 design 幾次」（registry 的 moves），11-25 判決的驗收句跟著改。
unread: nothing
delegated: lib/taskcard.js（sonnet）；tests/task-card-schema.test.js、docs/90-agent/reference/task-card.md（sonnet）；docs/90-agent/judgements/2026-11-11-task-closing-card.md、2026-11-25-design-skill-next-and-task-cards.md、judgements 目錄的 card 搜尋（sonnet）；docs/90-agent/records/task-20261129T081904、022603、020731 的 card.md 與 4a5943c61..0cd6c629a 的 diff（sonnet）；scripts/land.js、scripts/record.js、skills/fankeel-land/SKILL.md 局部（sonnet）；scripts/task.js、lib/handoff.js 局部（sonnet）；lib/station-v3-card.js、lib/gatepage.js（sonnet）；docs/02-architecture/users.md（sonnet）；.fankeel/build 的 task 目錄清單、兩份 verify 報告、.fankeel/build/task-20261129T142248/survey.md（sonnet）；lib/registry.js、scripts/tune.js、lib/tunenote.js、skills/fankeel-design/direction.md、docs/90-agent/todo/design-32.md（sonnet）；skills/fankeel-design/SKILL.md、agents/fankeel-verifier.md、scripts/todo.js、docs/90-agent/todo/advisor-1.md、agent-1.md、.fankeel/build/task-20260928T084534/verify-task1.md（sonnet）
checklist: 1 lib/taskcard.js 欄位與「還沒寫」的出處 — answered
  2 tests/task-card-schema.test.js 釘了什麼 — answered
  3 reference/task-card.md 的承諾 — answered
  4 11-11 判決 — answered
  5 11-25 判決的重來次數定義 — answered（該頁把資料來源留給 survey，沒定）
  6 三張實卡看得出什麼 — answered
  7 scripts/land.js 為何先寫卡 — answered（寫卡的不是 land.js:296，是 record.js:773，由 task.js:2344、land.js:415、task.js:1887 呼叫）
  8 scripts/record.js 收了什麼 — answered
  9 scripts/task.js 的 down — answered（down 在 :1842-1889，不是 brief 寫的 :2207-2211）
  10 station 與 gate 頁怎麼讀卡 — answered（只有 gate／session 頁讀 card.md）
  11 users.md 的使用者與故事 — answered（沒有「事後確認」這件事）
  12 多少任務沒走到 land — answered，但數字和 brief 不同；brief 的「11-23 以後至少 15 個停在 verify」沒重現
  13 設計重來次數的資料來源 — partly：找到來源（對話紀錄裡的每一題問答），沒在真任務上試數
  14 逐項對帳能不能從既有檔案算 — answered：規則上可以（11-28 起），真實任務還沒有一個用到
  15 借外領域做法 — not verified：憑一般知識寫，沒派 researcher，沒開來源
  cold read: 沒派（ask human 是 nothing，沒有題目可讀）
ask human: nothing

## 白話

卡片最上面改成逐項回答「你要的每一樣做到了沒」，而且任務不管停在哪一站，收工時都會留一張卡。
現在的卡像只有時間和收據的報帳單。它寫了花多久、改了哪些檔，卻沒寫你點的菜上了幾樣。
新卡第一屏照順序寫四件事：任務是做完還是停住、你原本要什麼、每一項的狀態、還欠什麼。每一項的狀態分成「實際跑過」「只改了程式、沒跑過」「沒做」「說好不做」。
三個洞一起補。收尾報告晚寫，卡片會在收工時補上。設計重來幾次會寫在卡上。半路停下的任務也有卡，寫明停在哪一站和原因。
我不選「每一站都更新卡片」，因為任務跑到一半的狀態，工作站首頁已經在顯示了。
要先知道一件事：逐項對帳要靠設計稿裡每個承諾的編號，這個編號 11 月 28 日才有。更早的任務，卡片會老實寫「這個任務沒有列出承諾」。

## Summary

路徑都在 F:/ymlab/fankeel/ 底下；行號是 commit ac02108cf 的。標「我讀過」的行是我自己開過的，其餘是 reader 回報、我沒逐行對。

### 一、卡片在幫使用者做哪三個動作

- 確認：我要的這一項真的做了嗎。需要逐項的狀態，加上能點進去的證據。
- 追問：哪一項我不信。沒有實跑證據的那幾項，就是該追問的清單。
- 接手：停在哪、為什麼、下一步誰動。需要狀態、停下原因、還欠什麼。

現在的卡三個動作都幫不上。三張實卡（docs/90-agent/records/task-20261129T081904、022603、020731 的 card.md）裡，「哪幾項做完、做一半、沒做」和「還欠什麼」都是 absent。最接近的訊號只有關卡回答和 commit 標題。我讀過 020731 的卡 :1-33：決定節 7 列有 6 列是「Go to …(Recommended)」，唯一說出事的是 :16「渲染瑕疵還在 → 暫停」。

### 二、卡片要先回答的六個問題（依序）

1. 這個任務現在算什麼：做完收尾了、停在某一站（為什麼停）、還是收尾沒記錄？
2. 我原本要的是什麼？
3. 我要的每一項做到了沒，憑什麼說做到了？
4. 還欠什麼，下一步是我要決定還是 agent 要補？
5. 中間繞了幾圈：退回幾次、設計重來幾次、我在關卡選過什麼？
6. 花了多少時間和 token，動了哪些 commit 和檔案？

第 1 到 4 題放第一屏，第 5、6 題摺起來。

### 三、借來的做法（只借做法；憑一般知識，這次沒有開任何來源查證）

- 醫院交班單：先講病人現在的狀況，再講背景，而且一定有一張「待辦與負責人」。借兩點：狀態放第一行；「還欠」每一項寫明誰要動。
- 飛航事故報告：事實和結論分開寫，查不出來的寫「無法判定」，不留白。借一點：沒有事實（哪個指令、什麼結果）就不能寫「做完」；讀不到就寫讀不到。卡片對 commit 已經這樣做（lib/taskcard.js:505，我讀過）。
- PR 描述：改了什麼、怎麼測的、這次不包含什麼。借一點：「說好不做」獨立成一類，帶原因。

### 四、欄位表（位置都是 F:/ymlab/fankeel/lib/taskcard.js 的行號，:431-510 我讀過）

| 動作 | 欄位 | 位置 | 做法 |
|---|---|---|---|
| 加 | 卡頭狀態列 | cardMd :488-490；cardInputs :461-463 | `狀態：已收尾｜停在 <站>｜收尾沒記錄`。資料是 d.land、d.stage。 |
| 加 | 停下原因（沒 land 才印） | cardMd :490 旁；cardInputs :450-464 加一個欄位 | 停在哪一站、最後一題與回答（decisionsOf :265-273 的最後一列）、`down --reason` 的字；沒給就印「沒寫原因」。 |
| 加 | `## 做到了沒`（第二節，default） | SECTIONS :474 之後插一列；cardMd :491 的 要求 與 決定 之間；新函式放 decisionsOf :265 旁 | 每個 R 編號一列：內容、狀態、證據連結。狀態四種：有實跑（驗證表 R 欄有它）、只有 commit、沒做、劃掉（照抄 design.md 的原因）。沒有 R 編號的任務印一行「這個任務沒有列出承諾」。 |
| 加 | `## 還欠`（第三節，default） | SECTIONS 同上；cardMd :491 | 沒有實跑證據的項目、還沒寫的報告、停下原因；每項寫誰要動。 |
| 加 | 設計重來次數 | cardMd :496（各站表下，收尾距離旁）；cardInputs :455 旁 | 路線有 design 才印。位置照 11-25 判決 :199（我讀過）。 |
| 改 | 決定節 | decisionsOf :265-273 | 補進 design 站的回答。records 的卡沒有任何一列以 `- design：` 開頭，022603 有 design 站也沒有（我搜過）。 |
| 改 | Commit 的 shown | SECTIONS :478 | default 改 folded。commit 只證明有動過，不證明做完。 |
| 改 | land 列的「還沒寫」 | :495；filedRows :278-285 | 字不動，靠 down 時重寫讓它消失。 |
| 拿掉 | 卡頭英文行 `land: not recorded` | :490 | 併進狀態列。舊卡不回寫，parseCardMd 本來就略過卡頭。 |
| 不動 | 拆出任務 | :487-488 | 它是「計畫拆成幾個任務」，不是後續待辦。lib/gatepage.js:184 和 schema 測試 :58 都靠這行字，這次不改名，但「還欠」不能拿它當資料。 |
| 不動 | 攔截、檔案、收尾距離 | :496-508 | 留在摺疊。 |

「使用者親眼看過」這個等級這次不加。沒有任何檔案記這件事（skills/fankeel-verify 與 scripts/todo.js 都沒有，reader 回報）。要加就得在收尾關卡多問一題，這該在 design 站帶著畫面問。

有一個命名風險：lib/taskcard.js:330（reader 回報）已經有一個每塊檔案的 `evidence`（verified／partial／none），意思是「改了同名測試檔而且套件過」。它和這裡的「每個承諾有沒有實跑」是兩回事，畫面上要用不同的字。

### 五、寫卡時機

- `task.js land`：照舊寫第一次（scripts/task.js:2344）。
- `task.js down`：每次都寫。現在只有「停在 land 站、又沒有 land 紀錄」才寫（scripts/task.js:1863-1887，我讀過）。
- `land.js clean`：照舊（scripts/land.js:415）。
- 不做每站更新。station v3 的卡用 taskcard.blocksFor 即時算，不讀 card.md（lib/station-v3-card.js:456，reader 回報）。users.md :76 也把「同一份資料在兩頁畫完整版」列在不顯示清單。

### 六、三個缺口各一行，加上相關缺口

1. 卡比 land.md 早寫：down 時無條件再跑一次 record.js 的 fileClosing（:767-785，我讀過），它整張重寫，並把當下存在的 land 報告一起收進 records。
2. 設計重來次數：從對話紀錄裡的每一題問答來數（hooks/leave.js:161-163 用的 gates.gatesFrom，我讀過呼叫處），算「design 站裡選擇留下的回答」加「從後面的站退回 design 的次數」。不能從答案檔數，因為 writeAnswer 直接覆寫（lib/handoff.js:961-964，我讀過），同一圈重問會蓋掉前一次。動工前先拿一個真有 design 站的任務試數一次。
3. 沒走到 land 的任務沒有卡：同第 1 點，down 在任何一站都寫卡，卡頭寫「停在 <站>」加原因；`task.js down` 加 `--reason`。

相關缺口（哪些承諾有驗收證據、哪些只有 commit）：要呈現，而且就是第二節的主體。TODO 的 done 只存 sha、處置和選填的一段文字（scripts/todo.js:11，reader 回報），所以證據不能從 TODO 拿，要從驗證表的 R 欄拿（agents/fankeel-verifier.md:28-32，我讀過）。

### 七、驗收（每條現在紅，改完綠）

1. 缺口 1：F:/ymlab/fankeel/tests/down-card.test.js:61「down with a land record writes no card」現在釘著舊行為。改成：已 land、land.md 後到、再 down，卡上 land 列是連結，records 裡有 land.md。新斷言現在紅。
2. 缺口 2：11-25 判決 :201 那條。假紀錄裡兩次「留在 Design」，卡上寫 2；沒有 design 站就沒有這行。現在紅。
3. 缺口 3：同檔 :68「down off land writes no card」反轉。在 verify 站 down，records 出現 card.md，卡頭是「狀態：停在 verify」並帶最後一題。現在紅。
4. 做到了沒：假任務的 design.md 有 R1、R2、劃掉的 R3；驗證表 R 欄只有 R1；commit 只掛 R2。cardMd 要印 R1 有實跑、R2 只有 commit、R3 劃掉加原因。沒有 R 的任務印「這個任務沒有列出承諾」。現在紅。
5. 三處同步：SECTIONS 加了兩列而 reference/task-card.md 的表沒加，F:/ymlab/fankeel/tests/task-card-schema.test.js:32 與 :53 就紅（我讀過）。三處一起改才綠。
6. 顯示：F:/ymlab/fankeel/tests/gatepage-records.test.js 加一條，parseCardMd 要讀出「做到了沒」和「還欠」。現在紅，因為 lib/gatepage.js:190-194 只回八個欄位，認不得的節直接丟（我讀過）。舊卡讀出空的、不壞。
7. 停下原因：`task.js down --reason "<字>"` 之後卡頭有這句；不給就印「沒寫原因」。現在紅。
8. 重寫不亂 commit：同一個已 land 的任務連寫兩次卡，第二次要回 unchanged。022603 那次重寫動了三個數字（總耗時、land 列耗時、沒推次數），所以現在大概是紅的；原因我沒查。
9. 文件：docs/02-architecture/users.md 的 Jobs 現在只有找、讀、答三件（:70-72，我讀過），加第四件「事後確認」和一條目標。reference/task-card.md:46 還寫證據節和重來次數「在等 land-23」，而 docs/90-agent/todo/land-23.md:5 已是 done（兩處我都讀過），這句要改掉。

這次會動到 gate／session 頁上卡片的樣子，design 站要先畫新舊並排再問。

### 八、reader 找到什麼，抽查結果

- 欄位：六節固定順序，每節都寫，空的寫「無」；「還沒寫」是 :495 逐列判斷檔案在不在。抽查 :431-510 相符。
- 契約與測試：schema 測試把 SECTIONS、reference 頁的表、cardMd 的標題綁在一起。抽查 :30-61 與 reference :15-46 相符。
- 判決：11-11 選「B 的範圍、C 的做法」，卡在 land 時定稿；11-25 選流程層，第一步就是重來次數上卡。抽查 11-25 :196-209 相符。
- 寫卡順序：`task.js land` 記完 land 立刻寫卡，那時 land 報告通常還沒寫。抽查 record.js :764-787 相符。brief 說的 land.js:296 是合併那段，不是寫卡。
- down：不在 land 站的 down 不寫卡、不留原因。抽查 task.js :1858-1889 相符。
- 顯示：parseCardMd 依標題字面讀。抽查 gatepage.js :170-195 相符。
- 使用者：只有一個人，三件工作都是「答關卡」。抽查 users.md :59-72 相符。
- 停下的任務：reader 說 task-20261119T094337 停在 verify，但它有 audit 報告，我重數把它算在 audit。reader 的分站估計也有出入。我重數的結果：11-10 以後 .fankeel/build 有 119 個 task 目錄，61 個有 land 報告，58 個沒有；58 個裡 46 個連一份站報告都沒有，其餘停在 survey 4、design 4、build 1、verify 2、audit 1；這 12 個只有 4 個有卡。
- 重來次數來源：reader 推論用 moves 數「進 design 幾次減一」。這和 11-25 判決的驗收句（數「留在 Design」的回答）不是同一個數，所以我在缺口 2 兩個都算，並要求先試數。抽查 registry.js :759-768 相符。
- 逐項證據：reader 說 R 編號存在。我補查：規則是 commit 4d86b0740 與 6ea484ba7 在 11-28 加的；docs/90-agent/plans 的 112 份計畫沒有一份有 Covers、R 列或 R 表；11-10 以後 49 份 design.md 沒有一份有 `- R<n>` 列；11-10 以後的 commit 也沒有以 `Covers:` 開頭的行。

### 九、和 brief 不一樣的地方

- brief 寫「84 個任務只有 15 個有 land.md」。我數到的是上面的 119／61；若數 records，是 77 個目錄、51 張卡、12 份 land 報告。基準不同，方向一致。已經收尾的任務有些 build 資料夾不在了（022603 就不在），所以 build 那邊的數字偏低。
- brief 寫「11-23 以後至少 15 個停在 verify」。照檔案數，我只找到 1 個（task-20261126T144538）。這句可能是照 registry 的 stage 數的，我沒查。
- brief 寫 station 也讀 card.md。讀 card.md 的只有 gate／session 頁。

### 十、沒查的

- lib/gates.js 的 gatesFrom 回什麼形狀；`task.js down` 當下找不找得到對話紀錄。兩者決定缺口 2 做不做得成。
- R 編號掛在 commit 上的欄位名（我只搜了 `Covers:` 與 `Fankeel-Covers:`）；新的 R 表還沒有任何真實樣本，結果欄的用字沒看過。
- 沒卡的舊任務能不能回補：.fankeel/sessions 有 671 筆，我沒逐一對上那 8 個任務。
- lib/landlog.js、skills/fankeel-land/SKILL.md :36 之後、hooks/gate.js 都沒開。
- 第三節三個外領域的做法沒有對過任何來源。

### 相關檔案

- F:/ymlab/fankeel/lib/taskcard.js
- F:/ymlab/fankeel/scripts/record.js
- F:/ymlab/fankeel/scripts/task.js
- F:/ymlab/fankeel/lib/gatepage.js
- F:/ymlab/fankeel/lib/handoff.js
- F:/ymlab/fankeel/hooks/leave.js
- F:/ymlab/fankeel/tests/task-card-schema.test.js
- F:/ymlab/fankeel/tests/down-card.test.js
- F:/ymlab/fankeel/tests/gatepage-records.test.js
- F:/ymlab/fankeel/docs/90-agent/reference/task-card.md
- F:/ymlab/fankeel/docs/90-agent/todo/land-23.md
- F:/ymlab/fankeel/docs/02-architecture/users.md
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md
- F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/context.md（這次加了 10 條查證過的事實）
