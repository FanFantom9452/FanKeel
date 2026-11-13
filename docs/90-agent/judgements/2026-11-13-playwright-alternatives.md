---
judged: 2026-11-13T15:22:24.108Z
model: fable 5.2
agent: fankeel-judge
task: "Playwright E2E 替代品深度分析：agent-browser、obscura 等實測（/fankeel-ask）"
session: 42edf8e4-b5e9-4126-aa00-261719799fb2
stage: survey
human: yes
sources: h4ckf0r0day/obscura
---

# 90 — playwright-alternatives

## Question

# 90 — playwright-alternatives

html: yes

## Question

使用者想知道：有沒有東西能取代 Playwright E2E／Playwright 驅動的 headless Chromium，讓 agent 測網站、讓 fankeel 拍畫面時不再「整個測試卡住」？點名的候選是 agent-browser（Vercel Labs）、Obscura（https://github.com/h4ckf0r0day/obscura，Rust 重寫的瀏覽器），以及其他能讓 agent 操作網站的工具。使用者的假設是近期 session 卡住，是因為開了太多 headless 網頁。使用者明講「不要太快下結論，至少 clone 安裝下來測試看看」。這次已經實際裝好並跑過，數字在下面兩份檔。請判斷 fankeel（以及它服務的專案，例如 Trovara）該怎麼做。

## Background

