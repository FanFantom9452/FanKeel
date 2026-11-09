fankeel map — 1915 markdown files, 8 planned, not built, 485 retired, 380 undeclared（HEAD 5d82c3642）

survey.js "four-part" "serve 沒有回應"：source: git；skipped: 1 over the size cap, 1559 with no pattern（多為 .playwright-mcp 的 log/yml，與本題無關，只報數）。

結論：十一處中，lib/phone.js 不能刪出範圍，反而要連同 mobile.js 一起改。使用者要我先讀 mobile.js:2024 與 :2083：兩處都沒有翻譯 phone.js 的原因。:2024 是 `unread()` 的註解（讀不到別台電腦），:2083 是 `answer()` 的註解。真正顯示原因的是 mobile.js:1706 的 `refused()`，它把伺服器回的英文原文直接塞進 `gate.refused`「測站沒收下（{code}）：{why}」（mobile.js:62、146）。lib/phone.js:70-75 的原因（`the message is empty`、`a message is already waiting for this turn to end`、`the phone has not attached this session` 等）因此原樣以英文顯示，也沒有下一步。所以「已翻譯並附下一步」的條件不成立，phone.js 留在範圍內。

- docs/90-agent/reference/station.md:1225-1231 — serve 橫幅的四段式（標題、凍結時刻與重試頻率、可選取的指令、重試鈕，fetch 成功即自動消失）就是範本，新規則寫在此段之後。
- assets/station/float.js:350 — `r.status + ' — ' + t.trim()` 把 HTTP 狀態碼加英文原文直接印出；:364 只說「送不出去：serve 還在跑嗎？」無指令；:343 的「還沒確認送到：可以再按一次」缺原因。
- session-talk.js:223、:229 與 session-body.js:571 — 都只說「讀不到對話」，無原因；重試鈕已有。talk-acts.js:111 同。
- detail-html.js:400、gate-tab.js:214 — 「讀不到 {p}：檔案在，但打不開」有事有因，缺下一步。
- spend-range.js:71 — 「讀不到區間花費，重新整理再試」有下一步，缺原因。
- settings-page.js:768、:809 — 「寫入…設定失敗，那邊沒有存」缺原因與重試。
- list-page.js:385 — 「N 個 session 檔案讀不到」無是哪幾個、無下一步。remote-card.js:232 — 「複製失敗」缺原因與改手動複製的下一步。
- lib/phone.js:70-75 + mobile.js:62、146、1706 — 見上，需在手機端把原因譯成繁中並附下一步（lib 的原因字串可能被測試引用，build 需先 grep tests）。

planned, not built: 8 頁 design-intent，與本題無關。
not found: 無專門的錯誤文案規則（judgement 已確認 todo 也沒有）。
unknown: tests 是否斷言 phone.js 的英文原因；assets 的 i18n 英文表（mobile.js:125 起）也要同步改。
skipped: 1559 個無 pattern 檔（.playwright-mcp 產物與文件），不影響範圍。
users: none — 這是單一站台的文案修整，不新增角色。
considerations: stops=none; away=n; neighbours=none（git status 顯示 assets/station/station.css 目前沒有未提交變更；最近一筆 911f3e2d1 已入 main。本任務只改 JS 文案，不碰 css，所以不需要動 station.css；建議 build 前再跑一次 git status 確認）
class: bounded — 修改既有站台的錯誤文案，流程都已存在；結果是「每一句錯誤都說出什麼事、為何、下一步，並自行消失」。
route: unchanged（使用者指定 survey,build,verify,land）

reads:
docs/90-agent/judgements/2026-11-09-ux-dose-extract.md — 第四節的十處清單與 pick 全文
docs/90-agent/reference/station.md — :1225-1231 範本，新規則寫在其後
assets/station/mobile.js — :62、:146、:1706 `refused()`，手機端原因顯示
lib/phone.js — :70-75 原因字串，改前先 grep tests
assets/station/float.js — :343-364 最雜的一處

```json gate
{"questions":[{"header":"Survey→Build","question":"Survey -> Build | fankeel : 四段式錯誤文案，是否照下列範圍進入 build？","options":[{"label":"Go to Build (Recommended)","description":"寫入四段式規則並改十處錯誤文案；phone.js 留在範圍，連同手機端 mobile.js 的顯示一起改。"},{"label":"Stay in Survey","description":"範圍還有疑問時回來：例如不想碰手機端，就把 phone.js 與 mobile.js 都排除，只改桌面站九處。"},{"label":"暫停","description":"先停在 survey，之後再決定是否進 build。"}]}],"next":"確認範圍後進 build：寫規則並改十處錯誤文案，phone.js 連同 mobile.js 一起改。"}
```
