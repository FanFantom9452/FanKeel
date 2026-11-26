---
judged: 2026-11-26T09:55:16.323Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 8ec96464-421e-42cf-abab-9c210fd13901
stage: ask
human: no
---

# 帶使用者回答重判：station 桌面版任務怎麼開、TODO 收斂與注入排在哪

## Question

record: docs/90-agent/judgements/2026-11-26-todo-skill-injection.md

# 帶使用者回答重判：station 桌面版任務怎麼開、TODO 收斂與注入排在哪

## Question

第一份判決（上面 `record:` 那份）的 pick 是：①只整理不寫程式的 TODO 收斂（64→55）→ ②開「桌面版 station 從使用者出發」任務，第一步由使用者在真畫面逐頁指卡點 → ③注入先量後切 → ④main 不 push，等②驗收通過才推兩邊。

使用者對判官三題的回答（2026-11-26，原話）：

1. 桌面版哪種難用：「第一個 慢 沒有做分段 LOADING 就是需要的才LOADING 第二 畫面上東西太多 分類不夠明確 請站在開發者 或是 PM 開發者角度來看」
   - 也就是：同時選了判官的選項一（慢，要分區載入，只載需要的）和選項二（畫面太多、分類不清），並指定從「開發者／PM 開發者」的角度看。沒有選「開任務後在真畫面逐頁指」。
2. 備份分支：「先都不推送 因為 STATION 就是不滿意」——什麼都不推，連備份分支也不要（等同判官假設的選項）。
3. 13 條等專案外的事的 TODO：「關掉，每條留一行『事情發生再重開』」→ 收斂後 55→42。

使用者在追問時選「帶我的回答重問判官」，沒有補充。

要判的：

- 既然使用者已經說出「慢」與「太多、分類不清」兩個面向，並指定開發者／PM 視角，②的桌面版任務第一步還要不要讓使用者逐頁指？還是直接從「開發者／PM 每天在 station 要做哪幾件事」的使用者頁與 user story 開始（記憶「Design starts from users」：誰、user story＋驗收、量級，再談做法）？
- 分區載入（性能）與重新分類（資訊架構）要排先後、併成一個任務、還是拆兩個任務？哪個先做，理由要指到程式與資料量（例如 `scripts/station.js`、`station-ui/src/components/Shell.tsx`、各頁的資料讀取方式、每 3 秒整頁重抓）。
- 「開發者／PM 開發者角度」在 fankeel 裡具體指哪些工作（看多個 session 進度、審 gate、看 TODO、看判決與報告、看花費……），station 現在的四個分頁（現在、工作、檔案、回顧）與各頁怎麼對不上這些工作。可以借 PM／開發者工具常見的資訊架構做法（例如 Linear、GitHub Projects、Grafana 的分層或按需載入），寫出借的是哪個實務。
- 新的整體順序：TODO 收斂（含關 13 條）、桌面版任務、注入先量後切，誰先；push 維持全部不推直到桌面版驗收通過。

## Options

- **A. 照原順序**：先 TODO 收斂（只整理，關 13 條，64→42），再桌面版任務，再注入。
- **B. 桌面版先**：使用者已說清楚難用在哪，桌面版任務提前到第一；TODO 收斂排第二。
- **C. 桌面版拆兩個任務**：先「分區載入」（性能，不動版面），再「開發者／PM 視角重新分類」（需要 mockup 與使用者挑選）；TODO 收斂插在兩者之間或之前。
- **D. 桌面版一個任務、先資訊架構**：先寫使用者頁與 user story 定分類，再依新分類決定每區按需載入什麼，一次做完。

可以是組合；`pick:` 要說第一步做什麼。

## Background

