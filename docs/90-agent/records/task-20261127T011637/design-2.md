# Design — Station 前端重新設計，加上前後一整套設計流程

範圍（survey-2 與使用者 11-27 的回答）：一份 design 談四件，plan 排先後。
1. design 站的規則分段注入（11-24 判決的任務二）。
2. 碰到前端的任務一定要寫情境、角色、區塊表。
3. 頁面 ↔ 後端 route ↔ 測試的對照表，頁面改版時找得出用不到的測試。
4. 用前三件重做 Station：桌面 Station 與 Claude Code 裡的 Pane；手機 /m 這次不動。

## Use

- When 有 session 停在關卡，guest wants to 讀依據並回答，so that 它繼續跑。（任務工作台）
- When 兩件工作之間，guest wants to 一眼看在跑的各到哪、哪個卡住或衝突，so that 知道要不要插手。（任務工作台）
- When 任務做完或做到一半，guest wants to 從任務卡 review 每站產出、決定、改的檔、diff、對話、花費，so that 知道它做了什麼、做對沒。（任務工作台的任務卡）
- When 一週一次，guest wants to 把近 30 天花費依成分、模型單價、session、stage 拆開看，so that 知道錢花在哪。（回顧・花費）
- When 一週一次，guest wants to 看落地、額度、文件健康，so that 知道整體有沒有出事。（回顧總覽）
- When 在 Claude Code 裡，guest wants to 看眼前這個 session 需不需要我，so that 不必切去 Station。（Pane overview）

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when | scenes |
|---|---|---|---|---|---|---|---|---|
| F1 | guest | 回答等最久的關卡 | 打開 → 任務卡裡那關選一項或自己打字 → 送出（3） | `now` 首頁，改成任務工作台 | 任務工作台（merged：now、work-*、files）；聊天連結 f-gate 改成開任務工作台並聚焦那一關 | 任務卡裡等最久那一關 | 回條顯示「已送出」和時間（`data-action="answer"`） | wait-feedback |
| F2 | guest | 看在跑的進度 | 打開 → 看左欄在跑清單（1） | `now` 首頁，改成任務工作台 | 任務工作台 | 左欄在跑清單（卡住、衝突標記在列上） | 點一列，右側換成那個任務的卡 | browse-data |
| F3 | guest | review 一個任務 | 打開 → 搜尋或點已結束 → 任務卡 → 經過／改的檔／diff／對話分頁（4） | `now` 首頁，改成任務工作台 | 任務工作台的任務卡（merged：work 的任務卡、改過的檔、files 的內容與 diff） | 任務卡的逐站表 | 經過分頁逐站列出產出、決定、用時、花費 | search-filter, browse-data |
| F4 | guest | 拆開看 30 天花費 | 回顧 → 花費 → 選拆法（3） | `review-spend` 回顧・花費 | 回顧・花費 | 選中拆法的圖表 | 選一種拆法，列出各項金額、占比，模型那一拆附單價 | browse-data |
| F5 | guest | 看落地、額度、文件健康 | 回顧（1） | `review` 回顧總覽 | 回顧總覽（merged：review、review-dashboard） | KPI 一列 | 總覽一列數字，每個 › 點進細節 | browse-data |
| F6 | guest | 看眼前 session 需不需要我 | 看 Pane overview（1） | `pane-todo` Pane | Pane overview 與五個分頁 | 第一列：關卡倒數或「不需要你」 | 需要你時第一列是關卡和 › | none |

任務工作台

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| 任務名 | Station 前端重新設計 | 120 字的中英混合任務名 | — |
| 等你 | 3 | 30 | 0：左欄「沒有人在等你」；1；30 |
| 在跑 | 12 | 60 | 0；1；60 |
| 已結束 | 950 | 4,700 | 分頁 50 列，可搜尋 |
| 等了多久 | 41 分 | 3 天 2 小時 | — |
| 任務花費 | $4.20 | $312.80 | — |
| 改的檔 | 12 | 340 | 0；1；340 |
| diff 行數 | 400 | 25,000 | — |
| 對話訊息 | 120 | 4,000 | — |

回顧・花費

| field | typical | extreme | 0 / 1 / many rows |
|---|---|---|---|
| 金額 | $412.60 | $1,820.40 | — |
| 種類 | 6 | 9 | 0：「這段期間沒有花費」；1；9 |
| 模型（附單價） | 4 | 6 | 1；6 |
| session | 310 | 1,200 | 依金額排，前 20 列加「看全部」 |
| stage | 7 | 7 | — |

