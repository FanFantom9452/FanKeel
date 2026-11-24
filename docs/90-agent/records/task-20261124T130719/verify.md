# Verify：TODO 全表盤點

結論：這一輪不能收。快測有 6 個測試紅，三組任務還沒完成，render 審查也判 fix。建議回 Build 處理。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 12404e2d-af65-4f62-8036-d871bcdae8e1 --fast
suite: 7669 pass, 6 fail @ 22bddc01 — still red: tests/resume.test.js, tests/source.test.js, tests/todo-gap-wording-b.test.js, tests/todo-skill-wording-a.test.js, tests/verify-map-wiring.test.js
```

```
$ grep "^not ok" .fankeel/build/task-20261124T130719/suite.tap
not ok 4921 - renderResume stays a readable size across every route and profile
not ok 5394 - every exported name is imported by something
not ok 7108 - skills/fankeel/SKILL.md:299 states 對象｜狀態 and the three-part description
not ok 7110 - skills/fankeel-audit/SKILL.md:217 states 對象｜狀態 and the three-part description
not ok 7159 - skills/fankeel/SKILL.md:300 tells the writer to carry a 完成條件 line
not ok 7417 - both skill pages still pass docs-check as reference
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
suite: 1 pass, 1 fail @ 22bddc01 — red at tests/sources-doc.test.js
```

- 快測全綠 — 沒成立：6 個測試紅。我沒有逐一查是這輪改動造成，還是先前就紅；只確定重跑單檔後仍紅。
- 15 組任務的各自測試（verifier 逐組跑）— 大致成立：a1、a2、b1、b2、c、d、e、f、g、k、m 的指定測試全過。
- 還沒完成、不能算過：H 第三項、H2 第一項、J 第二與第三項、L 兩項、A2 第三項（user 任務）。g 的第 5 步（真實 probe）與 h 的 412 實機量測也沒重跑。
- render 審查 — 沒成立：`disposition: fix`、`quality: polish`。`f-gate-survey` 的 TODO 列沒有可見的鍵盤焦點（45 處），列距只有 2 到 7 px（要 8）；`m-gate-sheet` 在 stress 下橫向溢出。抽屜內部捲動依設計紀錄不算缺陷。完整文字在 `verify/render.txt`。
- station-bundle-size 的 @slow 計時測試超時（中位數 2039.8 ms，上限 300 ms）；機器卡頓，未確認是負載造成。
- docs-check 另列 `users.md:124` 的 bare-code 與數筆過長句，都是風格警告，不是壞連結。
- docs: 無頁面因這輪被確認為過時；`users.md:16-17` 句子過長，屬風格。
- fixed here: 無（沒有 verify 內的修補，也沒有 commit 檔）。
- adversary: 沒有派。因為快測已紅、任務未完成，結論已經是回 build，加派只會加重機器負擔；所以這輪沒有第二位審查者的獨立結論。
- 收尾：我已停掉 fixture 伺服器（7 個，埠 28889 到 28897，不含 28888 的正式 station）。build 留下的背景工作 `bx25qwt0m` 我沒有權限停，請控制端自行處理。

reads:
.fankeel/build/task-20261124T130719/suite.tap — 6 個紅測試的完整輸出
.fankeel/build/task-20261124T130719/verify/render.txt — render 審查全文
.fankeel/build/task-20261124T130719/verify/l-bundle-shoot.md — L 兩項未完成的證據
.fankeel/build/task-20261124T130719/verify/j-gate-todos.md — J 第二、三項未完成
.fankeel/build/task-20261124T130719/verify/h-mobile.md — H 第三項未完成

```json gate
{
  "plain": {
    "done": "我讀完 15 組 verifier 的結果與 render 審查，跑了快測與 docs-check，並停掉 7 個 fixture 伺服器。",
    "result": "快測有 6 個測試紅，H、H2、J、L 還有任務未完成，render 判 fix，所以這輪不能收。",
    "decide": "要不要回 Build 修紅測試與未完成任務，還是留在 Verify 先查紅測試是不是先前就有。",
    "risk": "沒有派 adversary；我沒確認 6 個紅測試是這輪造成；slow 計時測試可能只是機器卡。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : TODO 全表盤點，快測 6 個紅、四組任務未完成、render 判 fix，要怎麼處理？",
      "options": [
        {"label": "Back to Build (Recommended)", "description": "回 Build 修 6 個紅測試、補完 H、H2、J、L 的未完成任務、處理 TODO 列的焦點與列距，之後重新進 Verify"},
        {"label": "Stay in Verify", "description": "先留在 Verify 查紅測試是這輪造成還是先前就紅，並補派 adversary，不改程式"},
        {"label": "暫停", "description": "先停在這裡，等你看過 verify/render.txt 與 suite.tap 再決定"}
      ]
    }
  ],
  "next": "快測 6 紅、四組任務未完成、render 判 fix；建議回 Build，或先留在 Verify 查紅測試來源"
}
```
