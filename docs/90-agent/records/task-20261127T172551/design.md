# design — TODO 全表盤點

這一站只處理兩個畫面：Pane 總覽（第一優先），以及任務卡（worktree 漏欄併格式與架構圖）。其餘 24 條在 plan 排工。

## Use

- When 一個 session 在跑而我在做別的事, 你本人 wants to 瞄一眼 Pane 總覽, so that 馬上知道要不要我、走到哪、還剩多少額度。
- When 一個任務收工或我 away 回來, 你本人（或之後的 agent） wants to 讀任務卡, so that 看懂這次改了哪些塊、為什麼、怎麼證明對。

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when | scenes |
|---|---|---|---|---|---|---|---|---|
| F1 | 你本人 | 看這個 session 需不需要我 | 0（打開就看到） | `pane-overview` Pane 總覽 | merged：上一版圖形＋v3 關卡區 | 關卡倒數與題目 | 第一列看得出要不要你；ctx/7d、代理、TODO、花費都是圖形 | none |
| F2 | 你本人 | 看一個任務改了哪些塊、為什麼 | 1（點架構圖上一塊） | `new:task-card` 任務卡 | new：改動地圖版任務卡 | 架構圖（塊標 ＋～－） | 點一塊後右側出現為什麼改、檔案、證據、還沒驗 | none |

Pane 總覽資料：

| field | typical | extreme | 0 / 1 / many rows |
|---|---|---|---|
| 關卡題目 | 2 列中文 | 4 題、每題 80 字 | 0（不需要你）/ 1 / 4 |
| 代理數 | 39 | 999 | 0 / 1 / 999 |
| TODO | 78（16/6/12/44） | 999 | 0 / 1 / 999 |
| 花費 | $37.57 | $9,999.99 | $0 |

任務卡資料（真卡 docs/90-agent/records/task-20261124T130719/card.md）：

| field | typical | extreme | 0 / 1 / many rows |
|---|---|---|---|
| 改動塊 | 18 | 40 | 1 / 18 / 40 |
| 每塊檔案 | 4 | 60 | 1 / 4 / 60 |
| 關卡 | 10 | 20 | 1 / 10 / 20 |

## Situation

### Pane 總覽
who: 你本人，在 Claude Code desktop 側邊的 Pane 裡，只看眼前這一個 session。
situation: 那個 session 在跑時瞄一眼（幾秒）；有關卡在等時要馬上看出來。
Q1. 這個 session 現在需不需要我（關卡倒數、已經等了多久）？
Q2. 走到哪一站、正在做什麼？
Q3. ctx、5h、7d 還剩多少？
Q4. 這個任務花了多少？
Q5. TODO 還有多少、這輪做到哪？

### 任務卡
who: 你本人在 away 回來或收工後回頭 review；也給之後的 agent 讀。
situation: 坐下來看一個做完的任務，像讀 PR 但不完全是。
Q1. 這次要修什麼？
Q2. AI 每道關卡決定了什麼、為什麼？
Q3. 改了哪些檔、哪些塊（圖上看得到）？
Q4. 怎麼證明是對的，哪些還沒驗？
Q5. 花了多少、拆了幾個任務？
volume: now 145 · year 145 · payload 17660 B — 任務卡一頁只顯示一個任務；最大一張 docs/90-agent/records/task-20261116T163417/card.md 有 145 列（表格列加條列），17,660 B（wc -c）；一年後單張大小不變，張數（47 張，30 天新增約 78 張）不在這個畫面上
budget: 首屏一次讀一張 card，payload 不超過 50 KB
confirmed: 兩段情境照這樣（使用者 11-28 選「對，照這樣」）；Pane 用舊版（c308268a3^）與現版程式實際出圖並排；任務卡先看四個方向，只畫桌面。
mockup: sketches 4 layout · phone no — 使用者：「先看四個方向；只畫桌面」（任務卡；Pane 不畫，用真程式出圖）
direction: B 改動地圖 — 使用者：「B 改動地圖」（.fankeel/build/2026-11-28-task-card/sketch-B.html）
pane: 上一版圖形＋v3 關卡區 — 使用者：「上一版圖形＋v3 關卡區」（.fankeel/build/2026-11-28-pane-compare/compare.html）

## 任務卡的四個方向

A 時刻敘事 — 繞著關卡的時刻組織；進出：由上往下讀，左側時間軸跳到某一站；第一眼最大：「這次做了什麼」一段敘事
B 改動地圖 — 繞著改動的塊與檔案組織；進出：點架構圖上的塊（＋～－）展開檔案、why、diff；第一眼最大：架構圖
C 證據優先 — 繞著驗證狀態（已驗、沒驗、風險）組織；進出：上方分頁切換 證據／決定／花費；第一眼最大：風險等級與證據表
D 維持現狀 — 六節照舊（要求、決定、各站、攔截、Commit、檔案），補上 worktree 的 Commit 與檔案欄，架構圖放最上

## 做法

Pane 總覽照 mockup 改成「v3 關卡區不動＋上一版圖形」，任務卡照 B 改動地圖在 station v3 任務頁畫成可點的架構圖；其餘 24 條在 plan 排工。

