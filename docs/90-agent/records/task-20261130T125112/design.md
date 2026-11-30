# design — 補齊工作流缺口

## Situation

誰用：使用者本人，在 fankeel 的 gate、交棒和 commit 流程裡。這次不碰畫面，所以沒有 mockup。
Q1. build 中途問過一題，階段尾的 gate 還會不會問到我？
Q2. stage agent 寫的 commit 檔，能不能第一次就提交成功？
Q3. 交棒時 Claude Code 自己跳出權限詢問，會不會被拒絕並排進收工清單，這一輪還會繼續？
confirmed: 由 gate 的 option 一一併確認（使用者 11-30 說「這些都開任務阿 開始」）

## Approach

用 repo 裡已經有的判斷補兩個程式漏洞，再把拒絕 hook 的 Desktop 實測和兩條已完成的條目記錄下來。gate.js 只在 `isGate || backGate` 時寫入 `gateAsked`；commit.js 遇到 `into` 行後沒有列路徑時直接拒絕。

## 1. 中途提問不算 gate

- R1 hooks/gate.js 的 `emit`（:419）照樣呼叫 `registry.gateOpen(root, sid)`，因為 `gateAt` 和 `waited[stage]` 還要靠它記錄等待時間；只有 `isGate(mine, base) || backGate(mine, base)` 成立時，才傳入 `{ stage, hash }`，讓它寫 `gateAsked`。`base` 就是 hashOf 用的那組 questions。
- R2 在 tests/gate.test.js 加一例：build 中途問一題之後，`gateAsked` 仍是空的，`gateAt` 有值；接著問階段尾的 gate，`gateAsked.stage` 變成 build。

## 2. commit 檔的 into 行

- R3 scripts/commit.js：先對還沒 trimStart 的 `body.slice(into[0].length)` 檢查，開頭就是空行時，回 `commit.js: no paths after the into line` 並 exit 1。訊息只有一段時，原本已經會報「no blank line」；這次補的是訊息有兩段以上、第一段被當成路徑的情形。
- R4 agents/fankeel-brain.md:33 那句長句之後，另起一句：「`into <path>` 的下一行起逐行列路徑，然後空一行，再寫訊息。」lib/stages.js 的 COMMIT_RULE 不提格式，所以不動。
- R5 新增 tests/commit-into-nopath.test.js：commit 檔是 `into` 行、空行、兩段訊息。改之前，結果是 exit 0 且訊息的第一行進了提交的路徑，或是 git 回 pathspec 錯誤；改之後是 exit 1，輸出剛好是 `commit.js: no paths after the into line`，而且 HEAD 沒有變。

## 3. 拒絕 hook 的實測

- ~~R6 evals/away-deny eval case~~ — 不做。eval.js 跑的是 `claude -p`，scaffold 沒辦法把 session 紀錄設成離開狀態，`-p` 也不一定會觸發 PermissionRequest，所以跑出來的結果證明不了這支 hook（design review 第 6 點）。
- R7 Desktop 實測，Dispatch: user。你在一個 Desktop session 執行 `task.js away` 之後，讓它跑一個 allow 清單以外的呼叫。build 用 `.fankeel/build/intercepts/<日>.jsonl` 裡有沒有 away-deny 那一列來判斷，也看收工清單有沒有排進去、這一輪有沒有繼續。
- R8 把結果用「實測：」開頭，寫進 docs/90-agent/reference/away-stops.md 的 cc 列（:38）。有觸發就刪掉 :48「未解」裡 issue #99887 那行；沒觸發就照判定退回 A：拆掉 hooks/away-deny.js 和 plugin.json 裡的註冊，缺口留在「未解」。
- 判定記錄的其他部分不重做：三個沒採用的選項、hook 的規格、還原和「人在場時不生效」的測試，都已經在 0681a232b、a697e6482 落地，tests/away-deny.test.js 有釘住。

## 4. 兩條直接結案

- R9 在 docs/90-agent/reference/subagents.md 列 Workflow 實跑的那一節（:394-421 附近）加一行：11-30 的 verify 扇出實際跑完，報告帶回 render 審查和 adversary 兩個結果，證據是 .fankeel/build/task-20261129T142248/verify.md:29。
- R10 land 時，由 record.js 印出 `todo.js done` 行，主 session 照著執行，結掉 await-30（brain 卡住偵測）和 dispatch-2（Workflow 扇出）；gate-30、stage-agents-20 在 R1 到 R5 通過之後結案；away-16 要等 R7 有結果才結案。

| file | change | dispatch |
|---|---|---|
| hooks/gate.js, tests/gate.test.js | R1 R2 | implementer, sonnet |
| scripts/commit.js, tests/commit-into-nopath.test.js, agents/fankeel-brain.md | R3 R4 R5 | implementer, sonnet |
| docs/90-agent/reference/subagents.md | R9 | implementer, sonnet |
| Desktop 實測 | R7 | user |
| docs/90-agent/reference/away-stops.md（必要時加 hooks/away-deny.js、plugin.json） | R8 | implementer, sonnet，等 R7 有結果才派 |

