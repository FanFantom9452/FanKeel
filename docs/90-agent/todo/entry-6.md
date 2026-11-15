---
title: 任務交件聯鎖｜三處防護缺口
description: 現在：task 層檢查可用，但 --task-baseline 可重跑、complete 不比對 run 屬於哪個任務、suite.js 與 ledger.js 解析 --plan 的基準不同。 缺什麼：重跑基準的防護、complete 比對 run.n 與 range、兩支腳本對同一個 --plan 得到同一個紀錄檔。 不補會怎樣：中途重跑基準會讓先前的紅看起來是綠，別的任務的紀錄能放行這個任務，從非根目錄跑會對不到紀錄。
state: decision
---

來源：task-20261115T200411 build 的整支分支 review。三條沒修：(1) scripts/suite.js 的 --task-baseline 沒有擋第二次執行，順序只靠 skill 文字；(2) scripts/ledger.js complete 只比 head sha 與 ok，不比 run.n 與 range 起點；(3) scripts/suite.js 的 --plan 以 cwd 解析而 ledger.js 以 --root 解析。
完成條件：各有一個測試在拿掉防護時變紅；--task-baseline 在已有 runs 時拒絕或明說，complete 比對 run.n 與 range，兩支腳本對同一個 --plan 字串得到同一個 task-check.json。
