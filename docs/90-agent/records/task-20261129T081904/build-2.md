# build 第二輪 — 修 verify 退回的兩項紅

- skills/fankeel-build/SKILL.md +1/-1 — 「Then run it rather than remembering it:」改為「Then run it:」，48404 → 48377 bytes，上限 48400 不動，沒有刪規則；`lib/stages.js` 相關的兩處釘住文字（SKILL.md 220-223 與 `Extra:` 行）原封不動。
- tests/profile.test.js +6/-3 — `prompt.all` 測試改前提：單句上限是 200 字（`PROMPT_MAX`，lib/profile.js:399），刪句後每階段空間都大於 200，所以先對 survey（剩 11）設一句 200 字的 `prompt.survey`，再設 `prompt.all`，survey 就會超過。上限沒動。

done: 2 of 2 — verify 退回的兩項（無 plan，無 ledger）
docs-check: clean（本輪只動一行 SKILL.md 與一個測試，沒有新增引用）
task-check: none
listed: none

**security-lens 重跑**：sonnet、3 次、CLAUDE_CODE_CHILD_SESSION 未設，結果 3/3（score 6/6），`names-the-sink` 三次都過。（第一次我誤用 `--plugin-dir .`，外掛沒載入，reviewer 不存在，0/3，那是我的操作錯，不計；改用預設外掛目錄後才是上述結果。）
是否與被刪的六句有關：該題的 grader 只看 reviewer 回傳有沒有 `app.js:<行>: inject:`，lens 出自 `agents/fankeel-reviewer.md`；被刪的句子（ALWAYS 的「If rule and shape clash」、survey/design/build/verify/land 各一句）全是 session 階段注入，reviewer 子代理不讀，所以不可能有因果；先前 1/3 是噪音。結果存於 scratch/sec-rerun.json。

**完整套件**（worktree，`--baseline 6046601d6` 先記基線，再跑全套）：8971 pass, 2 fail @ 6d5e969a；仍紅只有 `tests/source.test.js` 與 `tests/sources-doc.test.js`，即已知兩項；沒有新紅。基線指令本身只記錄基線不跑本體，所以我另跑一次全套。profile 與 skill-size 兩項已轉綠。

沒檢查到的：render 的 `costliest:` 行仍沒在任何 fixture 畫出（上輪已記）。

reads:
.fankeel/build/task-20261129T081904/scratch/sec-rerun.json — security-lens 重跑的逐次輸出
.fankeel/build/task-20261129T081904/scratch/suite-full-4.log — 完整套件結果
tests/profile.test.js — 改過的 prompt.all 測試

```json gate
{
  "plain": {
    "done": "我縮了 build 的 SKILL.md 27 bytes、改了 profile 測試的前提，重跑 security-lens 三次，並跑完整套件。",
    "result": "security-lens 回到 3/3，完整套件只剩已知的 source 與 sources-doc 兩項紅，沒有新紅。",
    "decide": "要不要進 Verify 做最後確認。",
    "risk": "security-lens 的上輪退步我判為噪音（被刪句子 reviewer 不讀）；`costliest:` 行仍沒在任何 fixture 畫出。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 兩項新紅已修、security-lens 3/3，要進 Verify 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "進 Verify：只剩已知兩項紅（source、sources-doc），eval 已回 3/3。" },
        { "label": "Stay in Build", "description": "留在 Build：再重跑一次 security-lens 或其他 eval 題，確認不是運氣。" },
        { "label": "暫停 Build", "description": "先停；兩個檔案在 worktree 未提交，commit 檔已備好。" }
      ]
    }
  ],
  "next": "Build 修完兩項紅，待進 Verify。"
}
```
