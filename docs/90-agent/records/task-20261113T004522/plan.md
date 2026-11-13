docs/90-agent/plans/2026-11-13-todo-gap-index.md — 20 tasks，分 8 組（已 commit 進這個任務的 worktree，commit 5efd5d085）

A 寫入端與顯示（2026-11-13-todo-gap-a-code.md）
1. `gapOf`／`barTitle` 與 `todo.js new` 的拒絕 — lib/todo.js, scripts/todo.js, lib/station.js:409-436
2. orient 的「待決定」行印 `[id] title` — scripts/orient.js:544-549
3. station TODO 面板畫三行缺口 — assets/station/project-page.js, assets/station/project-page.css

B 規則文件（2026-11-13-todo-gap-b-docs.md）
4. reference/todo.md 寫明標題與 description 的格式 — docs/90-agent/reference/todo.md
5. fankeel、fankeel-build、fankeel-audit 指回新格式 — 三份 SKILL.md
6. fankeel-land、fankeel-retro-all、fankeel-init 指回新格式 — 三份 SKILL.md

C todo-check 報 error（2026-11-13-todo-gap-c-check.md）
7. 未完成條目缺三段式或缺｜報 error — scripts/todo-check.js

D1 到 D5 改寫 37 條（2026-11-13-todo-gap-d1…d5-rewrite.md）
8–20. 每個任務改寫三條（最後一個一條）的 title 與 description — docs/90-agent/todo/*.md，37 條的新文字都已寫在 plan 裡

constraints: 4 lines, from map.md, package.json, .fankeel/profile.json, lib/todo.js:108
lint: 索引 clean；A 組 clean；其他組只剩別組負責的 promise
reviewer: 4 位審查員（high），找到 12 個缺口，已修
dispatch: A、B、C 組 7 個任務派 opus（high），改寫的 13 個任務派 haiku 照抄 plan 裡的文字

順序是 A、B 先跑，A 做完後 D1 到 D5 同時跑，全部改寫完才跑 C。這樣 todo-check 的新 error 一開，37 條已經是新格式。我在 spec 之外多加了一件事：station「記成 TODO」表單寫條目要經過 `fromLine`，所以 `fromLine` 改成把 `現在：` 前面那段當標題。不改的話，C 組上線後，表單會拒絕所有輸入。

reads:
docs/90-agent/plans/2026-11-13-todo-gap-index.md — 共用介面、改寫規則、build order
docs/90-agent/plans/2026-11-13-todo-gap-a-code.md — 第一批要派的三個任務
docs/90-agent/plans/2026-11-13-todo-gap-c-check.md — 最後跑，含改寫前 37、改寫後 0 的量測步驟
.fankeel/build/task-20261113T004522/context.md — 已查過的測試與檔案事實

```json gate
{
  "plain": {
    "done": "我把工作拆成 8 組、20 個任務，37 條 TODO 的新標題和新說明都已經寫進 plan，4 位審查員找到的 12 個缺口我都修了。",
    "result": "A、B 兩組先做，A 做完後改寫 37 條，最後才打開 todo-check 的新 error，所以這次 land 上線時不會有任何一條是紅的。",
    "decide": "要不要照這份 plan 進 build，以及 build 之後每一站是全部照 Recommended 走，還是每站都問你。",
    "risk": "其他專案升級 fankeel 後，舊條目會被 todo-check 報 error，todo.js migrate 搬來的條目也一樣，因為 plan 沒有改 migrate。37 條新文字還沒用真的 gapOf 跑過。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 條目改寫，照這份 20 個任務的 plan 進 build？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核可 plan，開始 build。之後 verify、audit、land 都自動選 Recommended，只有硬停才問你。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核可 plan，開始 build，之後每一站的關卡都照常問你。適合想一條條看 37 條改寫結果的時候。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 修改。可以重寫某幾條的標題或說明，也可以讓 todo-check 的新 error 只在這個 repo 生效，或順便改 todo.js migrate，避免其他專案升級後滿是紅字。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，plan 已經 commit 進 worktree。回來後在 plan 關卡決定要不要進 build。"
        }
      ]
    }
  ],
  "next": "回來後在 plan 關卡決定要不要進 build；8 組 plan 已 commit 在這個任務的 worktree 裡。"
}
```
