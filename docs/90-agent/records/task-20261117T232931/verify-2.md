# Verify 第二輪：56c79cccf 的修正

結論：第一輪確認的退步已經消失，但快速套件仍有 4 個測試是紅的，我判斷它們與這次修正無關，卻沒能在基線上比對。

```
$ node --test tests/guard-recursive.test.js tests/guard-await.test.js
ℹ pass 17
ℹ fail 0
```

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 5642cb2d-0ae2-409e-9d8b-726fa50e98c5 --fast
suite: 7076 pass, 4 fail @ 668dccc3 — still red: tests/contract.test.js, tests/land.test.js, tests/seen.test.js, tests/source.test.js
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
132 cited with no quote ... bare-code: docs/03-decisions/2026-10-02-worktree-habit.md:19 ... （全是既有的提示，沒有失效連結）
```

- 引號樣式的 `<`/`>` 不再被當成重導向（lib/guard.js:1210 起改成對原始字詞判斷），`await.js --resume` 不再被當成第二次 await — held。這是跑過 17 個測試得到的，但我沒有在修正前的程式上跑一次來看它變紅（唯讀 hook 擋住了試跑），只靠 diff 推論舊碼會失敗。
- 修正只碰 4 個檔案（hooks/guard.js、lib/guard.js、兩個測試）— held，`git show --stat 56c79cccf` 確認。
- 快速套件全綠 — did not hold。4 個紅燈：`source.test.js` 失敗是因為 `docs/90-agent/todo/profile-4.md`、`title-6.md`、`todo-9.md` 的 description 裡有裸路徑，不是我這次檔案；`seen.test.js` 與 `contract.test.js` 的失敗與鄰座未提交的 `docs/README.md`、`tiktok-sources.md` 相符；`land.test.js` 有 3 個 `clean` 測試失敗，原因我沒查。這四個我沒有在基線上重跑，所以「與本次無關」是判斷，不是證據。
- scratch/mut-gr.js：worktree `agent-a91dddd26d413ed9f/scratch` 與主樹 `scratch/` 都不存在 — held，無殘留。
- hooks/pane-svg.ts 的 43 個診斷：這次修正沒有碰該檔，所以是先前就有的，但沒人追，所以我建檔了 `docs/90-agent/todo/pane-svg-1.md`（狀態 ready，完成條件是診斷歸零或逐一寫明可忽略的理由）。

- docs: none（docs-check 沒有新增失效引用；它列的 bare-code 是既有項目）
- fixed here: none，沒有 commit 檔
- adversary: 1 個 reviewer，sonnet，未能打倒主張。它指出兩個弱點，都不是退步：`hooks/guard.js:202` 的 `!/--resume\b/.test(command)` 會在命令任何位置匹配 `--resume`，同一命令裡另有 `--resume` 字樣就能繞過第二次 await 的阻擋；`>"o u"` 這種帶空白的貼身引號目標會多出一個假路徑，但只會多擋、不會漏擋。它沒有打開那 4 個紅燈測試，也沒跑舊碼。

reads:
tests/guard-recursive.test.js — 新的引號樣式測試
tests/guard-await.test.js — `--resume` 測試
hooks/guard.js — 第 202 行 `--resume` 判斷過寬
.fankeel/build/task-20261117T232931/suite.tap — 4 個紅燈的名稱
docs/90-agent/todo/pane-svg-1.md — 新建的 TODO

```json gate
{
  "plain": {
    "done": "我重跑了守衛測試、快速套件與 docs-check，並為 pane-svg.ts 的診斷建了一筆 TODO。",
    "result": "第一輪的退步已經消失，守衛測試 17 個全過；快速套件仍有 4 個測試是紅的。",
    "decide": "要不要在 4 個無關的紅燈下進入 Land，或先回 build 收緊 hooks/guard.js 第 202 行的 --resume 判斷。",
    "risk": "4 個紅燈我沒在基線上比對，land.test.js 的 clean 失敗原因也沒查；Land 會跑完整套件，可能因此被擋。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，退步已修好但快速套件有 4 個紅燈，要進 Land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "守衛退步已確認消失。4 個紅燈看起來來自鄰座的未提交檔與別筆 TODO，Land 會跑完整套件，若紅燈仍在就會在那裡被擋下。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在這裡，先在基線上重跑那 4 個測試，確認它們不是這次修正造成的，再決定。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 收緊 hooks/guard.js 第 202 行，讓 --resume 只在 await.js 的同一段命令內才放行，並補一個測試。"
        },
        {
          "label": "暫停",
          "description": "先停在 verify，不往下走，之後再回來。"
        }
      ]
    }
  ],
  "next": "Land：先看完整套件的 4 個紅燈，再合併；hooks/guard.js:202 的 --resume 判斷可另開 TODO。"
}
```
