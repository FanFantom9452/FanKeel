---
label: station
title: 跨電腦讀檔｜沒指南沒實測
description: 現在：station 能經 tailnet 配對讀別台的 session，沒有跨電腦讀檔的指南。缺什麼：Tailscale 加 VS Code 遠端的做法沒寫也沒實測。不補會怎樣：使用者可能改用網路磁碟，session 與 hook 行為未知。
state: watch
group: home-repo
timing: if: 實際試了 Tailscale 加 VS Code 遠端連到放檔案的那台
stamp: 2026-11-14
---

來源：docs/90-agent/judgements/2026-11-13-home-repo-pattern.md 與 docs/90-agent/judgements/2026-11-13-home-repo-followup.md §五

使用者原話：朋友用 Tailscale + VS Code 開 port 跨電腦讀檔，之後可以弄到 TODO。

完成條件：`docs/01-guide/tailscale-setup.md` 或 `station.md` 有一節寫「從另一台電腦做放在這台的專案」：經 tailnet 用 VS Code 遠端連到放檔案的那台、session 在那台上跑、station 經既有的電腦配對看得到；同一節寫明不支援的做法（把別台的資料夾掛成網路磁碟後在本機開 session）與原因；實測一次並記進報告：遠端開的 session 出現在放檔案那台的登記簿、另一台的手機頁經配對看得到它、hook 有跑，每項標 pass 或 fail。

## 為什麼還開著

建議 watch。不在這則：station 經電腦配對直接搜別台文件頁，等實測再判。audit-1（blocked）內文沒讀，開工時一起看。
