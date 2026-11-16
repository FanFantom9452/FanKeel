docs/90-agent/plans/2026-11-16-account-record.md — 3 tasks

1. 當前帳號先讀環境變數，讀數多記 login — lib/live.js, hooks/pane.ts
2. registry 記下帳號歷史 accounts — lib/registry.js:515-560, docs/90-agent/reference/registry.md
3. 花費頁帳號行顯示 uuid，暱稱寫進兩種鍵 — lib/quota.js, assets/station/days-page.js, assets/station/days-page.css

constraints: 9 lines, from map.md, package.json and the tests
lint: fankeel ledger — lint: clean
reviewer: 2 gaps, fixed（Task 3 漏改兩個測試檔裡比對舊帳號行的正規式，已補進步驟）
neighbours: `task.js intends` 回 none。不過鄰座「鄰座等待」正在 land，也改 `lib/registry.js`，所以 build 派工前要先等它 land、把 main 併進 fk/eba56fe9。

三個任務可以一起派（`ledger.js groups`：一組，agents），每個都是 implementer、sonnet（floor），共三個。設計表上的 `lib/station.js` 不用改，因為 `serialize` 已原樣把 `quota.accounts` 送上頁面，所以只列在 Task 3 的 Read。我沒有跑任何測試。

reads:
docs/90-agent/plans/2026-11-16-account-record.md — 三個任務的步驟與程式碼
F:/ymlab/fankeel/.fankeel/build/task-20261116T014749/design.md — 核准的設計
F:/ymlab/fankeel/.fankeel/build/2026-11-16-account-record/mockup.html — 花費頁帳號行的 mockup

```json gate
{
  "plain": {
    "done": "做了什麼：我把 design 拆成三個任務寫進 plan，lint 乾淨，一位審查員找到兩處漏改的測試，我已補上。",
    "result": "結果：環境變數與 login 一個任務，registry 的 accounts 一個任務，花費頁的 uuid 與雙鍵暱稱一個任務；因為三者不共用檔案，所以可以同時派三個 sonnet 實作者。",
    "decide": "要你決定：照這份 plan 進 build，以及之後各站要不要自動走 Recommended。",
    "risk": "還沒驗過或有風險：鄰座任務也改 registry.js，所以 build 前要先等它 land 再併 main；我沒驗 CLI 換帳號後 hook 會不會馬上讀到新帳號。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 記錄帳號，照這三個任務進 build？",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准 plan 並開始 build：先等鄰座 land 再併 main，然後同時派三個 sonnet 實作者；之後各站自動走 Recommended；不刪任何檔。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准同一份 plan 開始 build，但 build、verify、land 每站停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "沒有未決的取捨；留下只為改任務切法或某一步的程式碼。"
        },
        {
          "label": "暫停 Plan",
          "description": "停在 plan，next 設為「plan 待核准後進 build」。"
        }
      ]
    }
  ],
  "next": "plan 待核准後進 build（先等鄰座 land、併 main）"
}
```
