# build-2：verify 退回後的 strict 修正

- hooks/pane-steps.ts +5/-4 — advance、done、start 先取區域變數再檢查，TS2532 三則消失
- tests/pane-steps.test.js +6 — 新增越界 done、start 不改任何項目的案例

done: 修正已提交 95b5f308b..3a86f3dcb
docs-check: users.md:34、35 仍有 3 則 moved，引用的程式碼已改寫，需重寫句子，未動
task-check: none
listed: none

`claude plugin validate . --strict` 通過；tests/pane-steps.test.js 10/10。

reads:
hooks/pane-steps.ts — 修正後的索引檢查
docs/02-architecture/users.md — 第 34、35 行待重寫

```json gate
{
  "plain": {
    "done": "做了什麼：我把 hooks/pane-steps.ts 三處步驟索引改成先檢查再寫入，並補了越界索引的測試，已提交。",
    "result": "結果：claude plugin validate . --strict 通過，pane-steps 測試 10 個全過。",
    "decide": "要你決定：是否進 verify；點擊目標太小與 328 寬側捲兩項，早有一條既有 TODO 記著；我沒改，也沒再開。",
    "risk": "還沒驗過或有風險：users.md 第 34、35 行引用的程式碼已改寫、不只是位移，我沒重寫，docs-check 仍列 3 則 moved。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : Pane TODO 列表 hover 漂移：先量實際格高，再修，進 verify？",
      "short": "進 verify",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "render 審查要的兩頁已補進 render.json 並由測試寫出；verify 會重拍並再審。漂移修法等你在桌面版量完，已記成 pane-40。"
        },
        {
          "label": "Stay in Build",
          "description": "想先再請 render reviewer 重拍新頁、確認 disposition 變 ship：說一聲，我只重拍這兩頁。"
        },
        {
          "label": "暫停 Build",
          "description": "停在 build；next 設為「等桌面版量測再做 verify」。"
        }
      ]
    }
  ],
  "next": "build 補完 render 修正，等進 verify；漂移修法等 pane-40 的桌面版量測"
}
```
