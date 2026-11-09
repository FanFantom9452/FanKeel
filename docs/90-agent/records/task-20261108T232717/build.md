- skills/fankeel-design/rules/saas.md (new) — 168 條帶來源 tag 的 SaaS 設計規則
- lib/designtraits.js、scripts/design-traits.js、skills/fankeel-design/SKILL.md — 新增 `--saas`，SKILL.md 16894 bytes，低於上限 16900
- skills/fankeel-design/rules/mobile-web.md — 新增 Installable web app 小節
- tests/design-rules-saas.test.js、design-traits-saas.test.js、design-rules-webapp.test.js (new) — 對應測試

done: 3 of 3 — ledger 顯示 3 of 3
docs-check: 修了 1 項（mobile-web.md:53 的 `preventDefault()` 去掉反引號），剩 1 項在計畫檔本身（引用 design-guide.md 的歷史文字），不改。

收尾做了什麼：整支 fast suite 跑了 7179 通過、13 失敗。失敗的 13 項都不是這次變更造成的：`scripts/quota.js` 與 `tests/station-live-*.test.js` 等是工作樹裡別的工作留下的未追蹤檔，另有 sources-doc 的 Cited by 檢查，因為工作樹裡有未登記的判斷頁。第一次 suite 曾多出一項 design-guide 測試失敗，是我們把 SKILL.md 的連結刪掉造成的，已補回。全樹審查員（一位）指出 `docs/03-decisions/2026-11-04-design-rule-modules.md` 仍寫五個模組；裁決：決策頁是不改寫的歷史，不動。

兩處收尾修正（SKILL.md 連結、mobile-web.md 反引號）尚未提交，commit 檔：`.fankeel/build/task-20261108T232717/build-commit.md`。

reads:
docs/90-agent/plans/2026-11-09-saas-webapp-design-rules.md — 計畫與驗收條件
skills/fankeel-design/rules/saas.md — 新規則模組
.fankeel/build/task-20261108T232717/suite.tap — suite 13 項失敗的明細

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : saas-webapp-design-rules，三項任務已完成，是否進入驗證？","options":[{"label":"Go to Verify (Recommended)","description":"三項任務皆已審查完成；suite 剩 13 項失敗，都來自工作樹裡別的未追蹤工作（quota.js、station-live 測試等），與本次變更無關。"},{"label":"Stay in Build","description":"不進驗證，留在 build 繼續處理；例如先處理那 13 項 suite 失敗是否要在這裡修。"},{"label":"暫停","description":"先停在這裡，之後再回來；兩處收尾修正尚待提交。"}]}],"next":"Build 完成，等待進入 Verify；收尾修正兩檔待提交。"}
```
