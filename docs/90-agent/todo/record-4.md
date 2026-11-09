---
label: record
title: 跨機搬移手冊
description: 換機時各類狀態該靠 git、靠 ZIP 還是在新機重建沒有寫下來，容易把 token 或機器路徑一起搬壞
state: done
link: docs/90-agent/reference/registry.md
done:
  at: 2026-11-10
  sha: 8e673d347
  disposition: done
  session: 79968ebf-23a9-4ec7-ad95-96b60564201b
---

來源：docs/90-agent/judgements/2026-11-08-whole-project-migrate.md §三「仍手動」清單與 §一盤點表。缺口：docs 沒有一份說明 fankeel 專案狀態的三種去向。內容要點：靠 git 的是程式碼、docs/90-agent/ 與 .fankeel 內 9 個已追蹤檔；靠 ZIP（migrate.js pack）的是 registry 條目、build 目錄、shelf、transcript、memory；新機重建的是 station/、tmp/、worktrees/、map.md、機器 profile；絕不可搬 remote.json、peers.json。仍手動：新機裝 Claude Code（2.1.223 以上才能跨 projects resume）與同版 fankeel plugin、clone 或 pull 到 gitHead、Tailscale 與 station.remote 與 peers 配對、FANKEEL_BROWSER 等機器 profile、.fankeel/sensitive.txt、.claude.json 的首次信任對話、實際執行 claude --resume。第一刀：先看 docs/README.md 的目錄慣例決定位置，新增一頁，依判決 §一表格逐列寫出三種去向，並連到 migrate.js 條目。完成條件：表中每一列都有去向；docs 檢查通過；migrate.js 完成後再核對指令名稱。

## 完成紀錄

跨機搬移手冊已寫好，內容與 migrate.js 的輸出對過。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-79968ebf)

- commit 11501718a
- commit 8e673d347
