---
status: decision
last_verified: 2026-11-07
---

# TODO 全表盤點（11-06）：九組 55 個任務，41 條結案，verify 退回一次

一句話：這輪盤點把能做的 Ready 條目排成九組計畫（guard、渲染審查、brief、eval、監控站、TODO 工具、腳本、gate、雜項），55 個任務做完 54 個，41 條 TODO 結案；沒做的一個是用真的 iPhone 掃配對 QR，只有使用者能做。verify 退回一次：新加的任務卡在 station 裡同步跑 git，讓 23 條 station 測試卡住約 99 秒才斷線，build 第二輪改成非同步後全綠。

任務紀錄在 [2026-11 月紀錄](../../records/2026-11.md)。計畫封存在 `docs/99-archive/2026-11-06-patrol-*.md`。

## 做了什麼

- guard 判讀（A 組）：唯讀 agent 讀 context.js 不再被當成寫入；直接呼叫 `.exe` 與引號內交給直譯器的 rm 不再漏過預答的硬停；非 brain 不能寫 stage 交接檔；實作者對齊 HEAD 改用 `git checkout --detach`，guard 維持擋 `reset --hard`（guard-3、guard-7、guard-9、gate-27、guard-4）。
- 渲染審查（B 組）：渲染判定拿掉 skip 出口；每格改走 CDP，載入失敗、畫面穩定與探針有固定流程；加入無障礙五項與資料密集頁壓力測試；審查回傳要有 `quality: ship` 才算通過；design 站在 gate 前先審 mockup，mockup 的狀態要畫也要查；手機頁三個狀態有實頁截圖（render-gate、render-3、render-4、design-7、design-8、phone-shots-1）。
- brief 與注入（C 組）：plan brief 的 task 行在最後一步截短；build 的第二位審查寫進 brief；短版回 null 有 hook 測試；mockup 的修改請求在問答期間也會被收（brief-9、brain-3、inject-7、mockup-tune-1）。
- eval（D 組）：暫存目錄在 Windows 上清理會重試、失敗不改結果；headless 執行預先授權案例要用的工具（eval-1、eval-2）。
- 監控站與手機頁（E 組）：英文文案與浮框夾邊修好；缺鍵的舊列不再畫成帳號不明；離開分鐘數兩邊一致；硬停核准後清掉 stopped；手機頁隨站台送出 jsQR 後備解碼器；Station 頁有任務卡，與 `record.js show` 讀同一份資料（station-72、station-76、away-2、away-1、station-74）。
- TODO 工具（F 組）：已結案條目可補完成紀錄；`task.js todo --drop <id>`；`route` 接受後置 `--session`；結案指令只在 `record.js write` 印出 `filed:` 之後才出現；五條沒到期的 Blocked 重蓋日期（todo-7、task-2、task-3、land-12）。
- 腳本提示（G 組）：land 擋沒升版號的全套；suite 檢查 FANKEEL_BROWSER；commit.js 認出殘留的 index.lock 並印出 Remove-Item 指令，不自動刪；archive.js 對未追蹤的 plan 給一行提示；skills-check 檢查 SKILL.md 指到的 reference 頁存在（land-13、suite-4、commit-5、archive-1、skills-7）。
- gate 與 hooks（H 組）：gate 檢查一次列出全部機械性錯誤；gate-write 對 Edit 也生效；active 被釋放與 brain 沒交接就返回都留一行紀錄；背景 suite 還在跑時 await 不報 lost；verify 報告必須有一行 `adversary:`（gate-23、gate-24、leave-1、await-19、verify-6）。
- 雜項（I 組）：orient 比對 map 是否落後 HEAD，survey 重建落後的 map 並列出考量點；圖字寬測試補 `@` `%` emoji；負字距認得 `calc()` 與 `var()`（survey-5、diagram-1、entry-5）。

## 沒做什麼

- 「iPhone 掃配對 QR」維持開放：後備解碼器已送出，但只有使用者能拿真的 iPhone 驗證；另開「在真的 iPhone 上驗證配對 QR」。
- 「brain build 段改依站渲染」維持開放，內文縮成剩下的一半：把 commit 檔那一條也搬進 brief，裸 build brief 會超過 9500 字元的上限。
- verify 第二輪的 adversary 打倒兩列，記成新條目，這次不修：「手機送出鍵沒有停用狀態」與「任務卡暖身失敗被永久快取」。build 第二輪另記「靜態檔沒有任務卡」。
- 整條分支的審查另記兩條：「控制端 gate 一次報全部錯」與「常見 exe 工具被預答擋下」。
- 需要使用者決定的條目（auto mode 實測、gate 版面、`.board`、CLI 2.1.319 花費、mktemp、settings 放行、測試並行數等）這輪沒有排進計畫，維持開放。
- 為了容納新加的 survey 考量點列，survey 規則的位元組預算從 2450 升到 2470，design 技能頁上限從 16400 升到 16750，render、profile 與 fankeel-survey 的上限也各升了最小幅度。
