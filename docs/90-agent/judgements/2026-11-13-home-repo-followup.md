---
judged: 2026-11-13T15:02:16.594Z
model: fable 5.2
agent: fankeel-judge
task: "Home Repo 模式（Matt Pocock）比對 fankeel（/fankeel-ask）"
session: 7984aeb9-e0a7-4042-ba8c-898c979421a6
stage: survey
human: no
---

# record: docs/90-agent/judgements/2026-11-13-home-repo-pattern.md

## Question

record: docs/90-agent/judgements/2026-11-13-home-repo-pattern.md

# Ask 2 — Home Repo 模式對 fankeel：帶入使用者三個回答後重判

## Question

第一份判決（上面 record:，pick B「借缺的零件，不改啟動模型」，四則待辦草案：專案清單、跨專案查為什麼、機器層設定留歷史、跨專案習慣）問了使用者三題，三個回答都落在選項外。請讀第一份判決全文，再依下面三個回答重判：pick 還是不是 B？四則待辦草案哪些要改、刪、新增？

使用者的回答（原話）：

1. 從哪裡開對話：「我在 SBIR PROJECTWORKSPACE 都會開 在那邊 有時候要讀取好幾個專案 但是大部分時候都是進入到要做的那個專案資料夾 而且多個 REPO 不一定適合所有人 所以考慮看看」
2. 外部服務工具：「目前還沒有接入任何外部服務 可能是 STATION 自己的 TAILSCALE 這樣 我還有聽我朋友說 他用 TAILSCALE + VSCODE 開 PORT 讓他跨電腦讀取檔案 這個感覺之後可以弄到 TODO」
3. 共用檔案留歷史：「我其實不希望整個變成 REPO 因為有些還是私人東西還有資料」

使用者沒有補充。

## Options

- A. pick 仍是 B，待辦草案照第一份，只依三個回答調整措辭。
- B. pick 仍是 B，但加一個「多專案工作區是選用模式」的方向：預設行為不變（進專案資料夾開），`F:\ymlab\SBIR\ProjectWorkspace` 這類工作區作為 opt-in 的多專案起點被正式支援（例：工作區層的專案清單、從工作區起時 registry 與 project 解析正確），並新增 Tailscale 跨電腦存取的待辦；機器層設定留歷史改成不建 repo 的做法或刪掉。
- C. 判官另提（須說明為何較好）。

## Background

- 第一份判決全文：`F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-13-home-repo-pattern.md`；研究檔：`F:\ymlab\fankeel\.fankeel\build\task-20261113T143111\scratch\home-repo-research.md`；任務 context：`F:\ymlab\fankeel\.fankeel\build\task-20261113T143111\context.md`。
- 回答 1 的新事實：使用者實際會在 `F:\ymlab\SBIR\ProjectWorkspace` 開對話（第一份判決提到 SBIR ProjectWorkspace 有 197 份判決，且 SBIR、launch-video 沒有自己的登記簿，會落到 `F:\ymlab` 那本——請核實 ProjectWorkspace 自己有沒有 `.fankeel/sessions`，以及本次 `task.js start` 印的 `project Shrink not found; using F:\ymlab\SBIR\ProjectWorkspace`、`project F:/ymlab/launch-video outside F:\ymlab\SBIR\ProjectWorkspace` 這兩行代表什麼）。使用者也說「多個 REPO 不一定適合所有人」：fankeel 是發給別人用的 plugin，任何多專案功能應是選用、不能改預設。
- 回答 2：Station 已有 `station.remote`（經 Tailscale `tailscale serve` 讓手機連進來，profile 機器層）。使用者聽說的做法是 Tailscale ＋ VS Code（Remote / port 轉發）跨電腦讀檔。請判斷這屬於 fankeel（例：station 跨機器讀別台的 registry／檔案）還是使用者自己的環境設定，並說明與 Home Repo「自動 clone、第二台機器」那條的關係。若值得，給一則待辦草案。
- 回答 3：不要把整個總資料夾變 repo，有私人東西與資料。第一份判決的待辦 3（匯出／套回機器層設定）本來就不建 repo，請判斷是否保留、改寫或刪。
- 使用者長期方向：fankeel 要長成一整套 suite；本題仍「不用馬上套用」，只產判決與待辦草案，不開待辦、不改程式。

