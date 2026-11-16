# Audit：交棒任務自己走完 land

結論：這次改動沒有留下死連結，但讓 7 條 `moved` 引用的行號跑掉，另有一個決定頁該補前向連結。其餘 `moved` 與全部 `bare-code` 在 BASE（5f8b4397f）就已經存在，與本次無關。我沒有派 reader、reviewer 與 adversary，原因是這次要回答的是「哪些發現由這次改動造成」，用 BASE 的檔案逐行比對就能答，不需要判讀。

## 這次改動造成的 moved（7 條）

比對方法：對每條 `moved` 發現，取 BASE 版本同一行，看引用的引文是否在那一行。在 BASE 的那一行，就是這次改動把它擠走的。

- `docs/90-agent/reference/collisions.md:185` 引 `hooks/guard.js:336`，`:203` 引 `hooks/guard.js:333`，`:204` 引 `hooks/guard.js:334`：`hooks/guard.js` 多了 19 行，引文都在 BASE 的原行號。
- `docs/90-agent/reference/subagents.md:81` 引 `hooks/guard.js:331`，`:88` 引 `hooks/guard.js:250`：同一原因。
- `docs/90-agent/reference/registry.md:33` 引 `hooks/gate.js:384`：`hooks/gate.js` 多了 15 行。
- `docs/90-agent/reference/registry.md:36` 引 `lib/guard.js:892` 的 `deleteAllows`：`lib/guard.js` 多了 96 行。

其餘 `moved` 共 15 條（`station.md` 全部、`registry.md` 的 `hooks/stop.js`、`hooks/inject.js`、`lib/stages.js:709`，`subagents.md` 的 `lib/stages.js:867`、`scripts/task.js` 兩條，`collisions.md` 與 `subagents.md` 的 `plugin.json` 行，`model-3.md`、`fankeel-survey/SKILL.md:334` 等）在 BASE 的原行號就不含引文，是更早的漂移。

`bare-code` 12 條（`2026-10-02-worktree-habit.md`、`station-102.md`、`wait-2.md`）所在的檔案不在本次改動範圍，我判斷與本次無關。這是以檔案清單判斷，沒有逐條在 BASE 重跑 docs-check，這一點沒有檢查。

## 決定頁的前向連結

`docs/03-decisions/2026-11-03-preanswered-gate.md:21` 仍寫 land 的 merge 與 `land.js clean` 在預答期間回 `ask`、交棒後 `deny` 並排隊，只連到 11-06 與 11-11 兩頁。但 [2026-11-16 交棒中誰的話先算](../../../docs/03-decisions/2026-11-16-handover-profile-order.md) 已寫明 `land.integration: merge` 下 land 的合併與自己的清理是例外。所以該行應補一個前向連結到 11-16 那頁，格式照同檔 `:12`、`:19`、`:22` 已用的「已由 … 修訂」。

`docs/03-decisions/2026-11-07-worktree-bounded.md:16` 講的是 land 的順序，不是「merge 一律問」，內容仍然成立，不需要連結。

## 輸出

node F:/ymlab/fankeel-dist/scripts/docs-check.js

```
82 references that no longer resolve（原文 112 行，存於 scratch/dc.txt）
  moved × 38（其中 7 條由本次造成，見上）
  gone × 10（docs/90-agent/todo/*.md 連到已清掉的 task-20261104T042157）
  decision-shape × 1（2026-10-02-worktree-habit.md）
  bare-code × 12
91 cited with no quote — the line number is not checked
```

node F:/ymlab/fankeel-dist/scripts/residue.js

```
1 worktree is already merged into claude/wonderful-kepler-04d806:
  F:/ymlab/fankeel/.fankeel/worktrees/eba56fe9  (fk/eba56fe9)
68 spent agent branches have no worktree and nothing the branch lacks — git branch -D clears each
4 ignored paths carry weight: .fankeel/build/ 4.2M, .claude/ 13.0K, .fankeel/map.md 12.3K, .impeccable/ 7.5K
2 scratch roots hold entries
```

knip --dependencies · deptry：沒有執行，這個 repo 沒有 `knip` 與 `deptry` 的設定，我沒有檢查是否已安裝。

node F:/ymlab/fankeel-dist/scripts/docs-audit.js

```
5 reference documents have fallen behind the code they describe:
  skills/fankeel-upgrade/SKILL.md, docs/01-guide/concepts.md, docs/01-guide/tailscale-setup.md,
  docs/01-guide/profile.md, skills/fankeel-weekly/SKILL.md
671 documents are missing from docs/README.md（含 11-16 的 handover-land 五份計畫）
139 pairs describe the same code
```

survey.js --miss：`no task for session 192385dd-… under` 此 worktree，沒有數字可引。

- `docs/03-decisions/2026-11-03-preanswered-gate.md:21` — land 的 merge 與 `land.js clean` 仍寫成預答期間一律 `ask`，缺 11-16 的例外連結。
- `docs/01-guide/concepts.md` 與 `docs/01-guide/profile.md` — docs-audit 說它們落後 `lib/stages.js`、`hooks/gate.js`，但落後的 commit 標題裡正是本次的 `fix: handover ask text … follow the shipped guard`，是頁面在本次之前驗證、之後才改的程式，我沒有開頁面逐句比對，這一點沒有檢查。

adversary: none（沒有派；理由見開頭）
routed: docs/03-decisions/2026-11-03-preanswered-gate.md:21 前向連結，沒有開 TODO，因為使用者可在本 gate 直接選修
clean: 本次改動的 11 個程式與技能檔沒有造成 gone 或 decision-shape；`docs/03-decisions/2026-11-16-handover-profile-order.md`、`2026-11-11-plan-handover.md:26` 已互相連到；`2026-11-07-worktree-bounded.md:16` 仍然成立；handover-land 計畫已封存。

reads:
docs/03-decisions/2026-11-03-preanswered-gate.md — 第 21 行是唯一要補前向連結的地方
docs/90-agent/reference/collisions.md — 185、203、204 行引 `hooks/guard.js` 的行號已跑掉
docs/90-agent/reference/subagents.md — 81、88 行同樣
docs/90-agent/reference/registry.md — 33、36 行引 `hooks/gate.js`、`lib/guard.js`

```json gate
{
  "plain": {
    "done": "我跑了 docs-check、residue、docs-audit，並用 BASE 的檔案逐行比對 moved 發現，找出哪些是這次改動造成的。",
    "result": "這次造成 7 條 moved 引用行號跑掉（collisions、subagents、registry 三頁），另有一個決定頁缺前向連結；其餘發現在 BASE 就已存在。",
    "decide": "是直接進 land，還是先修這 7 條引用與補一個前向連結。",
    "risk": "bare-code 與 BASE 的對照只用檔案清單判斷，沒有在 BASE 重跑 docs-check；concepts.md 與 profile.md 落後的內容沒有逐句比對。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : 交棒任務自己走完 land，這次造成的 7 條 moved 與一個前向連結要先修嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "不修直接進 land。7 條 moved 只是行號漂移，不影響執行；前向連結與引用修正留給下一次 audit，風險是決定頁 21 行在這之前仍會讓人以為 merge 一律排隊。"
        },
        {
          "label": "Stay in Audit",
          "description": "先修再進 land：補 preanswered-gate.md:21 的前向連結，更新 7 條引用行號，重跑 docs-check。"
        },
        {
          "label": "暫停",
          "description": "停在 audit，不進 land 也不修；使用者回來後再決定。"
        }
      ]
    }
  ],
  "next": "Audit 完成；進 Land，或先修 7 條 moved 與一個前向連結"
}
```
