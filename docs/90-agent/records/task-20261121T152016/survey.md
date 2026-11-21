# Survey — Pane 實機一次點完

> fankeel map — 3219 markdown files, 29 planned, not built, 822 retired, 1040 undeclared（HEAD 7b998c136）

> fankeel survey — 4297 files, matching: pressremote, remote_busy, pane-tabs
> source: git
> skipped: 3 over the size cap, 1576 with no pattern for their extension
> declarations: hooks/pane.ts:920 pressRemote；hooks/pane-tabs.ts:9-20 hit 層的 Target 與 under()

結論：程式都已落地，這次剩下的是使用者在 Desktop 上親手點，加上兩份文件收尾與兩份計畫封存。

## 遠端 chip 被拒時的程式路徑

- hooks/pane-tabs.ts:24-25 — 透明 hit 層只在左鍵按下時送 `{id, x, y}`。
- hooks/pane.ts:1265-1268 — `ui.message` 收到後對照 `hit-<id>`，換成 `act.press === 'remote'`（:793），再呼叫 `pressRemote`。
- hooks/pane.ts:920-944 — `pressRemote` 先讓 chip 顯示「開啟中…」，最多 5 秒（`OPENING_MS`，:876），然後 `await $.command.run({ command: 'remote-control' })`。
- hooks/pane.ts:935-939 — 被拒時有兩個動作。第一，debug log 記一次 `fankeel pane: Remote Control not opened, <錯誤原文>`，同樣的錯誤不重記（`logOnce`，:88）。第二，每按一次都跳 toast（畫面角落的短暫提示）。錯誤是 `TypeError` 時，toast 是 `遠端沒打開：這裡不能代打指令，請打 /remote-control`（`REMOTE_NONE`，:915）；其他錯誤一律是 `遠端沒打開：session 在跑，等它停下或打 /remote-control`（`REMOTE_BUSY`，:910）。
- tests/pane-remote-press.test.js:150-184 — 已有四條測試鎖住上面的行為。
- 已安裝的 0.249.3 快取已帶這段程式。pane-30 說「沒說原因」的回報早於 9deeda8a8，所以那次看到的現象，現在應該已變成 toast。
- 要看真正的拒絕原因，只能讀 debug log。Claude Code 要用 `--debug` 啟動才會寫這份 log，檔案在 `~/.claude/debug/<session id>.txt`（docs/90-agent/todo/title-3.md:21 量過）。

## 使用者實機檢查清單（每步寫明看到什麼算過）

1. 在 Claude Code Desktop 開一個有 fankeel 任務的 session，打開 Pane。想抓拒絕原因的話，先用 `--debug` 啟動。
2. 依序點六個 tab：總覽、代理、Shell、任務、筆記、花費。每點一個，底線要移到它下面、字變粗，內容換成那一頁。計數 pill（tab 上的數字小框）寬度要剛好包住數字。
3. 滑鼠慢慢移過每個 tab、每個摺疊標頭、代理樹的箭頭、語言 EN、遠端 chip、監控站按鈕。指到的那個要變亮並上移 1px，移開就恢復原樣。這一步驗的是滑過訊息有沒有送到透明 hit 層。
4. 按住任一按鈕不放，它要變暗、下移 1px，放開後恢復。
5. 按底列的「監控站」，按鈕要顯示「開啟中…」，瀏覽器開好或 5 秒到了就恢復。
6. 用 Ctrl+加號、Ctrl+減號各縮放一次，回頭看 Pane 的格寬：tab 列、計數卡、底列都要對齊，不能被切掉或錯位。
7. 找一個有 9 個以上 agent 或 38 個計畫步驟的 session，看代理和任務兩頁，記下長清單是捲得動還是被截掉。
8. session 閒置時按「遠端」chip，Remote Control 要打開，或者顯示連結。
9. 請 session 跑一個長 turn，例如讀一個大檔，在它還在跑的時候再按一次 chip。要出現 `遠端沒打開：session 在跑，等它停下或打 /remote-control` 這句 toast。請把 toast 原文抄下來；有開 `--debug` 的話，也把 log 裡 `Remote Control not opened` 那一行抄下來。
10. 第 8、9 步任一步不對，就照原樣說出看到什麼。此時不寫 users.md，改回 build 修 hooks/pane.ts。

## station-ui-21 第三項中不需要實機的部分

- 第 1-2 步已在 d4ed3e981 做完：brain 規則在 agents/fankeel-brain.md:134 與 :147，users.md 的 `nature:` 在 :11，`## Screens` 在 :53。
- 實按通過後才能做的有四件。第一，在 docs/02-architecture/users.md:38（`The chip is a dot…`）之後加計畫第 6 步那句 toast 說明。第二，跑 `node --test tests/users-doc.test.js tests/worktree-land-order.test.js`。第三，封存 k-ready 計畫與它的 notes。第四，pane-21 過了以後也封存 l-bundle 計畫與它的 notes（docs/90-agent/todo/pane-21.md 的完成條件）。

- modules: docs/01-guide/profile.md — not touched — 只提到 Pane 設定，沒有改到
- modules: docs/01-guide/what-runs.md — not touched — 不改 hook
- modules: agents/fankeel-render-reviewer.md — not touched
- modules: skills/fankeel-build/SKILL.md — not touched — 計畫寫明 skill 不改
- modules: skills/fankeel-design/SKILL.md — not touched
- modules: skills/fankeel-design/design-guide.md — not touched
- modules: skills/fankeel-survey/SKILL.md — not touched
- modules: skills/fankeel-verify/SKILL.md — not touched

planned, not built: none 與 Pane 相關
not found: none
unknown: 第 7 步長清單的預期行為（捲動還是截斷）沒有寫在任何文件裡，要由使用者看過後決定；ui.message 裡呼叫 command.run 在 turn 進行中會不會被拒，也只有實按能確定
skipped: 1576 個沒有宣告樣式的檔，與這次無關，沒有派 reader
users: docs/02-architecture/users.md — 只核對了 Pane 段（:30-43），其他段沒有重讀
considerations: stops=none; away=n; neighbours=none
branch: none
class: bounded — 動的是已經存在的 Pane 流程，程式碼已落地，只剩實機確認和文件
route: unchanged

reads:
docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md — Task 3 第 3-8 步（:640 起）
docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md — Task 3 的點擊步驟（:817）
hooks/pane.ts — pressRemote 與 toast 文字（:904-950）
docs/02-architecture/users.md — 遠端 chip 句（:38）
docs/90-agent/todo/pane-21.md — 完成條件與封存指令

```json gate
{
  "plain": {
    "done": "我讀了 Pane 的遠端 chip 程式和兩份計畫，整理出十步實機檢查清單。",
    "result": "被拒時顯示原因的程式已經上線，k-ready 第三項只剩實按、一句文件和封存。",
    "decide": "你決定照這份清單進 design，還是先補清單。",
    "risk": "長清單該捲動還是截斷，沒有文件寫明，所以要等你看過再定；session 在跑時被拒的真正原因，要 --debug 啟動才看得到。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : Pane 實機一次點完，照這份十步清單進 design 嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded 分類和十步清單。design 會排定你在 Desktop 實點的順序，通過後由 session 補 users.md 一句並封存兩份計畫。"
        },
        {
          "label": "Stay in Survey",
          "description": "清單漏了你想點的東西，或某一步的過關標準不對；說出要改哪一步，我改完再問一次。"
        },
        {
          "label": "暫停",
          "description": "先不往下走。task 停在 survey，清單和程式路徑都留在這份報告裡，下次從這裡接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Pane 實機檢查停在 survey：十步清單已備好，等你決定進 design。"
}
```