- 第一份判決全文在 `docs/90-agent/judgements/2026-11-26-todo-skill-injection.md`（含 TODO 分群表、注入量測表、push 範圍、station 歷史抱怨整理）。不用重讀全部 TODO 與注入，除非順序判斷需要。
- 使用者過去說過的 station 抱怨（第一份判決 Summary 第四節）：11-24 資料量過大、要分區不要全部讀取；11-17 每 3 秒整頁重抓；10-20 載入要 500 毫秒內；10-21 一次畫面太多、兩種風格打架；10-24 還要上下滑；10-16 通知一直跳到最上面。
- 判決 `docs/90-agent/judgements/2026-11-24-workflow-users-first.md` 第 0 步是補 station 的使用者頁（目前只有一列 guest）；報告 `docs/90-agent/reports/2026-11-24-station-history.md`。
- `/` 與 `/v2` 都送新版（`scripts/station.js:738-741`），舊桌面版已拿掉、沒有開關。
- 使用者固定規則（記憶）：設計題先從使用者開始；設計方向先畫 mockup 再問；每次改動發版、commit、plugin update；回覆繁體中文。
- TODO 相關：station-103、station-ui-12、station-ui-21、station-ui-24、station-117 會被桌面版任務吸收（第一份判決 B 群）。

## Paths to read

- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-26-todo-skill-injection.md`
- `F:/ymlab/fankeel/scripts/station.js`、`F:/ymlab/fankeel/lib/station.js`（資料怎麼送到頁面、有沒有分段 API）
- `F:/ymlab/fankeel/station-ui/src/components/Shell.tsx` 與各分頁元件（資料讀取、輪詢、每頁區塊）
- `F:/ymlab/fankeel/docs/90-agent/reports/2026-11-24-station-history.md`
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-24-workflow-users-first.md`
- `F:/ymlab/fankeel/docs/90-agent/todo/station-103.md`、`station-ui-24.md`

## What counts as an answer

- 新順序與第一步，各指到檔案行號或量到的數字（例如頁面一次讀進多少資料、輪詢間隔、各頁區塊數）。
- 說清楚「開發者／PM 視角」要先寫成哪幾條 user story（各帶驗收與量級），以及現在的分頁哪裡對不上。
- push：全部不推，直到桌面版驗收通過；說出驗收是什麼。
- 不要動手改檔。

## Answer shape

七個欄位（`pick:` 是排了順序的前三到五件事），`ask human:` 放最後（`nothing` 若無）；然後 `## 白話`（600 字內，繁體中文），然後 `## Summary`。

## Answer