- 今天稍早的判決 `docs/90-agent/judgements/2026-11-13-trovara-session-stall.md`（fable，當時規定不下載 binary）判定：Trovara 11-13 卡住不是瀏覽器造成的，不換 Obscura。該判決量到最多 27 個 chrome＋msedge 程序。頭號嫌疑是 NAS 同步，加上 fankeel 全套件 63 並行。這次的差別是：**真的裝了、真的跑了**，範圍也從 render reviewer 擴大到 E2E 和 agent 操作網站。
- 2026-11-08 判決 `docs/90-agent/judgements/2026-11-08-tester-army-e2e.md`：fankeel 不裝外部 E2E 工具。package.json 零依賴；render.js 用 raw CDP。
- 本機：Windows 11，128 邏輯核，127 GB RAM。Trovara 前端是 Docker 裡的 vite dev server（:17300），它的 Playwright 設定 `workers: 1`。
- why.js（`why.js playwright headless agent-browser obscura`）：沒有命中。
- **實測檔一**（session 掃描，sonnet）：`F:\ymlab\fankeel\.fankeel\build\ask\90-headless-hang-scan.md`。範圍是近 14 天、2,350 份 transcript。重點：Playwright E2E 全部 workers:1，最慢一次 40.9 秒，真實執行裡沒有任何 launch timeout；Playwright MCP 126 次呼叫，沒有卡住。跑最久的是 fankeel 的 suite.js／render.js（612 秒、581 秒）。列程序的輸出裡 msedge／chrome 從沒超過 10 個。使用者抱怨「卡」約 9 則，沒有一則是瀏覽器變慢。
- **實測檔二**（實機 bench，opus）：`F:\ymlab\fankeel\.fankeel\build\ask\90-browser-bench.md`。腳本與 PNG 在 `F:\tmp\browser-eval\`（scripts/、out/）。重點：
  - **Obscura 0.2.6 接 Playwright（connectOverCDP）**：真實 Trovara spec 30 個，Edge 過 28 個、3.7 分；Obscura 過 27 個、3.3 分。Obscura 獨有的失敗是 decision-overview（`addStyleTag: Execution context was destroyed`）。Tab 焦點會跑到 BODY；waitForURL 之後立刻截圖，拍到的是舊的登入頁。
  - **截圖忠實度**：Edge 自己重拍，8 張裡 7 張是 0.00%。Obscura 差 3–38%，而且這個百分比低估了：沒帶 `--font-dir` 時中文變豆腐字，表格塌掉，inline-flex 一個字一行，grid 錯位。Lightpanda 只畫文字。
  - **並行（登入＋截圖）**：
    - Edge 每個 session 開一顆：N=1/8/32 時是 9/72/288 個程序、0.5/4.3/16.8 GB。
    - Edge 一顆開 32 個 context：43 個程序、6.7 GB，但對 Trovara 反而較慢（68 秒對 46 秒）。
    - Obscura 在 N=32 時 3.4 GB，但出現**靜默空白頁**：每個 session 各一個 serve 時兩輪分別 0/32、26/32 成功；全部共用一個 serve 時 0/32。
    - Edge 與 chrome-headless-shell 在所有情境都是 32/32。
  - **真正拖慢的是 Trovara dev server**：換成靜態頁，所有引擎 N=32 都在 1.2–8.4 秒內跑完、0 失敗；打 Trovara 時，每個 session 不分引擎都要 24–94 秒。一次登入要從 Docker 裡的 vite dev server 拉 165 個請求、6.4 MB。
  - **agent-browser 0.43.0**：Windows 可用。每個 `--session` 各開一個 daemon 和一顆瀏覽器，閒置預設保留 1 小時。熱指令 60–80 ms。N=8、各自開瀏覽器時 120 個程序、6.5 GB；共用一顆 Edge 約 1.7 GB，但每輪 8 個裡有 1–4 個失敗，而且 cookie 是共用的。接 Obscura 的模式 9 次全部在第一個指令就逾時。`snapshot -i` 約 7.9k 字元，Playwright 的 AI snapshot 約 24.4k。
  - **Lightpanda**：沒有 Windows binary，改用 Docker 跑。N=8 是 8/8、385 MB，但真實 spec 只過 5/30。
  - **chrome-headless-shell**：每顆 4 個程序、約 320 MB；Edge 是 9 個、約 520 MB。靜態頁批次 32 張只要 1.4–2.1 秒，Edge 要 7.6–8.4 秒。
  - **沒做到的**：`@playwright/mcp` 的共用模式沒測；token 數是估的；部分 spec 計時和截圖測試同時進行。

## Paths to read

- `F:\ymlab\fankeel\.fankeel\build\ask\90-browser-bench.md`（全文）和 `F:\tmp\browser-eval\scripts\`：抽查數字是不是腳本真的量出來的，特別是 t3-conc.js 和 t4-ab-conc.js 的量法。程序樹與 working set 的加總方式要看清楚。
- `F:\tmp\browser-eval\out\` 裡最差的 2–3 張 diff PNG（親眼看）。
- `F:\ymlab\fankeel\.fankeel\build\ask\90-headless-hang-scan.md` 及它引用的 jsonl 行（抽查 2–3 條）。
- `F:\ymlab\fankeel-dist\scripts\render.js`、`lib\browser.js`：每格一顆瀏覽器；`--config` 用 CDP 逐格依序跑；改成 chrome-headless-shell 或共用一顆的改動量有多大。
- `F:\ymlab\fankeel-dist\lib\suite.js`、`scripts\suite.js`：全套件怎麼開瀏覽器（FANKEEL_BROWSER）、怎麼算並行數。
- `F:\ymlab\SBIR\ProjectWorkspace\Trovara\frontend\playwright.config.ts`、`vite.config.ts`、`docker-compose.yml`：dev server 能不能換成 `vite preview` 或 build 後的靜態檔給 E2E 跑。
- `F:\tmp\browser-eval\dl\obscura-src\README.md`、`docs\`；agent-browser 的 README（在 `F:\tmp\browser-eval\dl\agent-browser\node_modules\agent-browser\`）。

## Options (open-ended — see instruction below)

- A. 換引擎：Obscura（或 Lightpanda）取代 Chromium，用在 E2E、agent 操作，或 render。
- B. 換驅動層：agent-browser 取代 Playwright／Playwright MCP，給 agent 操作網站用（引擎仍是 Chromium）。
- C. Chromium 照用、改用法：一次跑只開一顆瀏覽器（多 context）；設並行上限；閒置的瀏覽器要收掉；只截圖的工作改用 chrome-headless-shell。
- D. 問題不在瀏覽器，在被測的伺服器（vite dev server）：E2E 改打 build 後的 preview；fankeel 的 render／E2E 派工帶伺服器健康檢查與並行上限。
- E. 什麼都不換，維持 11-13 判決的方向。
- 判官可以再加選項，也可以組合，但要排出先後。

**Open-ended instruction:** 先把名詞換成動詞：「E2E 工具」換成「誰開瀏覽器、誰等伺服器、誰收尾」；「卡住」換成「誰在等誰」。再從其他領域借一兩個做法當候選，並講明借的是哪個實務，例如 CI 的 service container／health check、資料庫連線池的 pool size、Selenium Grid 的 session 配額。最後仍收斂到一個 `pick:`。

## What counts as an answer

- 直接回答使用者的問題：有沒有能取代 Playwright E2E 的東西？分「E2E 流程測試」「agent 操作網站」「像素截圖」三種用途，各給「是／否／部分」，並引用實測數字。
- 是不是「開太多 headless 網頁」造成卡住：用兩份實測檔的數字回答「是／部分／不是」。抽查時發現實測有錯，就照實說。
- 單一 pick，附先後步驟；fankeel 要改什麼（檔案:行），Trovara 要改什麼；依發佈規則屬 patch 還是 minor。
- 使用者現在馬上能做的一兩條緩解。

## Answer shape

Seven fields as the judge agent defines, `ask human:` last, then `## 白話`（≤600 字，繁體中文，給不寫程式的人看），then `## Summary`. Summary 放兩張表：
1. 「工具 × 用途（E2E／agent 操作／截圖）× 實測結果 × 能不能用」
2. 「卡住的候選原因 × 證據 × 成立與否」

