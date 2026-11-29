dcbf71424 chore: 0.269.0
要求: TODO 寫成像 plan 任務：要做的、驗收、不算完成三段，用 script 擋文字遊戲與繞過
做了什麼:
  - `todo.js new` 會拒收缺三段、`run:` 今天不紅、或完成條件只是空話的 ready 條目。
  - `todo.js done` 會檢查 sha 範圍碰到要做的路徑，`run:` 現在綠、在 base 紅，`user:` 只認 transcript；三段鎖進 `accept:` sha256，改了就要 `todo.js rewrite`。
  - 新測試檔可以先寫在要做的裡、標（新檔），lint 認得 `.test.tsx` 並自己找 vitest。
  - 11 條舊格式 TODO 改寫成三段；決策記錄 docs/03-decisions/2026-11-29-todo-acceptance.md。
  - plugin 已更新到 0.269.0，快取裡的 lib/todolint.js 已帶（新檔）規則。
為什麼這樣做: 文字規則擋不住繞過，所以改由 script 檢查並跑驗收命令；放棄了對舊條目的強制（沒鎖過的照舊關）。
驗過・沒驗過: main 合併後整套 8872 綠、12 紅——單獨重跑後 10 條綠（埠號、@slow、serve 為負載），剩 2 條非本任務：source.test related:（base 就紅，test-30 待人選）、todo-check 抓到主 checkout 5 份鄰居未追蹤 TODO。land.js release 因此沒放開 land.lock，已 `task.js stuck` 記下。
花費: 合計 $149.08，10 小時 6 分；主 session（opus-5-5）$39.70；subagent 277 個（opus-5-5、sonnet-5-5）$109.38。
還剩什麼:
  收工清單：
  - .fankeel/build/task-20261128T145612/queued.sh 22 條（多為 scratch 刪除與突變還原，皆註解掉，要你挑著跑）
  - `node F:/ymlab/fankeel-dist/scripts/land.js clean --session f04f976c-247d-43c8-8f1e-734688d69c3c`（交棒擋下；關 worktree 與 fk/f04f976c）
  - land.lock 仍在：test-30 選完規則或鄰居收掉未追蹤 TODO 後重跑 `land.js release`
  - todo-12（偽造 transcript 的 done）、todo-13（user: 規則，交棒先選 A）待你確認
  - （新檔）lint 例外是交棒時代答的，待你確認
  - worktree 裡的 station-ui/node_modules junction、E/F/G task-check.json 重建、agent worktree 與分支
  - 主 checkout 鄰居未追蹤 TODO：pane-38、station-119、station-120、suite-13、test-31（不是本任務的，未動）
suite: record stands @ 40770f42 — red as at base 4d5e98ac: no frontmatter key nothing reads carries a repository path
ci: unknown https://github.com/FanFantom9452/FanKeel/actions
紀錄: filed: docs/90-agent/records/2026-11.md#r-2026-11-29-f04f976c

```json gate
{
  "plain": {
    "done": "我把分支 merge 進 main、升到 0.269.0、寫好紀錄，並更新了本機 plugin。",
    "result": "main 上整套只剩 2 條紅，都不是這次造成的，所以 land.lock 沒放開，已記成 stuck。",
    "decide": "要不要收工；收工清單 22 條刪除、land.js clean 與兩條 TODO 規則等你處理。",
    "risk": "land.lock 還在，要等你選定 source 測試怎麼對待 related: 鍵，或鄰居收掉未追蹤 TODO，才放得開；CI 狀態 unknown。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : TODO 三段驗收已 merge 並發 0.269.0，收工嗎？",
      "options": [
        {"label": "Wrap up — 收工 (Recommended)", "description": "接受這次 land 並收工：merge 27ad60586、0.269.0 已裝；紀錄 docs/90-agent/records/2026-11.md#r-2026-11-29-f04f976c。"},
        {"label": "Stay in Land", "description": "沒有待決的事；留下只能等 test-30 或鄰居 TODO 處理後重跑 land.js release。"},
        {"label": "匯出並回顧", "description": "跑 record.js session 匯出這個 session，再派 retro 提 skill 修改。"},
        {"label": "暫停", "description": "先停在 land；next 記成 land.lock 待 release 重跑。"}
      ]
    }
  ],
  "next": "land.lock 待 release 重跑（test-30 / 鄰居 TODO）"
}
```