pick: A 的順序加 C 的拆法，再借 D 的第一步：① TODO 收斂（只改文件，64→42）→ ② 在使用者頁補「開發者／PM」角色與五條情境（各帶驗收與量級）、把載入上限寫成 500 毫秒，使用者確認一次 → ③ 任務一「按需載入」，不動版面，用數字驗收 → ④ 任務二「照工作重新分類」，先畫方向草圖再問 → ⑤ 注入先量後切；③④都驗收過才推兩邊。第一步是①；桌面版的第一步是②，不再請使用者逐頁指。
why:
- 慢是量得到的單一病灶：每一頁開畫面前都先抓同一包 12,236,022 B（973 個 session，session 清單佔 67%），每 3000 毫秒整包重抓、整份換掉（`station-ui/src/lib/poll.js:11`、`:20`；`scripts/station.js:759`）；伺服器只留 2 秒（`scripts/station.js:554`），冷跑組一次 4,074 毫秒。
- 這個病灶照「資料種類」切就能治，不必先定分頁：分段端點已有十幾條、一次只掛一頁、每塊已有自己的載入狀態，所以③不用改版面、不用 mockup、不用等使用者挑。11-24 判決早把它排成下一個 Station 任務（`docs/90-agent/judgements/2026-11-24-workflow-users-first.md:167`），到今天沒做。
- 重新分類要畫圖、要挑、要來回，首頁已重做五次；把載入綁在裡面，載入會再被拖住，所以拆兩個任務、載入在前。
- 使用者頁只寫一個角色、三件事（`docs/02-architecture/users.md:50`、`:67-69`），待辦、判決報告、花費都沒寫，成功標準還是 2 秒；兩個任務都要這一頁，所以②在前。規則沒有要求逐頁指，使用者也已說出兩個面向。
- 抽查有兩處和 reader 說的不完全一致：換狀態那行在 `poll.js:20` 不是 `:18`；「station-ui/src 搜不到判決」其實有 2 行（一行註解、一行測試），都不是頁面。結論不變。
would flip if:
- ③開工時列「哪一頁讀整包的哪個欄位」，發現欄位和現在四個分頁纏在一起、照資料種類切不開 → 改成 D（一個任務，先定分類再切載入）。
- ⑤的量測顯示精簡版注入其實沒送出（每個 build 站多付 94–118K 字元）→ 把修它提到③之前，因為③④都要跑 build 站。
unread: 沒有整份沒讀的；部分沒讀到的有：`docs/90-agent/todo/station-103.md` 19–25 行尾段、`station-ui-24.md:24`、`station-ui-21.md:10`（reader 讀到的行被截在 400 字）；`station-ui/src` 的 Work、Now、Docs 內文只看了搜尋命中的行；`lib/station.js` 裡 detailOf 與 mobile 相關函式沒進去看
delegated: `docs/90-agent/judgements/2026-11-26-todo-skill-injection.md` 與 `docs/90-agent/todo/` 的 station-103、station-ui-24、station-ui-12、station-ui-21、station-117（sonnet）；`scripts/station.js`、`lib/station.js`（opus）；`station-ui/src` 的 App.tsx、components/Shell.tsx、lib/poll.js、lib/answer.js、lib/lazy.ts 與各頁的資料讀取（opus）；`station-ui/src` 各分頁的區塊地圖 Now、Work、Files、Review、Explore、Spend、GatePage、Session、Docs、Settings（sonnet）；`assets/station-v2` 位元組、各目錄筆數、整包實量（sonnet）；`docs/90-agent/reports/2026-11-24-station-history.md`、`docs/90-agent/judgements/2026-11-24-workflow-users-first.md`、`docs/02-architecture/users.md`、記憶 design-starts-from-users.md 與 mockup-before-design-questions.md（sonnet）；網路上的 Linear、GitHub Projects、Grafana 文件（researcher，sonnet，寫在 `F:/ymlab/fankeel/.fankeel/build/task-20261126T085925/scratch/dashboard-research.md`）
checklist:
- 第一份判決的四步、TODO 分群、互相擋不擋 — answered
- 伺服器有沒有整包端點、有沒有分段與快取 — answered（哪一頁讀哪個欄位沒查）
- 桌面版抓什麼、何時、多常抓 — answered
- 四個分頁各有哪些區塊、開發者／PM 的工作現在在哪 — answered（沒有實際開畫面）
- 量到的數字 — partly：整包大小、組包時間、bundle、各目錄筆數量到了；真實傳輸時間與壓縮後大小沒量（station 沒在跑，沒有啟動它）
- station 歷史：速度與分類各試過什麼 — answered（四個分頁當初為什麼這樣選，這幾份文件裡沒有）
- 設計任務第一步的規則、使用者頁現況 — answered
- station 相關 TODO 各屬性能或分類 — answered（三條尾段被截）
- 可借的 PM／開發者工具實務 — answered（Grafana 收合列與單一面板更新頻率查無官方說法）
- cold read: 不適用（`ask human:` 是 nothing，沒有題目可讀）
ask human: nothing

## 白話

先把待辦整理完，再修桌面版；桌面版拆兩件，先修「慢」，再修「東西太多、分類不清」，兩件都驗收過才推上去。
慢，就像你只想看信箱最上面三封，郵差卻每 3 秒把整個倉庫的信全搬來一次：現在每開一頁都先搬約 12 MB、九百多個工作階段的全部資料。這不用改畫面就能修，改成先給這一頁要的幾筆、其他點到才拿，目標是半秒內看到東西。
分類不清，是因為當初只寫下「誰在等我回答」這一種用法，畫面卻長出四個分頁加六個子分頁；看待辦、找判決和報告、看花費，不是散在好幾處，就是沒有入口。
所以桌面版第一步是把「開發者／PM 每天要做的五件事」寫下來請你確認一次，再照這五件事畫草圖給你挑，不用你逐頁指。
待辦整理只改文件、不需要你再回答，所以排最前面；每回合塞給 AI 的固定說明那件省得最少，排最後。

