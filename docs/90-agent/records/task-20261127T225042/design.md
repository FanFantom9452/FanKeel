# design — 從 PM 視角重設 station：一條需求線 R1 → 元件 → 任務 → 程式碼 → 證據

## Situation

誰：你一個人。station 是個人用的工具，不是團隊系統，也不另設角色。它是「各專案任務的集中管理器」。你同時在多個專案開 session，自己當 PM：你定需求，然後要看架構、任務拆解、每段程式做了什麼和為什麼（像工程師跟你解釋那樣），還有驗收怎麼被證明。另外也要看花費、回顧、成本和任務卡的完成度。

什麼時候打開：
- 回到電腦前，想知道各專案現在有哪些任務、各在哪一站、完成多少、花了多少。
- 有 gate 在等你批准：批准前要看這個需求到目前為止的整條線，不是只看這一站的報告。
- 任務做完以後回顧：最後花了多少、做成什麼、證據在哪。

User stories（每條附驗收條件）：
- US1 首頁打開，我就看到每個專案的任務卡，卡上有所在的站、完成度（plan 任務 n/m）和花費。驗收：一張有 plan 的進行中任務卡同時顯示站別、n/m、token；n/m 和 `ledger.js show` 一致，token 和 `/station/v3/spend` 一致。
- US2 進到任務頁，我看到一條需求線：每個需求編號（R1、R2…）→ 元件 → plan 任務 → commit → 證據。驗收：點 R1，就列出它對到的 plan 任務、每個任務的 commit 範圍和證據行；有一段沒對到時，那一格寫「缺」，不留白。
- US3 看到某個任務的程式改動時，旁邊有工程師式的說明：做了什麼、為什麼這樣做。驗收：每個做完的 plan 任務都有一段「做了什麼／為什麼」，文字取自 plan 任務的目的和 commit message，並附 path:line。
- US4 在 gate 上，這一站的報告出現在需求線上它的位置，前面幾站的摘要也在。驗收：plan 站的 gate 頁不用換頁，就看得到 survey、design 的四行摘要和 plan 這站要你決定的事。
- US5 任務結束後可以回顧成本。驗收：完成的任務卡顯示總 token、各站 token，並連到 retro 和 record。

Q1. 各專案現在有哪些任務、各在哪一站、完成多少、花了多少？
Q2. 這個需求（R1）做到哪了：對到哪些任務、哪些 commit、哪些證據？哪裡還缺？
Q3. 這個任務的程式做了什麼、為什麼這樣做？
Q4. 這個 gate 要我批准什麼？前面幾站說過什麼？
Q5. 這個任務總共花了多少，花得值不值得？

volume: now 131 · year 1,600 · payload 41,787 B — now：本 repo docs/90-agent/records 裡的 task 紀錄（11 月起算），另有 664 個 session 檔；year：131 × 12；payload：curl `/station/v3/sessions?limit=100`。單一任務的需求線：40 份歸檔 plan 的 Coverage 表中位數 5 列，最多 20 列
budget: 首屏 1000 ms 內畫出任務卡，payload 不超過 200 KB；需求線點開一個任務才載，一次只載一個任務
confirmed: 對，照這樣 — 使用者確認了情境（一人用、Q1–Q5、US1–US5、規模和預算）
mockup: sketches 4 layout · phone 305 — 使用者：「先看四個方向；加畫手機版；只看排版」
precedent: Linear — https://linear.app/docs/projects — 看得到：一列一個專案，帶健康度、進度和負責人，點進去看專案的 issue 與 update — 不同：我們一人用，不要負責人與提醒，多一欄 token 花費
precedent: GitHub Projects — https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/customizing-the-table-layout — 看得到：表格視圖可依欄位分組，分組標題列出加總；同一份資料可切成看板 — 不同：我們的「狀態」是固定的七站，不是自訂欄位
example: ReqView — https://reqview-homepage.netlify.app/blog/2017-09-13-tips-requirements-coverage-gaps — 看得到：需求追溯表裡沒有 verifies 連結的需求會被標成缺口 — 不同：我們的連結從 plan、ledger、commit、證據自動來，不手填
example: Devin — https://docs.devin.ai/product-guides/session-insights — 看得到：一個 session 的花費卡和依時間上色的時間軸 — 不同：我們以站為單位，不是以訊息為單位
research: .fankeel/build/task-20261127T225042/research-pm-tools.md

