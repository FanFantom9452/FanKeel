# Verify：交棒後卡住要大聲說

結論：spec 九節都有實作，每條完成條件都有一個在 base 上會失敗的測試，但對手審查員打倒兩列，需要回 build。第一列是 `requireConflicts` 沒把 `Delete:` 當成寫入，讓「A 刪檔、B 的檔 require 它」的兩個 task 被排進同一組平行跑，與 spec 第 1 節「Delete 與 Modify 同等」不符。第二列是 `hooks/inject.js:284` 排除了以「（手機）」開頭的 prompt，使在手機上回話的人不會寫 `spokeAt`，stop hook 會繼續推、可能寫出多餘的 `by: 'stop'` stuck，也不會把未看過的 stuck 標為看過。兩列我都自己打開那幾行確認過（`lib/plantasks.js:391` 只迴圈 `t.modify`；`hooks/inject.js:284` 確有 `startsWith('（手機）')`），所以沒有再派第二位 reviewer 確認。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 28e40e3d-4626-4119-834f-c28d191ed9fe --fast
suite: 8692 pass, 10 fail @ 892423c3 — workers: 31 — halved for 1 other active session
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
moved: docs/90-agent/reference/subagents.md:602 lib/profile.js:224 does not hold ... (共 12 條 moved，無 gone)
```

- 完成條件逐條有測試 — held（對手在 base 的檔案副本上跑範圍尖端的測試：stop 9 敗、guard-preanswer 5、plantasks-delete 16、gate-handover 13、commit-lock 13、stop-failure 5、mobile-away 6、pane-stopped 6、away-sim 1，所以每個測試都會失敗過）
- 快速 suite 的失敗都不是這次造成 — held，但數字要更正：build.md 寫 6 敗，實際是 10 敗（892423c3 是旁邊 session 的 commit，suite 跑的是它）。多出的四個是三個 land 預算測試（land 用了 2891，上限 2850）與 `settingsuggest` 的頁引用；對手在 ce2a5d4ab（這批的尖端）用 git archive 副本跑，stage-registry、stages、docs 都過，失敗來自旁邊的 830145d86 與 c617003e6
- spec 一到九節都已實作 — held
- `Delete:` 在每個計畫讀取處都算寫入 — did not hold（`lib/plantasks.js:391`）
- 使用者任何開口都寫 `spokeAt` — did not hold（`hooks/inject.js:284`，且 `tests/inject-stuck.test.js:82` 把這個偏離釘住了）
- 突變測試 — 沒做成：三位 mutator 的 worktree 都在舊 commit c631d1d9d，沒有這批的程式，都拒絕了，沒有突變結果；我只有對手的 base 副本紅燈作為「會失敗」的證據
- 沒驗：手機交棒卡片與 hooks 流程圖的 render（沒有 fixture 站台）、StopFailure 真實 payload 欄位名
- docs: 沒有這次改動造成的頁面失真；docs-check 的 12 條 moved 是 `subagents.md` 與 `survey/SKILL.md` 指向 `lib/profile.js`、`lib/stages.js`、`scripts/task.js` 的行號偏移，我沒逐條歸因到這批，所以不在這裡修
- fixed here: 無
- adversary: `requireConflicts` 漏 `Delete:` → build；手機 prompt 不寫 `spokeAt` → build（或把偏離寫進 spec）；build.md 的失敗數 6 應為 10（報告更正，不需改程式）

我派了 1 位對手 reviewer（agent 檔的模型）與 3 位 mutator（opus，全部失敗如上）。

reads:
lib/plantasks.js — 391 行 `requireConflicts` 補上 `t.delete`
hooks/inject.js — 284 行 `spoke` 的條件與 phone 例外
tests/inject-stuck.test.js — 82 行釘住的phone 行為，改的話要一起改
docs/90-agent/plans/2026-11-16-away-stuck-design.md — 第 1 節與第 7 節

```json gate
{
  "plain": {
    "done": "我跑了快速 suite、docs-check，派一位對手 reviewer 對照 spec 九節與完成條件；三位 mutator 因 worktree 版本太舊都沒跑成。",
    "result": "八組都實作了，完成條件的測試在 base 上都會失敗；但對手找到兩處與 spec 不符：requireConflicts 漏算 Delete，手機回話不寫 spokeAt。",
    "decide": "要你決定：回 build 修這兩處，還是照現狀進 audit，把這兩點留作已知缺口。",
    "risk": "沒做成突變測試；手機卡片與流程圖沒拍畫面；StopFailure 真實欄位沒對過；suite 實際 10 敗（非 build 報的 6），都來自旁邊 session。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : 對手找到兩處與 spec 不符，回 build 修嗎？",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build 補 requireConflicts 的 t.delete 並加測試，決定手機回話要不要寫 spokeAt（改程式與測試，或把偏離寫進 spec），多花一輪。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，由你先看對手兩列再決定是否要我補查；不改任何東西。"
        },
        {
          "label": "Go to Audit",
          "description": "兩處不修，直接進 audit 並把它們當已知缺口；漏算 Delete 會讓兩個有 require 關係的 task 被平行排程。"
        },
        {
          "label": "暫停",
          "description": "先暫停，之後再決定；任務保持在 verify，結果都已寫在 verify.md。"
        }
      ]
    }
  ],
  "next": "Verify 找到兩處與 spec 不符，等你決定回 Build 修還是帶著進 Audit。"
}
```
