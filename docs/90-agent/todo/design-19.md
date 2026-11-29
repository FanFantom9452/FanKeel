---
label: design
title: 工作流從使用者出發｜待做
description: 現在：畫面任務的設計問錯東西——情境表只問版面（典型、極端、0-1-多筆，資料取自 fixture 或自己編），沒量真實資料多大、沒定載入預算，驗收漏走流程也照過。缺什麼：產品的使用者頁、必填的資料量與預算、會失敗的驗收尾端。不補會怎樣：Station 這類畫面繼續做出來不能用，自動化沒有意義。
state: done
done:
  at: 2026-11-25
  sha: 287741b32
  disposition: done
  session: 12404e2d-af65-4f62-8036-d871bcdae8e1
---

來源：判決 docs/90-agent/judgements/2026-11-24-workflow-users-first.md（pick：先補使用者頁和資料量，再拆短規則；使用者 2026-11-24 選了這個順序），回顧 docs/90-agent/reports/2026-11-24-station-history.md。

使用者的原話（2026-11-24）：
- 「希望我們這工作流趕快把它穩定 然後要好用 不然我們現在這個自動化本身是沒有意義的因為做出來的東西 完全不能用」——也就是自動化做出來的東西完全不能用，自動化就沒有意義。
- 「我一直說 我們 SKILL 注入要縮短 不是每次都把長串規則弄進來 我希望拆的詳細 然後分段給 LLM 做判斷 但是又不能太多輪 因為 長 SESSION 堆疊費用又會貴 但是不多問 又會做一個沒有人想用的東西 你看我們 STATION 都改多少版本了」
- 「現在 STATION 更加難用 網頁版的 桌面板 你甚至沒有做 優化 就是如果資料量過大 你要做 分區 不要全部讀取 怎麼都沒有做 不是用 REACT 了嗎?」

判決修正了 brief 的前提：「users.md 沒有角色要完成什麼」只對一半，它有 ## Roles，缺的是入口、不要看的、秒數、資料量；design 已有 ## Use、flow 表、**Flows:**、walk F<n> 這條鏈，所以不新增 user story 文件，也不採「每次先問 3 到 5 條文字故事」，資料量寫進本來就要確認的情境題。借別的領域的做法是手術查核表的停頓點（由程式在三個邊界對兩三項）與網頁效能預算。

判決查到、會影響做法的事實：
- 設計寫的資料表只有 12 筆，實際首頁 payload 約 10 MB（10,131,018 bytes），每 3 秒重抓一次。
- users.md 不會自動送進 session，寫了也沒人讀；入口檢查只有 `stuck:` 會退件，沒有秒數或 payload 的檢查；guard 只看標題和 `confirmed:`。
- 注入已有 2640 字上限，再縮能省的錢有限，所以拆短規則排在後面。

改變做法的兩個條件（遇到就回頭重判，不硬做）：
- 第 0 步和任務一落地後，接下來兩個 Station 畫面任務仍在挑定方向後被整張否定 → 病因不在缺頁與缺資料量，改回加強動筆前的提問。
- 量出來 Station 慢的主因不是那一包 10 MB，或 design 搬出畫面步驟後 eval 變差 → 資料量門檻不是槓桿；任務二停在 design，不往 plan、verify 推。

要做成三步，依序：
- 第 0 步（只改文件）：docs/02-architecture/users.md 補入口（chat 連結到桌面審 plan、手機 /m 回 gate）、有順序的三件事、不要看的東西、成功標準（秒數或點擊數）、## Scale（現在幾筆、一年後幾筆、首屏 payload，各寫怎麼量）；不改 ## Roles 表的欄位；收斂 users.md:16 與 11-18 決策頁對導覽的兩種寫法。
- 任務一：skills/fankeel-design/direction.md 要求在 ## Situation 的 confirmed: 上方寫 volume: 與 budget:，超過門檻（200 筆或 500 KB）要有 ## Loading；lib/situation.js 的 entryProblem 沒有 volume: 或超過門檻沒 ## Loading 就拒絕派 mockup；lib/plantasks.js lint 報出沒有 flow 表與沒人認領的 budget；lib/shots.js 的 renderFileRefusal 要求每個被認領的 flow 都有 walk F<n>: ok；超過門檻的畫面任務在自己的 plan 帶一支灌最大資料量的預算測試。不動 SKILL.md 與 lib/stages.js。細節：volume: 寫現在、一年後、首屏 payload 三個數，各附怎麼量，數字先取 users.md ## Scale；budget: 是首屏毫秒與 payload 上限；## Loading 寫怎麼分段和 API 形狀；寫法比照 `mockup:` 用 regex 檢查；plan lint 的兩種情況（沒 flow 表、budget 沒人認領）各一支測試；預算測試斷言首屏 payload 與時間；拒絕訊息要寫出規則本身；測試參考 tests/render-walk.test.js 與 tests/station-bundle-size.test.js；不調高 skill-size 上限。若做下去發現是 architectural，拆成兩個任務（direction.md 與 situation.js 一個，plantasks.js 與 shots.js 一個）；只有量不出來的才問使用者。
- 任務二：把 skills/fankeel-design/SKILL.md 第 3 步（mockup）搬到步驟檔，SKILL.md 只留一行指向它，比照 direction.md 的前例；同一變更降 tests/skill-size.test.js 的上限，eval 前後量過（基準 7/7 → 8/6）才決定 plan、verify 要不要跟；斷言 skill 文字的測試改讀新檔；eval 沒進步就停，並寫進紀錄。