sketches:
A 專案總表 — 繞著專案組織；進出：一列一個專案，點開展成該專案的任務列，再點任務進需求線；第一眼最大：專案表（站別分布、plan n/m、token、上次以來變了什麼）；借：Linear
B 站別看板 — 繞著任務所在的站（狀態）組織；進出：一欄一站、一張卡一個任務，點卡從右側拉出需求線抽屜；第一眼最大：七欄看板；借：GitHub Projects
C 待我決定 — 繞著你要做的動作組織（批准 gate、補缺口、回顧花費）；進出：三個動作分區，點一列直接跳到那條需求線上的那一段；第一眼最大：「等你批准」清單，每列帶需求線縮圖（R1 ●●○ 缺）；借：不借
D 維持現狀 — 現在的 v3 首頁與任務頁不動，任務卡加 plan n/m，任務頁分頁加一個「需求線」

gate B: 都不對 — 使用者：「完蛋 我覺得要不然先暫停 因為我覺得整體太難用了 應該是一開始的畫面排版方向不夠好 你可以設計成 內部管理作業系統嗎 左手邊有 TAB」

## Loading

- 任務卡清單沿用 `/station/v3/sessions`，一次 100 張，加上 cursor 往後翻；首屏只抓第一頁（量到 41,787 B）。
- 需求線一個任務一次：點開任務卡才抓 `/station/v3/s/<id>/thread`（新的 route）。一個回應裝一個任務的需求列、每列的 plan 任務、commit 範圍、證據行和各站摘要。以中位數 5 列、最多 20 列來估，一個回應應該在 50 KB 內。
- 報告本文不放在 thread 回應裡：點開哪一站才抓那一站的 html，用鄰居任務的共用渲染器。

## Situation

（第二輪，gate B 四張都不對之後重寫）誰、什麼時候打開、US1–US5 與上一份相同：你一個人用，station 是各專案任務的集中管理器。這一輪多一條版面限制，是使用者說的：整個 station 做成「內部管理作業系統」，左手邊有一排固定的 tab；上一輪四張都太難用，因為第一個畫面的排版方向就不對。

Q1. 各專案現在有哪些任務、各在哪一站、完成多少、花了多少？
Q2. 這個需求（R1）做到哪了：對到哪些任務、哪些 commit、哪些證據？哪裡還缺？
Q3. 這個任務的程式做了什麼、為什麼這樣做？
Q4. 這個 gate 要我批准什麼？前面幾站說過什麼？
Q5. 這個任務總共花了多少，花得值不值得？

volume: now 131 · year 1,600 · payload 41,787 B — 同上一份：records 裡的 task 紀錄、131 × 12、curl `/station/v3/sessions?limit=100`
budget: 首屏 1000 ms 內畫出任務卡，payload 不超過 200 KB；需求線點開一個任務才載，一次只載一個任務
confirmed: 再畫四個方向，全部用左側 tab 的內部管理系統外框 — 使用者：「你可以設計成 內部管理作業系統嗎 左手邊有 TAB」「再畫四個方向」
mockup: sketches 4 layout · phone 305 — 使用者：「再畫四個方向」（粗細與手機沿用上一份：只看排版；加畫手機版）
precedent: Linear — https://linear.app/docs/initiatives — 看得到：左側欄的 Initiatives 分頁彙總每個專案的 on track、at risk、off track，並畫每個專案的完成曲線 — 不同：我們第一畫面就放進度，進度是七個固定站的位置，還要同時放花費
precedent: Plane — https://docs.plane.so/core-concepts/analytics.md — 看得到：左側欄的 Analytics 分頁計算各狀態的專案數，列出 Active Projects 和進度 — 不同：我們一人用、在本機，花費以每站 token 計
example: Plane — https://docs.plane.so/work-items/work-item-details.md — 看得到：打開工作項目可以看到子項目進度條、關聯，以及 Development 區的分支、commit、PR — 不同：我們的證據是各站的 handoff 和 commit，沒有 PR 和審查者
example: Vercel — https://vercel.com/docs/pricing/manage-and-optimize-usage — 看得到：左側欄的 Usage 分頁預設顯示全部專案，可以依專案拆開看花費 — 不同：我們的花費是每站 token，按任務累加
example: Odoo — https://www.odoo.com/documentation/18.0/applications/services/project/project_management/project_dashboard.html — 看得到：只借結構，單一專案儀表板把完成任務數、百分比和成本放在同一頁 — 不同：我們跨多個專案，成本是每站 token
research: .fankeel/build/research/2026-11-28-sidebar-first-screen.md

