---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 — Index

**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** 3dfa3bc99

這次的 spec 是盤點報告：`## Ready` 底下標 `do now` 的每一條是一個 promise，每條的 TODO 檔（`docs/90-agent/todo/<id>.md`）裡的「完成條件：」就是它的驗收。使用者在 survey 關卡的答覆在 `../records/task-20261120T223132/survey-answer.md`：`ui.landing` 刪掉這個鍵；檔案頁深色語法色要先看 mockup 再決定（使用者看過 mockup 選了 A，排在 K 組）；「等版面重新設計任務」那條由使用者列出新外殼還難用的地方，每處開一條附量測的新條目，再關掉它。

每個 task 做完都要把它那條 TODO 關掉：`node F:/ymlab/fankeel-dist/scripts/todo.js done <id>`（在 `F:/ymlab/fankeel` 下跑）。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `KEYS` in `lib/profile.js` | E | B | `KEYS: { [key: string]: { ... } }`，E 刪掉 `KEYS['ui.landing']`（現在在 `lib/profile.js:927`）；B 的手機寫入白名單只能列 `KEYS` 裡還有的鍵，所以 B 等 E |
| station-ui 原始碼 | C, D, E | F | `station-ui/src/**` 的改動在各組 commit 完成；F 跑 `npm --prefix station-ui run build` 重建 `assets/station-v2/`，不改 `station-ui/src/components/**` |
| `assets/station-v2/` | F | G（使用者實按那個 task） | 由 `npm --prefix station-ui run build` 產生；F 之外沒有組改它 |
| `/phone/detach` | 既有（`scripts/station.js:1356-1371`） | C | `POST /phone/detach`，form body 經 `formOf()`，成功回 `200 text/plain` `detached\n`；`lib/peers.js:170` 的 `FORWARD.POST` 已放行它 |
| `hooks/pane.ts` 的多組進度 | A | G（使用者實按那個 task） | `planOf` 改成讀一個 task 底下全部 group 的 `progress.md`；Pane 顯示每組的進度與花費 |
| `scripts/station.js`、`lib/remote.js` | B | C | C 只讀（`Read:`），所以 C 等 B 改完 |
| `docs/02-architecture/users.md` 的遠端 chip 句 | H（先寫完 nature、Screens） | G（實按之後） | 在 `The chip is a dot when connected, …` 那行之後插入一行：`  Pressing the chip runs /remote-control; when the host refuses it, a toast says why — the session is busy, so wait for it to stop or type /remote-control, or this surface cannot run the command, so type it.` 只在實按看到 `hooks/pane.ts:758` 那句 toast 時才寫 |
| `station-ui/src/components/Sessions.tsx`、`Projects.tsx` 已刪 | D | I | D 的 Task 3 刪掉這兩個檔之後，I 才刪它們的 CSS 和 `PageTaps.test.ts` |
| `scripts/await.js` 的卡住子 agent 訊息 | G | J | G 的 Task 1 讓 lost／stalled／timeout 那幾行點名卡住的子 agent 和分鐘數；J 只改 `hooks/guard.js` |
| `station-ui/src/lib/sessions.ts`、`station-ui/src/components/PageTaps.test.ts` | I | D | D 只讀；I 排在 D 之後才改，所以 D 讀到的是改之前的版本 |
| `station-ui/src/components/Mobile.tsx` | I | H | H 只讀；I 只刪沒人用的 export（`answersOf`、`stageMedians`、`stopSession`、`codeIn`、`sayRefusal` 的轉出），H 讀的部分不變 |
| `station-ui/src/components/Work.tsx`、`station-ui/src/components/Spend.tsx` | D | I | I 只讀，確認它們還 import 什麼；I 在 D 之後跑 |
| `docs/90-agent/reference/station.md` 的 `path:line` 引用 | D | I | owns 歸 D；I 刪 export 之後，在 D 之後依序修它自己造成的引用位移（Task 2 修 :150-680、Task 3 修 :250-1260），所以兩組不會同時改這個檔 |
| `tests/await-stuck-child.test.js` | G | J | J 只跑它，確認 await 那一半已落地，才關「離開模式｜子 agent 詢問懸著」 |
| `docs/90-agent/plans/2026-11-19-station-redesign-index.md` 的封存連結 | H | G | owns 歸 H；H 的 Task 2 把 K ready 列連結改到 `../../99-archive/`，G 的 Task 3 在 H 之後把 L bundle 列改成同樣寫法 |
| `station-ui/src/index.css` 的色票 | 既有 | K | K 只讀色票（`--sd-ok`、`--chart-*` 等），F 之後才改這個檔的 `@import` 那一行，所以 K 在 F 之前跑 |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A pane-replay | [2026-11-21-todo-patrol-a-pane-replay.md](../../99-archive/2026-11-21-todo-patrol-a-pane-replay.md) | Ready：派工分頁｜完成 agent 算在跑、Pane｜多組 build 沒進度花費 | `lib/replay.js`, `lib/detail.js`, `hooks/pane.ts`, `tests/replay-handback.test.js`, `tests/pane-multi-group.test.js`, `tests/agent-type.test.js`, `tests/detail-turn-cost.test.js`, `tests/detail-cache.test.js`, `tests/detail-segments.test.js`, `hooks/pane-status.ts`, `hooks/pane-lang.ts`, `tests/pane-status-groups.test.js` | 480 | `hooks/pane.ts` 的多組進度 | none |
| B server-guard | [2026-11-21-todo-patrol-b-server-guard.md](../../99-archive/2026-11-21-todo-patrol-b-server-guard.md) | Ready：上傳與配對路由｜沒擋跨站、手機寫 profile｜無鍵白名單、station 靜態頁｜少複製檔 | `scripts/station.js`, `lib/remote.js`, `lib/station.js`, `tests/station-foreign-upload.test.js`, `tests/remote-profile-keys.test.js`, `tests/station-static-copy.test.js`, `tests/serve-fingerprint.test.js` | 400 | none | E |
| C mobile-session | [2026-11-21-todo-patrol-c-mobile-session.md](../../99-archive/2026-11-21-todo-patrol-c-mobile-session.md) | Ready：手機 peer｜停不了看不到檔、手機 session｜缺交還電腦鈕 | `lib/peers.js`, `station-ui/src/components/MobileSession.tsx`, `station-ui/src/components/MobileSession.test.tsx`, `tests/peers-forward-files.test.js` | 600 | none | B |
| D shell-cleanup | [2026-11-21-todo-patrol-d-shell-cleanup.md](2026-11-21-todo-patrol-d-shell-cleanup.md) | Ready：station 舊頁｜死碼進 bundle、station 舊網址｜落到空頁、工作頁｜沒有清掉鈕；Watch：station 文件｜寫著已死的區塊 | `station-ui/src/App.tsx`, `station-ui/src/App.test.tsx`, `station-ui/src/components/Sessions.tsx`, `station-ui/src/components/Sessions.test.tsx`, `station-ui/src/components/Projects.tsx`, `station-ui/src/components/Projects.test.tsx`, `station-ui/src/components/Project.tsx`, `station-ui/src/components/Project.test.tsx`, `station-ui/src/components/List.tsx`, `station-ui/src/components/List.test.tsx`, `station-ui/src/components/List.css`, `station-ui/src/components/Work.tsx`, `station-ui/src/components/Work.test.tsx`, `station-ui/src/components/Spend.tsx`, `station-ui/src/components/Now.tsx`, `docs/90-agent/reference/station.md` | 700 | none | none |
| E settings-text | [2026-11-21-todo-patrol-e-settings-text.md](../../99-archive/2026-11-21-todo-patrol-e-settings-text.md) | Ready：mockup auto｜說明會變錯；Needs a decision：`ui.landing`｜存了但沒人讀（答覆：刪掉這個鍵） | `station-ui/src/lib/profile-setup.ts`, `station-ui/src/lib/profile-setup.test.ts`, `station-ui/src/lib/layout.ts`, `station-ui/src/lib/layout.test.ts`, `lib/profile.js`, `tests/profile-ui.test.js`, `docs/01-guide/profile.md` | 200 | `KEYS` in `lib/profile.js` | none |
| F bundle-render | [2026-11-21-todo-patrol-f-bundle-render.md](2026-11-21-todo-patrol-f-bundle-render.md) | Ready：app.css｜重建與提交不一致、render 檔案格｜網址寫死路徑、手機 /m 離開列｜305 寬破版、station 新 bundle｜沒重拍 | `station-ui/src/index.css`, `assets/station-v2/`, `.fankeel/render.json`, `tests/render-json-portable.test.js`, `tests/station-v2-render-json.test.js` | 250 | `assets/station-v2/` | C, D, E, I, K |
| G scripts | [2026-11-21-todo-patrol-g-scripts.md](2026-11-21-todo-patrol-g-scripts.md) | Ready：build 報告檔名｜平行組互蓋、離開模式｜子 agent 詢問懸著、plan 階段｜沒列會被擋的指令、Pane｜Desktop 實機沒點過；Needs a decision：Pane｜遠端 chip 沒反應；Blocked：station｜等版面重新設計任務 | `scripts/await.js`, `lib/planindex.js`, `skills/fankeel-plan/SKILL.md`, `tests/await-report-name.test.js`, `tests/await-stuck-child.test.js`, `tests/planindex-blocked-commands.test.js`, `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md`, `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md` | 400 | none | A, F, H |
| H docs | [2026-11-21-todo-patrol-h-docs.md](2026-11-21-todo-patrol-h-docs.md) | Ready：渲染審查｜量尺沒先給實作、k-ready 計畫｜第三項沒做（兩處文件；遠端 chip 的實按歸 G） | `skills/fankeel-build/SKILL.md`, `docs/02-architecture/users.md`, `agents/fankeel-brain.md`, `docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md`, `tests/build-page-rulers.test.js`, `tests/brief-group.test.js`, `docs/90-agent/plans/2026-11-19-station-redesign-k-ready-notes.md`, `docs/90-agent/plans/2026-11-19-station-redesign-index.md` | 150 | none | none |
| I dead-code | [2026-11-21-todo-patrol-i-dead-code.md](../../99-archive/2026-11-21-todo-patrol-i-dead-code.md) | Ready：station 舊頁｜死碼進 bundle（D 刪完舊頁之後剩下的部分，見 `2026-11-21-todo-patrol-d-shell-cleanup-notes.md` 第 1、2 項） | `station-ui/src/components/Mobile.tsx`, `station-ui/src/lib/spend.ts`, `station-ui/src/lib/sessions.ts`, `station-ui/src/components/PageTaps.test.ts`, `station-ui/src/components/Sessions.css`, `station-ui/src/components/Projects.css`, `station-ui/src/components/TodoPanel.tsx`, `station-ui/src/components/TodoPanel.css`, `station-ui/src/components/Mobile.test.tsx`, `station-ui/src/lib/sessions.test.ts`, `station-ui/src/lib/spend.test.ts` | 150 | none | D |
| J away-guard | [2026-11-21-todo-patrol-j-away-guard.md](../../99-archive/2026-11-21-todo-patrol-j-away-guard.md) | Ready：離開模式｜子 agent 詢問懸著（guard 那一半，見 `2026-11-21-todo-patrol-g-scripts-notes.md`） | `hooks/guard.js`, `tests/guard-away-child.test.js` | 200 | none | G |
| K syntax-colour | [2026-11-21-todo-patrol-k-syntax-colour.md](2026-11-21-todo-patrol-k-syntax-colour.md) | Needs a decision：檔案頁語法色｜深色看不清（答覆：A 照頁面色票配兩套，mockup `.fankeel/build/task-20261120T223132/mockup-syntax.html` 的 opt-a） | `station-ui/src/components/FileViewer.tsx`, `station-ui/src/components/FileViewer.test.tsx`, `station-ui/src/components/Files.css` | 250 | none | none |

G 的三個 task：await.js 兩條併成一個 task（同一個檔）；planindex 加 plan skill 一個 task；最後一個 `Dispatch: user` task 讓使用者在 Desktop 實按（Pane 六個分頁、遠端 chip，k-ready Task 3 的 chip 那一項也在這裡）並列出新外殼還難用的地方，每處用 `todo.js new` 開一條附量測的新條目，然後關掉「station｜等版面重新設計任務」。

build order: A, B, D, E, H, K at once; C after B; I after D; F after C, D, E, I and K; G after A, F and H; J after G.
