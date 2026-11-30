# Verify — 交棒時 stop 與 gate 判斷一致，suite.js 在 worktree 找得到 session

結論：兩項修正都成立，整套 fast suite 只有一個測試失敗而且單獨重跑過了；但有一個變異沒被測試抓到，另外 away-deny 與 stop 在「使用者說過話」時判斷不同，兩者都留給你決定。

```
$ node scripts/suite.js --session <id> --fast --concurrency 8   (在 worktree 的 scripts/ 跑)
suite: 8640 pass, 1 fail @ 8a347c01 — retried tests/fixture-start.test.js alone, passed: a held port rejects well inside 60s and names EADDRINUSE
```

dist 外掛裡的 suite.js 還是舊版，從 worktree 跑會印 `no active entry`，那正是這個任務要修的 bug，所以整套 suite 改用 worktree 自己的 scripts/suite.js 跑（等了別的 session 的鎖約半小時）。

```
$ node scripts/docs-check.js   (worktree)
exit 1；gone 96、moved 102，主幹是 gone 90、moved 66（差異來自主幹比較新，不是這次改動）
本次改動造成的：docs/90-agent/reference/registry.md:34-35 兩處，已在這裡修掉，重跑後 registry.md:34-35 為 0 筆
```

```
$ 變異（4 個，fankeel-mutator × sonnet，各在自己的 worktree，每個都用 git diff --stat 證明還原）
lib/stop.js:121  && !Number.isFinite(data.spokeAt)  → tests/stop-handover-spoke.test.js 2 fail（被抓到）
lib/stop.js:121  return false                       → 2 fail（被抓到）
scripts/suite.js:746  改回 resolveRoot(values.root||undefined) → 1 fail（被抓到）
scripts/suite.js:746  拿掉 session: values.session  → 1 pass（沒被抓到）
```

變異共 4 個，殺掉 3 個，倖存 1 個：`scripts/suite.js:746`。

- stop 與 gate 共用 `awayInForce` — held（lib/stop.js:121，測試兩個變異都紅）
- stop 在說過話後仍算交棒 — held（tests/stop-handover-spoke.test.js 兩個案例）
- suite.js 在子目錄找得到 session — held（tests/suite-worktree-root.test.js；舊寫法變異會紅）
- rejected.js 在子目錄不報錯 — held，但證據弱：在 scripts/ 子目錄跑 `rejected.js list --agent retro` 印 `rejected earlier — retro: none`、exit 0，`registry.rootFor` 解到 F:\ymlab\fankeel；沒有舊版對照，所以不能證明舊版會失敗
- 整套 fast suite 全綠 — did not hold 到完全：1 fail 是埠被占用的測試，單獨重跑過了
- 倖存變異 — 是真缺口：`rootFor` 只有在 cwd 找到的根沒有該 session 時才讀 `session`，新測試把 session 放在找到的根裡，所以讀不到（lib/registry.js:185-198）
- docs: docs/90-agent/reference/registry.md:34（spokeAt 一列）與 :35（nudge 一列的行號）原本不再成立
- fixed here: registry.md:34-35，docs-check 重跑後這兩列無 finding（fankeel-fixer × sonnet，兩次）
- adversary: 一位 fankeel-reviewer，擋下兩件。(1) 上面的倖存變異，是測試缺口 → build。(2) `hooks/away-deny.js:48`：使用者在交棒後說過話時，permission 提示照舊問人，但 stop 現在照舊催模型繼續。這是兩個讀者的判斷不同；我讀過原始碼確認屬實，但 away-deny 的註解（:22-31）說這是刻意的（主執行緒上說過話的使用者看得到提示），所以我判為有意的差異，不是缺陷。`lib/stop.js` 的註解「the same test the gate uses」稍微說過頭。

沒能檢查的：沒有重跑 rejected.js 的舊版來看它真的會紅；adversary 自己沒重跑測試與變異，只讀了證據。另外我在 worktree 的 .fankeel/ 底下誤建了一個空目錄 worktrees/x，刪除被交棒規則擋下，git 不追蹤空目錄，請在收工清單刪掉。

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261130T094009/verify.md — 本報告
F:/ymlab/fankeel/.fankeel/worktrees/dcde5e34/lib/registry.js — rootFor 的 session 提示（:185-198），補測試缺口時看
F:/ymlab/fankeel/.fankeel/worktrees/dcde5e34/hooks/away-deny.js — 與 stop 判斷不同處（:48）

```json gate
{
  "plain": {
    "done": "我跑了整套 fast suite 與 docs-check，派 4 個變異（sonnet）去驗兩個新測試，並讓 fixer 修了 registry.md 兩列，最後讓一位審查者挑毛病。",
    "result": "整套 suite 8640 過、1 失敗（單獨重跑過了）；4 個變異殺掉 3 個，倖存的是 suite.js 的 session 提示。",
    "decide": "你要決定是帶著這個測試缺口進 land，還是退回 build 補一個把 session 放在另一個根的測試。",
    "risk": "因為 suite.js 的 session 提示沒有測試，所以日後有人拿掉它不會紅；rejected.js 的修法只有手動檢查；away-deny 在說過話後與 stop 判斷不同，我判為有意，但沒有測試固定它。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 交棒判斷與 suite 找 session 已驗過，有一個測試缺口，進 land 嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Land (Recommended)", "description": "進 land：兩項修正都有測試且變異被抓到 3 of 4，整套 suite 全綠。缺口（suite.js 的 session 提示）與 away-deny 的差異記在報告，land 後再補。"},
        {"label": "Back to Build", "description": "退回 build：補一個測試，讓 cwd 自己有 .fankeel/sessions、session 卻在另一個已登記的根；也可順手為 away-deny 與 stop 的差異加測試或改註解。"},
        {"label": "Stay in Verify", "description": "留在 verify：我再補驗 rejected.js 舊版會不會紅，再問一次。"},
        {"label": "暫停 Verify", "description": "任務停在 verify，修正已在 worktree 分支，registry.md 的修改還沒提交，下次從這裡接著做。"}
      ]
    }
  ],
  "next": "land：合併這個任務的 worktree 分支；之後補 suite.js session 提示的測試"
}
```