sketches (round 2):
E 物件分頁 — 繞著物件組織：左側 tab 是 專案、任務、需求、Commit、證據、花費，每個 tab 是一張可篩選的表；進出：點 tab 換表，點一列從右側開詳情；第一眼最大：任務表（專案、站、n/m、token）；借：Plane
F 時刻分頁 — 繞著時刻組織：左側 tab 是 今天、等我批准、進行中、已完成與回顧、花費；進出：點 tab 換時段，點一列進到任務頁的需求線；第一眼最大：「今天」的 KPI 列加上等你批准清單；借：Linear
G 專案分頁 — 繞著專案組織：左側 tab 是一個專案一個，專案裡面再分 概要、需求線、任務、架構、花費；進出：先選專案，再在專案內換子分頁；第一眼最大：所選專案的需求線矩陣（R × 任務、commit、證據，缺的標紅）；借：不借
D 維持現狀 — 沿用第一輪的 sketch-D.html，不重畫
direction: E 物件分頁 — 使用者：「E 物件分頁 (Recommended)」（sketch-E.html）

## Use

- When 回到電腦前，你（一人用的 PM）wants to 在「任務」tab 一張表看完各專案的任務、站別、plan n/m 和 token, so that 不用一個個 session 點開就知道哪裡在動、哪裡停了。
- When 點開一個任務，你 wants to 在右側詳情看到需求線 R1…Rn 對到的任務、commit、證據, so that 一眼看出哪個需求還缺什麼。
- When 看某個 plan 任務的程式，你 wants to 讀到「做了什麼／為什麼」和 path:line, so that 不讀 diff 也懂工程師為什麼這樣改。
- When 有 gate 在等你，你 wants to 在同一個詳情裡看到這站要你批准什麼、前幾站說過什麼, so that 批准前不用切頁。
- When 任務做完，你 wants to 看總 token 和各站 token 對上同類中位數, so that 判斷這次花得值不值得。

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when | scenes |
|---|---|---|---|---|---|---|---|---|
| F1 | 你（一人用） | 看各專案任務的站、n/m、token | 1 打開 station | `new:pm-tasks` 任務 tab | new: 左側 tab 外框＋任務表；merged: v3 首頁的在跑／最近結束 | task-table | 任務表列出跨專案任務，每列有站、n/m、token；不用點 | none |
| F2 | 你（一人用） | 查 R1 做到哪、缺什麼 | 1 點任務列 2 看需求線 | `new:pm-tasks` 任務 tab | new: 右側詳情的需求線區 | detail-thread | 需求線矩陣列出 R1…Rn × 任務、commit、證據，缺的格標「缺」 | none |
| F3 | 你（一人用） | 讀某任務的程式做了什麼、為什麼 | 1 點任務列 2 看程式區 | `new:pm-tasks` 任務 tab | new: 右側詳情的程式區 | detail-code | 每個 commit 一行「做了什麼」加一行「為什麼」與 path:line | none |
| F4 | 你（一人用） | 批准一個 gate | 1 點「等你批准」篩選 2 點任務列 3 按去批准 | `new:pm-tasks` 任務 tab | new: 右側詳情的 gate 區；merged: v3 gate 頁的四行摘要 | detail-gate | gate 區顯示要你批准什麼和前幾站摘要，`data-action="approve"` 按鈕在第一眼 | none |
| F5 | 你（一人用） | 看這個任務花得值不值得 | 1 點任務列 2 看花費區 | `new:pm-tasks` 任務 tab | new: 右側詳情的花費區 | detail-spend | 花費區顯示總 token、各站 token 和同類中位數 | none |