拉進來的 TODO：station｜等版面重新設計任務、盤點五頁面｜render 沒到 ship、Now 選項 radio｜高 42px、station 新 bundle｜沒重拍、station 導覽｜已移除待重做、render｜其餘三種使用者狀態、Pane TODO｜其餘畫面沒畫、任務卡｜worktree 漏欄、任務卡｜格式、架構圖、分層（兩條任務卡使用者 11-27 選合成一條）。

## 使用定義（談話中）

使用者：一個人，同時開很多 session（users.md 的 guest）。打開 Station 的四種情況（使用者 11-27 全選）：

| # | 情況 | 想知道什麼 | 停留 | 層 |
|---|---|---|---|---|
| S1 | 有人在等我回答 | 誰在等、問什麼、依據是什麼、答了有沒有送出 | 30 秒到幾分鐘 | 首頁總覽 → 關卡細節 |
| S2 | 看在跑的進度 | 各 session 到哪一站、有沒有卡住或衝突 | 一眼 | 首頁總覽 → 任務細節 |
| S3 | 回頭查某個任務（最重要） | 從任務卡 review 整個任務：每站產出、決定、改的檔、diff、對話、花費 | 坐下來看 | 任務細節 |
| S4 | 定期回顧 | 近 30 天花費分析（成分、模型單價、session、stage）、落地、額度、文件健康 | 一週一次 | 回顧總覽 → 各項細節 |

首頁（使用者 11-27 選定）：上面是等我回答的關卡，下面是在跑的 session；查任務和回顧都從這裡點進去。

## 功能切割（使用者 11-27 確認四個搬動）

桌面 Station，每個區塊屬於哪個情況、哪一層：

| 區塊（現在在哪） | 情況 | 層 | 提案 |
|---|---|---|---|
| 等你決定的關卡（現在頁） | S1 | 總覽 | 留在首頁上半，每列：任務、站、等了多久、問題一行；點進關卡頁 |
| 在跑的清單（現在頁） | S2 | 總覽 | 留在首頁下半，每列：任務、路線時間軸、目前站、最後動靜 |
| 檔案衝突、卡住的 session（現在頁獨立區） | S2 | 總覽 | 併進在跑那一列當標記，不再另開一區（重複是抱怨第一名） |
| 額度、花費、已落地（現在頁右欄） | S4 | 總覽 | 搬到回顧總覽；首頁只留一行額度剩多少 |
| 關卡頁（報告、計畫圖、TODO、選項） | S1 | 細節 | 保留；加自己打字回答、送出回條 |
| 浮動答題框 GateDrawer | S1 | 捷徑 | 保留，任何頁都能快答 |
| 工作頁左欄 session 清單 | S2/S3 | — | 拿掉：和首頁重複；全部 950 個只放在一頁「任務」清單，可搜尋 |
| 工作頁中間任務卡＋diff、Gate、派工、經過、對話 | S3 | 細節 | 變成「任務頁」，從首頁那一列或搜尋點進來 |
| 工作頁右欄改過的檔 | S3 | 細節 | 併進任務頁的 diff 分頁 |
| 檔案頁（檔案樹、搜尋、內容、diff、編輯） | S3 | 細節 | 併進任務頁：從任務頁點檔名進來，檔案樹和編輯收在 ⌘K |
| 回顧：總覽、儀表板、探索、花費、週報、文件健康 | S4 | 總覽＋細節 | 總覽與儀表板合成一個回顧總覽；花費、週報、文件健康、探索是點進去的細節 |
| 頂列：專案切換、鈴鐺、⌘K、偏好 | 全部 | 外殼 | 分頁剩首頁、任務、回顧三個；鈴鐺只留數字，按下開浮動答題框（首頁以外的頁才用得到） |

Pane（Claude Code 裡，只看眼前這一個 session）：

| 區塊 | 情況 | 層 | 提案 |
|---|---|---|---|
| overview 分頁（關卡倒數、衝突、away、任務路線、ctx/5h/7d、花費、TODO 環） | S1/S2 | 總覽 | 保留順序；每塊都有 › 點進對應分頁或 Station |
| agents、shell、tasks、notes、spend 五個分頁 | S3 | 細節 | 保留；「Pane TODO｜其餘畫面沒畫」補畫 |

