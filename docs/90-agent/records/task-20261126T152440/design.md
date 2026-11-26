# Design — 入口避讓：orient 標出別的 live session 已拿走的 TODO，start --todo 撞到時拒絕

## Situation

另一個 live session 用 `task.js start --todo` 把 id 記在它 registry 的 `todo` 欄位裡（`lib/registry.js:1462` `todosOf`）。新 session 進入口時，`scripts/orient.js` 的 `todoBlock`（:520）看不到 registry，所以照樣把那些 id 列成可選。`task.js start --todo`（:233、:684）也照樣寫進去。使用者在 survey gate 選了：patrol 跳過被拿走的 id，只拿剩下的；station 和手機頁這次不改。

## Approach

新增一個共用函式 `todoHolders(root, selfId, configDir)`，回傳 id → {sessionId, task}，orient 和 `task.js start` 都只呼叫它，所以兩邊對「誰拿著」的判斷一定相同。

它的規則：
- 讀 `registry.readActive(root)`，stood down 的 entry 本來就不在裡面。
- 排除自己：start 用 `--session`；orient 沒有 id，所以用 `live.envSession()`，讀不到就不排除。
- 一個 entry 算「拿著」的條件有兩種，滿足其中一個就算。第一種是 `readLive` 加 `isLive`（帶對方的 `data.configDir`）判成活的，並且 `presumedGone` 判成沒有消失。第二種是它帶 `handoffOf`，也就是交棒等人 adopt 的 entry，這種不看 liveness。
- liveness 量不到（`runningIds` 或 `readLive` 讀不到）時一律當「沒人拿」，因為錯拒一個 id 的代價比錯放大。

orient 在被拿走的 id 後面標 `在做 <id8>`（交棒的標 `交棒 <id8>`），被拿走的 Needs a decision 不當 offer，patrol 和 `start:` 那兩行只算沒人拿的 id。`start --todo` 把所有被拿走的 id 收集起來，印成一行 `refused:` 一次列完，讓 patrol 拿剩下的重跑；`--force` 放行。這個檢查放在 `openWorktree`（task.js:743）之前，所以被拒的時候不會留下 worktree。兩個 patrol 在同一刻同時 start 會同時通過檢查，這個 race 這次接受，不加鎖。

輸出範例（CLI 文字，沒有畫面，所以不畫 mockup，gate 核可的是這段文字）：

```
  Ready 25 — 25 在做（別的 session），0 可拿
    [ask-4] ask 截圖｜事後查不回 — 在做 d6c0d3de
refused: ask-4, ask-7 held by live session d6c0d3de (TODO 全表盤點). Drop them, or --force.
```

| file | change | dispatch |
|---|---|---|
| lib/todoholders.js | 新檔：`todoHolders` 照上面的規則 | implementer, sonnet |
| scripts/orient.js | `todoBlock` 拿 holders；標記、不 offer、patrol／start 行只算沒人拿的 | implementer, sonnet |
| scripts/task.js | `cmdStart` 在 :743 之前檢查；一行列完；`--force` | implementer, sonnet |
| lib/stages.js | INIT 第二條：標 `在做`／`交棒` 的 id 不當選項，patrol 只 start 沒人拿的 | implementer, sonnet |
| skills/fankeel/SKILL.md | :389「每個沒標 在做 的 Ready id」 | implementer, sonnet |
| docs/90-agent/reference/registry.md | `## What orient reports` 補標記、拒絕規則、race 接受 | implementer, sonnet |
| tests/todoholders.test.js、tests/orient-todo.test.js、tests/task-todo.test.js | 測試案例：live 鄰居、自己、交棒、stood down、`runningIds` 讀不到、另一個 config dir、多 id 裡只有一個被拿、被拒時不留 worktree、`--force`（用 tests/orient.test.js:400 的假 config dir 寫法） | implementer, sonnet |

proves it done: 這些新測試在現在的程式上會失敗，改完之後通過。在 main 的 checkout 跑 orient，25 條 Ready 全部標成 `在做 d6c0d3de`。
against the map: docs/90-agent/reference/registry.md `## What orient reports`，不衝突。
unverified: Desktop 和 CLI 混跑時，`isLive` 會不會把鄰居判成已經結束，還沒試過。
spec: in chat，就是這份 handoff。

## Design review

一個 fankeel-reviewer 審了第一版，回報 7 條，7 條都已經改進上面：
1. orient 和 start 原本對「量不到」的處理不同 → 改成共用函式，量不到一律當沒人拿。
2. orient 沒有看對方的 `configDir` → 共用函式用 `isLive` 帶 `configDir`。
3. orient 會把自己拿的 id 標成別人在做 → 用 `envSession` 排除自己。
4. 交棒的 entry 沒有 process，會被當成沒人拿 → `handoffOf` 的 entry 也算拿著。
5. 多 id 的 start 被一個 id 整個擋掉 → 一行列完所有被拿的，讓 patrol 拿剩下的重跑。
6. 檢查放在 openWorktree 之後會留下 worktree，而且沒加鎖 → 檢查移到 :743 之前；race 接受，寫進文件。
7. 測試案例不夠 → 補進測試那一列。

- design-review: 7 items, 7 fixed

```json gate
{
  "plain": {
    "done": "我照 survey 的結果定了做法，reviewer 挑出 7 個漏洞，我全部改進設計了。",
    "result": "orient 和 start 共用同一個判斷誰拿著 TODO 的函式；改 8 個檔，全部交給 sonnet implementer。",
    "decide": "你要決定照這個做法進 build，還是要改輸出的樣子或拒絕規則。",
    "risk": "Desktop 和 CLI 混跑時，live 判斷會不會把鄰居當成已經結束，還沒試過；兩個 patrol 同一刻 start 會撞，這次不處理。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 入口避讓，照這個做法進 build 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核可共用 todoHolders：orient 標 在做 不 offer，start 撞到一行列出並拒絕，--force 放行。不刪任何檔，之後全走 Recommended。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核可同一個做法，不刪任何檔，verify 和 land 的 gate 照常問你。"
        },
        {
          "label": "Stay in Design",
          "description": "改 orient 的輸出樣子，或改拒絕規則（例如只警告不拒、或要加鎖）；我改完再問。"
        },
        {
          "label": "暫停 Design",
          "description": "什麼都不改；next 設成：回來從 design gate 繼續入口避讓。"
        }
      ]
    }
  ]
}
```
