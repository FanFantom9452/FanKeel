---
status: current
last_verified: 2026-11-15
---

# TODO 全表盤點（11-15）：做了什麼、沒做什麼

一句話：這輪把 Pane 的圓盤畫回來、可按的東西都有平常／滑過／按下／按完四種樣子、Open station 按下會說「開啟中…」，整套測試能分出「機器卡住」與真的紅，retro 與 slimmer 被拒的提議不再重提，並讀完 Trovara 的分支；發版 0.227.0。

四組 plan、十個任務，全部在 main 上落地；verify 送回 build 一次，補了兩個缺口。

## 做了什麼

- 「Pane 圓盤｜Desktop 沒畫出」：圓盤以前只從 task 區塊的尾巴找 route 列，主對話列排在最後，所以永遠找不到、退回純文字。現在不論位置都找得到，主對話列留在圓盤下（`hooks/pane-svg.ts`，`tests/pane-svg.test.js` 帶主對話列的圓盤測試）。
- 「Pane 花費卡｜Subagent 改名」：叫法統一為主對話／前景 agent／Workflow（`hooks/pane-lang.ts`），Spend 標頭總額與卡片用同一種四捨五入。
- 「Pane 按鈕｜四種狀態沒畫」：照盲測挑定的 mockup A，每個可按目標畫出四種狀態；選中的 tab 改用外框，只剩 Open station 一個實心按鈕；邊框與灰字對比拉到 3:1 與 4.5:1。
- 點擊層（`hooks/pane-tabs.ts`）送出滑過、左鍵按下與放開，Pane 記住游標在哪個目標再重畫。Open station 與 TODO 數字按鈕按下後，Desktop 與終端都顯示「開啟中…」，直到瀏覽器開好或 5 秒（使用者裁定「CLI 互動上完全相同就好」）。
- 「測試｜整套 git 逾時成片紅」：`scripts/suite.js` 紅燈時若 ETIMEDOUT 占多數，結果行接上 `machine stall` 與當下最吃資源的前三名行程（`tests/suite-stall.test.js`）。完成條件的後半滿足，條目關閉。
- 「slimmer、retro｜被拒會重提」：新增 `scripts/rejected.js`，被拒的 hunk 與提議記在 `.fankeel/rejected.json`，land、retro-all 與 init 派出時 brief 帶著它（`tests/rejected.test.js`），條目關閉。
- 「Trovara 分支｜待讀」：報告在 [reports/2026-11-15-trovara-branches.md](2026-11-15-trovara-branches.md)，新開「agent 分支｜子目錄 repo 沒清」與「第二個 await｜被拒仍重開」兩條。
- 「design 模型｜等用量重置比較」：三個設定盲測畫不出看得見的差異，design 關維持 Opus 5.5 medium。
- 「station｜四項沒在瀏覽器看過」：verify 用 Chrome 拍了兩個鑽入格，Esc 退出回到路線層、412 寬有「stage 路線 › plan」麵包屑，console 無錯，條目關閉。
- 使用者這輪另開兩條：「station v2｜全套功能還沒移植」與「托盤｜不能拖也不會 @元素」。

## 沒做什麼

- 「Pane tab 選單｜Desktop 實機點擊未驗」不關：四處瑕疵修了，但沒人在真 Desktop 上滑過、按過、點過六個 tab，也不知道按著左鍵移出點擊層再放開時，按下的底色會不會留著。
- `rejected.js` 讀不到 stdin 時會不會悄悄丟掉清單只是疑似，測試做不出來，沒改。
- `stallLine(stall, null)` 在 `main()` 那條路徑的變異存活：測試的正則停在 `busiest now: `，沒檢查後面的行程名。
- Trovara 分支沒清的原因仍是推測。

## 中途改了什麼

- verify 第一輪找到兩個確認的缺口（TODO 數字按鈕沒走「開啟中…」、stall 標記沒有測試），送回 build 補完，第二輪變異六個擊倒五個。
- verify 第一批變異者用 worktree 隔離，切自舊 commit 而作廢，改在主樹逐一重跑。
- 快速測試 8570 過 4 敗：三條在 build 收尾時已在（鄰居未提交的檔或基準就紅），`tests/station-cli.test.js` 的 `spawnSync node.exe ETIMEDOUT` 是 verify 第二輪新出現的，判斷為機器負載，沒在乾淨基底重現。
