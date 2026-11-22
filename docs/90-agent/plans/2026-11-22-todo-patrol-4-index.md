---
status: design-intent
task: task-20261121T160736
---

# TODO 全表盤點（第四輪）— Index

**Spec:** [survey.md](../records/task-20261121T160736/survey.md)
**Planned at:** 0052474a8

這次的 spec 是盤點報告：標 `do now` 的條目各是一個 promise，條目檔（`docs/90-agent/todo/<id>.md`）的「完成條件：」就是驗收標準。survey 關卡的答覆在 `../records/task-20261121T160736/survey-answer.md`：你選了 Go to Plan；Desktop 親手按的三條（Pane｜Desktop 實機沒點過、Pane｜遠端 chip 沒反應、k-ready 計畫｜第三項沒做）你選了「這次排進 build」；版面重新設計那條，你選了「我來說哪裡難用」。

你在 plan 站說的難用點（2026-11-22，附四張手機截圖）原話是：「你看 這樣我在手機版能做什麼 那我直接用claude mobile 不就好了 我要的是 原本的功能要有 然後搭配我們的skill可以昇華」。你也確認「原本的功能」指的是 Claude mobile 能做的事：看 session 對話、打字回覆、回答問題。手機版重做由另一個 session（mobile-station，分支 `claude/mobile-station-redesign-8329ec`）走完整路線，這一輪不做。

截圖裡有一個 bug 留在這一輪修：手機點進 session 之後一直停在「讀取中…」。reader 量到的原因如下（推論，信心高，沒有透過 tailnet 實測）。

- 手機的 session 頁要等 App 輪詢 `/station/station-data.js`（`station-ui/src/components/Mobile.tsx:431`）。
- 那份回應有 11,136,670 bytes，在 loopback 上要 2.9 秒才回完。`send` 原樣送出，沒有 gzip（`scripts/station.js:605`、`:758`）。
- `readOnce` 沒有 timeout（`station-ui/src/lib/poll.js:33`）。`useStation` 每 3 秒就發一次新的請求，前一次還沒回來也照發（`station-ui/src/App.tsx:68`）。

所以手機透過 Tailscale 一次都抓不完，`step()` 一直沒被呼叫，畫面停在 `START` 的 `loading: true, error: null`。A 組做止血，讓資料抓得到、抓不到時會說：gzip、in-flight guard 與 timeout。「/m 不讀 station-data.js」是根本的修法，留給手機版重做的 session。

每個 task 做完都要關掉它那條 TODO：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel/scripts/todo.js done <id> --sha <sha>`。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `assets/station-v2/` | A | B | 由 `npm --prefix station-ui run build` 從 A 改完並 commit 的 `station-ui/src/**` 產生；A 之外沒有組改它 |
| gzip 的 `/station/station-data.js` | A | B | 請求帶 `Accept-Encoding` 且含 `gzip` 時，回 `content-encoding: gzip` 與 `vary: accept-encoding`，解壓後與不壓的回應逐位元組相同；不帶時照舊 |
| `scripts/station.js` | A | B | A 只改 `/station/station-data.js` 那段（加 gzip）；B 只讀它來起 station（`serve --detach`）並用 `git log` 認 commit，不改 |
| `station-ui/src/App.tsx` | A | B | A 只改 `useStation`（in-flight guard）；B 只讀它的路由表，證明 Projects、Sessions 頁已不存在 |
| `scripts/todo.js` | E | B, C, D | E 只加 `amend` 子命令，`new`、`done`、`list` 照舊；`node scripts/todo.js amend <id> [--timing "<after:|on:|upstream:|if: …>"] [--group "<名>"] [--stamp YYYY-MM-DD] [--append "<一段文字>"]`：只改還開著的條目，改完印 `amended: <path>`；條目不存在或已關就非零結束並說原因 |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A phone-poll | [2026-11-22-todo-patrol-4-a-phone-poll.md](2026-11-22-todo-patrol-4-a-phone-poll.md) | 本 index 的「讀取中」bug；survey 的 station 新 bundle｜沒重拍（只重建 bundle，不拍） | `scripts/station.js`, `station-ui/src/App.tsx`, `station-ui/src/lib/poll.js`, `tests/station-v2-poll.test.js`, `tests/station-data-gzip.test.js`, `assets/station-v2/` | 200 | `assets/station-v2/`、gzip 的 station-data.js | none |
| B render | [2026-11-22-todo-patrol-4-b-render.md](2026-11-22-todo-patrol-4-b-render.md) | Ready：手機 /m 離開列｜305 寬破版、station 新 bundle｜沒重拍；Needs a decision：檔案頁語法色｜深色看不清 | `docs/90-agent/todo/station-ui-10.md`, `docs/90-agent/todo/station-ui-12.md`, `docs/90-agent/todo/station-ui-17.md` | 120 | none | A |
| C todo-close | [2026-11-22-todo-patrol-4-c-todo-close.md](2026-11-22-todo-patrol-4-c-todo-close.md) | Blocked：閒置 agent｜等改版後重量、stage 等子｜逐個喚醒等重量、station｜等版面重新設計任務 | `docs/90-agent/todo/cache-2.md`, `docs/90-agent/todo/cache-3.md`, `docs/90-agent/todo/station-103.md` | 80 | none | E |
| D desktop-hands | [2026-11-22-todo-patrol-4-d-desktop-hands.md](2026-11-22-todo-patrol-4-d-desktop-hands.md) | Ready：Pane｜Desktop 實機沒點過、k-ready 計畫｜第三項沒做；Needs a decision：Pane｜遠端 chip 沒反應 | `docs/02-architecture/users.md`, `docs/90-agent/todo/pane-21.md`, `docs/90-agent/todo/pane-30.md`, `docs/90-agent/todo/station-ui-21.md`, `docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md`, `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md`, `docs/90-agent/plans/2026-11-19-station-redesign-k-ready-notes.md`, `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md` | 60 | none | none |
| E todo-amend | [2026-11-22-todo-patrol-4-e-todo-amend.md](2026-11-22-todo-patrol-4-e-todo-amend.md) | plan 站你選的「加，當成 E 組」：`todo.js amend` 改寫還開著的條目 | `scripts/todo.js`, `lib/todo.js`, `tests/todo-amend.test.js`, `docs/90-agent/reference/todo.md` | 200 | `todo.js amend` | none |

`docs/90-agent/todo/*.md` 一律透過 `scripts/todo.js` 改，不手改；表上的 owns 只是說明這組會關掉或改寫哪幾條。

plan 站你另外答了兩題（2026-11-22）：快取還沒過期時發生的重寫不算，cache 兩條的完成條件改成只數快取過期造成的重寫，量到 0 就兩條都關，紀錄寫明那 1 次為什麼不算；`todo.js amend` 這輪加，當成 E 組，C 用它把你的原話記進「等版面重新設計任務」那條，並把它改成等手機版重做的 session。

build order: A and E first, at once; B after A; C after E; D last, with the user（`**Dispatch:** user`）。
