# Verify：TODO 全表盤點

結論：不能進 land。有兩處要回 build：audit 技能的新段落放錯位置，讓 `tests/test-audit.test.js` 變紅（這輪造成的）；`lib/landlog.js:53` 的變異沒被測試抓到。其餘三條 fast suite 紅燈是環境或更早留下的。

```
$ FANKEEL_BROWSER=<chrome.exe> node F:/ymlab/fankeel-dist/scripts/suite.js --session 27ffc78a-d0f9-4068-8502-5acb1d0995ea --fast
suite: 8386 pass, 4 fail @ 7fc2bd20 — TAP: F:\ymlab\fankeel\.fankeel\build\task-20261113T220349\suite.tap
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
1 reference that no longer resolves: docs/90-agent/todo/model-3.md:12  lib/stages.js:791 does not hold `model`
```

```
$ node --test tests/test-audit.test.js   (單跑也紅，不是負載)
the audit skill names test-audit.js in its code half, on its own line — not ok
```

```
$ 變異（commit e715aa689，7 個，sonnet，各在自己的 worktree）
applied 7 / killed 6 / survived 1 — survivor: lib/landlog.js:53
```

- fast suite 的 4 條紅 — 其中 1 條沒撐住：`tests/test-audit.test.js` 是這輪造成的（471ec8cd3 把「已拒絕的提案」段落插在 `test-audit.js` 那行和 `**Where the host opens it` 之間，測試要求那行是該節最後一行）。`a held port … EADDRINUSE` 是使用者自己的 28888 station 佔埠，環境因素，我沒動它。`Cited by`（`records/task-20261113T200112/card.md`）是前一個 task 留下的。`station-phone` 的 upload nonce 條單跑 10 過 0 敗，suite 內才紅，判為負載。
- 七個變異 — 沒全撐住：why.js 兩個（`project: p.name` 被拿掉、沒有 docs.json 不跳過）、docs-audit 兩個（merge 兩頁順序、重複 reject）、landlog 的 lock 年限與自己的 lock 都被測試殺掉，共 6 個。`lib/landlog.js:53`（「第一個 done 算數」的 `continue` 改成 `if (false)`）存活：`tests/landlog.test.js` 8 條照樣全過，所以這個保證沒有測試。
- 「station｜四項沒在瀏覽器看過」的真 Chrome 重拍 — 大部分撐住：用 Chrome 跑 `.fankeel/render.json`，docs-flow、docs-flow-drill、docs-flow-drill-412 都 ok，沒有 console 或 page 錯誤（只有 favicon 404）。Esc 退出的 expect 步驟通過且對話框仍開著；412 寬麵包屑「stage 路線 › plan」與「回上層」完整、沒被剪。平移還原：expect 步驟過了，但 render reviewer 沒量平移位移的數字，最後畫面左右偏移和 `drill-panned.png` 不同，不能說「還原到平移前」已證實。任務卡分頁上一輪已有結果。所以這條先不關，要等有人看過還原位置。
- 「測試｜整套太慢，等閒時重量」的整套計時單獨跑三次 — 沒做：我開始時機器上有 113 個 node 行程（其他 session），條件「機器閒、沒有 implementer」不成立，也要連跑三次整套（約半小時以上）。那條 todo 維持 blocked。
- 十個 task 逐 task 的 verifier — 沒派：只有整套 suite、docs-check、變異、重拍和我自己看過的兩個失敗，逐 task 對 plan 的核對沒做。
- adversary — 沒派：已經有兩條要回 build 的 row，回來後的 verify 再派。
- docs：`docs/90-agent/todo/model-3.md:12` 引 `lib/stages.js:791`，build 已知是更早留下的，不是這輪造成。沒有其他被這輪弄假的頁面，我只靠 docs-check 的輸出，沒另派 reader 逐頁看。
- fixed here：none（沒有只涉及 docs 的修正，沒有 commit 檔）
- adversary：nothing（沒派）

動到的環境：沒有停掉 28888 的 station。mutator 的 worktree 一開始在舊 commit，我第一次派出全被拒絕、沒改任何檔，第二次先 `git checkout --detach e715aa689` 才成功；七個 worktree 都在 `.claude/worktrees/agent-*`，要由 controller 清掉。

reads:
skills/fankeel-audit/SKILL.md — 把「已拒絕」段落移到 test-audit.js 那行的位置之後，或讓測試的範圍改對
tests/test-audit.test.js:188 — 失敗的測試與它找的段落範圍
lib/landlog.js:53 — 存活的變異，要補一個「done 之後又有 begin」的測試
tests/landlog.test.js — 補測試的位置
docs/90-agent/todo/station-96.md — 平移還原還缺數字證據
docs/90-agent/todo/test-19.md — 計時等機器閒時再量

```json gate
{
  "plain": {
    "done": "我跑了 fast suite、docs-check，派了 7 個變異（6 個被殺、1 個存活）和一次真 Chrome 重拍。",
    "result": "suite 8386 過 4 敗，其中 1 敗是這輪造成（audit 技能新段落擺錯位置），另有 1 個變異沒被測試抓到。",
    "decide": "要不要把這兩處退回 build 修，修完再 verify 一次？",
    "risk": "逐 task 核對與 adversary 沒做；平移還原沒有位移數字；「測試｜整套太慢，等閒時重量」的計時因機器不閒沒量。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : TODO 全表盤點，有 1 條新紅燈和 1 個存活變異，退回 build？",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "修 audit 技能段落位置讓 test-audit 轉綠，並補 lib/landlog.js:53 的測試；修完回 verify 派 adversary 與逐 task 核對。"
        },
        {
          "label": "Stay in Verify",
          "description": "先留在 verify，等機器閒時單獨量「測試｜整套太慢，等閒時重量」的整套計時三次，再一起帶著結果回 build。"
        },
        {
          "label": "Go to Land",
          "description": "不修直接收尾：會帶著一條這輪造成的紅燈 test-audit 進 main，不建議。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告與證據都已存在 verify.md，之後可接著做。"
        }
      ]
    }
  ],
  "next": "暫停在 verify：兩處待回 build，一是 audit 技能段落位置，二是 lib/landlog.js:53 缺測試"
}
```