## Paths to read

- 第一份判決全文與研究檔（上列）
- `F:\ymlab\SBIR\ProjectWorkspace` 頂層：有無 `.fankeel/`、`.fankeel/sessions` 筆數、`.fankeel/docs.json`、git 狀態、子專案有哪些
- `lib/registry.js:114`、`:181-194`；`lib/docs.js:312-344`（`projectRootsFor` 與 outside 判斷）
- `hooks/guard.js` 取鄰座那段（第一份判決的 would-flip 條件：鄰座是否跨 registry）
- station 的 remote / Tailscale 實作（grep `tailscale`、`station.remote`）與相關決策頁
- `docs/90-agent/todo/` 有無 Tailscale、跨機器、remote、多專案工作區的既有條目（避免重複）

## What counts as an answer

- 一個 `pick:`，理由落在讀到的 path:line。
- 修訂後的待辦草案清單（標題＋「完成條件：」一行＋重複檢查），標出相對第一份的增刪改；只列，不開。
- 多專案工作區若被支援，說清楚「選用」怎麼成立（預設不變的證據或設計條件）。
- 若還有只有使用者能答的事，放 `ask human:`；沒有就 `nothing`。

## Answer shape

七個欄位，`ask human:` 最後（沒有就寫 `nothing`），然後 `## 白話`（600 字以內，繁體中文），然後 `## Summary`（長度不限）。全文用繁體中文。

## Answer

pick: B — 第一份的結論（借缺的零件，不改啟動模型）不變，加「多專案工作區是選用模式」。這個模式已是既有設計，要做的是補洞而不是新蓋。待辦草案由四則變六則：改三則、留一則、新增兩則。
why: 一本登記簿放在共用的上層資料夾就涵蓋多個專案，是既有設計（`lib/registry.js:77-80`、`lib/docs.js:294-298`）；ProjectWorkspace 自己有 250 筆 session、不是 git repo、子 repo 都沒有自己的登記簿。
  預設不變有證據：登記簿取最近的祖先（`lib/registry.js:183`），不帶 `--project` 時迴圈不跑、退回 root（`lib/docs.js:322`），沒有任何 profile 開關。
  洞有三個：找不到的名字退回 root（`lib/docs.js:339-340`，Shrink 5 筆）；root 以外的專案被丟掉（`lib/docs.js:329`，launch-video 3 筆）；鄰座只看同一本（`hooks/guard.js:336`），第一份的 would-flip 條件不成立。
  跨電腦：station 已能經 tailnet 配對別台讀 session（`lib/peers.js:2-7`），沒有讀檔功能；Tailscale 加 VS Code 是在放檔案的那台上跑 session，連線屬使用者環境，fankeel 補指南與實測。
  回答 3：待辦 3 本來就不建 repo，改搭既有的搬家 ZIP（`docs/01-guide/migrate.md:25-27`），排除配對 token（`lib/peers.js:6`）。
would flip if: 第二台電腦要離線、各自留一份檔案工作（不是連回原機）→ 自動 clone 或同步要重開，改判 C。
  VS Code 遠端下 hook 與登記簿其實跑在本機、不在放檔案的那台（沒實測，也沒上網核實）→ 跨電腦那則從寫指南變成要改程式。