任務表欄位：

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| 任務 | 手機推播失敗時重試三次再放棄 | 120 字的 task 句（從 PM 視角重設 station：一條需求線 R1 → 元件 → 任務 → 程式碼 → 證據…） | 0：空狀態「還沒有任務」／1／131 列，一頁 100 列加 cursor |
| 專案 | fankeel | SBIR-ProjectWorkspace | 32 個專案 |
| 站 | build（七段條第 4 段） | land | — |
| plan n/m | 3/5 | 0/20；沒有 plan 時「—」 | — |
| token | 980K | 12,400K | 0 → 「0」 |
| 需求線 | 缺 1 | 缺 20 | 0 缺時不顯示 |

需求線矩陣欄位：

| field | typical | extreme | 0 / 1 / many rows |
|---|---|---|---|
| R 編號＋需求句 | R1 推播失敗要重試 | R20，需求句 80 字 | 0：design 前沒有需求，顯示「design 站之後才有需求線」／1／20 |
| 任務 | T1, T2 | T1…T9 | 0 → 「缺」 |
| commit | 3 | 40 | 0 → 「缺」 |
| 證據 | ✔ verify 行 | 5 行 | 0 → 「缺」，紅色 |

| 區塊 | Q |
|---|---|
| shell-nav（左側 tab：專案、任務、需求、Commit、證據、花費；設定在底部） | Q1 |
| task-filters（進行中／等你批准／停了沒收／全部，加專案、站、排序） | Q1、Q4 |
| task-table | Q1 |
| detail-gate | Q4 |
| detail-thread | Q2 |
| detail-code | Q3 |
| detail-spend | Q5 |
| phone-shell（305 寬：底部 tab、表格改卡片、詳情改全頁） | Q1 |

## Approach

把 station 換成左側 tab 的內部管理系統外框（E 物件分頁），並讓 design、plan、commit、ledger、證據都帶同一個需求編號 `R<n>`，新的 `lib/thread.js` 讀這些編號，把 R → 元件 → 任務 → commit → 證據 串成一條線，給任務右側的詳情用。

| file | change | dispatch |
|---|---|---|
| skills/fankeel-design/SKILL.md, skills/fankeel-plan/SKILL.md, skills/fankeel-verify/SKILL.md | 承諾帶 `R<n>`；Coverage 加 R 欄；plan 任務帶 `**Covers:**`；證據列加 R 欄 | implementer, opus |
| lib/plantasks.js, scripts/ledger.js | lint 檢查 R 與 Covers；brief 印 Covers；complete 對有 Covers 的任務要求 --range | implementer, opus |
| scripts/commit.js | `--req` 寫 `Fankeel-Req:` trailer | implementer, opus |
| lib/thread.js（新） | 從 spec、plan、ledger、git trailer、證據組出一個任務的需求線 | implementer, opus |
| scripts/station.js, lib/station-v3-card.js | `/station/v3/tasks`、`/s/<id>/thread`、`/threads` 三個 route | implementer, opus |
| station-ui/src/v3（新外框、任務表、詳情、專案／需求／Commit／證據／花費 tab、305 版） | 照 mockup 做 | implementer, opus |
| .fankeel/render.json, docs/02-architecture/users.md, docs/01-guide/station.md | 加 `pm-tasks`、`pm-tasks-305` 頁和 Scale 列；說明新外框 | implementer, sonnet |

proves it done: `tests/thread.test.js` — fixture 任務的 spec 有 R1–R3，plan 只蓋 R1、R2，R1 有帶 trailer 的 commit 和證據；thread 回傳 R1 完整、R2 證據「缺」、R3 任務「缺」。現在沒有 lib/thread.js，所以會失敗。產出物檢查：render 出來的 `pm-tasks` 任務表上的 n/m，要等於同一個任務 `ledger.js show` 的 n/m。Budget：1,600 個任務的 fixture，`/station/v3/tasks` 第一頁 ≤ 200 KB。
against the map: .fankeel/map.md 的 lib/station.js、scripts/station.js、station-ui/ 列 — 是在上面加東西，沒有衝突
unverified: 鄰居任務的共用渲染器（task-20261127T211413）還沒落地；在它落地之前，報告本文用純文字顯示
spec: docs/90-agent/plans/2026-11-28-pm-station-design.md
mockup: .fankeel/build/2026-11-28-pm-station/mockup.html
compare: .fankeel/build/2026-11-28-pm-station/compare.html
quality: polish — .fankeel/build/task-20261127T225042/mockup-review.md
costliest: 需求、Commit、證據 三個跨任務 tab（要掃過每個任務的需求線，並多一個 /threads route） — 沒有這三個 tab，你只能在單一任務的右側詳情裡看需求線、commit 和證據
mockup 還沒修的檢查（要不要進 tune loop 由你決定）：
- task-table：一頁 100 列，不是 20 列（照 design 的 cursor 設計，保留）；第一欄是狀態而不是任務名，也沒有固定欄
- phone-shell：「更多」選單（Commit、證據、設定）沒有畫
- shell-nav：收合後的圖示列、密度設定、`?` 快捷鍵說明都沒有畫
- detail：在 1180 寬以下是固定的 aside，不是帶 focus trap 的 dialog
- detail-gate、detail-code、detail-spend：沒有 loading／skeleton 狀態
- task-filters：32 個專案的下拉只畫了收合的樣子