costliest: R7 的 Desktop 實測，因為要你離開一次。拿掉它的話，交棒時拒絕權限詢問那條會繼續開著，away-stops.md 的「未解」也照舊。
proves it done: tests/gate.test.js 的新例現在會紅（中途問一題就寫了 `gateAsked`），改後會綠；tests/commit-into-nopath.test.js 也是現在紅、改後綠。R7 的判準是攔截日誌裡有沒有 away-deny 那一列；R9 用 grep 找得到 verify.md:29 那個引用。
against the map: away-stops.md 的 :48 會依 R7 的結果改寫或保留，cc 列只補上實測，不推翻原本的判定；subagents.md 只多一行。沒有衝突。
unverified: Desktop 主 session 會不會觸發 PermissionRequest，以及沒帶 interrupt 的 deny 之後這一輪會不會繼續。

## Design review

1. R1 寫錯函式、沒有 questions → fixed（改成 emit 和 base）
2. 整個 gateOpen 都跳過的話，會一起丟掉 gateAt → fixed（照樣呼叫，只有 gate 時才傳 asked）
3. 檢查要放在 trimStart 之前；只有兩段以上的訊息會出事 → fixed
4. R5 的判準沒辦法失敗 → fixed（寫明改前改後各自要看到什麼）
5. R4 沒寫要加在哪、要不要改 COMMIT_RULE → fixed
6. R6 用 -p 證明不了這支 hook → fixed（劃掉 R6，改成 R7 的 Desktop 實測）
7. R7 跟 :48 會互相矛盾 → fixed（R8 寫明兩種結果各自怎麼處理 :48）
8. proves it done 只涵蓋 R1 到 R5 → fixed（補上 R7、R9 的判準）
9. R9 沒寫加在哪一節、證據在哪 → fixed
10. R10 沒寫要結哪幾個 id、誰去執行 → fixed

- design-review: 10 items, 10 fixed

read at design: hooks/gate.js
read at design: hooks/resume.js
read at design: scripts/commit.js
read at design: lib/stages.js

upstream: cold read: 37 MISSING, 2 CHANGED, 0 bad cite — .fankeel/build/task-20261130T125112/design-coldread-1.md
- :65、:185 退回 A 的分支和攔截日誌判準 → fixed（R7、R8）
- :181 排隊紀錄和攔截列的斷言 → fixed（R7 的判準）
- :184 deny 訊息有沒有傳到模型 → fixed（R7 要看這一輪有沒有繼續）
- :195、:36、:167 Desktop 會不會觸發、出處 → fixed（unverified 和 R7）
- :177 「未解」那行 → fixed（R8）
- 其餘 31 條（:19-:70、:74-79、:156-:164、:173、:182、:183、:189、:190、:59）→ not done：這些是判定記錄本身和已經落地的 hook，0681a232b、a697e6482 加上 tests/away-deny.test.js 已經做完，這次只補實測。

spec: .fankeel/build/task-20261130T125112/design.md

```json gate
{
  "plain": {
    "done": "我寫好 design，讓一位 reviewer 審過、一位 reader 拿判定記錄對照，十條審查意見都改進去了。",
    "result": "gate.js 和 commit.js 各補一個漏洞並各加一條測試；拒絕 hook 原本要跑的 -p 實跑證明不了什麼，所以改成你在 Desktop 實測一次。",
    "decide": "你要決定照這個做法進 build，以及 Desktop 實測是在 verify 時做，還是排進收工清單。",
    "risk": "Desktop 主 session 會不會觸發這支 hook 還沒人看過，因為只有一次子 agent 觸發的紀錄。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 補齊工作流缺口，照這個做法進 build 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "接受做法並交棒：gate.js、commit.js 各補一洞配一測試，subagents.md 記扇出實跑；Desktop 實測排進收工清單。不刪任何檔。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "接受同一做法，之後每站 gate 照常問你；Desktop 實測依下一題的答案安排。不刪任何檔。"
        },
        {
          "label": "Stay in Design",
          "description": "留在 design：重新考慮要不要保留 eval.js -p 那支 case，就算它證明不了 hook。"
        },
        {
          "label": "暫停 Design",
          "description": "先停在這裡，next 設成：回來時決定是否照 design.md 進 build。"
        }
      ]
    },
    {
      "header": "Desktop實測",
      "question": "拒絕 hook 的 Desktop 實測什麼時候做？",
      "multiSelect": false,
      "options": [
        {
          "label": "verify 時我來做 (Recommended)",
          "description": "到 verify 時你在 Desktop 執行 task.js away，再跑一個 allow 清單外的呼叫；結果寫進 away-stops.md，交棒拒絕 hook 那條這次就能結案。"
        },
        {
          "label": "排進收工清單",
          "description": "這次先不做，記進收工清單；交棒拒絕 hook 那條留著不結，其餘照常收工。"
        },
        {
          "label": "不測，直接退回 A",
          "description": "拆掉 away-deny hook，缺口寫進 away-stops.md 的未解；交棒時 Claude Code 的權限詢問照舊會等人回應。"
        }
      ]
    }
  ],
  "next": "回來時決定：照 design.md 進 build，以及 Desktop 實測在 verify 做還是排進收工清單。"
}
```