## Summary

專案根目錄 F:/ymlab/fankeel，以下路徑都相對於它，版本 eb7009bb5。七個 reader 的結果我各抽查了一處，抽查結果在第七節。

### 一、「慢」量到什麼

- 整包端點是 `/station/station-data.js`，在 `scripts/station.js:759` 由 `station.serialize(sharedModel(), …)` 一次組出。旁邊的註解自己寫「The answer runs to 11 MB」（`scripts/station.js:761`）。
- 今天實量（reader 用 node 直接呼叫 `gather` 再 `serialize`，一次冷跑，細節預算設 0，沒寫任何檔）：整包 12,236,022 B，973 個 session。各欄位：sessions 8,184,749 B（67%）、projects 2,164,918、quota 223,600、profiles 62,688、gates 56,633，其餘都很小。`gather` 4,074 毫秒，`serialize` 188 毫秒。
- 使用者頁先前記的是 950 個 session、11,503,049 B，而且五個桌面畫面的「首屏 payload」全是同一包（`docs/02-architecture/users.md:111-115`）。同一頁也寫了手機「等你」那頁只抓 19,765 B（`users.md:116`），差約 580 倍：同一個 repo 裡已經有「只抓這一頁要的」的做法。
- 平均一個 session 列 8,412 B（8,184,749 ÷ 973）。照 11-24 判決的門檻 500 KB（`docs/90-agent/judgements/2026-11-24-workflow-users-first.md:166`），首屏最多放 59 個完整的列，或 973 列每列壓到約 500 B。
- 桌面版每 3000 毫秒抓一次（`station-ui/src/lib/poll.js:11`，計時器在 `App.tsx:74`），讀到就整份換掉（`poll.js:20`）。全站一個 store 傳給每一頁（`App.tsx:203`）。reader 搜過，沒有「頁面被蓋住就暫停」的程式；每開一個瀏覽器分頁就多一份輪詢（這一句是推論）。
- 伺服器沒有 ETag、沒有 since／limit 參數、沒有推送，每個回應都是 no-store（`scripts/station.js:611`）。整包只留 2 秒（`scripts/station.js:554`、`:567`），比 3 秒輪詢短，所以單一分頁的每次輪詢幾乎都會重新組包（推論；不在跑的 session 列有另一層記憶 `lib/station.js:712`，所以暖跑會比 4 秒快，快多少沒量）。
- 前端檔案：app.js 800,226 B、editor.js 555,165、review.js 222,975、app.css 173,098、review.css 30,273、index.html 324，共 1,782,061 B（未壓縮）。editor 與 review 已經是用到才載（`station-ui/src/lib/lazy.ts:9`）。和 12 MB 每 3 秒一次相比，這不是主要病灶。
- 沒量到的：真實的傳輸時間、壓縮後大小、瀏覽器畫出來要多久。28888 埠沒有 station 在聽，reader 沒有啟動它。

### 二、為什麼載入先做，而且拆成自己的任務

