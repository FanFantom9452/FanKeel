---
label: station
title: station｜等版面重新設計任務
description: 現在：使用者覺得 station 又變得很難用；全站已是 React，資料靠每 3 秒重抓整包來更新。 缺什麼：使用者 2026-11-18 選了重新設計版面，要另開一個 station 版面重新設計的任務，這條等那個任務。 不補會怎樣：沒有那個任務就只能猜著改，可能改了輪詢卻沒解決真正難用的地方。
state: blocked
group: station 版面重新設計
timing: after: station 版面重新設計的任務開出並做完
stamp: 2026-11-18
---

來源：2026-11-18 TODO 全表盤點 design 站，使用者原話「我現在覺得整個 STATION 又變得好難用，已經全部都遷移到 REACT 了嗎？可以更新局部的這樣？」使用者還沒說哪個部分難用。

已查證的事實：
- 全站除了專案資料夾裡的靜態任務／gate HTML 之外，都已是 React：station-ui/src/App.tsx:30 列出 11 頁；/f/<id>/<tab> 會轉址到 /#/s/…，見 scripts/station.js:863。
- 資料靠輪詢：station-ui/src/lib/poll.js:11 的 POLL_MS = 3000；station-ui/src/App.tsx:60 一個 setInterval 每 3 秒重抓整包 /station/station-data.js，整個 data 換掉。元件沒有 memo，整棵樹每次都重算，只靠 key 讓 DOM 局部更新。
- 已有分區端點 /station/spend、/pane/<id>.json、/detail/<id>.js，但輪詢沒有使用。沒有 SSE，也沒有 websocket。
- 手機 /m 每 5 秒抓 /station/mobile.json、每 2 秒抓 /station/phone.json（Mobile.tsx:452、:478）。

2026-11-18 TODO 全表盤點 survey 的決定：使用者在四個選項裡選了重新設計版面，要另開一個任務做，不在盤點裡改。條目由 decision 改為 blocked，等 station 版面重新設計的任務開出；那個任務先請使用者指出哪幾頁、哪個動作難用（慢、找不到、點不到），再決定版面怎麼重排，以及要不要順便改成分區抓取或 SSE、加 memo。

完成條件：使用者指出的難用點各有一個可重現的量測或操作步驟，且版面重新設計的任務落地後該量測或步驟通過。
