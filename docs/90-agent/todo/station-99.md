---
label: station
title: 跨電腦讀檔｜沒指南沒實測
description: 現在：station 能經 tailnet 配對讀別台的 session，沒有跨電腦讀檔的指南。缺什麼：Tailscale 加 VS Code 遠端的做法沒寫也沒實測。不補會怎樣：使用者可能改用網路磁碟，session 與 hook 行為未知。
state: watch
group: home-repo
timing: if: 實際試了 Tailscale 加 VS Code 遠端連到放檔案的那台
stamp: 2026-11-14
accept: 750d9fba4c129658b2b15d4798326ce57f491af5af32064e2fc6c042bb85a0d2
---

來源：docs/90-agent/judgements/2026-11-13-home-repo-pattern.md 與 docs/90-agent/judgements/2026-11-13-home-repo-followup.md §五
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）[docs/90-agent/judgements/2026-11-13-home-repo-pattern.md] [docs/90-agent/judgements/2026-11-13-home-repo-followup.md] ： docs/90-agent/judgements/2026-11-13-home-repo-pattern.md:11 docs/90-agent/judgements/2026-11-13-home-repo-pattern.md:15 docs/90-agent/judgements/2026-11-13-home-repo-pattern.md:67 docs/90-agent/judgements/2026-11-13-home-repo-pattern.md:98 docs/90-agent/judgements/2026-11-13-home-repo-pattern.md:100 docs/90-agent/judgements/2026-11-13-home-repo-pattern.md:101 docs/90-agent/judgements/2026-11-13-home-repo-pattern.md:109 docs/90-agent/judgements/2026-11-13-home-repo-pattern.md:111 docs/90-agent/judgements/2026-11-13-home-repo-pattern.md:112 docs/90-agent/judgements/2026-11-13-home-repo-pattern.md:179 docs/90-agent/judgements/2026-11-13-home-repo-pattern.md:221 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:40 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:41 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:42 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:43 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:71 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:109 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:111 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:141 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:153 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:155 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:187 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:190 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:205 docs/90-agent/judgements/2026-11-13-home-repo-followup.md:221

使用者原話：朋友用 Tailscale + VS Code 開 port 跨電腦讀檔，之後可以弄到 TODO。

## 為什麼還開著

建議 watch。不在這則：station 經電腦配對直接搜別台文件頁，等實測再判。audit-1（blocked）內文沒讀，開工時一起看。

## 要做的
- docs/01-guide/tailscale-setup.md — 加一節「從另一台電腦做放在這台的專案」：經 tailnet 用 VS Code 遠端連到放檔案的那台、session 在那台上跑、station 經既有的電腦配對看得到；同一節寫明不支援的做法（把別台的資料夾掛成網路磁碟後在本機開 session）與原因。
- docs/90-agent/reports/2026-11-29-cross-machine-vscode-remote.md（新檔） — 實測一次的報告：遠端開的 session 出現在放檔案那台的登記簿、另一台的手機頁經配對看得到它、hook 有跑，每項標 pass 或 fail。

## 驗收
- measure: count-matches 從另一台電腦做放在這台的專案 docs/01-guide/tailscale-setup.md >= 1
- measure: count-matches 網路磁碟 docs/01-guide/tailscale-setup.md >= 1
- user: docs/01-guide/tailscale-setup.md 「跨電腦實測三項看過了」

## 不算完成
- touch: lib/remote.js

驗收改過：2026-11-29 改成三段驗收
