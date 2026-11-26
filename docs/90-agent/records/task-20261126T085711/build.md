# TODO 全表盤點 11-26 · build 報告

- lib/guard.js、lib/stall.js、agents/*.md（C 組）— 沒有時限的整棵樹搜尋被擋、孤兒搜尋被收掉、三個 agent 檔帶不要從根目錄找檔的句子
- lib/taskcard.js、scripts/task.js、scripts/land.js、docs/90-agent/reference/task-card.md（D 組）— 任務卡 schema 表、`down` 與 `land clean` 寫卡並標「land: not recorded」、`down` 收掉程序樹
- lib/webpush.js、lib/profile.js、scripts/station.js、Mobile.tsx、assets/station-v2/（E 組）— Web Push（RFC 8291/8292）、`notify.push` 鍵、站台推播迴圈與 /m 的鎖屏通知控制、uninstall 清 push.json、/m 的 render 格子與可走完的 F1 流程
- hooks/compact.ts、scripts/memory-check.js、agents/fankeel-slimmer.md、.fankeel/audit.json（F 組）— 濃縮保留使用者糾正、模組 import 不算規則文字、slimmer 逐檔比對
- lib/bench.js、scripts/bench.js（G 組）— `--arms foreign` 走 runner，不叫 claude
- scripts/tune.js、lib/lenses.js、scripts/suite.js、.fankeel/suite.json、agents/fankeel-retro.md（H 組）— `tune done` 收多個 id 且只回滾區塊外、禁用表被拿掉的列要有理由、fankeel 自己的 task 層（ban-check）、retro 可提禁用列
- docs/90-agent/reports/（A、B、I 組）— 發版檢查、補拍報告、cache 重量測、Trovara 試用報告
- lib/judgepage.js、scripts/judge.js、.fankeel/render.json（J 組）— 一批判決一張對照頁

done: 24 of 26 — 各組 ledger 的 `show`：A 1/2、B 2/2、C 3/3、D 3/3、E1 2/2、E2 1/2、F 3/3、G 2/2、H 3/3、I 2/2、J 2/2。沒做的兩個是使用者自己的手：A 的第 2 項（重開 Claude Code 看 Pane TODO 分頁）和 E2 的第 2 項（真的鎖屏 iPhone 收到問題）。
hands: 2
docs-check: 0 fixed、0 left 在本輪頁面上；全表仍印 196 條沒帶引文的警告和 175 條解不開的連結，都在別的舊頁，沒動
task-check: pass（H 的第 3 項：fankeel 自己的 task 層 `node scripts/ban-check.js` 從一開始就紅，12 行，持平；之後 `webpush.js` 改用 `writeAtomic`，降到 11 行）
listed: 起點就紅：.: node scripts/ban-check.js、12 行
deferred: docs/README.md — 我沒動它：它在主 checkout 是鄰座 session 的未提交檔。本輪新頁（task-card.md、release-check、patrol-shots、cache-rewrites、trovara-trial）的索引列和 `tests/contract.test.js` 的「頁數」要等 land 補，這是現在唯一一條屬於本輪的紅測試（「the index says as many pages as docs/ has」）。

## 這一輪做了什麼

我開了 11 個 plan，派出約 50 次 implementer、reviewer 與 render reviewer，每個 task 各由一個 reviewer 看過。reviewer 找到而且已修的：

- 一個沒有真的擋住 XSS 的測試（`batchPageOf` 的 pick 逃脫）、模組 import 沒有測試蓋到（`memory-check`）、`ban` 列拿掉的說明頁沒更新（enforcement.md）、`foreign-1.md` 的完成條件路徑、`development.md` 還說 `land.js clean` 不開卡。
- `uninstall` 漏掉 push.json（裡面有 VAPID 私鑰）。
- `lib/webpush.js` 自己手寫 rename，讓禁用表多了一列；改用 `registry.writeAtomic`，並在非 Windows 上把檔案權限收成 0600。
- /m 推播控制一開始沒有 render 格子，也沒辦法無頭走完按下去的流程。我加了 `--push on|subscribed|press` fixture 和 `m-push*` 格子，最後 render reviewer 回 `ship / ship`、`walk F1: ok`。
- 測試跟著新行為更新：`guard-recursive`（沒有時限的 rg、find 從頂層被擋）、`shots-origins`（新增三個 port）、`documents.md` 的一個行號。

## 我自己判斷的事（ruling）

- `Task H1` 的 reviewer 想把 `scripts/tune.js` 裡複製的 `rangeAt`、`blockRanges` 改成 import `lib/tune.js`；brief 明寫要複製（lib 沒匯出），所以沒改，成本是兩份相同程式碼。
- D2 的 `land.test.js` 的 `own()` 濾掉所有 `record:` 行比需要寬，reviewer 說是弱發現；沒收窄，成本是已落地路徑的 `record:` 行遺失不會在這個檔紅。
- 派去做 plan 裡寫 `in-session` 的 task（A、B、H3）都是交給 implementer 做，render reviewer 與 commit 由我發。
- B 組兩個 render reviewer 都回 `fix`，只因為沒有 base 截圖，所有發現都算新；報告把它們記進 `found:`，由 land 立條目，沒有改 `Shell.tsx`（station-117 的 `overflow shell-header x` 在 stress 下已經不出現）。

## 沒查的與風險

- 全表 fast suite 在最後一次是 7947 過、216 掛。我分過類：幾乎全是鄰座 session 的未提交檔（`assets/station/` 缺 `mobile.css`、`settings-steps.js`、`settings-page.js` 等，一次讓 188 個測試檔載入就掛）。屬於本輪、還紅的只剩 README 頁數那條。
- E2 的 Web Push 只用假的 permission 與假的 PushManager 走過；真機鎖屏收到問題是 E2 第 2 項，使用者的手。`notify-gone-settings` 兩個測試也在讀鄰座還沒有的檔，沒辦法確認 `notify.push` 與它的相容。
- F3 的 `.fankeel/audit.json`：pair `284f688613`（design skill 與 implementer 的 ladder）沒判；plan gate 要使用者點頭，我沒有這個點頭，所以留著開。另外 `--rules` 現在列 20 組不是 14 組（C 的新句子在四個 agent 檔都有一段），我判了新增的六組是故意的。
- 沒有開 task 層的 A、B、H 以外的整枝 whole-branch review 做不完整：做了一次只看跨 task 問題的 review，它找到的唯一一件（webpush 的 rename）已修。
- 留在磁碟上、請 land 清掉的：五六個 `.claude/worktrees/agent-*`、`station-ui/node_modules` 的 junction、`station-uinode_modules` 空目錄、`.fankeel/x1.txt` 與 `x2.txt`、`.git-p.diff`（有些被 hook 擋住刪不掉）。

reads:
- .fankeel/build/task-20261126T085711/build.md — 這份報告
- docs/90-agent/plans/2026-11-26-todo-patrol-index.md — 11 組的總表與共用介面
- docs/90-agent/reports/2026-11-26-patrol-shots.md — B 組補拍與要立條目的 `found:`
- docs/90-agent/reports/2026-11-26-release-check.md — A 組發版檢查，使用者確認欄還空著
- .fankeel/build/task-20261126T085711/render-e2.md — /m 推播控制的 render 結論
- .fankeel/build/task-20261126T085711/suite.json — 最後一次 fast suite 的失敗名單

```json gate
{
  "plain": {
    "done": "我把 11 組、26 個 task 裡的 24 個做完並各由 reviewer 看過，推播、卡片、guard、bench 等都已 commit。",
    "result": "fast suite 7947 過、216 掛，其中絕大部分是鄰座 session 還沒提交的檔案；屬於本輪、還紅的只剩 docs/README.md 頁數那一條測試。",
    "decide": "你要決定進 verify。另外有一組重複段落沒判，要你點頭它是不是故意保留。",
    "risk": "Web Push 只用假的權限和推播管理器走過，真的鎖屏 iPhone 收到問題與 Pane TODO 分頁重開確認，都是你自己的手。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點 11-26，24 個 task 做完，進 verify 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 驗這 24 個 task。README 頁數那條紅測試和兩個你自己的手（重開看 Pane、真機鎖屏收推播）留到 land 與收工清單。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，例如先處理 audit.json 裡 design skill 與 implementer 階梯那組沒判的重複段落，或先收掉磁碟上殘留的 worktree。"
        },
        {
          "label": "暫停 Build",
          "description": "停在這裡，所有 commit 都已落地。next 設成：build 完成 24/26，回來從 build gate 接著問。"
        }
      ]
    }
  ],
  "next": "build 完成 24/26，回來從 build gate 接著問"
}
```
