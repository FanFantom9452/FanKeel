# audit — design 畫面入口關卡

worktree F:/ymlab/fankeel/.fankeel/worktrees/69d3790a（fk/69d3790a），修正已 commit 91c099786

node scripts/docs-check.js
本分支比 main 多出的只有：profile-keys.md:28/30/80 三處引用跑位（已修，重跑後消失）、profile.md:91 的舊引用（main 上原本在 :94，行號跟著移，非本次新增）、三份本任務 plan 引用 tests/design-widths.test.js 超過檔尾（plan 會在 land 歸檔）。其餘 moved／bare-code／long-sentence 在 main 上就有。
suite: 2 pass, 0 fail @ ad360a96

node scripts/residue.js
1 個 worktree 已併入 fk/69d3790a：.fankeel/worktrees/eba56fe9（fk/eba56fe9）
5 個已用完的 agent 分支：worktree-agent-a0ca7c61bc732603e、-a68b6d62aca9a5993、-a7ba706126399a1ab、-acb86e1d36a48f574、-ae3563b482e1ae388
空目錄：.fankeel/build/2026-10-09-build-verify-ab
（刪除在交棒期間不會執行，已排入收工清單；另有我比對 main 時建的 /tmp/mainck worktree，同樣排入）

knip --dependencies · deptry
knip 未安裝（npx 拒絕下載 knip@6.46.1）；deptry 不適用（沒有 Python）

node scripts/docs-audit.js
12 份 reference 頁落後程式碼；只有 docs/01-guide/profile.md 與本次有關，last_verified 已改成 2026-11-19。其餘（fankeel-upgrade、concepts、tailscale-setup、fankeel-weekly、what-runs 等）是 main 上原有的。
memory-check：worktree 沒有自己的 memory。input-check：沒有常駐載入的檔。

- skills/fankeel-design/rules/universal.md:9、rules/motion.md:9 — 仍說 design-traits 列出就載入，沒說方向草圖跳過（已修）
- docs/90-agent/reference/enforcement.md:45 — design.when.design.mockup 寫「none — prose only」，但 guard.js:462 經 entryProblem 擋四種情況（已修）
- skills/fankeel-design/SKILL.md:84 — 第 3 步的「是否前端工作」排在第 2 步 approach 之後，但關卡 A 在 approach 之前就需要它（已改成「before step 2」，SKILL.md 仍在 20700 bytes 上限內）
- docs/90-agent/reference/profile-keys.md:28/30/80 — 引用行號跑位（已修）

adversary: 一位 opus fankeel-reviewer，回了上面三列，全部成立並已修；pipeline.md:721-761 與 design.md:80-100 的 mermaid 逐條讀過沒有語法問題，但沒有實際畫出來
clean: SKILL.md、direction.md、guard.js、situation.js、designtraits.js、design-traits.js、shots.js、profile.js、agents/fankeel-mockup.md 的分支 diff；docs/01-guide/design.md；所有 rules/ 開頭；全 repo 搜尋舊說法（render.json 代答手機、只問一次、不問就畫）在現行頁面已無

found:

```json gate
{
  "plain": {
    "done": "做了什麼：我在 worktree 跑了五支掃描，派一位 opus 審查者找哪些文件不再成立，再把找到的六處改掉並 commit。",
    "result": "結果：本次改動造成的不一致都已修好，相關 413 個測試全過；其餘掃描結果在 main 上原本就有。",
    "decide": "要你決定：照這些修正進 land，合併回 main 並歸檔 plan。",
    "risk": "還沒驗過或有風險：pipeline.md 的 mermaid 圖仍沒畫出來看；新流程沒實機走過；residue 的分支與 worktree 刪除排在收工清單，交棒期間不會執行。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : design 畫面入口關卡，帶著六處修正進 land 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "接受審查結果：六處文件修正已 commit 91c099786，進 land 合併回 main（不 push）並歸檔 plan；刪除項排收工清單。"
        },
        {
          "label": "Stay in Audit",
          "description": "main 上原有的 12 份落後頁與 moved 引用要不要這次一起修；不修就留給下次兩週一次的 audit。"
        },
        {
          "label": "暫停",
          "description": "停在 audit，next 設為「audit 修正已 commit 91c099786，核准後進 land」。"
        }
      ]
    }
  ],
  "next": "audit 修正已 commit 91c099786，核准後進 land。"
}
```
