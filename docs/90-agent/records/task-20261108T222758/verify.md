# Verify 報告：TODO 全表盤點

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 79968ebf-23a9-4ec7-ad95-96b60564201b --fast   (FANKEEL_BROWSER=chrome.exe 全路徑)
suite: 7168 pass, 14 fail @ 41f7d5cf
$ node --test tests/migrate-plan.test.js，把 scripts/migrate.js:78 的 `bad > 0` 改成 `bad > 99`（mutator，sonnet）
pass 5 fail 0 → pass 4 fail 1；還原後 git diff --stat 為空
```

- 快速套件 14 條紅逐條辨認 — held。屬別的 session 未追蹤檔案的有 11 條：tests/station-live-maybe／station-live-head 的 5189–5194 六條、station-waiting 的 6111–6114 四條，以及 quota.test.js 的 3171（scripts/quota.js 尚未提交）。2082（inject）與 5289（station-mobile-data）單獨重跑都綠，是別的 session 同時跑套件（suite 鎖 pid 42644）造成的負載型失敗，不是本 task 的變更。3978（sources-doc）有兩種原因：本 task 的 build 紀錄沒列進 `TODO-PATROL-261109` 的 Cited by，已在這裡修掉；現在剩下的是未追蹤判決頁 academic-humanizer-writer.md 造成的 PROSE-STYLES-261005，不屬於本 task。本 task 自己的紅：0（修後）。
- Task 6 手冊與 scripts/migrate.js 相符 — held。`plan: slug`、`session <id> configDir: rewrite`、`build`、`transcript`、`memory`、`unreadable <n>` 在 `total` 之前，全部對得上 migrate.js:51–79。小瑕疵：手冊寫 memory「只印檔數」，實際還印相對路徑（migrate.js:74），不算錯。
- Task 5 的測試能紅 — held。把 unreadable 條件改壞後，migrate-plan 由 5 過 0 敗變成 4 過 1 敗。只驗了 unreadable 這一條突變，其他行沒有突變過。
- Task 4（手機 gate 蓋住選項）— unverified。沒有量測，station-83 維持開啟，不以閱讀結案。
- docs: docs-check 回報 Every reference resolves（只有無引文行的提示）；本改動使之變假的頁面：none。
- fixed here: docs/90-agent/reference/sources.md:96（Cited by 補 records/task-20261108T222758/build.md），之後 sources-doc 對本 task 的列已綠；commit 檔 verify-commit.md。
- adversary: 沒有派 —— 沒有做，因此「證據是否被反駁」這一關未經獨立審視。

reads:
.fankeel/build/task-20261108T222758/suite.tap — 14 條紅的原始 TAP
docs/90-agent/todo/station-83.md — 手機 gate 仍開啟的條目
docs/90-agent/reference/sources.md — row 96 Cited by

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點，手機 gate 仍未量測，要進 Land 嗎？","options":[{"label":"Go to Land (Recommended)","description":"本 task 的紅已清零，其餘屬別的 session 或單獨重跑為綠；手機 gate 維持開啟、未驗證；未派 adversary。"},{"label":"Stay in Verify","description":"先補派 adversary，或等別的 session 的套件跑完後重跑一次快速套件。"},{"label":"暫停","description":"停在這裡；手機 gate 量測與 adversary 之後再接。"}]}],"next":"Verify 完成；本 task 紅已清，手機 gate 未量測，adversary 未派；等使用者決定進 Land。"}
```
