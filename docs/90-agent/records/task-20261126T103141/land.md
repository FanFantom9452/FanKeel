8569b7170 chore: 0.257.0 - design review dispatched, design gate needs its line
要求: design 第 8 步的 1–4 項由不是作者的唯讀審查者讀設計文字，design 閘門缺審查結果行就拒絕
做了什麼:
  - design 第 8 步派一位 fankeel-reviewer 只讀設計文字，照三條規則對措辭發問，結果寫成 `## Design review` 段與 `- design-review:` 行
  - design 報告少了 `- design-review:` 行時，gate-check.js（stage agent）與 hooks/gate.js（主 session）都拒絕閘門
  - enforcement.md 的 design.5 列寫明由 hooks/gate.js、hooks/gate-write.js 強制、gate-check.js 檢查
為什麼這樣做: 照 verify 的 `- adversary:` 行抄一條缺行就擋的檢查；只擋缺行，不由程式檢查每項 fixed/kept，也不抄 spec-kit 的自勾清單、放行開關、40 條上限
驗過・沒驗過: 突變證明 stagegate.js、gate-check.js、hooks/gate.js:801 三處都被 tests/gate-check-design-review.test.js 擋住；main 上 suite 8266 pass、5 fail，4 個紅檔（contract、seen、sources-doc、station-doc）指向別的 session 未提交或新加的檔；沒驗過：hooks/gate-write.js 沒有專屬測試，只靠 gateErrors 的測試
還剩什麼: 收工清單 — 刪掉共用 stash 裡實作者留下的 名為 dr-base 的項目；移除 .fankeel/build/task-20261126T103141/scratch/mut 與 scratch/base 兩個暫存 worktree
suite: 8266 pass, 5 fail @ 8569b717 — still red: tests/contract.test.js, tests/seen.test.js, tests/sources-doc.test.js, tests/station-doc.test.js（都指向別的 session 未提交或新加的檔）
ci: unknown https://github.com/FanFantom9452/FanKeel/actions
紀錄: filed: docs/90-agent/records/2026-11.md#r-2026-11-26-39a69293

```json gate
{"plain":{"done":"我把分支併進 main，發了 0.257.0，dist 已拉、plugin 已更新，任務紀錄已提交。","result":"design 第 8 步現在派審查者讀設計文字，design 報告少了 design-review 行，閘門就會拒絕。","decide":"你要決定收工，還是先匯出這個 session 做回顧。","risk":"main 上還有 4 個紅的測試檔，因為別的 session 有未提交或新加的檔；共用 stash 的 dr-base 項目和兩個暫存 worktree 還沒清。"},"questions":[{"header":"Land→Done","question":"Land -> Done | fankeel : design reviewer 與 design-review 閘門，收工嗎？","multiSelect":false,"options":[{"label":"Wrap up — 收工 (Recommended)","description":"收工：任務結束，交棒解除；收工清單剩刪 dr-base stash 和移除 scratch/mut、scratch/base 兩個 worktree。"},{"label":"Stay in Land","description":"沒有待決的問題；留下來只為了先清收工清單再收工。"},{"label":"匯出並回顧","description":"先跑 record.js session 匯出這個 session，再派 retro 提 skill 修改建議，然後收工。"},{"label":"暫停","description":"先停在 land，next 設為「收工：清 dr-base stash 與兩個暫存 worktree」。"}]}],"next":"收工：清 dr-base stash 與兩個暫存 worktree。"}
```
