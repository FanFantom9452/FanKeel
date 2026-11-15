---
status: decision
last_verified: 2026-11-16
---

# 任務交件聯鎖：每個 build 任務跑專案的 `task` 層檢查（11-16）

一句話：專案在 `.fankeel/suite.json` 的 `daily`、`nightly` 旁邊宣告第三層 `task`，build 開頭記一次基準，每個任務提交後、派 reviewer 之前跑 `suite.js --task <BASE>..<sha>`；紅、起點就紅卻變多、或新增了擋級的跳過檢查註解，就不派 reviewer、退回同一個 implementer，`ledger.js complete` 也拒絕標完成。沒宣告這一層的專案行為不變。

來由：fankeel 的 verify 有「Always run: build, test and lint」，build 的每個任務卻沒有一步跑專案自己的檢查，reviewer 又被告知不報 linter 會抓的。Trovara 因此三次到 verify 才發現檢查沒過，退回 build 重做（tsc 17 個錯、react-refresh 規則、ruff 新增違規）。判決見 [All Code Is Slop 重判](../90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md) §5，設計見 [task-check design](../90-agent/plans/2026-11-16-task-check-design.md)。

## 決定

- `task` 層的條目與 daily 同形，只有 `{dir, run}`，第一版不加新鍵；`task` 層不放測試。
- 基準：build 開始、第一個任務記 BASE 之前，`suite.js --task-baseline --plan <f>` 把每一條跑一次，記下結束碼與輸出行數，寫在計畫的 ledger 旁邊（`task-check.json`）。
- 每任務檢查：只跑 `dir` 為 `.` 或 `dir` 底下有檔被 range 改到的條目；沒有一條適用、也沒有擋級註解時印 `task-check: nothing to run`，照樣記一筆通過（`ok: true`）的紀錄；每一條都跑完，不停在第一個紅；不拿 suite 的全機鎖；單項 180 秒，逾時記成 `timeout`，只列不擋。
- 判定：基準綠、任務後紅就擋；基準紅、行數沒變多就過，gate 上列「起點就紅」；行數變多就擋，退回時寫明任務前 N 行、現在 M 行；行數變少就過，新數字成為下一個任務的基準；build 中途才加、沒有基準的條目，紅了就算紅。
- 跳過檢查的註解（只看這次 diff 新增的行）分兩級。擋：整檔或整段關掉、沒指名規則、指名了卻沒寫理由、改到檢查設定檔而計畫沒在這個任務的 `Files` 點名。列出不擋：單行、指名規則、帶理由的，reviewer 的 brief 拿到這份清單；build gate 只拿 `起點就紅：` 那幾行。
- 紅或有擋級註解：輸出尾段加一句「修根本原因，不要關掉檢查」退回同一個 implementer，算進既有的五輪；五輪仍紅不寫 ruling 放行，任務留成未完成，由使用者決定。
- `ledger.js complete`：專案宣告了非空的 `task` 層時，沒有 `--range` 就拒絕；range 尾端的 sha 沒有通過的紀錄也拒絕，並印出紅的條目與該跑的指令。
- verify 的「Always run」在專案有宣告時改讀這一層；沒有計畫檔的小任務第一版不擋，build 結束時跑一次並列出。

## 為什麼

- Lauren Tan〈All Code Is Slop〉：能寫成確定性檢查的規則，就不要多寫一行文字規則；順序是先擋新增，再清舊的。「起點就紅、不准變多」就是先擋新增：Trovara 後端 ruff 80 個錯、mypy 505 個錯，要求一次清零會讓每個任務都過不了。
- 擋在交件那一刻，而不是 verify：verify 才發現時，退回的是整個 build；每任務跑，退回的只是剛做的那一個任務，而且是同一個 implementer 手上還有上下文的時候。
- 跳過註解要分級：一律擋行不通，Trovara 自己有上百個帶代碼的 `# noqa` 與單行 `eslint-disable`；只列擋不住，檢查一旦會擋人，加一行跳過註解就是最省事的過關法。「指名了要寫理由」比 Trovara 後端現在的習慣嚴，但只多打幾個字，也是 fankeel「註解寫為什麼」的慣例。
- 宣告放在 `.fankeel/suite.json` 而不是 profile 的一個鍵：一個值裝不下多目錄、多指令，與 11-02 [測試分兩層](2026-11-02-ci-tiers.md) 同一個理由。
- 五輪仍紅不給 ruling 放行：放行正是讓檢查形同虛設的那條路；留成未完成、讓使用者在 gate 上看紅的輸出，代價是那個任務等人。

## 放棄了什麼

- init 自動草擬 `task` 層清單：第一版由專案自己寫。
- 寫入當下就擋（判決的 B）：第一版只在任務交件時擋。
- retro 出口改道（判決的 C）。
- verify-10 原本的形狀：profile 加一個 `verify.lint` 鍵、只在 verify 跑。改成每個 build 任務跑，verify 改讀同一層。
- 一律擋所有跳過檢查的註解，以及只列不擋。
- 測試的 `.skip`：不處理。
- `task` 層跑測試：每任務都跑、又不拿鎖，測試放進來會和 suite 搶 CPU。
