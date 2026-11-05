fankeel map：1658 份 markdown，5 份 planned, not built，441 份 retired，248 份 undeclared（HEAD 5158fa508）。
survey.js hardStop setStopped away queue：3523 個檔，skipped: 1 個超過大小上限、1531 個沒有該副檔名的宣告規則；declarations 命中 `lib/registry.js:708 setAway`、`:792 setStopped`、`hooks/gate.js:170 holdsForAway`，檔名命中 `docs/90-agent/todo/away-4.md` 與 `tests/away-*.test.js`。

- lib/guard.js:399-404 — `HARD_STOPS` 四類（push、delete、merge、launch）；delete 的正則把 `rm`、`git reset --hard`、`git branch -d/-D` 一視同仁，沒有 `git clean`、`checkout --`、`restore`、`stash drop`、`worktree remove --force`。
- lib/guard.js:427-432 — `preanswerStop` 在人不在時仍回 `ask`，reason 寫「waits for a person」。
- hooks/guard.js:132-164 — 先算 `hit`／`stop`，發 `ask` 後才呼叫 `registry.setStopped`（掃描擋下時不寫）。
- lib/registry.js:788-797 — `stopped` 目前是單一物件 `{kind, command, at}`；`clearAway`（:717）一併清掉。
- hooks/mod.ts:24-27 — 註解寫「沒人 → 引擎拒絕」，與實際（`decider: 'person'` 讓它一直等）不符。
- 讀 `stopped` 的四處，改成清單時都要跟著改：lib/mobile.js:72、lib/station.js:640、hooks/pane-band.ts:111、hooks/pane-status.ts:457（mod 與 lib 不能互相 require，所以兩邊各一份）。
- hooks/gate.js:170 — `holdsForAway` 只管 gate 的 hold，不列出排隊指令；「下一道 gate 與回報摘要列出每一條」目前沒有存放處以外的出口。
- 測試：tests/guard-preanswer.test.js:18-72（`kind()` 斷言 delete 類）、tests/phone-stop.test.js、tests/mod-decider.test.js 要改；細分規則要新增放行與硬停各一條測試與變異。
- 決策衝突：docs/03-decisions/2026-11-03-preanswered-gate.md:8,17 與 2026-11-05-away-entrance.md:8,18 明寫硬停「等人」、`stopped` 是單一物件；改成 deny 排隊等於修訂這兩份決策，要在 design 寫新決策並標明取代處。

planned, not built: 5 份 design-intent 頁，與這兩個 TODO 無關。
not found: hardStop（檔案裡實際叫 `HARD_STOPS`／`preanswerStop`）。
unknown: none — 使用者要求先確認，已由程式讀得與提議定案：(1) 只在 `leavingAt` 為數字時 deny，人在場（只有預答）仍 ask，因為 hooks/gate.js:171 的 `holdsForAway` 也以同一欄位判定離開；(2) 清單上限與去重照 registry 其他清單（`appendUnique`、最舊先被擠掉）：同一指令不重複，上限 20 條，每條指令仍切 120 字（`STOPPED_MAX`）；(3) 「tracked 檔」用 `git ls-files --error-unmatch` 判定，路徑比對只用於 `.fankeel/build` 與 tmp，無法判定時當作硬停。
skipped: 1 個超過大小上限的檔與 1531 個沒有宣告規則的檔，皆不在 guard／registry 範圍，已不再讀；未派 reader，範圍小且來源已逐行打開。
users: none — no front end（只有 station／pane 的顯示欄位）。
class: bounded — 流程都已在此（guard、registry、四個顯示處），但牽動兩份決策與 `stopped` 的資料形狀，design 要寫決策修訂。
route: unchanged

reads:
- lib/guard.js:380-440 — HARD_STOPS 與 preanswerStop，兩個 TODO 都改這裡
- hooks/guard.js:128-165 — ask 發出與 setStopped 的順序，要改成 deny 加入清單
- lib/registry.js:700-800 — setStopped、clearAway、leave 的形狀
- docs/03-decisions/2026-11-03-preanswered-gate.md — 要修訂的「等人」條文
- docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md — Q2–Q4 表格
- tests/guard-preanswer.test.js — 現有硬停斷言

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Design (Recommended)","description":"採用上列三項定案進 design：只在 leavingAt 有值時 deny、清單 20 條去重、tracked 以 git ls-files 判定，並寫新決策修訂 11-03 與 11-05。"},{"label":"Stay in Survey","description":"三項定案之一不同意時才選，請說明要改哪一項。"},{"label":"暫停","description":"停在 survey，不進 design。"}]}],"next":"design：寫排隊 deny 決策、stopped 清單形狀與 git 可逆性分類表"}
```
