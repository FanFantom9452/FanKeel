# Verify：人離開的流程（單一入口）

結論：行為與決定頁相符，fast suite 全綠；有一處小的不一致（離開分鐘數 band 與手機差一分鐘）與三項延後項，都不擋 land。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 57fb42de-bfa0-4aba-8b22-29efbcb665ad --fast
suite: 6425 pass, 0 fail @ 9ec9d93f
```

```
$ node --test tests/away-decision.test.js tests/mobile-away.test.js tests/task-away.test.js tests/guard-preanswer.test.js tests/mod-decider.test.js
ℹ tests 25 / ℹ pass 25 / ℹ fail 0
```

```
$ docs-check（同一筆紀錄經 mobileModel 與 awaySegs，臨時腳本，已刪）
MOBILE preanswered ["build","verify"], stopped push
BAND   " 離開中 125 分 ","代答 build verify","停在 push：git push"
```

- 單一入口 `task.js away`、現站也預答、離開題第三答案 — held（決定頁逐條對 `lib/registry.js` 的 `leave`、`awayAnswers`、`hooks/gate.js` 的 `preanswerFor`，由 adversary 與我各讀過）。
- 同一筆紀錄 band 與手機列出相同的代答站 — held（見上，ad-hoc 執行；沒有已提交的測試比對兩邊，兩邊各用自己的 fixture）。
- 同一筆紀錄兩邊的「離開幾分」 — did not hold：`hooks/pane-bar.ts:180` 用 `Math.floor`，`lib/mobile.js:73` 用 `Math.round`，離開 125.5 分時 band 寫 125、手機寫 126。我打開這兩行確認過。
- 本 task 的 fast suite — held，6425 pass、0 fail @ 9ec9d93f（較早 5e1d7ff2 那次有一個 serve 測試失敗，重試後過，目前紀錄是乾淨的整輪）。
- 帶入 1：`stopped` 在硬停 ask 發出時寫入（`hooks/guard.js:152` 附近），只由使用者下一句話清（`lib/registry.js:717` 的 `clearAway`）— 這就是 design.md 第 12 行與決定頁寫的設計，不是偏離；但在權限提示按核准後，band、Pane、手機仍說「停在…」直到使用者打字，這是設計留下的缺口。依指示不在此修，記為延後（新增 TODO 由 land 處理）。
- 帶入 2：`preanswer` 在使用者回來後仍在，之後再硬停仍會寫 `stopped`，但三個畫面以 `leavingAt` 為門，所以不顯示，下一句話時清掉 — 與 adversary 查到的一致，決定頁沒寫這點，記為延後。
- 決定頁「還沒驗的」：`decider: 'person'` 在真實 auto mode 是否擋住分類器、host 對帶 `answers` 的 allow 是否不再顯示問題 — 無法用測試驗證，只有單元測試；這裡不宣稱已驗。
- mutation 沒跑（build 未跑，我也沒補）：新測試是否會轉紅沒有證據；兩個弱點是 `decider` 只有單元測試、`tests/mobile-away.test.js:34` 只用 regex 讀原始碼檢查 CSS 與 i18n。
- render reviewer 未派：沿用先前裁定（fixture 沒有 away 列）。
- 檢查範圍：25 個測試檔加 adversary 的 30 個（含 away-leave）；沒追 `hooks/inject.js` 的 `notice` 何時會設（有 notice 時 `clearAway` 不執行，未驗）。
- docs: none（docs-check 剩下的 bare-code 是 todo/judge-6.md:18、todo/notify-2.md:18，與本變更無關）。
- fixed here: none。
- adversary: 兩列被反駁 → build：(1) 上述 floor 對 round 的分鐘差；(2) 第二次說「要離開」（`task.js away` 或 `hooks/resume.js:66`）會無條件覆寫 `leavingAt` 與 `preanswer`，離開計時重來，決定頁與測試都沒說這是否有意。皆為小項，未派第二位 reviewer 確認（我已自己打開 (1) 的兩行）；我把它們列為延後而非擋 land，使用者可選回 build。

reads:
docs/03-decisions/2026-11-05-away-entrance.md — 決定頁，land 要寫進結論的行為
hooks/pane-bar.ts:180 — 分鐘 floor 與 lib/mobile.js:73 的 round 不一致
hooks/guard.js:152 — stopped 寫入點（延後項 1、2）
lib/registry.js:717 — clearAway 時機

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 人離開的流程單一入口，進 land？","multiSelect":false,"options":[{"label":"Go to Land (Recommended)","description":"fast suite 6425 pass 0 fail，行為與決定頁相符；帶入的兩項與 adversary 找到的分鐘數 floor/round 差一分鐘、第二次離開覆寫計時，都記為延後，不擋 land；mutation 與真實 auto mode 的 decider 沒驗。"},{"label":"Back to Build","description":"把 band 與手機的分鐘數統一，並決定第二次說要離開是否保留原計時，再補一個比對兩邊的測試與 mutation。"},{"label":"暫停","description":"next 設為「verify 已寫在 verify.md，回來決定延後項要不要先修再 land」。"}]}],"next":"Go to Land：延後項（stopped 核准後仍顯示、分鐘數差一、重複離開覆寫）進 TODO"}
```