## Situation

who: guest — 本機唯一的使用者，同時開著很多個 session。
situation: 四種情況打開 Station：S1 有人在等我回答（瞄 30 秒到幾分鐘）、S2 看在跑的進度（一眼）、S3 回頭查某個任務（坐下來看）、S4 定期回顧（一週一次）；首頁是總覽，細節點進去看。
Q1. 首頁：現在誰在等我？它問什麼、等了多久？
Q2. 首頁：在跑的 session 各到哪一站？哪個卡住或和別人衝突？
Q3. 關卡頁：這關依據的報告、計畫或 mockup 是什麼？
Q4. 關卡頁：怎麼一下就回答，或自己打字？送出了沒有？
Q5. 任務頁（最重要）：從任務卡 review 整個任務做了什麼——每一站的產出、決定、改了哪些檔、diff、對話、花費。
Q6. 花費分析：近 30 天花在哪？依成分（種類）、依模型（各模型單價）、依 session、依 stage 拆開看。
Q7. 回顧：這週落地多少、額度剩多少、文件哪裡不健康？
Q8. Pane：眼前這個 session 現在需不需要我？
volume: now 950 · year 4700 · payload 11,503,049 B — 數字取自 docs/02-architecture/users.md 的 ## Scale 表「現在」那一列
budget: 首頁只抓在等的和在跑的 session，50 KB 以內，2 秒內出現；任務清單分頁抓，每頁 50 列
mockup: sketches 4 layout · phone no — 使用者：「先看四個方向」「只畫桌面」「只看排版」
direction: B 任務為主 — 使用者：「B 任務為主」，看過第一塊後：「我發現你又有點太專注在任務」「我不希望 主畫面需要上下SCROLL」（.fankeel/build/2026-11-27-station-redesign/sketch-B.html）
confirmed: 使用者 11-27：「對，就照這樣」— 四種情況 S1–S4，首頁是總覽（等我的加在跑的），Q1–Q8，其中任務卡最重要、花費要近 30 天依成分/模型單價/session/stage 拆分

## 流程三件（談話中）

