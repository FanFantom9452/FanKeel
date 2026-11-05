# Build 收尾報告：人離開的單一入口

- 實作範圍 ee74ae70..5e1d7ff2（跳過瘦身合併 3bfbf9f4），加上收尾的引用修正 c8e34066（docs: repoint code citations the away entrance moved，7 個 .md，只改行號）。
- fast suite：6424 通過、1 個失敗，單獨重跑 tests/serve.test.js 通過（detached serve 那一項，與本變更無關）。
- 整支變更的審查（一位 reviewer）：46 個相關測試全過，各處（registry、guard、mod、task.js、手機、band、Pane）互相一致。它提了兩點需要使用者知道（未改，已打開 hooks/guard.js:152-164 與 lib/registry.js:717、792 確認屬實）：
  1. `stopped` 在 ask 發出時寫入，只有下一次使用者輸入（`clearAway`）才清；在權限視窗按核准不算輸入，所以工作繼續了，band、Pane、手機仍會寫「停在某處」直到使用者打字。第二次硬停會覆蓋它。
  2. `preanswer` 在使用者回來後仍保留（設計如此），所以回來後硬停還會寫 `stopped`；三個畫面都以 `leavingAt` 為條件，不會顯示，但記錄會留著。
- 另有兩點小事不處理：設定頁 `sq.whereAway` 的說明（assets/station/settings-page.js:263）沒提第三個答案；窄的 Pane 會先丟掉 away 區段。皆為措辭或取捨，記為備註。
- docs-check：已用 docs-moved.js 修 8 條、fixer 修 11 條（c8e34066）；剩 5 條不是本變更要改的：計畫檔第 874 行引用 README 列文字（計畫檔未追蹤，判為誤報，ruling）；docs/README.md:414 的 tour-record.js 與兩個舊 decision 頁指向瘦身前的 SKILL.md 行號（write-once 歷史引用，不編輯，ruling）。
- 計畫檔 docs/90-agent/plans/2026-11-05-away-entrance.md 仍未追蹤，留給 land 提交。
- 未檢查：新測試拿掉分支後是否轉紅（審查者沒做變異）；render reviewer 未跑（沿用先前 ruling：fixture 無 away 列）。

done: 10 of 10 — ledger
docs-check: 19 fixed and 5 left
deferred: stopped 核准後仍顯示 — 建議記為 TODO 條目（本變更未涵蓋 PostToolUse 清除）

reads:
- docs/03-decisions/2026-11-05-away-entrance.md — 決定頁，驗證要核對的行為說明
- hooks/guard.js:152 — stopped 寫入點（上面第 1 點）
- lib/registry.js:717 — clearAway 與 setStopped 的清除時機
- .fankeel/build/task-20261104T200130/suite.json — 本次 fast suite 結果

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 人離開的單一入口，10 項都做完、suite 綠，進 verify？","options":[{"label":"Go to Verify (Recommended)","description":"10 of 10 完成，fast suite 6424 通過（1 個 serve 測試單獨重跑通過），整支審查無阻擋項；停在核准後仍顯示 stopped 的問題帶進 verify 檢驗。"},{"label":"Stay in Build","description":"先處理審查提的第 1 點：核准硬停 ask 後，stopped 仍留到下次使用者輸入，需加 PostToolUse 清除或改為只在 idle 時顯示。"},{"label":"暫停","description":"停在這裡，之後再接續；計畫檔仍未追蹤，留給 land。"}]}],"next":"進 verify：核對 away 入口三處畫面與 stopped 清除時機"}
```
