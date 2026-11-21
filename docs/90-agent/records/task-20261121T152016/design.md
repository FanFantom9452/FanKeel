# Design — Pane 實機一次點完

## Situation

Pane 的程式都已上線（survey.md）。遠端 chip 被拒時的 toast 在 9deeda8a8／cce30d7ab 落地，`hooks/pane.ts:910` 與 `:915` 各有一句。剩下的是：使用者在 Desktop 上實機點、補一句 users.md、封存兩份計畫。

## Approach

使用者照 survey 的十步清單在 Desktop 上點一遍，session 記下每步結果。第 8、9 步都對，session 才補 users.md 那句 toast 說明，再封存 k-ready 與 l-bundle 兩份計畫；任一步不對，就照原樣回 build 修 `hooks/pane.ts`。

No mockup: this task draws no new screen. The design rule says "mockup first", but the thing to approve here is the order of clicks and what counts as passing, not a picture. Drawing a mockup of the existing Pane would only repeat what the user is about to click.

| file | change | dispatch |
|---|---|---|
| （Desktop 實機） | 十步清單，第 1–9 步 | user — 使用者在場親手點，session 逐步記錄 |
| docs/02-architecture/users.md | :38 後加一句：`Pressing the chip runs /remote-control; when the host refuses it, a toast says why — the session is busy, so wait for it to stop or type /remote-control, or this surface cannot run the command, so type it.`（k-ready 計畫 :647） | in-session — 一行、文字已定 |
| docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md 與 notes | 封存到 archive bucket | fankeel-mover — git mv |
| docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md 與 notes | pane-21 過了才封存 | fankeel-mover — git mv |

Cut: if step 7 shows the long list is truncated, scrolling is not built in this task. It is filed as a TODO, because no document says which behaviour is intended.

proves it done: 第 9 步的 toast 原文與 `REMOTE_BUSY`（hooks/pane.ts:910）一字不差；加句之後跑 `node --test tests/users-doc.test.js tests/worktree-land-order.test.js` 全綠。
against the map: docs/02-architecture/users.md 的 Pane 段（:30-43），沒有衝突。
unverified: Desktop 會不會真的畫出 toast（host 介面在本機沒有型別檔可查），只有實按能確定。
spec: in chat — 這份 design.md 就是交給 build 的 handoff。

```json gate
{
  "plain": {
    "done": "做了什麼：我把實機十步、users.md 一句和兩份計畫的封存排成 build 要做的四列。",
    "result": "結果：沒有要改的程式，只有你實點和一句文件；長清單若被截掉只記 TODO，不在這次做。",
    "decide": "要你決定：要不要照這個做法進 build，以及要不要交棒。",
    "risk": "還沒驗過或有風險：Desktop 會不會畫出 toast 只有實按才知道；因為你在場要實點，交棒會把實點延到收工清單。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : Pane 實機一次點完，照這個做法進 build 嗎？",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核可四列做法並交棒。不刪任何檔（封存是 git mv）。注意：你的實點會被記到收工清單延後，不會現在做。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核可同一個做法，build 一開始就請你照十步在 Desktop 上點，每步結果當場記下；之後每一站照常問你。"
        },
        {
          "label": "Stay in Design",
          "description": "沒有待決的設計問題；只有你想改過關標準或長清單的處理方式時才選。"
        },
        {
          "label": "暫停 Design",
          "description": "停在 design。next 設成：Pane 實機停在 design，做法已寫在 design.md，等你核可進 build。"
        }
      ],
      "multiSelect": false
    }
  ]
}
```