可以附一個 ```chartroom 圖，畫出 E2E 一次登入的等待鏈。

## Answer

pick: 不換工具：Playwright＋Chromium 照用（E 為底，加 C、D 裡有實測支持的部分）；依序 ①現在就把 fankeel 全套件並行上限設 16，多組 agent 測 Trovara 時排隊 ②fankeel patch：套件減半改看全機、大核心機器給預設上限 ③fankeel minor：全機名額，render.js 開瀏覽器前也要拿 ④Trovara 現在不改 ⑤chrome-headless-shell 只列選配；Obscura、Lightpanda、agent-browser 都不收進 fankeel。
why: 瀏覽器數量不是瓶頸：32 顆 Edge 同開是 288 個程序、16.8 GB，靜態頁仍 32/32、8.4 秒拍完（`F:\tmp\browser-eval\out\t3\results.jsonl`:20、:13）；實際量到最多 27 個，其中使用者自己的 Chrome 就占約 18 個。
  替代品都不及格：Obscura 真實 spec 27/30 對 Edge 28/30、只快一成，並行 32 有三輪是 0/32、26/32、0/32，截圖帶了字型仍差 3.7–38%；Lightpanda 5/30、畫不出樣式；agent-browser 沒有測試執行器，每個 session 還多留 17 個程序、閒置一小時才收。
  真正在等的是被測的那一站：同一段登入流程 1 組 2.4 秒、8 組 6.4 秒、32 組 32 秒（results.jsonl:3、:8、:13），換引擎一樣慢；Trovara 的 E2E 是 `workers: 1`（`playwright.config.ts`:22），近 14 天最慢 40.9 秒。
  fankeel 自己同時開最多瀏覽器的是全套件：約 26 個測試檔會開瀏覽器、同在一個池子，預設並行是核心數減一，減半只看同專案（`lib/suite.js`:70-76、:79-85）；上一份判決已選這項修補，尚未落地。
  抽查：各 reader 引的行都相符；但兩份實測檔有九處說過頭或說錯（Summary 第四節），伺服器端完全沒量，「慢在 vite 還是後端」分不出來；581 秒那筆的 transcript 我沒有自己開。
would flip if: Obscura 之後做到與 Chrome 逐像素一致、並行 32 全過 → 重評換引擎；chrome-headless-shell 與 Chrome 像素差 0.00% 且量到 render 的時間花在開瀏覽器 → 把它從選配提前。
  量到慢的是後端登入 API 而不是 vite 開發站 → 「改打打包版」無效，Trovara 那一步改成查後端。
unread: `F:\tmp\browser-eval\scripts\` 只開了 t3-conc.js 與 lib.js 的片段，其餘腳本由 reader 讀；`out\` 我親眼看了 4 張 PNG，其餘未開（含 3 張 10 KB 的失敗圖、Edge 對 Edge 的 diff 圖、station／longde 的圖）；Obscura 的 `docs\` 由 reader 以關鍵字搜尋、沒有逐行讀；hang-scan 引用的 jsonl 我一行都沒自己開（兩個 reader 共查 6 行）；`lib/suitelock.js`、Trovara 的 `frontend\nginx.conf`、Playwright 的 error-context.md 沒人開；chrome-headless-shell 接 render.js 的實際行為沒人跑過。
delegated: `90-browser-bench.md`、`scripts\t3-conc.js`、`t4-ab-conc.js`、`lib.js`、`reqcount.js`、`t3-all.sh`、`out\t3\results.jsonl`、`out\t4\conc.jsonl`、`out\spec-table.md`、`out\t3\O1-32\fail*.png` — opus。
  `out\t2\results.json`、`results-font.json`、t2 的 9 張 PNG、`out\t1\` 的 2 張 PNG — sonnet。
  `90-headless-hang-scan.md` 與 2 行 transcript（c238c175…:2161／:2171、9cf97941…:4351）— sonnet。
  `scripts/render.js`、`lib/browser.js`（source 與 dist，內容相同）、`lib/reap.js`、`lib/pageload.js` — sonnet。
  `lib/suite.js`、`scripts/suite.js`（source 與 dist，內容相同）、`package.json`、`2026-11-03-suite-parallel.html` — sonnet。
  Trovara 的 `frontend\playwright.config.ts`、`vite.config.ts`、`docker-compose.yml`、`frontend\package.json`、`frontend\Dockerfile`、`src\routes\app\_layout.tsx` 等 DEV 命中處 — sonnet。
  `obscura-src\README.md` 與 `docs\`、agent-browser 的 `README.md` — sonnet。
  `2026-11-13-trovara-session-stall.md`、`2026-11-08-tester-army-e2e.md`、`plain-language.md`、三份記憶檔、git log — sonnet。
  4 行 transcript（581 秒的 render、三筆 E2E 逾時）與現場程序數 — sonnet。冷讀 — sonnet。
checklist: 1 bench 量法與數字 — answered（數字多數對得上原始檔，五處不符；伺服器端沒量）。
  2 最差的 diff PNG — answered（方框字、雜紋、標籤錯位親眼看到；「表格塌掉」沒看到）。
  3 hang-scan 與原始行 — answered，部分存疑（程序數的篩法看不到只印數字的輸出；3 個逾時檔有 2 個不是真的執行）。
  4 render.js 的開法與改動量 — answered。
  5 suite 的並行算法 — answered（612 秒那筆的細因沒找到）。
  6 Trovara 能否改打打包版 — answered（不能直接換，程式與至少 1 支 spec 靠 DEV）。
  7 Obscura 與 agent-browser 的自述 — answered。
  8 先前判決、白話規則、發版規則 — answered。
  補查：581 秒與三筆逾時在等什麼 — answered（推論成分已標）。
  cold read: 通過。
  context.md: 沒寫（沒有 session id，而且 hook 擋下判官的寫入）；該留的五條列在 Summary 第九節。
ask human:
  - q: 卡住的當下，你有沒有打開工作管理員，看到很多個 msedge 或 chrome？（這裡說的是沒有視窗、在背景跑的瀏覽器。）
    option: 有，看到上百個以上 → 第一步改成「先查出是哪個工具開了瀏覽器沒關」，查完再照原本的順序做
      pro: 你會先拿到一份清單，寫明哪個工具留下幾個沒關的瀏覽器。
      con: 其他改善會晚幾天才開始。
    option: 沒看，或只看到二三十個 (assumed)
      pro: 可以直接照這份判決的順序動手，不必先等調查。
      con: 如果當時其實有上百個，這次的改動不會讓卡住消失。
    reason: 紀錄檔只留下工具自己印出來的數字；卡住那一刻你螢幕上有幾個瀏覽器，沒有任何檔案記下來。
  - q: 你會不會讓八個以上的 agent 同時對同一個 Trovara 開發站做登入測試？（開發站是邊改程式邊看結果用的那個網站，不是正式上線的版本。）
    option: 會，而且常常 → Trovara 多加一步並排到最前面：測試改成打「打包好的版本」（把程式整理成上線用的檔案），不再打開發站
      pro: 同時登入的再多，每一個等的時間也不會從兩秒多拉長到三十秒以上。
      con: 有幾支測試靠開發站才有的快速登入，要先改寫；每次改完程式也要重新打包才能測。
    option: 不會，通常一次只跑一組 (assumed)
      pro: Trovara 的測試幾乎不用動，一次登入維持兩秒多。
      con: 哪天真的同時跑很多組，每組會慢到三十秒以上，要再回來改。
    reason: 這是你接下來打算怎麼用這台機器，沒有任何檔案寫著。

## 白話

不用換工具：現在的瀏覽器和測試工具留著用，最近的卡住不是「開太多背景瀏覽器」造成的。
好比餐廳出菜慢，問題不在客人多，而在廚房一次炒不了那麼多盤。我實際同時開了 32 顆瀏覽器去拍一張單純的網頁，機器 8 秒就全部拍完。但同樣 32 組一起登入 Trovara，每組就從 2 秒多拖到 24 至 81 秒，換哪一種瀏覽器都一樣慢。
三個候選都裝起來跑過。Obscura 畫出的畫面和真的 Chrome 差 3% 到 38%，沒另外給字型時中文全變方框。Lightpanda 只畫得出文字。agent-browser 能用也比較省字數，但它每開一個工作階段就多留一顆瀏覽器一小時，反而更占。
所以先做兩件事：替 fankeel 自己的整套測試設「同時最多 16 個」；多個 agent 要測 Trovara 時讓它們排隊。
接著補上一份判決已選、還沒動工的「整台機器一起算名額」。Trovara 現在不必改。
開太多瀏覽器以前確實發生過一次：沒關的累積到 583 個，11 月 10 日已經修好。

## Summary

### 一、把名詞換成動詞

「E2E 工具」拆成三件事：誰開瀏覽器、誰等伺服器、誰收尾。

| 誰 | 開幾顆 | 等伺服器的方式 | 收尾 |
|---|---|---|---|
| Trovara 的 Playwright 測試 | 1 顆，一次一支測試（`F:\ymlab\SBIR\ProjectWorkspace\Trovara\frontend\playwright.config.ts`:19、:22） | 每支測試最多等 60 秒（:17）；沒有 webServer，也沒有開跑前的檢查（:11-12 註明要人先確認） | 測試跑完自己關 |
| Playwright MCP | 每個開著的 Claude session 一個伺服器；bench 當時有 6 個（`90-browser-bench.md`:235） | 由 agent 自己判斷 | 伺服器跟著 session 活；現場量到 msedge 0 個，所以這 6 個目前沒有帶著瀏覽器 |
| fankeel 的 render.js | 每格一顆、逐格依序，失敗重試一次（`F:\ymlab\fankeel\scripts\render.js`:283、:295、:482） | 每格開瀏覽器前先探伺服器，最多 60 秒（:474-477） | finally 關瀏覽器，再依 profile 目錄找殘留；整趟上限 540 秒；殘留清單只認 msedge.exe 與 chrome.exe（`lib/reap.js`:14） |
| fankeel 全套件 | 約 26 個測試檔會開瀏覽器，全部在同一個池子 | 各測試自己處理 | 每檔上限 300 秒；整套沒有上限 |
| agent-browser（若採用） | 每個 `--session` 一個常駐程式加一顆瀏覽器（它的 README:52） | 由 agent 自己判斷 | 閒置一小時才收，或 agent 自己下 `close` |

「卡住」拆成「誰在等誰」：

- 使用者等套件：約 9 則抱怨裡有 2 則是套件那組死鎖或排隊。其餘是 skill、gate 停住，或在等使用者自己回答。
- 主線等審查員：上一份判決量到 49.5 分，原因是審查員在掃整顆磁碟。
- 32 組登入等同一個開發站：這次 bench 量到的就是這個。
- 工具等 fankeel 全套件：612 秒那筆是套件跑超過工具的 600 秒上限，被移到背景。
- 呼叫端等一個不結束的程序：11-06 那筆 581 秒，render.js 的圖在前一兩分鐘就寫完了，程序卻沒有結束（reader 的推論，早於 11-10 的修補）。

### 二、表一：工具 × 用途 × 實測結果 × 能不能用

| 工具 | 用途 | 實測結果 | 能不能用 |
|---|---|---|---|
| Playwright＋Edge／Chrome（現況） | E2E | 30 支真實 spec 過 28、3.7 分；並行 32 全過；單組登入 2.4 秒 | 是，留用 |
| 同上，經 Playwright MCP | agent 操作 | 14 天 126 次呼叫，沒有卡住；頁面快照約 24.4k 字元（估計值） | 是，留用 |
| 同上，fankeel 的 render.js 直接講 CDP | 截圖 | Edge 自己重拍 8 張有 7 張 0.00%；每顆 9 個程序、518 MB | 是，留用 |
| Obscura 0.2.6 | E2E | 27/30、3.3 分；Tab 焦點跑到 BODY；並行 32 四輪分別是 0/32、26/32、32/32（單一連線，中位 81 秒）、0/32 | 否 |
| Obscura | agent 操作 | 經 agent-browser 接時，8 次全在第一個指令逾時（第 9 次只見於報告） | 否 |
| Obscura | 截圖 | 帶字型仍差 3.7–38%；不帶字型中文全是方框；點狀背景變成雜紋；標籤掉到列的底部 | 否 |
| Lightpanda | E2E | 5/30、8.0 分；沒有 Windows 版，要用 Docker | 否 |
| Lightpanda | 截圖 | 只有沒樣式的文字和連結 | 否 |
| agent-browser 0.43.0 | E2E | README 裡沒有測試執行器，也沒有斷言 | 否 |
| agent-browser | agent 操作 | Windows 可用；熱指令 60–80 ms；快照約 7.9k 字元（估計值）；1 個 session 是 17 個程序、932 MB，8 個是 120 個、6.5 GB；共用一顆瀏覽器時每輪 8 個裡失敗 1–4 個，另有一輪 0/8 | 部分：單一 agent 想省字數可以自己試；不解卡，也不收進 fankeel |
| chrome-headless-shell | 截圖 | 每顆 4 個程序、320 MB；靜態頁 32 張 1.4–2.1 秒（Edge 7.6–8.4 秒）；冷啟動 0.5–0.64 秒，比 Edge 的 0.2 秒慢；沒有和 Edge 比過像素 | 部分：列選配 |
| chrome-headless-shell | E2E | 並行 32 全過，每組中位 24.3 秒（Edge 32.4 秒） | 部分：Playwright 本來就能指定它 |

直接回答「有沒有能取代 Playwright E2E 的東西」：

- E2E 流程測試：否。
- agent 操作網站：部分。agent-browser 可以當省字數的選配，但它每個 session 比 Playwright 開的 Edge 多 8 個程序。
- 像素截圖：否。同為 Chromium 的 chrome-headless-shell 是唯一「部分」。

Obscura 的截圖還有一個實際風險。Trovara 手機寬度那張，Edge 的畫面裡有一欄被擠成一兩個字一行。Obscura 的畫面裡那一欄是寬的。用 Obscura 審畫面，會看不到使用者真的會遇到的版面問題。

### 三、表二：卡住的候選原因 × 證據 × 成立與否

| 候選原因 | 證據 | 成立與否 |
|---|---|---|
| 同時開太多 headless 瀏覽器 | 32 顆 Edge 是 288 個程序、16.8 GB，靜態頁仍 32/32、8.4 秒；實際量到最多 27 個，其中使用者自己的 Chrome 約 18 個；現場 msedge 0 個 | 不成立（近 14 天） |
| 瀏覽器開了沒關、越積越多 | 11-10 以前 render.js 留下 583 個 Edge，已在 0.218.0 修掉 | 曾經成立，已修 |
| Playwright E2E 本身卡住 | `workers: 1`；最慢 40.9 秒；沒有啟動逾時；真正的 60 秒逾時只找到 1 次，是點連結時等換頁結束，單獨重跑 2.9 秒就過 | 不成立 |
| Playwright MCP 卡住 | 126 次呼叫，沒有卡住 | 不成立 |
| 很多組同時打同一個 Trovara 開發站 | 1 組 2.4 秒、8 組 6.4 秒、32 組中位 24–81 秒；同樣 32 組打靜態頁是 1.1–6.6 秒；伺服器端沒量 | 成立，但只在多組同時跑時 |
| fankeel 全套件並行太高 | 預設並行是核心數減一；約 26 個開瀏覽器的測試檔沒有另外限流；上一份判決量到撞車時 2,282 秒，平常 295–371 秒 | 成立 |
| NAS 即時同步 | 上一份判決的頭號嫌疑；這次沒有新證據 | 未定 |
| 等的是流程不是機器 | 約 9 則抱怨沒有一則在講瀏覽器；我請 reader 開的那一則是「8 份那組卡死了」，講的是套件 | 成立 |

直接回答「是不是開太多 headless 網頁」：不是。最硬的證據不是掃描，是壓力測試。同時開的量是實際看過的十倍，機器照樣在 8.4 秒內拍完。

### 四、抽查到的不符（照實列）

1. brief 說「全部共用一個 serve 時 0/32」。原始檔有兩種共用法：一條連線開 32 個 context 是 32/32，但最慢，中位 81.4 秒（results.jsonl:16）；32 條連線接同一個 serve 才是 0/32（:17）。
2. brief 說失敗是「靜默空白頁」。我看了 `F:\tmp\browser-eval\out\t3\O1-32\fail0.png`：登入頁填好帳號密碼，密碼下方有一行紅字錯誤。那是登入被拒，不是空白。6 張失敗圖裡 reader 說另 3 張是空白，那 3 張我沒開。
3. 成功的定義只有「網址離開登入頁、而且存了一張圖」（`F:\tmp\browser-eval\scripts\t3-conc.js`:18-19），沒有檢查畫面內容。32 組全用同一個 admin 帳號（:15-16）。所以 Edge 的 32/32 也不保證每張圖內容正確。
4. 「每個 session 24–94 秒」把中位數（24.3 秒）和最大值（94.0 秒）混在一起。各引擎的中位數是 24.3–81.4 秒。同一流程單獨跑是 2.35 秒。
5. 「165 個請求、6.4 MB」沒有原始檔，只印在主控台。
6. agent-browser 的「120 個程序、6.5 GB」是結束時依程式名抓的快照；同一輪的取樣器峰值只有 3,435 MB。報告的表裡漏了一輪 0/8。
7. 記憶體是各程序 working set 的加總，共用的頁面會重複算。報告沒有說明，所以 GB 數是上限。
8. 截圖那段說「表格塌掉」。最差的三組裡沒看到；Trovara 那張 Obscura 的表格是完整的。那一組兩邊的資料狀態也不同，Edge 還在載入，9.47% 不是乾淨的比較。
9. hang-scan 說有 4 筆「Test timeout of 60000ms」，列了 3 個檔。其中 2 個檔只是 `cat` 出一份 TODO 的文字，真正的執行只有 1 筆。它說「沒有任何程序清單出現 10 個以上瀏覽器」，但它的篩法看不到只印一個數字的輸出，上一份判決的 27 就是這種。它也看不到沒有回傳結果的卡死。

這九處都不推翻結論，但有兩個後果。Obscura 並行失敗的原因沒有查清，只能說「不可靠」，不能說「會出空白頁」。伺服器端完全沒量，所以不能說慢的是 vite。同一個瀏覽器開 32 個 context 反而更慢（68.5 秒對 45.9 秒），可見瀏覽器端的開法也有份。

### 五、借來的做法，以及為什麼收斂到這個 pick

- **資料庫連線池**：池子有大小上限、閒置逾時、漏接偵測。把「一顆瀏覽器」當「一條連線」。數字支持設上限：8 組同時跑是 7.6 秒做完，每秒約 1.06 組；32 組同時跑是 45.9 秒，每秒約 0.70 組。照這個算，分 4 批各 8 組約 30 秒，比一次全上快（這一步是我的推算，沒有實跑）。32 組共用一顆時單是登入就超過 Trovara 每支測試的 60 秒上限。這就是上一份判決第三步的「全機名額」，這次只多一條：render.js 開瀏覽器前也要拿名額。
- **Selenium Grid 的 session 配額**：超過配額的排隊，不是失敗。與上一條是同一個機制，不另做。
- **CI 的 service container 與 health check**：服務回報健康之後工作才開始。fankeel 的 render.js 已經有，每格都探。Trovara 的 E2E 沒有，compose 的 frontend 服務也沒有 healthcheck，而且每次啟動都先跑 `npm install`。這是 Trovara 的選配小改，不是這次卡住的原因。

各選項的去留：

- A（換引擎）否：見表一。
- B（換驅動層）否：agent-browser 讓每個 session 的程序數從 9 變 17，還多一個閒置一小時的常駐程式。
- C 只留「設並行上限」。「一次只開一顆、多 context」不做，因為對忙碌的伺服器反而慢，而 render.js 本來就一次只活一顆。「截圖改用 chrome-headless-shell」降為選配：逐格拍時冷啟動反而慢 0.3 秒，也還沒比過像素。
- D 只留「並行上限」。「E2E 改打打包版」現在不做：Trovara 一次只跑一組，登入 2.4 秒；而且版面守衛在開發模式直接放行（`frontend\src\routes\app\_layout.tsx`:21），登入頁的快速登入只在開發模式出現，`dev-quick-login.spec.ts` 換過去會直接紅。
- E 是底。這份判決沒有推翻上一份，只是用實測把「不換瀏覽器」從推估變成量過。

關於「fankeel 長成一整套」的方向：這份判決把 agent-browser 留在 fankeel 之外，照約定要提一句。fankeel 已經自己用 CDP 開瀏覽器、做操作步驟。agent-browser 值得借的是「給 agent 看的精簡頁面快照」這個做法（約 7.9k 對 24.4k 字元，估計值），不是它的執行檔。這是方向，不是現在要做的事，也不違反零依賴。

### 六、先後步驟與改動位置

| 順序 | 改什麼 | 在哪裡 | 類別 |
|---|---|---|---|
| ① 現在 | 加 `"concurrency": 16` | `F:\ymlab\fankeel\.fankeel\suite.json`:1-5（目前只有 nightly 一段） | 設定，不必發版 |
| ② | 套件減半時把別的專案的活 session 也算進去；大核心數機器給預設上限 | `F:\ymlab\fankeel\lib\suite.js`:70-76（只讀自己專案的登記）、:82-86（沒指定時以核心數減一為底）、:226-244（讀上限的地方）；`package.json`:11（測試指令沒有並行上限） | patch（修 bug；上一份判決已定） |
| ③ | 全機名額；開瀏覽器前先拿、收尾時還 | `F:\ymlab\fankeel\scripts\render.js`:482（CDP 路徑唯一開瀏覽器的地方）、:283-297（逐格迴圈）；現有的全機鎖在 `lib\suitelock.js`（上一份判決引 :24，這次沒人開）。reader 估 40–70 行，要處理失效的鎖 | minor（新功能） |
| ④ | Trovara 現在不改 | 維持 `playwright.config.ts`:22 的 `workers: 1` | 不屬 fankeel 發版 |
| ⑤ 選配 | 接受 chrome-headless-shell | `scripts\render.js`:177-183 與 :238（`--headless=new` 寫死）、`lib\browser.js`:44-48（搜尋路徑）、`lib\reap.js`:14（殘留清單要加名字）。reader 估 15–30 行，另要動 render-browser、render-reap、reap 等測試。前提是先和 Chrome 比過像素 | minor |
| 不做 | 一趟共用一顆瀏覽器 | reader 估 60–100 行，要把 render.js :462-589 的開與關拆開 | — |

這份判決本身只動文件，依發版規則是 patch。

Trovara 若第二題答「會」，最小改動是四處（reader 的估計）：

- `frontend\vite.config.ts`:40-42：preview 區塊補上 `/api` 的轉送，約 8 行。現在沒有，打包版會連不到後端。
- `frontend\playwright.config.ts`:26：baseURL 改讀環境變數，1 行。
- `docker-compose.yml`:275-300：加一個跑打包版的服務，約 15 行。前端的 Dockerfile 已經有 nginx 階段可以沿用，但 port 對應要先查。
- 測試：`dev-quick-login.spec.ts` 在打包版跳過；`auth-2fa.spec.ts`、`api-key.spec.ts` 重看。

還有兩個沒量過的嫌疑，都在開發站這一側：`vite.config.ts`:32 每 300 ms 輪詢整個原始碼目錄；compose :290-292 每次啟動都跑 `npm install`。

### 七、使用者現在就能做的

1. 在 `F:\ymlab\fankeel\.fankeel\suite.json` 加一行 `"concurrency": 16`，或每次跑套件帶 `--concurrency 16`。這是上一份判決的建議，檔案裡現在還沒有。
2. 多個 agent 要測 Trovara 時，一次只放一組去跑 E2E。一組登入 2.4 秒；八組同時是各 6.4 秒；三十二組同時會撞到每支測試的 60 秒上限。
3. 上一份判決的第一步（把一直變動的資料夾移出 NAS 即時同步）仍是整機卡的頭號嫌疑。還沒做的話先做那個。

不必去殺瀏覽器。reader 現場量到的是 chrome 18 個（使用者自己的）、node 23 個、msedge 0 個。

### 八、各 reader 找到什麼，以及我的抽查

- **bench 量法（opus）**：程序樹從 bench 自己的 node 往下走，不靠程式名，所以不會算到使用者的 Chrome。我開了 `scripts\lib.js`:49-54 與 :62，相符：每 250 ms 取樣，取峰值。results.jsonl 第 3、8、13–17、19–21、30–33 列我逐列看過，與報告的表一致。第四節第 1–7 點多數由這位 reader 指出，其中 fail0.png 我親眼看過。
- **截圖（sonnet）**：最差三組是 38.50%、19.37%、9.47%。我看了 `F:\tmp\browser-eval\out\t2\todo-gap-1920x1080-obscura-cdp.png`：中文全是方框，點狀背景變成雜紋，`land` 與 `stage-agents` 標籤掉到列底。也看了 `trovara-dash-390x844-edgeA.png` 與 `-obscura-cdp.png`，與 reader 說的一致：擠成窄欄的是 Edge 那張。
- **hang-scan（sonnet）**：我開了掃描檔 :9-13、:26-28、:66-68、:88-91，與 reader 的轉述相符。reader 開了 612 秒那筆（確實是 600 秒逾時後移到背景）與一則抱怨。掃描檔沒有給程序清單的引用行，所以那一項無從抽查。
- **render.js（sonnet）**：source 與 dist 內容相同。我開了 :177-183、:283-297、:474-483 與 `lib\reap.js`:14，相符。記憶檔說的「0.198.0 起忽略」指的是 `--session`；render.js 仍然先讀 FANKEEL_BROWSER（reader 引 `lib\browser.js`:37）。
- **suite（sonnet）**：沒有預設並行數；node 自己的預設是核心數減一，這台是 127。我開了 `lib\suite.js`:66-86、:222-255 與 suite.json，相符。只限瀏覽器測試的上限不能放在 suite.js，因為它不知道哪些檔會開瀏覽器。
- **Trovara（sonnet）**：我開了 `playwright.config.ts`:9-42 與 `_layout.tsx`:10-27，相符。:16 的註解就寫著「e2e 打的是 vite dev」。
- **上游文件（sonnet）**：Obscura 自述是「給 AI agent 與爬蟲用的 headless 瀏覽器」，並承認長尾 CSS、合成效果、字型點陣化可能與 Chromium 不同（我開了它的 README:283-287）。同一條 CDP 連線上的頁面會把 JavaScript 排成一列執行。agent-browser 的 README:52 我開了，與 reader 引的一致。
- **先前判決與規則（sonnet）**：我開了 11-13 那份的 :76-86、:190-226，與 11-08 那份的 :172-178，相符。
- **補查（sonnet）**：581 秒那筆的指令後面接了 `| tail -15`，結果是空的；圖檔在前一兩分鐘就寫完，所以是程序沒結束。唯一真正的 E2E 逾時在 `ils-chain.spec.ts`:111。這一位引的 transcript 行我沒有開。

### 九、沒做到的，以及該留進 context.md 的五條

沒做到：伺服器端的量測（容器 CPU、vite 每個請求的時間、登入 API 的延遲）；chrome-headless-shell 與 Chrome 的像素比對；`@playwright/mcp` 共用模式；上一份判決的 patch 是否已有人在別的分支動工（我只確認 main 上 `lib/suite.js`:70-76 還是舊邏輯）。

我寫不進 context.md，請 controller 代記：

1. 32 顆 Edge 同開是 288 個程序、16.8 GB，靜態頁 8.4 秒、32/32 — `F:\tmp\browser-eval\out\t3\results.jsonl`:20、:13
2. Trovara 登入流程 1／8／32 組的中位數是 2.35／6.42／32.4 秒 — 同檔 :3、:8、:13
3. render.js 的 `--headless=new` 寫死；殘留清單只認 msedge.exe 與 chrome.exe — `scripts/render.js`:178、`lib/reap.js`:14
4. 套件減半只讀自己專案的登記；suite.json 還沒有 concurrency — `lib/suite.js`:70-76、`.fankeel/suite.json`:1-5
5. Trovara 的版面守衛在開發模式直接放行，E2E 靠這個 — `F:\ymlab\SBIR\ProjectWorkspace\Trovara\frontend\src\routes\app\_layout.tsx`:21

```chartroom
{"chartroom":1,"title":"E2E 一次登入的等待鏈","root":"main"}
{"view":"main","title":"E2E 一次登入：誰在等誰","dir":"LR"}
{"node":"a1","in":"main","label":"測試程式開一顆瀏覽器（Trovara 一次只跑一支）","lane":"等待的順序","to":["b1"]}
{"node":"b1","in":"main","label":"瀏覽器向開發站要登入頁：約 165 個請求、6.4 MB","lane":"等待的順序","to":["c1"]}
{"node":"c1","in":"main","label":"Docker 裡的開發站與後端回應：同時來的組數越多，每組等越久","lane":"等待的順序","to":["d1"]}
{"node":"d1","in":"main","label":"網址離開登入頁後截圖：1 組 2.4 秒、8 組 6.4 秒、32 組 24–81 秒","lane":"等待的順序"}
{"node":"f1","in":"main","label":"不換瀏覽器：32 顆同開，靜態頁照樣 8.4 秒拍完","lane":"這次的處置","to":["a1"]}
{"node":"f2","in":"main","label":"全機名額：同時只放少數幾組去打開發站，其餘排隊","lane":"這次的處置","to":["c1"]}
{"node":"f3","in":"main","label":"要長期多組同測時，才改打打包好的版本","lane":"這次的處置","to":["c1"]}
```

## 人類的回答

answered: 2026-11-13T16:02:01.394Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 卡住的當下，你有沒有打開工作管理員，看到很多個 msedge 或 chrome？（這裡說的是沒有視窗、在背景跑的瀏覽器。） | 沒看，或只看到二三十個 | 有，看到上百個以上 | 第一步改成「先查出是哪個工具開了瀏覽器沒關」，查完再照原本的順序做 |
| 你會不會讓八個以上的 agent 同時對同一個 Trovara 開發站做登入測試？（開發站是邊改程式邊看結果用的那個網站，不是正式上線的版本。） | 不會，通常一次只跑一組 | 會，而且常常 | Trovara 多加一步並排到最前面：測試改成打「打包好的版本」（把程式整理成上線用的檔案），不再打開發站 |
decision: 照 有，看到上百個以上 → 第一步改成「先查出是哪個工具開了瀏覽器沒關」，查完再照原本的順序做；照 會，而且常常 → Trovara 多加一步並排到最前面：測試改成打「打包好的版本」（把程式整理成上線用的檔案），不再打開發站