unread: `lib/registry.js:114`（context.md 已列，不重開）。另有五樣沒開：`docs/90-agent/judgements/2026-10-22-phone-reach.md` 與 `2026-10-27-one-phone-three-pcs.md`（只知檔名）、`tests/guard.test.js`、`scripts/migrate.js` 本體、`docs/90-agent/todo/audit-1.md` 內文、`docs/01-guide/` 對工作區模式的現有寫法。
delegated: 以下六組各一個 reader，全部 sonnet。
  - `docs/90-agent/judgements/2026-11-13-home-repo-pattern.md`、`.fankeel/build/task-20261113T143111/scratch/home-repo-research.md`、`.fankeel/build/task-20261113T143111/context.md`
  - `F:\ymlab\SBIR\ProjectWorkspace`、`F:\ymlab\SBIR`、`F:\ymlab`、`F:\ymlab\launch-video` 的頂層
  - `lib/registry.js:100-200`、`lib/docs.js:282-344`、`scripts/task.js` 的 start 與 projectRootFor 段
  - `hooks/guard.js`、`lib/registry.js` 的 readActive／readAll、`lib/live.js`
  - `lib/tailscale.js`、`lib/remote.js`、`lib/peers.js`、`lib/station.js`、`scripts/station.js`、`lib/profile.js:47-50`、`docs/03-decisions/` 的四頁 station 遠端決策、`docs/01-guide/migrate.md`
  - `docs/90-agent/todo/`（600 檔 grep）、`docs/90-agent/judgements/2026-11-13-analysed-repos-index.md`（grep）
checklist: 1 第一份判決的 pick、四則草案、三題、would-flip — answered
  2 研究檔對多 repo 起點、自動 clone、外部工具、共用檔進 git 的說法 — answered
  3 context.md 已核實事實 — answered（原有兩條，本次加四條）
  4 ProjectWorkspace 頂層事實 — answered（「197 份判決」未能重現，我數到 38 份）
  5 兩行訊息的意思、工作區起點的解析、預設是否不變 — answered（`task.js start` 是哪個呼叫點去讀 ProjectWorkspace 那本，沒追到）
  6 鄰座是否跨 registry — answered（不跨）
  7 station remote／Tailscale 現況 — answered
  8 待辦重複檢查 — answered（「記憶」一詞這次仍沒 grep）
  cold read: 沒有題目可讀（ask human 為 nothing）
ask human: nothing

## 白話

結論不變，還是「借缺的零件、不改開對話的方式」，再加一條：多專案工作區是想用才用，預設照舊。
你的 ProjectWorkspace 早就這樣在跑：像一棟大樓共用一本訪客簿，十個專案的對話都記在同一本，已有 250 筆。所以不必新蓋，只要補洞。
洞有三個：專案名字對不上時，紀錄會悄悄記到大樓門口（Shrink 有 5 筆）；大樓外的專案會被丟掉（launch-video 有 3 筆）；上層和專案各有一本訪客簿時，兩邊的對話互相看不到。
Tailscale 加 VS Code 是「人不搬家，連到放檔案的那台電腦上工作」。連線是你電腦自己的設定，fankeel 只要補一段指南、實測一次。你的資料夾有私人資料、不是 repo，重新抓一份本來就搬不全，所以這條取代「自動 clone」。
存在這台電腦上、每個專案共用的那份設定，改成搭現有的搬家 ZIP 帶走，不建 repo。
待辦草案從四則變六則：改三則、留一則、新增兩則，都只列不開。

## Summary

以下相對路徑都在 `F:\ymlab\fankeel` 底下。本次沒有改任何檔案，只用 `context.js add` 在任務的 context.md 加了四條事實。

### 一、三個回答各改了什麼

- **回答 1（常在 ProjectWorkspace 開，多數時候進專案資料夾；多 repo 不一定適合所有人）。** 第一份假設「照現在，先進專案資料夾再開」。回答比它多一個事實：工作區起點是真的在用。查證後發現這兩種開法在 ProjectWorkspace 其實是同一件事，見第二節。「不一定適合所有人」對應到設計條件：不能有任何東西改掉預設，見第三節。
- **回答 2（還沒接任何外部服務，只有 station 自己的 Tailscale；朋友用 Tailscale 加 VS Code 跨電腦讀檔，之後可進 TODO）。** 第一份「不帶外部服務工具」的假設成立，不動。新增一則跨電腦讀檔的待辦草案，見第四節與草案 6。
- **回答 3（不要整個變 repo，有私人東西與資料）。** 否決的是第一份第三題的第一個選項。草案 3 本來就不建 repo，改寫成搭搬家 ZIP。這個回答也讓「自動 clone」繼續不開，理由比第一份更強，見第四節。

