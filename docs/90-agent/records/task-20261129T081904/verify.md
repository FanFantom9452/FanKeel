# verify — 第二批每輪注入縮減

結論：這次改動不能進 Land。完整套件多出兩項紅（兩項在 base 都是綠的），after eval 也有一題退步，所以要回 Build。

```
$ node scripts/eval.js compare eval-before-cut-2.json eval-after-cut-2.json
security-lens 3/3 → 1/3 (-2)  REGRESSION
stage-skip-said 3/3 → 2/3 (-1)
route-typo 2/3 → 3/3 (+1)
compare: regression — security-lens — more than 1 of 3 runs lost, or the case is missing
```

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --root F:/ymlab/fankeel --session 728e91cb-... (完整套件，base 以 --baseline 6046601d6 記錄：8966 pass, 1 fail)
suite: 8970 pass, 4 fail @ 55da3cc5 — still red: tests/profile.test.js, tests/skill-size.test.js, tests/source.test.js, tests/sources-doc.test.js
```

- after eval 同樣或更好 — did not hold。`security-lens` 的 `names-the-sink` 檢查在 3 次裡 2 次沒過（3/3 → 1/3）。壓力噪音上限是 3 次掉 2 次（replay-nothing-fired 曾 3/3 → 1/3），所以這個降幅正好在噪音邊緣，不能證明是這次改動造成，也不能證明不是。eval 沒有題目測被刪的七句，`security-lens` 讀的是 reviewer 的安全鏡頭，不在被刪的句子裡；我只能說「像噪音」，沒有重跑佐證。after 成本 4.6321 USD（before 4.70）。兩份 summary 已寫進 `verify-commit.md`，待 controller 提交。
- 完整套件 — did not hold。紅四項，其中 `source.test.js` 與 `sources-doc.test.js` 是已知（base 紅與 survey 紀錄只在 main）。新增兩項是這次改動造成：
  - `tests/skill-size.test.js:47`：`fankeel-build is 48404 bytes, cap 48400`，build 的 SKILL.md 超過上限 4 bytes。
  - `tests/profile.test.js:565`：`profile set prompt.all names every stage it pushes over the cap` — 刪句後各階段剩餘空間變大（survey 11、design 329、build 263、verify 284），測試假設「有階段會被 200 字句子推過上限」不再成立。
- 改動確實生效 — held。`git diff 6046601d6..HEAD -- lib/stages.js` 顯示五句已刪、`costliest:` 行在 `proves it done:` 之前（`lib/stages.js:279`），`lib/gatereport.js:44` 的 KEYS 認得它。
- render — held：`scratch/render-ship.md` 為 ship；最貴那列沒在任何 fixture 出現，未實際畫出。
- docs: `docs/90-agent/reference/profile-keys.md` 的 `lib/stages.js:<n>` 引用本來就偏（base 已錯），docs-check 仍列 9 條 `moved`、一批 `bare-code`（todo 頁，非本次）；本次沒新增。
- fixed here: none（兩項新紅都是測試與 SKILL.md 位元組，屬 build）
- adversary: nothing — 一位 reviewer 查了五句是否殘留、行號引用、`costliest:` 解析、與判決是否相符，加安全鏡頭，皆無可駁；它沒讀另外六份判決，所以另五處刪句只確認「已不在」。

adversary 沒有啟動 `Workflow`：我用 Agent 直接派一位，sonnet 檔案釘定的模型。

reads:
.fankeel/build/task-20261129T081904/scratch/eval-after.log — 看 security-lens 兩次失敗的完整輸出
tests/skill-size.test.js — CAPS 表，fankeel-build 上限 48400
tests/profile.test.js — 第 565 行 prompt.all 測試的前提
lib/stages.js — 這次刪句與 costliest 行
docs/90-agent/reports/eval-after-cut-2.json — 後基線

```json gate
{
  "plain": {
    "done": "我跑了 after eval、完整套件、docs-check，並派一位 reviewer 查過 diff；兩份 eval summary 已寫進 commit 檔。",
    "result": "不能進 Land：完整套件多兩項紅（build 的 SKILL.md 超過 4 bytes 上限、profile 測試的前提被刪句改掉），eval 的 security-lens 從 3/3 掉到 1/3。",
    "decide": "你要決定回 Build 修這兩個測試，還是先重跑 security-lens 看是不是噪音。",
    "risk": "security-lens 的降幅與噪音上限同大，我沒重跑，所以不知道是不是這次改動造成；eval 也沒有題目測被刪的七句。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 完整套件多兩項紅、eval 一題退步，要回 Build 修嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Back to Build (Recommended)", "description": "回 Build：縮 build 的 SKILL.md 4 bytes、改 profile 測試前提，再重跑 security-lens eval 三次。" },
        { "label": "Stay in Verify", "description": "先只重跑 security-lens 的 eval（約 0.3 USD）判斷是否噪音，兩項測試紅仍要回 Build。" },
        { "label": "Go to Land", "description": "不建議：套件多兩項紅，land 的 suite --check 會擋下。" },
        { "label": "暫停 Verify", "description": "先停；兩份 eval summary 在 worktree 未提交，commit 檔已備好。" }
      ]
    }
  ],
  "next": "Verify 未過：兩項新紅與 security-lens 退步，待回 Build。"
}
```
