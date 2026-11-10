---
status: current
last_verified: 2026-11-10
---

# TODO 全表盤點（11-10 第四輪）：做了什麼、沒做什麼

一句話：這輪把盤點列為 do now 的八項全部做完，另外加了兩件事：一是 TODO 的檢查放寬，二是 URL 要獨立一行。預答攔截新增了使用者自訂的放行／攔截規則，verify 抓到 agent 能自己改寫這組規則，已在 build 第二輪改成預答期間的硬停；突變抽樣擴大到 60 檔，殺率是 30%，跟第一批的 20% 對不上，因此 20% 不能當成穩定的數字。

七份計畫，27 個任務，全部在 main 上落地；verify 退回 build 一次。

## 做了什麼

- 「自訂預答攔截規則」：profile 新增 `preanswer.rules` 鍵，可以寫 `allow` 和 `stop` 規則，`profile show` 會印出目前生效的規則。`docker --rm`、主控台的 `.exe` 工具、`merge-base`、加了引號的 push 字樣，不再被誤判成硬停。
- 「全部預答效果分析」：誤判修掉，並和自訂規則併成同一批做。
- 「stage agent 報告寫錯樹」：worktree 裡的任務寫出的 gate 報告比較新時，gate hook 會讀那一份。
- 「每站 gate 要看得到 AI 決策」：plan、verify、audit 三站的 gate 頁會畫出報告的四行白話和決策；手機的 gate 畫面也會列出這四行。
- 「真頁面 305px 橫向捲動未量」「其他讀不到文案與弱色」：305px 的測試改用 a11y 的 reflow 量法，每條路由都量；weekly 的零值格、截圖目錄讀不到時的文案也一起修。
- 「hook 每次記下花了幾秒」：每個 hook 跑完都記下花了幾秒，stop.js 會說有幾次超過 2 秒。
- 「別人在跑時 suite 減半 worker」：suite.js 起跑前會數有幾個活著的鄰座 session，有的話 worker 減半。
- 「標題版本測試補陷阱」：標題測試放了一份過期的對話紀錄當誘餌，測試會因此變紅的退化現在抓得到。
- 「抽樣突變檢驗測試是否有意義」：第二批另抽 30 個測試檔，在獨立的 worktree 裡一次跑一個。結果記在 [突變抽樣報告](2026-11-10-test-mutation-sample.md)：第二批殺了 12 of 30，兩批合計 18 of 60；6 個 text-pin 突變全部存活。
- TODO 檢查調整：`todo.js new` 對 ready 和 decision 條目要求「完成條件：」一行；內文太短、沒寫理由、標題太長，從拒絕改成警告；寫 TODO 的 skill 步驟也改成同樣的說法。
- URL 獨立一行：INIT 和 LINK_RULE 規定 URL 要自成一行，不再緊貼中文或全形標點，手機的自動連結就不會把後面的字吃進去。

## verify 退回了什麼

第一次 verify 找到兩個這次 build 自己造成的漏洞：一是預答中的 agent 能用 `task.js profile set preanswer.rules` 放行 push；二是讀 profile 拋例外時，所有預答硬停會一起失效。build 第二輪改成：預答期間改寫 `preanswer.rules` 的指令一律硬停；讀 profile 改放在獨立的 try 裡，讀失敗時內建的硬停照樣生效。第二次 verify 派了對抗審查員攻擊新的比對規則，報回幾種字串比對擋不住的寫法：用引號拆開鍵名、檔名用萬用字元、用 profile import 匯入。另外 `git diff` 讀 profile.json 會被誤擋。這些記成 TODO，留待下一輪處理。

## 沒做什麼

- 用 Edit 或 Write 工具直接改 profile.json，預答硬停還擋不到（TODO「guard-14」）。
- 硬停比對規則的已知繞過，見上一節。
- 突變存活的 18 個裡，哪些是改了也不影響行為的等價突變，沒有逐一查過。
- 這次 build 移動了行號，造成 8 筆 docs-check 行號引用失效；land 會修它們。
- 另開的 TODO：`await.js` 遇到 verify、audit 兩站時沒有頁面連結；weekly 按鈕可點範圍太小；並行的組共用同一個 commit 檔名；`task.js intends` 一次只收一份計畫；`render.js` 不接受 `--session`。