### 二、核實到的事實

**ProjectWorkspace 是一個已經在跑的多專案工作區。**

- `F:\ymlab\SBIR\ProjectWorkspace` 不是 git repo，沒有 `docs.json`、`profile.json`、`CLAUDE.md`。
- 它有自己的 `.fankeel/sessions`，250 筆。我重數過，相符。
- 底下 10 個子資料夾是獨立 repo（Trovara、ils-bench、SBIR文書、SmartCodexAI、Telung、OnTrack_Rework、AutoNSN-phase1、ils-skills、ocr-bench、Trovara_備份_2026-10-04），沒有任何一個有自己的 `.fankeel/sessions`。另外 9 個資料夾不是 repo。
- 所以不管從工作區開、還是進 Trovara 再開，session 都進工作區那一本。規則是最近的、已有 `.fankeel/sessions` 的祖先（`lib/registry.js:183`）。
- 這是寫明的設計，不是意外。`lib/registry.js:77-80` 寫「put it at the directory they share and every session opened inside any of them joins it」；`lib/docs.js:294-298` 寫一本登記簿涵蓋五個 repo，docs 樹各歸各的 repo。
- 那本登記簿的 project 欄分布：

| project 值 | 筆數 | 解析結果 |
|---|---|---|
| Trovara | 140 | 正常 |
| ils-bench | 38 | 正常 |
| SBIR文書 | 38 | 正常 |
| Shrink | 5 | 頂層沒有這個資料夾，退回工作區 root |
| F:/ymlab/launch-video | 3 | 在工作區外，被丟掉 |
| SmartCodexAI | 2 | 正常 |
| JussayWorkspace、FanFantom9452 | 各 1 | 不在頂層資料夾清單上 |
| Telung、OnTrack_Rework、02-mockup、Trovara 的絕對路徑 | 各 1 | 正常 |
| 沒有 project 欄 | 17 | 落在工作區 root |

**那兩行訊息的意思。** 兩行都出自 `lib/docs.js:315` 的同一個 warn，「using」後面接的是當下那本登記簿的 root。

- `project Shrink not found; using F:\ymlab\SBIR\ProjectWorkspace`：ProjectWorkspace 那本有 5 筆紀錄的 project 是 Shrink，`statSync` 找不到這個資料夾（`lib/docs.js:336-340`），於是這些紀錄的 docs、profile、判決都改用工作區 root 解析。
- `project F:/ymlab/launch-video outside F:\ymlab\SBIR\ProjectWorkspace`：有 3 筆紀錄的 project 是工作區外的絕對路徑，`lib/docs.js:329` 判定在 root 之外，直接跳過，結果同樣退回工作區 root。
- launch-video 有 `.fankeel/docs.json` 卻沒有 `.fankeel/sessions`，與此吻合：做 launch-video 的 session 是從別處開的，它自己的 docs 樹沒被用到。這正是回答 1 說的「有時候要讀取好幾個專案」在現況下出錯的樣子。
- 這兩行不是這次任務自己的問題。本 session 的紀錄在 fankeel 那本（已查），ProjectWorkspace 那本沒有它。訊息是別本登記簿的紀錄被讀到時印的；會逐筆解析別本紀錄的呼叫點有 `lib/detail.js:459`、`lib/render.js:628`。`task.js start` 觸發的是哪一個，我沒追到，這一句是推論。
- reader 原本猜 root 是 ProjectWorkspace 是因為 session 從那裡起。這個猜測不對，上面是我用 session 紀錄補查的結果。

**鄰座不跨登記簿。** `hooks/guard.js:336` 是 `registry.readActive(root)`，只讀自己那一本；`:340-341` 的註解寫「nobody else in this registry」。`lib/registry.js:186-193` 的 roots.json 轉向只用來找 session 自己那本，不合併。

