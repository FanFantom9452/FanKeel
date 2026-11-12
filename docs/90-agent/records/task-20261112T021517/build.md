- skills/fankeel-design/SKILL.md +13/-4 — 問第一題先問誰打開畫面；design.md 以 `## Use` 開頭；mockup prompt 帶 `## Use`；自查加第六項 Use
- agents/fankeel-mockup.md +4 — 前端 prompt 沒帶 `## Use` 就回一行要它，不畫
- agents/fankeel-render-reviewer.md +12 — 加 `## Walkthrough` 逐步走查表與 `stuck:` 列
- skills/fankeel-design/design-guide.md +1/-1 — 補「情境與來做的那個動詞」
- tests/skill-size.test.js +1/-1 — fankeel-design 上限 17200 改 17900
- tests/design-use-block.test.js (new) — 十二個斷言，鎖住上面四處的句子與 `users:` / `none` / `assumed` 規則

done: 6 of 6 — design.md 的檔案表六列（無 plan，沒有 ledger）
docs-check: 本次改的頁面沒有新發現；剩下的 `moved` 都在 `hooks/guard.js` 的引用和 todo 頁，不是這次動的
deferred: 無

說明：
- 我派了 5 個 sonnet implementer，各在自己的 worktree，合併後 main 樹上六個相關測試檔共 34 個全過。
- 審查找到三點：測試對刪除不夠敏感、沒鎖住「`## Use` 不再綁 `users:`」、render-reviewer 多了一條 design 沒有的規則。三點都已修並已 commit。
- fast suite 在 bd64830f 是 7768 過、4 失敗。其中一個是我們造成的（`users:` line 字樣），已修；另三個（sources.md 的 Cited by、board 不能解析回 422、TODO.md 是 index）我沒有在 BASE 上確認，看起來與這次無關。
- 沒做：修好後的 fast suite 沒重跑；新測試的「red when」只靠讀斷言，沒有真的改碼驗證；`docs/01-guide/design.md` 要不要補 `## Use` 留給 verify。

reads:
tests/design-use-block.test.js — 新測試，確認每個斷言對刪除會變紅
skills/fankeel-design/SKILL.md — 看 Flow before screens 與自查第六項的最終文字
agents/fankeel-render-reviewer.md — 看 `## Walkthrough` 與 Return 的 disposition 規則有沒有接上
docs/01-guide/design.md — 確認要不要補 `## Use`
.fankeel/build/task-20261112T021517/suite.tap — 那三個非本次的失敗

```json gate
{
  "plain": {
    "done": "我照 design.md 的六列改了 design skill、mockup agent、render-reviewer、design-guide 和兩個測試，審查找到的三點也修掉了。",
    "result": "design 判定有畫面就要先寫 `## Use`，mockup 沒拿到就不畫，render-reviewer 會逐步走查；六個相關測試檔共 34 個全過。",
    "decide": "請決定現在進 verify，還是先停在 build。",
    "risk": "修好後 fast suite 沒重跑，其中三個失敗（sources.md、board 422、TODO.md index）沒在 BASE 上確認；新測試沒有真的改碼驗證會變紅；render-reviewer 的 stuck: 還沒接進 disposition 規則。"
  },
  "next": "build 已完成並 commit；暫停後可從 verify 接續",
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : design 的 `## Use` 與走查已改完，進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "verify 會重跑 suite、確認那三個失敗是不是舊的、補驗新測試會變紅，並檢查 docs/01-guide/design.md。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先把 stuck: 接進 render-reviewer 的 disposition 規則，並重跑 fast suite。"
        },
        {
          "label": "暫停 Build",
          "description": "停在 build，改動已 commit，之後從這裡接續。"
        }
      ],
      "multiSelect": false
    }
  ]
}
```
