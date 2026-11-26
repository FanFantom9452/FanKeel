---
status: current
last_verified: 2026-11-26
---

# TODO 全表盤點（11-26）：做了什麼、沒做什麼

一句話：這輪排了 23 條 TODO，分成 11 組、26 個 task。關掉 14 條，4 條改到 Watch，12 條重新蓋日期或補上這輪的進度後留著，另開 4 條新的。乾淨樹的完整 suite 在 bc382a56 是 8270 過、1 紅，那一紅是鄰座 session 剛 commit 的報告還沒有 sources.md 的列，已補上。

一份設計檔、11 組計畫，全部直接在 main 上落地。從 plan gate 起交棒，之後每站自動選 Recommended。verify 退回 build 一次，修了 VAPID 金鑰檔的權限（`95b638e32`）。

## 做了什麼

- 「全樹搜尋指令｜沒有時限」：guard 擋下沒用 `timeout` 包住的整棵樹搜尋（`find`、`grep -r`、`rg`、`du`、`Get-ChildItem -Recurse`），stall 看門狗收掉 parent 已不在、跑太久的搜尋程序，並記一行 log。
- 「guard｜find -name 放行全碟」：reader、implementer、verifier 三個 agent 檔補上不從磁碟根目錄搜尋那一句。
- 「land｜自己開的程序沒收」：`task.js down` 和沒有 worktree 的 land 也會收掉自己開的程序樹。
- 「通知｜gate 開出時手機收不到」：station 用 Web Push（VAPID，RFC 8291 加密，只用 Node 內建的 `crypto`）把 gate 的第一題送到訂閱的手機。預設關，用 `notify.push` 打開。/m 有訂閱開關。
- 「tune done｜巢狀請求整頁回滾」：`tune done` 一次收多個 id，驗證失敗時只把失敗的區塊寫回 `before`。
- 「閒置 agent｜等改版後重量」「stage 等子｜逐個喚醒等重量」：重量的結果是 0，寫成 [2026-11-26-cache-rewrites.md](2026-11-26-cache-rewrites.md)。
- 「別專案試跑｜Trovara 試跑中」：一週的四個數字寫成 [2026-11-26-trovara-trial.md](2026-11-26-trovara-trial.md)。
- 「ask｜一批判決沒有對照頁」：一批判決記完最後一題時，`judge.js` 寫出一頁並排對照。
- 「`Shell.tsx`｜大字溢出」「手機 /m 離開列｜305 寬破版」：render reviewer 回 ship，見 [2026-11-26-patrol-shots.md](2026-11-26-patrol-shots.md)。
- 「ask｜一次只收一題」「評測｜不問哪裡難用」「mockup 比對｜沒有 script」：早已落地，這輪確認後關檔。
- 沒有條目可關、但已落地：
  - 任務卡的格式表（`docs/90-agent/reference/task-card.md`）。`down` 和 `land clean` 在沒有 land 紀錄時也寫卡，並標上 `land: not recorded`。
  - 濃縮時保留使用者的糾正（`hooks/compact.ts`）。
  - `memory-check.js` 的規則去重會跳過 import 區塊。slimmer 會拿記憶和外掛來比。
  - bench 的非 Claude 模型 runner（用假的 runner 測過）。
  - 禁用寫法表刪列要寫理由，retro 可以提一列新的，`.fankeel/suite.json` 有 task 層。

## 沒做什麼

- 「Pane TODO｜survey 開著卻空白」「Pane 本輪 TODO｜點不開」：已送到安裝的外掛，見 [2026-11-26-release-check.md](2026-11-26-release-check.md)。要等使用者重開 Claude Code、打開 Pane 的 TODO 分頁確認後才關。
- 「Pane TODO｜其餘畫面沒畫」：四格都拍到了，但 reviewer 回 fix。原因是固定 328 寬的 terminal-pane SVG。
- 「任務卡｜格式、架構圖、分層」：只剩四件：架構圖、依風險分級的證據段、design 重做幾次、使用者核可一張真的卡。
- 「規則文字去重｜只比整份記憶檔」：design skill 和 implementer 那段「不必新建、用現有的」重複，要使用者點頭確認是刻意保留。
- 「濃縮｜不保留使用者糾正」：磁碟上還沒有一份摘要確定是 hook 濃縮出來的，所以 instructions 是疊加還是取代還沒量到。
- 「外部模型量測｜只認 Claude」「禁用寫法表｜自己先開 task 層」：程式已落地，條目留著，等真的跑一次和兩個事件條件。
- 改到 Watch：遠端 chip 那三條，等 Claude 官方能從外部開啟目前 session 的 Remote Control；station 版面那條，等使用者用手機一段時間再回報。
- 新開：`sessions.js` 把 fankeel 自己的 Stop 提醒算成 hook 錯誤；/m 在 2.5 倍字時溢出；gate 頁的點擊目標太小；Now 頁輸入框只有 42px 高。

## 還沒驗過

- 真的 iPhone 鎖定時收不收得到推播。PWA 和 Safari 共用 cookie 這件事只能在真機上確認。
- Pane TODO 分頁要重開 Claude Code 才看得到。