- 第一份的 would-flip 條件「鄰座其實跨 registry」不成立，它的推論是對的。
- 對 ProjectWorkspace 沒有影響：只有一本，裡面的 session 互相看得到。
- 對 `F:\ymlab` 有影響：上層一本，fankeel、claude-kit、KilnPC 各一本。從上層開、指到 fankeel 的任務，fankeel 裡的 session 看不到。
- reader 沒找到斷言這件事的測試，`tests/guard.test.js` 沒開。

**station 與 Tailscale。**

- `station.remote` 只讀機器層 profile、預設關，開了才跑 `tailscale serve --bg`，不用 Funnel（`lib/profile.js:47-50`、`lib/tailscale.js:96`，這兩處我沒抽查）。
- 電腦對電腦已經有：`lib/peers.js:2-7` 寫這台 station 用手機同一套 8 碼配對去讀別台，token 存 `peers.json`、不進 repo。`docs/03-decisions/2026-10-29-mobile-sources.md:18-21` 寫每 5 秒讀一次別台的 session 列，手機點進別台的 session 由這台轉送。
- 沒有讀別台檔案或登記簿的功能。reader 說遠端放行的 GET 只有幾個頁面與資產（`lib/remote.js:30`，我沒抽查，他也沒逐條稽核路由）。
- `docs/01-guide/migrate.md:27` 明寫不同步 `.fankeel/` 本身，否則兩台會互相改寫狀態檔；跨機搬狀態是 `migrate.js pack` 的 ZIP（`:25`）。

**與第一份不符的兩處。**

- 第一份寫「SBIR 的 ProjectWorkspace 另有 197 份判決」。我在五層內數到 38 份 `.md`：Trovara 14、ils-bench 15、工作區 `docs/judgements` 8、`docs/90-agent/judgements` 1。`_封存` 與更深的層沒數，197 未能重現。這不影響 pick。
- 第一份寫「沒有第二台電腦或沙箱的證據」。repo 裡其實有：peers 功能的前提就是多台電腦，待辦 audit-1 的標題是「Trovara 文件｜等新機器再搬」（blocked），record-3 是「migrate.js 跨機搬移專案」（done）。

### 三、「選用」怎麼成立

現況的證據：

- 在單一專案資料夾開、專案自己有登記簿時，最近的祖先就是自己，上層有沒有登記簿都不影響（`lib/registry.js:183`；`:114` 已在 context.md）。
- 不帶 `--project` 時，`lib/docs.js:322` 的迴圈不跑，回空陣列，呼叫端一律 `[0] || root`，不印任何警告。
- 整段沒有 profile key 或旗標。工作區模式由「共用的上層資料夾有沒有 `.fankeel/sessions`」決定。

新草案的設計條件，每則的完成條件都寫進去了：

- 專案清單是一個檔，沒有這個檔時既有測試不改一行全過。
- 兩本登記簿的提醒只在「目前登記簿是上層，而 project 指到的資料夾自己也有登記簿」時印，單一專案時不印。
- `why.js` 不加旗標時輸出不變。

要講明的兩點：

- 現在的「選用」是隱性的。在一個上面沒有登記簿的資料夾開對話並起任務，登記簿就建在那裡（`lib/registry.js:183` 的 `|| launch`，這是推論）；`F:\ymlab` 那 13 筆就是這樣來的。我沒有提議擋下它，因為擋就改了預設。草案 5 只讓這個選擇被看見。
- 草案 1 有一處會改到現有行為：`--project` 給了不存在的名字，從「警告後退回 root」變成「拒絕」。只影響打錯名字的人，`task.js profile` 已經這樣拒絕（`scripts/task.js:1275`，reader 引用，我沒抽查）。我把它算成修錯，不算改預設。

### 四、Tailscale 加 VS Code 屬於誰，與自動 clone 的關係

