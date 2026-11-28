---
label: station
title: station｜等版面重新設計任務
description: 現在：使用者覺得 station 又變得很難用；全站已是 React，資料靠每 3 秒重抓整包來更新。 缺什麼：使用者 2026-11-18 選了重新設計版面，要另開一個 station 版面重新設計的任務，這條等那個任務。 不補會怎樣：沒有那個任務就只能猜著改，可能改了輪詢卻沒解決真正難用的地方。
state: watch
group: 手機三步實測
timing: if: 使用者用手機一段時間後回報要改的地方
stamp: 2026-11-26
accept: 2e0a0b1a8e940a523db6a66e593c250d516af693b75fb0b9cc93c4f8698de842
---

來源：2026-11-18 TODO 全表盤點 design 站，使用者原話「我現在覺得整個 STATION 又變得好難用，已經全部都遷移到 REACT 了嗎？可以更新局部的這樣？」使用者還沒說哪個部分難用。
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）[docs/90-agent/judgements/2026-11-19-patrol-user-feedback.md] ： docs/90-agent/judgements/2026-11-19-patrol-user-feedback.md:27 docs/90-agent/judgements/2026-11-19-patrol-user-feedback.md:89 docs/90-agent/judgements/2026-11-19-patrol-user-feedback.md:150 docs/90-agent/judgements/2026-11-19-patrol-user-feedback.md:155 docs/90-agent/judgements/2026-11-19-patrol-user-feedback.md:174 docs/90-agent/judgements/2026-11-19-patrol-user-feedback.md:212

已查證的事實：
- 全站除了專案資料夾裡的靜態任務／gate HTML 之外，都已是 React：station-ui/src/App.tsx:30 列出 11 頁；/f/<id>/<tab> 會轉址到 /#/s/…，見 scripts/station.js:863。
- 資料靠輪詢：station-ui/src/lib/poll.js:11 的 POLL_MS = 3000；station-ui/src/App.tsx:60 一個 setInterval 每 3 秒重抓整包 /station/station-data.js，整個 data 換掉。元件沒有 memo，整棵樹每次都重算，只靠 key 讓 DOM 局部更新。
- 已有分區端點 /station/spend、/pane/<id>.json、/detail/<id>.js，但輪詢沒有使用。沒有 SSE，也沒有 websocket。
- 手機 /m 每 5 秒抓 /station/mobile.json、每 2 秒抓 /station/phone.json（Mobile.tsx:452、:478）。

2026-11-18 TODO 全表盤點 survey 的決定：使用者在四個選項裡選了重新設計版面，要另開一個任務做，不在盤點裡改。條目由 decision 改為 blocked，等 station 版面重新設計的任務開出；那個任務先請使用者指出哪幾頁、哪個動作難用（慢、找不到、點不到），再決定版面怎麼重排，以及要不要順便改成分區抓取或 SSE、加 memo。

2026-11-19 第二輪盤點：registry 裡仍沒有 station 版面重新設計的任務（show --all 只對到 09-08 的 .fankeel/ 版面瘦身，無關），這條繼續等它開出；重蓋日期。使用者 11-19 原話「station mobile 版本非常難用」。判決 [2026-11-19-patrol-user-feedback](../judgements/2026-11-19-patrol-user-feedback.md) [docs/90-agent/judgements/2026-11-19-patrol-user-feedback.md] 第 3 條找到兩個原因：UX 規則只在 design 畫 mockup 時載入，build 與 render reviewer 都不讀；`app.md` 要 users.md 有 `nature: app` 才載入（lib/designtraits.js:67），fankeel 的 users.md 沒有這一行。重新設計從手機 /m 開始，要走 design 站，survey 時問使用者 `nature:` 要不要含 app。

2026-11-22 TODO 全表盤點（第四輪）plan 站：使用者說的難用點（附四張手機截圖）原話是「你看 這樣我在手機版能做什麼 那我直接用claude mobile 不就好了 我要的是 原本的功能要有 然後搭配我們的skill可以昇華」。使用者確認「原本的功能」指 Claude mobile 能做的三件事，完成條件要的可重現操作步驟就是這三步，都在手機上透過 tailnet 開 /m 做：（1）開一個 session 讀它的對話：從 /m 點進一個正在跑的 session，看得到它最新的訊息與 Claude 的回覆，不停在「讀取中…」；（2）打字回覆：在那個 session 頁打一段字送出，桌機上該 session 收到這段字，Claude 接著回應；（3）回答 AskUserQuestion：session 停在 AskUserQuestion 時，手機上看得到題目與選項，點一個選項後 session 收到答案往下走。手機版重做交給另一個 session（mobile-station，分支 claude/mobile-station-redesign-8329ec）走完整路線；那個任務 land、這三步各通過，才照完成條件關檔。同一批截圖裡「點進 session 一直讀取中」由本輪 A 組止血（gzip、in-flight guard、timeout），/m 不讀 station-data.js 的根本修法留給手機版重做。

2026-11-24 第五輪盤點：這條等的手機版重做已經 merge 進 main（146991d1d，重新設計 station 手機版 /m：讀 session 對話、回覆、回答 gate），原本的等待條件達成。剩下的是 11-22 記下的三步，要使用者在手機上親手做：開一個 session 讀它的對話、打字回覆、回答 AskUserQuestion。等待條件因此改成這三步實測；三步各通過，就照完成條件關檔。

2026-11-26 2026-11-26 TODO 全表盤點：使用者說先做完，自己用一段時間測試，留到 Watch。

## 要做的
- station-ui/src/components/MobileSession.tsx — 使用者用手機一段時間後回報的難用點；三步裡的（1）從 /m 點進 session 讀得到最新訊息與回覆、不停在「讀取中…」，（2）打字回覆、桌機上該 session 收到並接著回應，有一步不通就在這裡修。
- station-ui/src/components/MobileAsk.tsx — 三步裡的（3）session 停在 AskUserQuestion 時手機看得到題目與選項，點一個後 session 收到答案往下走；不通就在這裡修。
- station-ui/src/components/Mobile.tsx — 使用者指出的其他難用點（哪一頁、哪個動作：慢、找不到、點不到），各寫成一個可重現的操作步驟再改。

## 驗收
- user: station-ui/src/components/MobileSession.tsx 「手機讀得到 session 對話」
- user: station-ui/src/components/MobileSession.tsx 「手機回覆送到了」
- user: station-ui/src/components/MobileAsk.tsx 「手機回答 gate 成功」

## 不算完成
- skip: station-ui/src/components/MobileSession.test.tsx
- skip: station-ui/src/components/MobileAsk.test.tsx
- skip: tests/station-mobile-route.test.js

驗收改過：2026-11-29 改成三段驗收
