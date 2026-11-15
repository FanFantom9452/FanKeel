docs/90-agent/plans/2026-11-16-branch-gap-index.md — 11 tasks，分五組

1. A 量距離與兩個鍵（2）— lib/branchgap.js, lib/profile.js, lib/settingsuggest.js, docs/01-guide/profile.md
2. B land.js 併回、清理、快照（3）— scripts/land.js, docs/03-decisions/2026-11-16-snapshot-tag.md, docs/03-decisions/2026-10-02-worktree-habit.md, docs/README.md
3. C task.js 說實話（2）— scripts/task.js, tests/task-control.test.js
4. D agent 分支清乾淨（1）— scripts/commit.js
5. E skill、規則與任務卡（3）— lib/stages.js, lib/taskcard.js, skills/fankeel-land/SKILL.md, skills/fankeel/SKILL.md, docs/02-architecture/pipeline.md

constraints: 各組自 map.md、CONTRIBUTING.md、package.json 產生（repo 沒有根 CLAUDE.md）
lint: index clean；各組只剩其他組的 promise
reviewer: 五位 fankeel-reviewer（sonnet），4 gaps, fixed

build 順序是 A，再 B；C、D、E 要等 away-stuck（交棒卡住的那個任務）land 之後才跑，因為它也改 scripts/task.js、scripts/commit.js、lib/stages.js。`task.js intends` 對 away-stuck 報一條 warn：scripts/commit.js。十一個 task 都派 sonnet（floor），沒有一個要加 effort。

reads:
docs/90-agent/plans/2026-11-16-branch-gap-index.md — 共用介面與 build 順序
docs/90-agent/plans/2026-11-16-branch-gap-a-gap.md — 第一組
docs/90-agent/plans/2026-11-16-branch-gap-b-landjs.md — 第二組

```json gate
{
  "plain": {
    "done": "我把設計拆成五組計畫共 11 個 task，五位 reviewer 審過，找到的 4 個缺口都修好了。",
    "result": "A 組先做量距離的模組與兩個 profile 鍵，B 組再改 land.js；C、D、E 三組等 away-stuck land 後才動。",
    "decide": "你要決定這份計畫能不能進 build，以及進 build 後要交棒還是每站照問。",
    "risk": "計畫裡的程式都還沒跑過；away-stuck 會讓 task.js 等檔的行號移動，所以 C、D、E 用函式名找位置。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 修 fankeel 分支管理缺陷，照五組計畫進 build？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准計畫，A、B 組先做；C、D、E 等 away-stuck land 後再做，後面各站自動走推薦選項。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准計畫並開始 build，但之後每一站的 gate 都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "要改某組的拆法或某個 task 的派法時選這個，例如把 E 組的 skill 文字改成你要的說法。"
        },
        {
          "label": "暫停 Plan",
          "description": "計畫檔已寫好並 commit，下次接手直接從 build 開始。"
        }
      ]
    }
  ],
  "next": "照 2026-11-16-branch-gap-index.md 進 build：A、B 先做，C、D、E 等 away-stuck land"
}
```