- 朋友的做法，照我的理解是 VS Code 遠端連線走 tailnet：編輯器的後端與終端機都跑在放檔案的那台電腦上。這一點我沒上網核實，也沒實測。
- 若是如此，從 fankeel 看，那就是一個在 B 電腦上開的 session：cwd、hook、登記簿都在 B，fankeel 不必為讀檔改任何東西。連線本身是使用者的環境設定。
- fankeel 自己的部分很小：一段指南、一次實測、寫明不支援的做法。不支援的是把 B 的資料夾掛成網路磁碟後在 A 開 session，那會讓兩台寫同一份 `.fankeel/`，正是 `docs/01-guide/migrate.md:27` 警告的事。
- 與 Home Repo 的關係：Home Repo 用路徑地圖「缺了就 clone」解決新機器與沙箱（研究檔第 11 行），前提是每樣東西都在 git 裡。ProjectWorkspace 不是 repo，19 個資料夾裡 9 個不是 repo，上層還有 NAS_DATA 與錄音檔，clone 搬不全。回答 3 又明說不要整個變 repo。
- 所以第二台電腦的需求由三樣東西接：連回原機（草案 6）、既有的搬家 ZIP、既有的電腦配對。自動 clone 繼續不開。
- 第一份的 would-flip 寫「出現第二台機器，自動 clone 要開」，這裡改判：第二台已經存在，但不因此開。
- 依「fankeel 要長成整套」的方向，這裡是本判決唯一把東西留給外部工具的地方，特別提出。fankeel 自己做的版本會是 station 經既有的電腦配對去搜別台的文件頁。現在沒有任何路由對外給檔案，使用者也還沒試過朋友的做法，所以先不列成獨立一則，記在草案 6 的「不在這則」。

### 五、修訂後的待辦草案（只列，不開）

**1.（改）專案清單｜沒有宣告的路徑地圖**
相對第一份：清單從機器層改放在登記簿所在的資料夾，一個工作區一份；path 可以寫工作區以外的絕對路徑；沒有清單檔時行為不變。
完成條件：登記簿所在資料夾的 `.fankeel/` 可放一份專案清單，每列有 name、path（可為該資料夾以外的絕對路徑）、一句用途、分類、remote（可空）；清單存在時 `task.js start --project <清單上的名字>` 解析到該列的 path，資料夾以外的專案不再印 `outside` 後被丟掉，有測試；`--project <清單和磁碟都沒有的名字>` 以非零結束並印出最接近的名字，有測試；沒有清單檔時既有測試不改一行全數通過；舊紀錄讀到找不到的 project 時照舊警告退回、不失敗，有測試；weekly 與 station 在清單存在時讀清單、不存在時照舊掃描，有測試。
重複檢查：無。home repo、monorepo、multi-repo、專案清單零命中；station-39（設定頁的專案篩選，done）與 registry-1（歸檔，done）不是同一件。

**2.（改措辭）跨專案查為什麼｜why.js 一次只查一個專案**（排在第 1 則之後）
相對第一份：清單來源從機器層清單改為目前登記簿的清單。
完成條件：`why.js <詞>` 加一個旗標後，一次列出目前登記簿的專案清單上每個有 `docs.json` 的專案的命中列，每列標出專案名，有測試；不加旗標或沒有清單時輸出不變，有測試。
重複檢查：無。跨專案查、cross-project 零命中。

**3.（改寫，建議 watch）機器層設定｜換電腦時帶不走**
相對第一份：拿掉「匯出到資料夾、留修改歷史」，不建任何 repo；改搭既有的搬家 ZIP。使用者沒說要歷史，只說不要整個變 repo。
完成條件：`migrate.js pack` 加一個旗標把機器層 profile 一起裝進 ZIP，套回時先印與新機現況的差異、使用者同意才覆寫；ZIP 不含 `peers.json`（配對 token）與 `roots.json`（舊機的絕對路徑），有測試；裝了再套回後 `task.js profile show` 輸出相同，有測試；`docs/01-guide/migrate.md` 補一段。
重複檢查：無直接重複。record-3（migrate.js 跨機搬移專案，done）、record-4（跨機搬移手冊，done）是這則要接上的既有功能。開之前先讀 `scripts/migrate.js`，確認它現在不帶機器層 profile；我只看了 `migrate.md:25` 的內容清單，上面沒有。