1. 它可以不動版面。伺服器已有約五十條路徑，其中分段的有 search、doc、review、files、spend（`scripts/station.js:872`）、talk（`:926`）、detail（`:990-1005`）、todos（`:1241`）。前端一次只掛一頁（`App.tsx:205`），每塊已有自己的載入狀態（`BlockState.tsx:19`）。兩個 opus reader 各自的結論都是「版面不必變」（這是推論，依欄位形狀判斷）。
2. 切法照資料種類，不照分頁：清單用的精簡列／單一 session 的細節（`lib/station.js:1301-1328` 那些重欄位，改走既有的 detail 端點）／不常變的設定（prices、profileKeys、profilePresets、profileSpec、classes）／已另有端點的 todos 與 quota。這樣之後分類怎麼改，都只是「哪一頁要哪一塊」，不用重切。
3. 它不需要使用者挑方向，所以不會卡在來回。重新分類要畫圖、要挑；歷史報告記首頁重做 5 次、設定頁 v1–v9（`docs/90-agent/reports/2026-11-24-station-history.md:105`），失敗原因是沒有一份寫下來的「誰、什麼情況、做哪幾件事、多少資料」（同檔 `:32`）。
4. 它是早就答應的：10-20 說要 500 毫秒內（歷史報告 `:53`），11-24 說「資料量過大 你要做 分區 不要全部讀取」（`:73`），11-24 判決把「首屏那一包改成分段讀取」排成下一個 Station 任務並要求帶 `volume:`、`## Loading` 與預算測試（`…workflow-users-first.md:167`）。今天使用者把「慢」排第一再講一次。
5. researcher 的結論是「先結構、再載入」，理由是按需載入需要邊界清楚的區域和一個預設畫面。這裡兩者已經有：一次一頁、預設頁「現在」對著已寫下的第一件事（`users.md:67`）。真正缺的結構是「開發者／PM 做哪幾件事」，那是②，排在③前面，所以沒有衝突。

沒選 B（桌面版排第一）：①只改文件、不需要使用者再回答（三題都答了），照記憶的發版規則只跑 version.js 與 todo-check.js；先做完，待辦清單就乾淨。沒選 D（一個任務）：理由見上面第 3 點。

### 三、「開發者／PM 視角」在 fankeel 裡是什麼，先寫成哪五條

使用者頁說只有一個人，同時開很多 session（`users.md:56`）。開發者／PM 是同一個人的三種時刻：回答關卡的人、排優先的人、回頭查決定的人。現在使用者頁只寫了第一種。

②要補進 `docs/02-architecture/users.md` 的五條草稿（session 起草，使用者確認一次；11-24 判決說這種確認是事實題，用文字問沒問題，`…workflow-users-first.md:151`）：

| 情境 | 我要做的事 | 驗收（草稿） | 量級（今天量到） | 現在的畫面 |
|---|---|---|---|---|
| 一、等我的 | 打開就看到哪幾個 session 在等我、問什麼，當場回答 | 開頁 500 毫秒內出現等待清單，0 捲動，1 次點擊答完 | 973 個 session，同時開著的不到 20（`users.md:116`） | 位置對（現在頁第一塊 `Now.tsx:431`），但要等 12 MB；同一件事有三個入口 |
| 二、進度與卡住 | 每個在跑的任務走到哪一站、多久沒動、哪個卡住，在同一張清單看完並處理；最近落地了什麼也在這裡 | 一張清單，卡住的在同一列標出、同一處清掉 | 同時不到 20；歷史 1,195 個任務目錄，點到才載 | 卡住的分在兩頁：現在頁 `Now.tsx:269`、工作頁 `Work.tsx:113`；commit 與發版沒有入口 |
| 三、待辦分流 | 看整個專案還開著的待辦，分群、決定先做哪條、關掉或延後 | 從首頁 1 次點擊到；只先載開著的 | 開著 64（收斂後 42），全部 786，已關 722 點到才載 | 工作頁 > TODO > 點列，2–3 次點擊，按專案分開（`Work.tsx:237`） |
| 四、決定與文件 | 找某個任務當時的判決、報告、計畫、證據來讀 | 有一個入口，按任務或日期找，2 次點擊內打開；清單只載標題 | 判決目錄 352 個檔（md 與 html 分開算）、報告 117、計畫 93 | 沒有入口；只能從檔案樹找，文件搜尋還跳過計畫與報告（`Docs.tsx:474`） |
| 五、花費 | 今天、這週錢花在哪個任務、哪一站、哪個模型，額度還剩多少 | 一個地方看完，同一個數字只出現一次；點到才載 | 973 個 session | 散在四處：`Now.tsx:299`、`Work.tsx:341`、`Review.tsx:448`、花費頁；額度兩處 |

同一步要順手對齊的一件事：使用者頁的成功標準寫 2 秒（`users.md:84-85`），使用者自己說的和第一份判決的 push 條件都是 500 毫秒（`docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:232`）。草稿用 500 毫秒，確認那一次定案。