## Design review

- 1 `ledger.js lint` 不存在 → kept: 它存在，scripts/ledger.js:73 的 VERBS 有 lint
- 2 build 每次都寫 range 沒有保證 → fixed: §1 改成 `ledger.js complete` 對有 Covers 的任務要求 --range
- 3 commit.js 怎麼知道 Covers → fixed: §1 加上 `ledger.js brief` 印出 Covers，commit.js 用 `--req`
- 4 verify skill 沒列、跨需求的列沒規則 → fixed: §1 列出 skill，R 欄可以放多個 id，`-` 表示跨需求
- 5 改字保留 id 無法檢查 → fixed: 改成作者負責保留，lint 不偵測改名
- 6 lib/mdhtml.js 不存在 → fixed: §4 寫明鄰居落地前先用純文字
- 7 sessions 不是任務 → fixed: §4 新增 `/station/v3/tasks`，同一個 stamp 的 session 合成一列；n/m 和缺 n 不用 git 就算得出來
- 8 50 KB 沒有出處 → fixed: 改成用 20 個 R 的 fixture 測試，並設每個 R 最多 20 個 commit
- 9 跨兩個目錄的元件 → fixed: 一列可以有兩個元件標籤；沒有列檔案就顯示「未列檔案」
- 10 spec 沒有 R 的新任務 → fixed: 一列「spec 沒有 R 編號」，標成缺
- 11 其他 tab 沒有欄位 → fixed: §3 寫了 專案、花費、需求／Commit／證據 的內容
- 12 305 沒有出處 → fixed: 出處是 render.json 最窄的手機頁，並加 pm-tasks-305
- 13 舊任務頁的分頁被丟掉 → fixed: 詳情連到現有的 v3 任務頁，那些分頁保留；docs/01-guide/station.md 加進要改的檔
- 14 source_of_truth 指向 build 檔 → fixed: 改指向 spec 本身和 mockup，並寫明什麼時候改成 current
- design-review: 14 items, 13 fixed
upstream: none

```json gate
{
  "plain": {
    "done": "我寫了使用情境，畫了兩輪草圖；你選了 E 物件分頁，我畫了完整 mockup，寫了 spec，派 reviewer 審過一次。",
    "result": "做法是讓每一站都帶 R 編號，再用 lib/thread.js 把需求、任務、commit、證據串成一條線，放進左側 tab 的新外框。",
    "decide": "你要決定是否批准這張 mockup 和做法，以及要不要留下需求、Commit、證據這三個跨任務 tab。",
    "risk": "鄰居任務的共用渲染器還沒合進 main，所以報告本文會先用純文字；mockup 還有幾條小檢查沒修，例如手機的更多選單。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "short": "批准 E 與 R 編號",
      "question": "Design -> Plan | fankeel : PM 視角 station，批准 E 物件分頁和 R 編號做法嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "批准 mockup.html 和 spec：每站帶 R 編號，lib/thread.js 串成需求線，左側六個 tab 含三個跨任務 tab；小檢查留到 build。"
        },
        {
          "label": "Stay in Design",
          "description": "還沒決定的是最貴的那塊：要不要砍掉需求、Commit、證據三個跨任務 tab，或先用 tune loop 修 mockup 的小檢查。"
        },
        {
          "label": "暫停",
          "description": "停在 design 的 gate，next 設成「回來批准 E 物件分頁 mockup 與 R 編號做法」，草圖、mockup、spec 都保留。"
        }
      ]
    }
  ],
  "next": "回來批准 E 物件分頁 mockup 與 R 編號做法"
}
```