**4.（留）跨專案習慣｜記在單一專案的記憶裡**（建議 watch）
完成條件：照第一份不變。`fankeel-slimmer` 或 init 的記憶步驟列出「內容沒提到這個專案」的記憶條目，提議搬到使用者層 CLAUDE.md，使用者逐條同意後才搬，有測試。
依據補一句：回答 1 說對話有時從工作區開、有時從專案資料夾開，記憶依開啟的資料夾分開存，兩種起點讀到的記憶不同。
重複檢查：使用者層、user-level、共用 skill 只命中 init-2、init-3（壓縮視窗，done）。第一份要求的「再 grep 一次『記憶』」這次仍沒做，開之前要做。

**5.（新增）工作區模式｜沒寫成一種選擇，兩本登記簿沒提醒**
完成條件：guide 有一節並列兩種起點——預設「進專案資料夾開」與選用「在幾個專案共用的上層資料夾放一本登記簿」——各寫何時用、怎麼開始、怎麼退回，並寫明上層資料夾不必是 git repo；`task.js start` 在任務的 project 解析到一個自己有 `.fankeel/sessions` 的資料夾、而目前登記簿是它的上層時，印一行點名兩本登記簿與「兩邊的 session 互相看不到」，有測試；登記簿就在專案資料夾時不印，有測試。
重複檢查：無。多專案、工作區、workspace 只在 away-7、compact-4、compact-6、compact-7、escape-1、gate-22、gate-23、pane-4 順帶出現（done，無關）；collisions-1（同台 B 不知道 A 在做什麼，done）是同一本登記簿內的事。guide 現況我沒查，開之前先 grep `docs/01-guide/`。

**6.（新增，建議 watch）跨電腦讀檔｜Tailscale 加 VS Code 遠端沒有指南也沒實測**
完成條件：`docs/01-guide/tailscale-setup.md` 或 `station.md` 有一節寫「從另一台電腦做放在這台的專案」：經 tailnet 用 VS Code 遠端連到放檔案的那台、session 在那台上跑、station 經既有的電腦配對看得到；同一節寫明不支援的做法（把別台的資料夾掛成網路磁碟後在本機開 session）與原因；實測一次並記進報告：遠端開的 session 出現在放檔案那台的登記簿、另一台的手機頁經配對看得到它、hook 有跑，每項標 pass 或 fail。
重複檢查：無直接重複。station-49（Tailscale 以外的遠端方案，done）是手機連線的 VPN 選擇；station-35、station-remote-1、station-remote-2、station-remote-3（done）是手機遠端；record-3、record-4（done）是搬家；audit-1（blocked）標題提到新機器，內文沒讀，開這則時一起看。
不在這則：station 經電腦配對直接搜別台的文件頁，等實測結果再判。

建議順序：5 最便宜、與其他無相依，先做；再 1，然後 2；3、4、6 先放 watch。

繼續不開的兩項：外部服務工具（回答 2 確認目前沒有需求）、自動 clone（見第四節）。

### 六、抽查結果

- 第一份判決第 177-189 行的四則草案、第 150 行的「197」、第 159 行的鄰座推論：與 reader 引用相符。
- ProjectWorkspace 的 session 數 250、沒有 `.git`：重跑指令相符。
- `lib/docs.js:312-344`、`lib/registry.js:181-194`、`:73-80`：與 reader 引用逐字相符。
- `hooks/guard.js:336`：相符。
- `lib/peers.js:2-7`、`docs/03-decisions/2026-10-29-mobile-sources.md:18-21`、`docs/01-guide/migrate.md:25-27`：相符。
- `docs/90-agent/todo/station-49.md`：標題在第 3 行、state done 在第 5 行、完成條件在第 17 行，相符。

### 七、沒查的

- `task.js start` 是經哪個呼叫點讀到 ProjectWorkspace 那本登記簿。
- VS Code 遠端下 Claude Code 與 hook 實際跑在哪一台。
- `scripts/migrate.js` 是否已帶機器層 profile。
- guide 是否已有工作區模式的段落。
- `lib/remote.js:30` 的放行清單、`lib/profile.js:47-50`、`lib/tailscale.js:96`：只有 reader 的引用。
- Shrink、JussayWorkspace、FanFantom9452 是改名、搬走還是打錯。