### 四、四個分頁哪裡對不上

- 分頁在 `station-ui/src/components/Shell.tsx:19-24` 宣告：現在、工作、檔案、回顧。名字是時間和資料種類，不是工作。
- 區塊數（reader 數的）：現在 7 塊；檔案 4 塊；工作是左欄（Sessions／TODO）加中間任務卡與五個子分頁加右欄；回顧有六個子分頁（總覽、儀表板、探索、花費、週報、文件健康，`Review.tsx:25-30`），前四個合計約 25 塊。
- 開發者／PM 的八件事裡：2 件沒有入口（判決與報告、commit 與發版），4 件分散（待辦、花費、單一任務的設計計畫證據、卡住的 session），只有「看多個 session 進度」和「回答關卡」位置對。
- 同一份資料出現兩處以上的有 7 組：等待數、今日花費、清掉卡住、TODO 清單、額度、落地數、改動檔案。使用者頁自己寫了「每份資料只有一頁放完整版」（`users.md:73`），畫面沒做到。
- 八件事都沒服務到的區塊：探索、儀表板的缺口卡、設定裡的配對與裝置。

### 五、借哪些實務（researcher 開了 12 頁，10 頁官方文件）

- Linear 的 Inbox 與 My Issues：入口用「跟我的關係」命名，一個預設，空的群組藏起來。用在④：導覽照工作命名，預設是「等我的」。
https://linear.app/docs/inbox
https://linear.app/docs/my-issues
- Grafana 儀表板最佳實務：一個儀表板只回答一個問題；總覽往下鑽時帶著目前的篩選；更新頻率跟資料變動的速度走。用在③④：等待與在跑的才需要 3 秒一次，花費與歷史不用。
https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/
- Grafana 的 lazy loading：看不到的面板不發查詢，貴又少用的放最下面。用在③。來源是 2019 年的官方部落格，不是現行文件。
https://grafana.com/blog/a-closer-look-at-lazy-loading-grafana-dashboards/
- GitHub Projects 的 saved views：同一份資料存成幾個檢視（篩選加分群），改了沒存會有一個點。可用在情境三。
https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/managing-your-views
- 不要抄的：團隊分享與權限、看板與路線圖版型、Grafana 的變數與重複列。也不要只靠「捲到才載」，看不到的區塊會是舊資料，要標上次更新時間。
- 查不到的：收合的列會不會發查詢，官方頁沒寫、論壇說法隨版本不同；單一面板的更新頻率設定，在開過的官方文件裡沒找到。

### 六、新順序逐步

① TODO 收斂（只改文件）。A 群 9 條併成一條「重跑整套」：flaky-1、3、4、5、6、test-1、test-14、await-15、audit-10（64→55）。F 群 13 條照使用者的回答關掉、各留一行「事情發生再重開」：audit-1、build-17、chartroom-1、entry-1、foreign-model-4、foreign-model-5、record-7、away-14、survey-2、render-2、explain-2、tour-2、pane-18（55→42）。我複查今天開著的是 64、全部 786。station 那五條（station-103、station-ui-12、-21、-24、station-117）不在這裡關，指到②到④；reader 判斷只做載入的任務一條都關不掉，它們屬於④或要使用者親手做。

② 使用者頁補開發者／PM（只改文件）。內容是第三節那張表加 500 毫秒。完成條件沿用 11-24 判決的寫法：把這一頁單獨交給沒看過專案的 reader，它要答得出五件事、入口、首頁要撐幾筆（`…workflow-users-first.md:152`）。

③ 任務一「按需載入」。design.md 帶量出來的 `volume:` 與 `## Loading`，plan 帶預算測試。開工第一件事是列「哪一頁讀整包的哪個欄位」，這張表現在沒有人查過。驗收草稿：
- 首頁在真資料（973 個 session）上，開頁 500 毫秒內出現等待清單，有一支可重跑的測試；
- 首屏抓的資料不超過 500 KB（現在 12,236,022 B）；
- 沒有變動時，輪詢不再搬整包；頁面被蓋住時不輪詢；沒打開的頁不抓自己的資料；
- 每塊各自顯示載入中，版面與現在相同。