第 0 步由 session 依現有 users.md、回顧報告起草，使用者只確認一題。不改 ## Roles 欄位，是因為 designtraits.js 與 render 審查員讀那張表。現在 design 只在 survey 報告帶 `users:` 行時才讀 users.md；## Use 沒有程式檢查，沒 flow 表時 plan lint 也不問——任務一補的就是這兩處。三份 SKILL.md 離上限只剩 55、91、98 bytes，新規則只能放步驟檔與 guard 訊息。

另外：判決指出 hooks/gate.js:228 與 skills/fankeel-design/direction.md:66 可能不一致，做任務一時一併核對。

判官的 reader 清單、抽查紀錄等工作紀錄不抄在這裡，全文看判決頁。

完成條件：
- 第 0 步：users.md 單獨交給沒看過專案的 reader，它答得出三件事、入口、首頁要撐幾筆；docs-check 過。
- 任務一：有 confirmed: 沒 volume: 的 design.md 被拒、只寫 walk F1 漏 F2 的回報被退，各一支先紅後綠的測試；下一個 Station 分段讀取任務的 design.md 有量出來的 volume: 與 ## Loading，plan 有預算測試。
- 任務二：沒有畫面的 design 任務不讀步驟檔，SKILL.md 不超過新上限，eval 不變差，suite 綠。

2026-11-24 2026-11-24 第五輪（task-20261124T130719）：任務一裡，users.md 第 0 步、direction.md 與 entryProblem 由 B1 組做；plan lint 的兩條（design 有 ## Situation 卻沒有 flow 表；## Situation 底下那一行裸的 budget: 沒有 task 用 **Budget:** 認領，認領的檔要是那個 task 的 Test:）、renderFileRefusal(file, claimed) 的 walk 檢查（每個認領的 flow 要有 walk F<n>: ok），以及 ledger.js complete／fix --render 用 lib/plantasks.js 的 flowsClaimed(plan, n) 把認領的 flow 傳進去，由 B2 組做。還沒做：task.js stage --render 走沒有 plan 的路線，不認領 flow；fankeel-plan skill 沒寫 **Budget:**，規則只在 lint 訊息裡；任務二；下一個 Station 分段讀取任務的實地驗收。

## 驗收證據

2026-11-30 實跑輸出（design-19.txt，149 行，末 40 行）：

```text
  ...
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 15853.5541

$ node --test tests/skill-size.test.js
TAP version 13
# Subtest: input-check --skills lists every stage skill with its size
ok 1 - input-check --skills lists every stage skill with its size
  ---
  duration_ms: 28.5311
  type: 'test'
  ...
# Subtest: every SKILL.md has its own byte cap, and none grows past it
ok 2 - every SKILL.md has its own byte cap, and none grows past it
  ---
  duration_ms: 6.5353
  type: 'test'
  ...
# Subtest: design step 3 lives in mockup.md, and SKILL.md points at it once
ok 3 - design step 3 lives in mockup.md, and SKILL.md points at it once
  ---
  duration_ms: 0.4615
  type: 'test'
  ...
1..3
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 139.9348
```

## 完成紀錄

plan lint 認得流程表與 budget 行，render walk 只看被認領的檔. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-12404e2d)

- commit 287741b32
- commit 0ddfe1aac
- commit bde6590ff
