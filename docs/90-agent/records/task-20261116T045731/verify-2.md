# verify-2

結論：dispatch.workflow 的功能與新測試都成立；fast suite 紅 8 項，其中只有 1 項是這次改動造成的（`skills/fankeel/SKILL.md` 超過 byte 上限），其餘 7 項我逐項對過，都來自鄰居的檔案或測試。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 38dcb7d2-b90b-4e91-8a4c-7b1c76405d97 --fast
suite: 8867 pass, 8 fail @ 1ec049c9 — workers: 31 — halved for 1 other active session
```

```
$ wc -c skills/fankeel/SKILL.md ; sed -n 18p tests/skill-size.test.js
39399 skills/fankeel/SKILL.md
'fankeel': 38900, ...
```

八項紅的歸屬（我讀了 suite.tap 的錯誤內容，沒有照 build 的說法收下）：

- 這次造成：`tests/skill-size.test.js` 的 `fankeel is 39399 bytes, cap 38900`。範圍起點 `8d59d0da8^` 時該檔是 38894 位元組，所以是本次新增的 dispatch.workflow 段落推過上限。
- 未追蹤的 `docs/90-agent/reference/tiktok-sources.md`（git status `??`）造成兩項：docs 索引頁數（`docs/README.md does not say "Thirty-eight pages"`）與 `every fact of the four TikTok rows is on seen.md`。
- 其餘四項與本範圍無關：`docs/sources.md` 缺 `2026-11-16-trovara-land-judgement.md` 一列、`2026-11-15-parallel-split-quality-cost.md` 沒列在 Cited by、`todo/prose-1.md` 的過期引用與 `todo/*.md` frontmatter 路徑（profile-4、title-6、todo-9）、`tests/land.test.js:143` 的 clean 測試（suite 標註 owned by 192385dd）。
- 另外 `tests/skill-size.test.js:46/52` 與 `tests/land.test.js` 被 suite 標為 192385dd 擁有，所以這是 `owned by` 的紅，不能由我們改那個檔。

- dispatch.workflow 開關、`scripts/fanout.js`、`lib/workflow-fanout.js`、await 交棒 — held（`tests/workflow-fanout.test.js`、`tests/await-fanout.test.js`、`tests/fanout-text.test.js` 都在 8867 pass 之內；reviewer 讀過，沒有空洞斷言）
- judge brief 的 `Workflow returned:` 例外句 — held（`lib/render.js:1000`，`lib/render.js:1004` 有 workflow 行）
- fast suite 全綠 — did not hold（紅 8，1 項為本次，見上）
- `lib/stages.js:882` 舊註解 — 未修（被 claim 擋下，不影響行為）
- docs: none 因本次而新增為假；`docs-check` 剩 bare-code 舊決策頁與 todo 頁的 hash 提示，build 已記錄為非本次造成
- fixed here: none（沒有 fixer 動工，所以沒有 commit 檔）
- adversary: nothing（一個 `fankeel:fankeel-reviewer`，檔案釘定的模型；覆核了三項主張與 Security lens，無 finding。它沒有讀 subagent 轉錄，只列了目錄）

人要自己跑的檢查：spec 唯一未驗證的一點是主 session 在 profile 打開、skill 文字要求時，host 會不會真的開 Workflow。這需要主 session 實跑一次（`task.js profile set dispatch.workflow true` 後走一個 judge 或 survey 扇出）；dist 要等 release 才認得這個 key，所以我沒有嘗試。

land 前必須做的一件事：把 `tests/skill-size.test.js:18` 的上限從 38900 調到 39500，等鄰居 192385dd 的 claim 釋放後才能改。

reads:
- tests/skill-size.test.js — 上限那一行（claim 釋放後改成 39500）
- .fankeel/build/task-20261116T045731/suite.tap — 8 項紅的細節
- skills/fankeel/SKILL.md — 超出上限的 dispatch.workflow 段落

```json gate
{
  "plain": {
    "done": "我跑了 fast suite、對過 8 項紅的歸屬，並請一位 reviewer 覆核證據與安全面。",
    "result": "功能與新測試成立；8 項紅中只有 skill-size 一項是本次造成，另外 7 項來自鄰居的檔案。",
    "decide": "要不要在 skill-size 上限尚未調整的情況下進 land。",
    "risk": "host 是否真的開 Workflow 尚未實跑；skill-size 上限因鄰居 claim 還沒改，land 要求全綠前必須先改。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : dispatch.workflow，skill-size 上限還沒調，進 land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "進 land；land 前先把 skill-size 上限調到 39500（要等鄰居 claim 釋放），其餘 7 項紅屬鄰居檔案。"},
        {"label": "Back to Build", "description": "回 build，等 claim 釋放後調上限、修 lib/stages.js:882 的舊註解，再重跑 fast suite。"},
        {"label": "暫停", "description": "先停在這裡，什麼都不動。"}
      ]
    }
  ],
  "next": "claim 釋放後把 skill-size 上限調到 39500，再進 land"
}
```