④ 任務二「照工作重新分類」。design 站先派 mockup 畫兩三個方向草圖再問（記憶 mockup-before-design-questions.md:26、:30）。驗收草稿：使用者在真的桌面版照五條情境各走一遍，每條在使用者頁寫的點擊數與捲動數內完成，各有一條可重跑的檢查；同一份資料只在一處放完整版；使用者說可以。

⑤ 注入先量後切。它和 station 的程式沒有關係（reader 在第一份判決裡找不到關聯，屬推論）。每回合能省 47–339 字元，所以排最後；「量」那一步不改程式，可以提前到③開工前跑，結果決定要不要翻（見 would flip if）。

push：③與④的驗收都過之前，origin 與 gitea 都不推，也不推備份分支。第一份判決記的代價不變：11-03 以來 3,229 筆 commit 在這台電腦以外沒有第二份（`…todo-skill-injection.md:226`、`:230`）。

### 七、抽查

- 第一份判決：`:226-232` 的 push 範圍與三項條件，和 reader 說的一致。
- 伺服器：`scripts/station.js:554` 是 2000 毫秒、`:759` 是整包組出的那一行、`:761` 的註解寫 11 MB，一致。
- 前端資料：`poll.js:11` 是 3000，一致；換狀態那一行在 `:20`，reader 寫 `:18`，差兩行。
- 分頁地圖：`Shell.tsx:19-24` 一致。reader 說搜「判決／judgement」沒有結果，我搜到 2 行：`station-ui/src/lib/layout.ts:1` 是註解，`MobileAsk.test.tsx:24` 是測試（那一行太長，內容我沒看到）。兩行都不是頁面，「沒有判決入口」成立。
- 量測：`assets/station-v2` 六個檔的位元組逐一相符；開著 64、全部 786 相符。12,236,022 B 我沒有重跑，以使用者頁 `:111` 的 11,503,049 B 交叉看是同一個量級。
- 歷史與規則：`users.md:50`、`:67-69`、`:84-88`、`:111-116`，以及 11-24 判決 `:146-167`，都和 reader 說的一致。
- 研究：研究檔的來源表第 7、8 列與分析一節，和回傳的結論一致。

### 八、沒查到的

- 哪一頁讀整包的哪個欄位（伺服器 reader 沒看前端，前端 reader 沒打開 Work、Now、Docs 的內文）。這是「照資料種類切得開」的前提，所以寫進 would flip if，並排成③的第一件事。
- 真實傳輸時間、壓縮後大小、瀏覽器繪製時間、暖跑的組包時間。
- 四個分頁當初為什麼這樣選：11-18 的決策頁沒讀，11-15 到 11-23 的對話紀錄不在（歷史報告 `:39`）。
- 量測 reader 呼叫 `gather` 時印出幾行「project X not found」；它說沒寫檔，但事前沒記 git status 的行數，無法證明沒有新增檔案。
- 第一份判決的 `:207`、`:230`、`:270-272` 是 reader 標為約略的行號；`:230` 我讀到了，相符。

已寫進 context.md 的四條：`station-ui/src/lib/poll.js:11`、`scripts/station.js:759`、`docs/02-architecture/users.md:84`、`docs/90-agent/judgements/2026-11-24-workflow-users-first.md:167`。

相關檔案：
- F:/ymlab/fankeel/docs/02-architecture/users.md
- F:/ymlab/fankeel/scripts/station.js
- F:/ymlab/fankeel/lib/station.js
- F:/ymlab/fankeel/station-ui/src/lib/poll.js
- F:/ymlab/fankeel/station-ui/src/App.tsx
- F:/ymlab/fankeel/station-ui/src/components/Shell.tsx
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-24-workflow-users-first.md
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-26-todo-skill-injection.md
- F:/ymlab/fankeel/.fankeel/build/task-20261126T085925/scratch/dashboard-research.md
