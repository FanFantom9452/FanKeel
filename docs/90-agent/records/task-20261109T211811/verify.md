# Verify 報告：neighbour-wait

結論：本次改動（scripts/wait.js、guard 撞檔訊息、land 的背景 suite）都成立；fast suite 現在只剩 1 個失敗，且不是本任務的檔案。原因是鄰座未追蹤的判決頁 `2026-11-09-ai-manage-all-fankeel.md` 引用了 sources.md 的 `EVAL-BASELINE-261107`，卻沒列進該列的 Cited by。build 收尾註記要查的兩頁本任務判決（parallel-session-contention、neighbour-wait-no-wake）並不是失敗原因。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session ff47dfbc-1d1b-4b32-9eea-4ad171b5b7c9 --fast
suite: 7309 pass, 1 fail @ b6c0eb51
not ok 4059 - every docs/ page that cites a sources.md report is in that row's Cited by
  EVAL-BASELINE-261107 cites-but-not-listed: docs/90-agent/judgements/2026-11-09-ai-manage-all-fankeel.md
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
5 references that no longer resolve (collisions.md:152/155/177 與 subagents.md:90 的 lib/guard.js 行號位移；sources.md:99 指向不存在的 todo-patrol 計畫)
```

- wait.js 等鄰居放手，測試 4 個全過，能失敗 — held（缺口：`released`/`gone` 訊息與 `no session` 沒有測試，liveness 放手路徑未涵蓋）
- guard 撞檔訊息印出 wait.js 命令 — held（lib/guard.js:172-176；tests/guard.test.js:378-380 斷言）
- land 改為背景跑完整 suite 加 `--wait HEAD` — held 於文字（skills/fankeel-land/SKILL.md:63-69），但無測試斷言此措辭，且我沒有檢查 suite.js 如何解析 `HEAD`
- 完整（非 fast）suite 在修正後 — 未跑；本階段只跑 fast，land 會跑完整的
- docs: docs/90-agent/reference/collisions.md:152、155、177 與 subagents.md:90 的 guard.js 行號位移（本次 guard.js 改動使行號偏一到七行）；sources.md:99 指向不存在的計畫（早於本次）。位移是本次造成的，但屬 land 前 docs-moved 的工作，我未修。
- fixed here: 無（未派 fixer，未寫 commit 檔）
- adversary: 三點，皆不構成退回 build：完整 suite 未重跑（上面已如實標明）、land 措辭無測試、wait.js 測試漏掉 `released`/`gone`/`no session` 三條路徑。這三點是缺口，不是已證偽的主張，我留給使用者決定要不要補測試。

未檢查：suite.js 對 `--wait HEAD` 的解析；沒跑 mutation。已派 1 個 reviewer（adversary，檔案指定的模型）。

reads:
- .fankeel/build/task-20261109T211811/suite.tap — 失敗細節（約第 24924 行）
- docs/90-agent/reference/collisions.md — 第 152、155、177 行的 guard.js 行號位移
- docs/90-agent/reference/subagents.md — 第 90 行的行號位移
- scripts/wait.js — 缺測的 released/gone/no session 路徑

```json gate
{
  "plain": {
    "done": "重跑 fast suite、docs-check，並派一個 adversary 檢查證據；三項主張都成立。",
    "result": "fast suite 7309 通過、1 失敗。鄰座的判決頁沒登記進 sources.md，所以那個測試紅了。它不是本任務的兩頁判決。",
    "decide": "是否進入 Land；land 前需有人把鄰座判決頁登記或提交，並更新 collisions.md、subagents.md 的 guard.js 行號。",
    "risk": "修正後完整 suite 尚未跑；wait.js 的 released、gone、no session 路徑沒有測試；land 的 --wait HEAD 措辭沒有測試斷言。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : neighbour-wait，進入 Land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "本任務檔案沒有失敗；land 會跑完整 suite，那時鄰座判決頁的登記失敗與 5 項 docs 位移要先處理，否則 land 會停在紅燈。"},
        {"label": "Back to Build", "description": "回 Build 補 wait.js 缺的 released、gone、no session 測試並更新 guard.js 行號；代價是多一輪，現在沒有證偽的缺陷。"},
        {"label": "暫停", "description": "先停下，等鄰座登記 ai-manage-all-fankeel 判決頁後再回來。"}
      ]
    }
  ],
  "next": "land 前先處理鄰座判決頁的 sources.md 登記與 guard.js 行號位移，再跑完整 suite。"
}
```