1. 分段注入：design 依 design.md 寫到哪一段（情境 → 方向 → 畫圖 → 審查），只注入那一段的規則；照 11-24 判決（docs/90-agent/judgements/2026-11-24-workflow-users-first.md:171）先做 design，用 eval 量過再決定 plan、verify 跟不跟。
2. 情境必填，分大小（使用者 11-27 選定）：任務改到前端檔（station-ui/**、render.json 各頁 `src`）時——新頁面或新區塊，沒有確認過的 Situation 和區塊表就擋；改既有區塊的修 bug，只要寫明改哪個區塊、影響哪一題。擋的點從 hooks/guard.js:391 的「派 mockup」往前移到「改前端檔」。
3. 區塊表＝page ↔ route ↔ 測試的連結，由程式生成、不手寫：頁面原始碼的 `data-block`、元件裡的 `fetch('/station/…')`、測試檔頭的 `// covers: <頁>#<區塊>`。區塊刪掉或改名時，verify 列出守它的測試；圖用 Chartroom 白板畫在 gate 頁。

## Loading

- 首頁抓 `GET /station/now.json`：只有等你和在跑的 session（現在約 5 到 30 列），每列帶任務、stage、等了多久、關卡問題一行、衝突和卡住的標記，加一行額度剩多少。
- 任務清單（全部 950 個）用 `GET /station/sessions?cursor=&limit=50&q=` 分頁抓，可搜尋；首頁不載。
- 任務頁抓 `GET /station/s/<id>/card`：任務卡（每站產出、決定、改的檔、花費總數）；diff、對話、派工各分頁點開才載。
- 關卡頁抓 `GET /station/s/<id>/gate`：問題、選項和報告的第一節；全文點開才載。
- 花費分析抓 `GET /station/spend?days=30&by=kind|model|session|stage`：伺服器端先彙總，一次回一種拆法，不送原始紀錄。
- 更新改成 SSE 推送有變的那幾列，不再每 3 秒重抓 11 MB。

量過（11-27，本機 28888）：每頁都抓同一份 `station-data.js`，12,864,473 B；其中 `sessions` 987 列佔 9.0 MB（`days` 3.63 MB、`claims` 0.92、`intercepts` 0.51、`segments` 0.49、`spans` 0.44、`stages` 0.41），`projects` 3.5 MB（todos 的 done 內文就 0.28 MB×2）。伺服器端冷算 1.83 秒，快取命中 0.15 秒；但瀏覽器每次輪詢都重下載、重解析整份。慢的是「每頁都要全部 session 的全部欄位」，不是 session 多。

優化（取代上面最後一條）：
- 伺服器維護一份 session 索引：每個 session 檔依 mtime 快取它算好的那一列，只重算變了的檔，冷啟動之後不再 1.8 秒重掃。
- 首頁只要「知道全部」的數字，不要全部的內容：`now.json` 帶等你、在跑兩組的列，加全部 session 的計數（停了沒收、今天落地、今天/本週花費、額度），伺服器先算好，約 20 KB。
- 每個 session 的 `days`、`claims`、`intercepts`、`segments`、`spans`、`stages` 只在打開那個任務時抓（`/station/s/<id>/card`），不進清單。
- 輪詢改成 ETag：沒變回 304 空本體；有變才回那幾列（SSE 或 `?since=`）。
- 驗收：首頁首次載入 ≤ 50 KB、2 秒內；之後沒變時每次輪詢 0 B 本體。

## 使用者回饋（11-27，第一塊 mockup 之後）

使用者：「不行 這邊有個盲點 你要先知道所有 SESSION 但是現在所有 SESSION 已經到了 950幾個 每次 LOADING 都要很久 你看看有沒有優化的方法 另外 我不希望 主畫面需要上下SCROLL 然後我發現你又有點太專注在任務 你看上個版本 上個版本不是有根據 LOGO 配色 然後設計整個畫面 花費 分成四大類別 然後幾乎不需要上下滑動 都是透過 TAB 設計切換」

「上個版本」= 現在線上的 Station（截圖 .fankeel/build/2026-11-27-station-redesign/current/now.png、review.png、spend.png）：六角 logo 的金色當強調色、深底；花費「依什麼分」四類 任務｜session｜model｜agent 類型，加 組成｜每天｜用量與額度 三個檢視；回顧六個子分頁；幾乎都在一屏內，靠 tab 切換。

改動：
- 主畫面 1440×900 不上下捲；放不下的用 tab 或點進去，不往下堆。
- 首頁回到總覽，不只任務：等你決定、在跑、額度、今天/本週花費、今日落地、停了沒收，各一塊，同時看得到；任務卡是點進去的 detail，不是首頁主體。
- 視覺沿用現在 Station 的 token 與 logo 金色，不另起配色。
- 花費沿用四類拆法加三個檢視，用 tab 切；30 天、模型單價、stage 拆分放進這些 tab。

## 圖表規則（使用者 11-27 問「要 3D 嗎、資料很多怎麼辦」之後）

- 不用 3D：高度隨視角變、前面擋後面，比大小會失準。一律平面 2D。
- 資料多時：前 N 名加「其他」；先排序再往下點，一層一個問題；表格每列帶 30 天小走勢線；兩個維度交叉（例如天 × stage）用熱度格；多個系列用並排小圖、同一軸；一張圖最多 5 色。
- 先總覽後細節：design 定每頁回答什麼、overview 與 detail 怎麼分、每頁用哪種圖；各功能的間距、提示框、配色細調留到 build 逐頁在真的 Station 上調。

直覺修正（使用者選三項）：首頁在跑欄只列真的在跑、停了的 ask 只留右欄一列；回顧總覽四個大數字答 Q7、重點升主體、圖改每週 $/任務長條；花費頁控制收一列、model 花費條優先單價收一欄、右側改成左邊選中項的細節。

## 定案（使用者 11-27）

使用者看過五份 mockup 後問「有沒有辦法繪製一個完整的 全部可以互動的 STATION 然後再下去詳細調整?」，選「真的做 /v3」：不另做一次性原型，新 Station 掛 /v3，和現用的並行，接真資料後逐頁細調。

先做新 Station，掛在 /v3，每頁做好就讓使用者在上面調整，之後才做三件流程。新版頁面頁面只讀新的小端點，不再讀 12.9 MB 的 station-data.js。

順序改了：關卡上使用者問「阿我現在不能看 V3 馬上做調整嗎?」，所以 /v3 先做，三件流程排在後面。

| file | change | dispatch |
|---|---|---|
| skills/fankeel-design/SKILL.md + mockup.md、tests/skill-size.test.js、registry.json、eval | 件一：mockup 步驟搬出去，降上限，eval 量 | implementer, opus |
| hooks/guard.js、lib/situation.js | 件二：改前端檔前要有確認的情境與區塊表 | implementer, opus |
| scripts/blocks.js、fankeel-verify SKILL.md | 件三：data-block ↔ fetch ↔ `// covers:` 對照表 | implementer, sonnet |
| lib/station.js、scripts/station.js | v3 端點、rowMemo 加計數、ETag/304 | implementer, opus |
| station-ui/vite.config.ts、station-ui/src/v3/、assets/station-v3/ | v3 外殼與七頁 | implementer, sonnet 每頁 |
| hooks/pane-status.ts、pane.ts、pane-svg.ts | Pane 總覽第一列 | implementer, sonnet |

完整表、各列理由與砍掉的項目都寫在 spec 裡。

proves it done: 打開 /v3 首頁，網路紀錄沒有 station-data.js，合計 ≤ 50 KB；沒變時輪詢回 304。現在 / 每次輪詢 12,864,473 B。
against the map: .fankeel/map.md 的 station 列與 design skill 列；新路徑不撞 /、/v2、/m。
unverified: serializeDetail/focusOf 能不能不做整份 gather 就單獨組出一張任務卡；plan 第一步查。

## Design review

1. 順序和 design-2 第 4 項「用前三件重做 Station」相反 → fixed（件一到三排在 v3 前）
2. 件一寫錯檔、漏 eval（判決 :171-177）→ fixed（改成 SKILL.md 搬步驟檔、skill-size 上限、registry、eval）
3. `/station/spend?days=&by=` 會改壞 v2 的 `?from=&to=&top=` → fixed（v3 用 /station/v3/* 新路徑）
4. 沿用 lib/poll.js、lib/spend.ts factsOf 會照樣抓 12.9 MB → fixed（v3 不 import，完成條件改量網路紀錄）
5. curl 2 秒內今天就成立，量不到頁面慢 → fixed（改量 /v3 首頁的網路紀錄，加任務卡與清單）
6. session 索引已經有 rowMemo → fixed（改成擴充 rowMemo）
7. Pane 用 gateAsked 會永遠顯示在等，且漏 pane-status.ts、pane.ts → fixed（改 key 在 gateAt，加兩檔）
8. 關卡頁沒有列 → fixed（加 /station/v3/s/<id>/gate 與 v3 關卡頁、render.json 頁）
9. 功能切割的檔案頁併入、GateDrawer、三分頁頂列與鈴鐺、Pane 其餘畫面沒有列 → fixed（併進 v3 外殼列；Pane 其餘五分頁寫明不做）
10. vite 單一 entry、emptyOutDir 會清掉 → fixed（第二個 build 到 assets/station-v3/，加 STATIC_V3）
11. spend 的 by= 沒列清楚 → fixed（task|kind|model|session|stage|agent）

- design-review: 11 items, 11 fixed

upstream: none — upstream.js sources 回 `upstream: none`
spec: docs/90-agent/plans/2026-11-27-station-v3-design.md
mockups: .fankeel/build/2026-11-27-station-redesign/mockup.html（?frame=home|task|list）、mockup-F4.html、mockup-F5.html、mockup-F6.html

```json gate
{
  "plain": {
    "done": "我和你定了四種使用情境與八個問題，畫了五份真實資料的 mockup 並改了四輪。spec 寫好後，reviewer 提的 11 條全改了。",
    "result": "新 Station 先做在 /v3，每頁做好你就能在上面調；新版首頁只抓約 20 KB，不再每 3 秒抓 12.9 MB。三件流程排在後面。",
    "decide": "收下「先做 /v3、三件流程排後面」進 plan。",
    "risk": "一張任務卡能不能不讀全部 session 就單獨組出來還沒查；週報、文件健康、探索三頁這次沒有新設計。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : Station 前端重新設計，照 spec 進 plan？",
      "short": "照 spec 進 plan",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "收下 spec 與五份 mockup：先做 /v3 讓你邊看邊調，三件流程排後面；現用 Station 不動。" },
        { "label": "Stay in Design", "description": "沒有待決的事；要再改 mockup 或 spec 才選這個。" },
        { "label": "暫停", "description": "先停在 design，next 設為「看完 spec 再決定進 plan」。" }
      ]
    }
  ],
  "next": "看完 spec 再決定進 plan"
}
```