| file | change | dispatch |
|---|---|---|
| hooks/pane-svg.ts | overview：最上面的 v3 關卡區（倒數、題目、已等 N 分、不需要你）原樣保留；下面換回路線點、ctx/5h/7d 一列長條、代理與背景終端兩張 56px 卡、TODO 環與花費環並排；gate 在等、terminal 等你、不需要你三種狀態與既有 empty 都 ≤512 | implementer, sonnet |
| hooks/pane-status.ts | 和 pane-svg.ts 同一個任務：補回 5h（null 畫虛線「—」）、代理完成數、背景終端在跑數、TODO 四類計數、花費主對話與代理兩項 | implementer, sonnet（與上一列同一任務） |
| tests/pane-v3-overview.test.js | 改寫 :152、:169 的「沒有環」斷言為「有兩個環與 ctx/5h/7d 長條」；加極端資料（4 題各 80 字、代理 999、TODO 999、$9,999.99）仍 ≤512；既有關卡區斷言不動 | implementer, sonnet（與 pane-svg.ts 同一任務） |
| lib/taskcard.js | 卡片多一個 `blocks` 陣列：每塊來自任務 .board 的節點（沒有 .board 時依頂層目錄分塊），帶 files、+/− 行數、證據狀態（已驗／部分／沒驗）、why；worktree 任務的 commit 從 merge 範圍算；沒記花費的站寫 `null`（畫成未記） | implementer, sonnet |
| station-ui/src/v3/task/TaskPage.tsx、task.css、TaskPage.test.tsx | 改動地圖＋點塊右側面板（為什麼改、怎麼證明、還沒驗、檔案）＋各站列；測試：點一塊面板出現、40 塊與 60 檔不溢出 | implementer, sonnet |
| skills/fankeel-design/mockup.md | Pane 這條 TODO 的完成條件：改既有畫面前，先把現版與新版並排給使用者看；reviewer 的 ship 不算使用者同意；registry 重產 | implementer, sonnet |

proves it done: tests/pane-v3-overview.test.js 改寫後的環與長條斷言、極端 ≤512 斷言，現在失敗；tests 裡 taskcard 的 worktree 情境「Commit 與檔案欄有內容、blocks 非空」現在失敗；TaskPage.test.tsx 點塊出面板現在失敗；render reviewer 照兩張 mockup 走 F1、F2。
against the map: .fankeel/map.md:211-223 的 Pane 判決沒重讀；docs/99-archive/2026-11-27-station-v3-design.md §7 的文字列由使用者 11-28 的選擇取代。
costliest: 改動地圖 — 沒有 .board 的任務依目錄分塊；不做地圖的話使用者只看到檔案清單。
unverified: 任務卡右側面板要往下捲才看到「檔案」與後幾條「還沒驗」，修完沒重審。
spec: .fankeel/build/2026-11-28-pane-merged/mockup.html、.fankeel/build/2026-11-28-task-card/mockup.html
quality: polish — .fankeel/build/task-20261127T172551/mockup-review-pane.md
quality: polish — .fankeel/build/task-20261127T172551/mockup-review-card.md

## Design review

1. 測試要改寫 :152、:169 而不是新增 → fixed
2. TaskPage 沒有會失敗的測試 → fixed，加 TaskPage.test.tsx
3. Pane 極端資料沒釘 → fixed
4. 三種狀態是哪三種 → fixed，寫明並保留既有 empty
5. pane-status.ts 沒寫欄位、dispatch 不清 → fixed
6. taskcard.js 沒資料形狀、塊來源 → fixed，寫明 `blocks` 與來源
7. Q5「這輪做到哪」沒有一列做 → kept: 新舊兩版都沒有這個數字，gate 的 Stay 選項讓你決定要不要加
8. 典型 17 塊對 18 塊 → fixed，資料表改 18
9. 任務卡 mockup 有 phone 字樣 → kept: 那是範例卡的「手機頁」塊名，不是手機版
10. mockup.md 列與畫面無關 → kept: 這是 Pane 那條 TODO 的完成條件
11. 推翻 v3 §7 只憑 reviewer → kept: 推翻的依據是使用者 11-28 在 gate 的選擇，不是 reviewer
12. 關卡區沒寫保留 → fixed，寫明原樣保留、既有斷言不動

- design-review: 12 items, 8 fixed

upstream: cold read: 59 MISSING, 2 CHANGED, 0 bad cite — .fankeel/build/task-20261127T172551/design-coldread-1.md
- CHANGED design-extract-census.md:331、:345（scenes 格寫 —）：fixed，兩列改成 none。
- MISSING 五份判決：not done here，因為這五份管的是盤點裡另外 24 條（away、設計提煉、九條相反規則、元件卡、約束下沉），這一站只設計 Pane 與任務卡；plan 排那幾條時逐份對照。

```json gate
{
  "plain": {
    "done": "我把 Pane 舊版和現版用真程式並排出圖。我照你選的方向畫了 Pane 和任務卡兩張完整 mockup，兩張都審過一輪。",
    "result": "Pane 三種狀態都塞進 512 高不用捲，上面是 v3 關卡區、下面是上一版的長條、卡片和兩個環；任務卡第一眼是 18 塊的改動地圖，點一塊右側出現為什麼改、證據和還沒驗。",
    "decide": "你要決定照這兩張圖進 plan，plan 會把它們和其餘 24 條一起排工。",
    "risk": "兩張圖修完後都沒有重審；任務卡右側面板要往下捲才看得到檔案；Pane 的 TODO 還沒有「這輪做到哪」。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 全表盤點，照這兩張 mockup 進 plan？",
      "short": "照兩張圖進 plan",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "核可合併版 Pane（v3 關卡區＋上一版長條、卡片、兩環，≤512）與改動地圖版任務卡兩張圖；plan 把它們放第一組，再排其餘 24 條。" },
        { "label": "Stay in Design", "description": "留在 design 用圖上的工具列逐塊改，例如 Pane 加「這輪做到哪」、任務卡面板不要捲。" },
        { "label": "暫停", "description": "現在停下，next 設成「design gate：核可 Pane 與任務卡兩張 mockup」。" }
      ]
    }
  ],
  "next": "design gate：核可 Pane 與任務卡兩張 mockup，再進 plan。"
}
```
