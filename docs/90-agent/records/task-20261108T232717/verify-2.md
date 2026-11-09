結論：第二次驗證確認快速套件剩 12 項失敗，全部屬別的 session；上次的 mkdtemp 失敗已修好。但這次派出的 adversary（獨立複審的 reviewer）打敗了一列：`saas.md` 對「剛好五項」導覽的說法與 `operate.md` 互相矛盾，要回 build 改一個詞。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session c472c2a7-f73e-46e4-a800-2b6d353dfb42 --fast
suite: 7189 pass, 12 fail @ dde962d6
```

```
$ grep -E '^not ok' .fankeel/build/task-20261108T232717/suite.tap
12 行：3189 quota（calibration is gone）、3997 sources-doc、5202-5207 與 6130-6133（station-live-head / station-live-maybe / station-waiting）
```

- 剩下 12 項失敗只有 quota.js、tests/sources-doc.test.js、station-live-head、station-live-maybe、station-waiting — 成立（12 項逐項對照 suite.tap，除這五處外沒有別的）。tmp.test.js 的 mkdtemp 失敗已消失。adversary 另外親跑 sources-doc：它列出的兩頁（fewer-dev-tools.md 未追蹤、records/task-20261108T222758/verify.md 早於本範圍提交）都不是本任務產物。
- saas.md 的 Draw 與 Review 各 84 條、八節條數相同、無殘留 TODO 或跳脫 — 成立（adversary 與上次各自獨立計數，結果一致）；但只比條數，未逐條比對語意，這是沒能確認的缺口。
- 測試能失敗 — 大致成立：design-rules-saas.test.js 斷言恰好 168 條，刪規則會紅；design-traits-saas.test.js 斷言有無 saas 的 trait 清單。弱點是把一條規則換成另一條不會被抓到；我與 adversary 都沒有做 mutation，因此未證實。
- saas.md 與 operate.md 的導覽上限一致 — 不成立。`skills/fankeel-design/rules/saas.md:10` 說五項上限適用橫向列；`operate.md:34`、`:60` 允許最多 5 項，所以橫向列剛好 5 項是合法的；但 `saas.md:82` 寫「五項或以上改用側邊欄，橫向列只限少於五項」。剛好五項時兩處互相衝突，saas.md:10 只讓 :82 勝出，並沒有讓規則一致。我已開檔核對這三處行文，成立。上次的 verify 把它判為相符，是錯的。修法一個詞：把 saas.md:82 的「five or more」改為「more than five」，或把「fewer than five」改為「at most five」。這屬 skills/，依規則回 build。
- 派出情形：adversary 1 個（fankeel-reviewer，agent 檔指定的模型），含 Security 視角，結果為無發現。沒有 reviewer 的 confirm 輪，因為我自己已核對該行。
- 我沒有編輯任何檔案。`skills/fankeel-design/SKILL.md` 目前有未提交變更，是另一個 live 任務（@uxerflow）的，我沒碰。
- docs: `docs/90-agent/plans/2026-11-09-saas-webapp-design-rules.md:208` 連到不存在的 design-guide.md（docs-check 唯一一項，計畫檔內的歷史文字，與上次相同）；沒有頁面因本次變更而變錯。
- fixed here: none（不產生 commit 檔）
- adversary: 導覽上限在剛好五項時自相矛盾（saas.md:10 與 :82、operate.md:34）→ build

reads:
skills/fankeel-design/rules/saas.md — 第 10 行與第 82 行，導覽五項的邊界
skills/fankeel-design/rules/operate.md — 第 34、60 行，最多 5 項的原文
tests/design-rules-saas.test.js — 第 30 行附近，只比對第 10 行的句子，可考慮補邊界斷言

```json gate
{"questions":[{"header":"Verify→Build","question":"Verify -> Build | fankeel : saas-webapp-design-rules，複審發現導覽「剛好五項」的規則自相矛盾，是否回 build 修？","options":[{"label":"Back to Build (Recommended)","description":"saas.md:82 說五項以上用側邊欄，與 operate.md 及 saas.md:10 的「最多 5 項」衝突；改一個詞即可，並可在測試補邊界斷言。快速套件其餘 12 項失敗仍屬他人。"},{"label":"Stay in Verify","description":"留在 verify，例如要先對 saas.md 做 mutation 或逐條比對 Draw/Review 語意，再決定。"},{"label":"暫停","description":"先停在這裡，之後再接續；矛盾的那句仍留在 saas.md。"}]}],"next":"adversary 打敗導覽五項邊界一列，待回 build 改 saas.md:82。"}
```
