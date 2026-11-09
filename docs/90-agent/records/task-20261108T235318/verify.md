結論：這次錯誤文案有四處「原因或下一步與程式不符」，另有一個指令根本不存在，所以不建議進 land，應退回 build 修；suite 的 14 個失敗與本任務無關，但我沒能跑完一次新的完整 suite。

```
$ node --test tests/station-live-head.test.js
TypeError: V.nowHtml is not a function   (ℹ pass 0, ℹ fail 2；station-live-maybe 同，fail 4)
$ node --test tests/sources-doc.test.js
✖ every docs/ page that cites a sources.md report is in that row's Cited by ...
$ ls fankeel ; grep '"bin"' package.json
ls: cannot access 'fankeel'   (package.json 無 bin)
```

- suite 剩餘失敗與本任務無關 — 大致成立，但不是一次新跑的完整結果。我另起的 `suite.js --fast` 沒有在回報前結束（輸出檔仍是 0 位元組），所以數字取自 build 階段的 suite.tap（7178 通過、14 失敗），再逐檔重跑：station-live-head / station-live-maybe 共 6 個失敗，原因是 `V.nowHtml` 不存在，對應未提交的 tests/station-live-head.test.js、tests/station-live-maybe.test.js，不在本任務範圍；calibration 那條是未追蹤的 scripts/quota.js 還在（48493ccb6 已刪它）；sources.md 的 Cited by 仍失敗；tests/tmp.test.js:54 抓到的是別人的 design-traits-saas.test.js 沒用 mkdtemp。mockup-agent 與 station-live-subs / redesign 現在已通過（鄰座已修）。本任務動過的檔案沒有一個出現在失敗清單裡。
- 每則訊息的原因合乎程式 — **不成立**：
  - `gate.refused` 的五種英文原因（lib/phone.js:70-75）與 mobile.js 的 `refusal()` 對得上，成立。
  - `det.gateUnreadable` / `det.planUnreadable`：lib/gatereport.js:263-266 確實是檔案存在但打不開，成立；plan 那條靠 lib/detail.js:465 的 `text === null`，我沒確認 readText 只在這種情況回 null。
  - 「10 秒沒收到回覆」對得上 float.js:323 的 `SEND_MS`，成立。
  - `poll.refused` 不成立：任何非 2xx 都顯示「可能已在別處回答或已逾時」，但這只是 409（scripts/station.js:1276-1278）；404（找不到 session）、400（答案格式）都被說錯，原本顯示的伺服器原因和狀態碼也被丟掉了。
  - `ses.talkFailed` 不完全：/station/talk 會回 404 "no transcript" 和 500 "cannot read that transcript"（scripts/station.js 約 735、763），「被鎖住」是猜的，沒有 404 的情況。
  - `dash.nSessionFilesUnreadable` 的「點進專案看並清掉過期的」做不到：該數字是解析不了的檔案（lib/registry.js:189，也含讀取失敗），不會變成 row，/clear-stale 只清 stale row（scripts/station.js:1234-1236）。同一件事的 `tune.nSessionFilesUnreadable`（list-page.js:61）還是舊文案。
  - 剪貼簿那條（rm.copyFailed）的原因合理；但若 `navigator.clipboard` 不存在，remote-card.js:233 的分支整個跳過，按了什麼都不顯示。
  - `sq.failP` / `sq.failM`、`range.failed`：只讀到部分路徑，`/profile` 失敗路徑沒追完，不算證實；`tact.failedRead`（404 "no transcript for that agent"）對得上「檔案已被清掉」。
- 指令 `node fankeel serve --open` 存在 — **不成立**：repo 根目錄沒有 `fankeel`，package.json 也沒有 bin；真正的指令是 `node <plugin>/scripts/station.js serve --open`（skills/fankeel-station/SKILL.md:18）。這句出現在 i18n.js 的 `poll.couldNotSendServeRunning` 與 float.js 中文文案。
- 畫面證據 — 只有一處真的畫過：render-review-28892-sixth-denied.md 只在真頁面畫了 rm.copyFailed 與其說明（只有中文）；其餘約 22 個錯誤字串只在 harness 裡畫過，證明排版放得下，不證明頁面會出現；session-talk、talk-acts、gate-tab、spend-range、settings-page 完全沒畫；英文字串沒有任何一個被畫過；`.rm-url` 38px 高度來自 CSS 而非量測；第六份審查說說明在 row 「裡」，程式碼卻是 `afterend`（remote-card.js:240-242），我沒解開；審查員沒讀範圍內的 lib/、scripts/。這些都不能算已驗證。
- 新測試先紅後綠 — **沒做到**：我派了 3 個 mutator，但它們的 worktree 在舊提交 c631d1d9d，沒有這些程式碼，全部拒絕、沒改任何檔，所以 mutation 0 套用、0 殺死。tests/render-reviewer-layout.test.js 新增的測試只是對 agent 檔做 `assert.match` 字串存在檢查，測不到行為。
- 安全面：adversary 讀了 `## Security`，結論 none（字串靜態，走 textContent 或固定 HTML）。
- docs: 無新增錯誤；docs-check 我沒重跑（build 階段已記有 23 條輸出行未逐條確認是否既有）。
- fixed here: 無（改動都在 assets/ 與 code，依規則退回 build）。
- adversary: 擊敗了「原因合乎程式」與「指令可用」兩個主張（已自行開檔核對 station.js 1267-1290、728-770、registry.js、gatereport.js、phone.js、float.js）→ build。
- 延後但沒登記 TODO，供 gate 決定：station.js:1444、:1467、focus-page.js:182、gate-tab.js:190 舊文案；float.js 中的指令寫在句中而非可選取文字；各處「重試自動消失」沒做；`tune.nSessionFilesUnreadable` 舊文案；clipboard 不存在時無回饋。登記 TODO 前需 reader 確認是新的。

reads:
scripts/station.js — /answer 1267、/station/talk 728、/clear-stale 1234 的實際錯誤碼
assets/station/float.js — poll.refused 與 `node fankeel serve --open` 文案
assets/station/i18n.js — poll.couldNotSendServeRunning、dash.nSessionFilesUnreadable
assets/station/list-page.js — 385 與 61 兩條 unreadable 文案
lib/registry.js — 189 行 unreadable 計數的真意
skills/fankeel-station/SKILL.md — 18 行真正的 serve 指令

```json gate
{"questions":[{"header":"Verify→Build","question":"Verify -> Build | fankeel : 錯誤文案有原因與指令和程式不符，退回 build 修嗎？","options":[{"label":"Back to Build (Recommended)","description":"修 poll.refused、ses.talkFailed、清除步驟與不存在的 serve 指令，再補完整 suite 與 mutation。"},{"label":"Stay in Verify","description":"只補跑完整 suite 與 mutation（需含本提交的 worktree），不改文案。"},{"label":"Go to Land","description":"不修直接收尾：使用者會看到不存在的指令與不實的原因說明。"},{"label":"暫停","description":"先停在 verify，之後再決定退回或收尾。"}]}],"next":"退回 build：修正四處不實原因與不存在的指令，再補完整 suite 與 mutation。"}
```
