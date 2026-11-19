# plan — station 版面重新設計

docs/90-agent/plans/2026-11-19-station-redesign-index.md — 16 組 39 tasks（K、L 各一個 user task）

build order: A, D2, F0, K 同時；D 在 D2 後；B 在 A 後；C 在 B 後；E 在 D 後；F1 在 C、D、F0 後；F2、G 在 F1 後；I 在 C、D 後；H 在 I 後；J2 在 G 後；J1 在 J2 後；L 最後。

constraints: 各組 Global Constraints 取自 map.md（200 行）與 CLAUDE.md
lint: index clean（補了 7 列共用介面：changes、TreeEntry、FileText、readOnly、nonce、App.tsx、PrefsNav）；16 組各自只剩他組 promise，沒有一條 promise 被全部 16 組漏掉
reviewer: 16 個 reviewer 先前跑完；B、F0 已修，其餘 12 組由 12 個 planner（opus）照 findings.md 修完；修完後沒再派 reviewer 複查
鄰座: design 畫面入口關卡（6d88395e，plan，在 worktree）也要改 `lib/profile.js`、`docs/01-guide/profile.md`（我們 F0）與 `hooks/guard.js`（我們 K）
風險: H 的期間改用 `started` 篩（I 的 `inRange`），已落地的圖另過 `ended`；舊 `#/s/<id>/cost` 進工作頁顯示「這個分頁還沒有做好」

```json gate
{
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : station 版面重新設計，照 16 組計畫開工？",
      "options": [
        { "label": "Go to Build (Recommended)", "description": "核准 index 與 16 份 group plan（39 tasks），照 build order 從 A、D2、F0、K 開工；K、L 的 user task 到時一起做。" },
        { "label": "Stay in Plan", "description": "先派 12 個 reviewer 複查 12 份修過的計畫再開工；多一輪花費，換掉修正時引入新錯的機率。" },
        { "label": "暫停", "description": "next 設為「plan 已收尾，等 Plan→Build 核准」；之後 /fankeel 接手直接問這題。" }
      ]
    }
  ],
  "plain": [
    "做了什麼：接手停在 plan 的任務，重派 12 個 planner 修完 reviewer 找到的問題，補齊 index 共用介面 7 列。",
    "結果：index lint 乾淨，16 組共 39 個 task，每條設計承諾都有組負責。",
    "要你決定：照這份計畫開工，或先多跑一輪 reviewer 複查修過的 12 份。",
    "還沒驗過或有風險：修正後沒有再審；鄰座任務也要改 lib/profile.js 與 hooks/guard.js，之後合併可能衝突。"
  ]
}
```
