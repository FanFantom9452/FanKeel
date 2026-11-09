結論：四處不實的錯誤文案與不存在的指令已修好，完整 suite 與 mutation 都跑了；render 審查回 `disposition: ship`，但它只在真頁面畫到「解析不了的 session 檔案」那一條，其餘沒畫到（見下）。

- assets/station/float.js +12/-2 — `refusedText(status)`：409、404、400、403、其他各自說真正的原因與下一步；重開指令改成 `node scripts/station.js serve --open`（原 `node fankeel serve --open` 不存在）
- assets/station/station.js +2/-1、session-body.js、session-talk.js — 對話讀取失敗把狀態碼記在 `held.err`，「連不到 serve」與「serve 回了錯誤 500」兩種說法不同；不再說 transcript「被鎖住」（404 本來就走「已經沒有這個 transcript」）；離線橫條的指令同樣改正
- assets/station/list-page.js、i18n.js — 解析不了的 session 檔案：不再叫人去「清掉過期的」（它們不會變成 row，/clear-stale 只清 stale row），改成等寫完，仍在就到專案的 `.fankeel/sessions/` 刪掉壞的 .json；`tune.nSessionFilesUnreadable` 一併改
- assets/station/settings-page.js — `sq.failP`/`sq.failM`：追 `/profile` 後發現「那邊沒有存」不實（多個 key 逐一寫入，中途失敗或 409 `profile saved, but…` 時已存了一部分），改成「可能只存了一部分，重新整理看現在存的」
- `range.failed` — 追過 `/station/spend`（400 範圍、500 報表出錯）：「serve 沒回應或回了錯誤」屬實，沒改
- docs/90-agent/reference/station.md、tests/*（7 個檔案）— 文案與 6 個狀態碼情境的測試；docs/90-agent/todo/station-84..87.md（新）— 留給 gate 的四條 TODO

done: 修正 4 項 + 追查 2 項
docs-check: 未重跑（只改一行 station.md 的指令）

先紅後綠：舊斷言與新狀態碼測試在改程式前先跑，gate-send 6 項、hdl-k、talk-page、redesign、view、settings 皆紅；但 station-talk-view 的新斷言當時是語法錯誤（正規式少了跳脫），所以那一條沒有「因正確原因而紅」的紀錄，之後由 mutation 補上（見下）。

完整 suite（FANKEEL_BROWSER 設為 chrome.exe 全路徑、--session 指定）@ 9c08e1d3：7375 通過、16 失敗，下面逐項說原因：
- 我造成的 1 項：`no frontmatter key nothing reads carries a repository path` — station-87.md 的 description 含路徑；已改，單獨重跑 source.test.js 通過（commit 待進）
- 鄰座造成 12 項：`#/live` 系列 11 項（`V.nowHtml is not a function`，未提交的 tests/station-live-head、station-live-maybe 對應程式還沒進）、calibration（未追蹤的 scripts/quota.js 還在）、sources.md 的 Cited by（未追蹤的 judgements/2026-11-09-ai-manage-all-fankeel.md 沒登錄）
- 與本任務無關、單獨重跑通過 3 項：sensitive.test.js 的兩項 git 敏感詞檢查、task-render-gate-review 的 megabyte @slow（155 秒）；失敗時我同時在跑 6 個 mutator 與 render，判斷是負載造成，單獨重跑 sensitive.test.js 與 task-render-gate-review.test.js 皆全過

Mutation（在 `git checkout --detach 9c08e1d30` 的 worktree 上，確認含 b62af3dd9 起所有提交；6 個，皆殺死）：
- float.js:327 404 分支停用 → gate-send 15 項中 1 紅
- station.js:727 `held.err` 不記狀態碼 → talk-page 6 項中 1 紅
- session-talk.js:213、session-body.js:571 的 `err` 分支停用 → redesign 1 紅、talk-view 1 紅
- list-page.js:385 換回舊文案 → station-view 1 紅
- settings-page.js 兩條文案換回 → settings-quick 2 紅（mutator 同時改了第 768 行，已還原，diff 為空）
未確認：mutator 都只回了紅的數量，沒讀是哪一個測試名稱。

Render：`render-review-unread-copy.md`（已逐字存檔）disposition ship、quality ship。事實上第一次呼叫的審查員因為座位不能寫檔、什麼都沒畫（回 recapture，不採用），我另外啟動 3 個真 station（HEAD 中文 :28910、base :28911、HEAD 英文 :28912，各自獨立 CLAUDE_CONFIG_DIR，沒碰 :28888，用完已關），寫好設定再交它拍。它拍到的是專案頁頁尾那一句（中文 HEAD 4 行、base 3 行、英文約 7 行，412 寬不裁切不重疊，base 比對無新增問題）。**沒畫到真頁面的**：首頁清單標頭與專案卡片那兩句（審查員說沒出現，頁尾那句它只推斷是 dash 那條）、tune 的英文、所有閘門拒絕文案、對話失敗文案、設定寫入失敗、離線橫條、`poll.*` 英文——這些只有單元測試。審查員引用中文句子時寫成「一直都是就是」，實際字串是「一直都在就是」，已在檔內註明。

reads 之外的決定：
- 指令用 `node scripts/station.js serve --open`（相對外掛資料夾，與既有的對話分頁文案一致），沒放 `<plugin>` 佔位字；同一個不存在的指令在 station.js 離線橫條與 station.md 也有，一併改了。
- agents/fankeel-render-reviewer.md 這次沒動。

留給 gate（已查過都不是既有 TODO，新增 station-84..87）：station.js 1445/1468 `cmp.couldNotSendServeRunning` 舊文案 → station-87；focus-page.js:182 與 gate-tab.js:190 只有兩段、沒下一步（reader 實際看到已是「檔案在，但打不開」，比 verify 說的舊文案好些）→ station-85；重試成功後錯誤不自清（reader 未逐條追，TODO 內註明動手前先列出）→ station-86；remote-card.js:233 無 clipboard 時沒回饋 → station-84。

reads:
.fankeel/build/task-20261108T235318/render-review-unread-copy.md — 這次 render 審查的原文與沒畫到的清單
.fankeel/build/task-20261108T235318/suite-full-2.out — 完整 suite 結果；失敗名單在 suite.json
assets/station/float.js — refusedText 的各狀態碼文案
assets/station/station.js — 對話讀取 held.err（約 719-745 行）
docs/90-agent/todo/station-84.md — 留給 gate 的 TODO（84 到 87）

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 文案已修、suite 與 mutation 已跑，render 部分頁面沒畫到，進 verify 嗎？","options":[{"label":"Go to Verify (Recommended)","description":"四處不實原因與不存在的指令已修，6 個 mutation 全殺死；suite 剩下的失敗都是鄰座未提交的檔案，或單獨重跑通過。進 verify 再查一次，並讓它補畫閘門拒絕與對話失敗的真頁面。"},{"label":"Stay in Build","description":"先自己搭會失敗的 proxy，把閘門拒絕、對話失敗、設定寫入失敗在真頁面畫出來再進 verify；要多一輪 render。"},{"label":"暫停","description":"先停在 build，之後再決定。"}]}],"next":"Build 完成：文案已修，suite 與 mutation 已跑，等你決定進 verify 或補畫真頁面。"}
```
