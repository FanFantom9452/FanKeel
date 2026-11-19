---
status: current
---

# TODO 全表盤點（第二輪） Implementation Plan — index

**Goal:** 把 survey 判成 do now 的十條、使用者在 survey 關卡決定的三條，以及改成等待的七條，一次做完或改期。
**Spec:** [../records/task-20261119T011018/survey.md](../records/task-20261119T011018/survey.md)
**Planned at:** 7242569bf

使用者在 survey 關卡的回答（`docs/90-agent/records/task-20261119T011018/survey-answer.md`）：
- 別專案試跑（Trovara）：今天開始，條目改成等到 11-26。
- Pane 遠端 chip：先查清楚 session 停下、或卡在 ask（AskUserQuestion 等待中）時，按 chip 會不會被拒。可以就被拒時顯示原因；停下或 ask 也被拒，就把 chip 改成只顯示 Remote Control 是否已連線的狀態。另外 Pane 的 main 列（main · Opus · medium）在 Desktop Pane 拿掉，CLI statusline 保留。
- 專案頁與 Sessions 頁點擊區：加大到 44px。

plan 關卡上使用者打 /fankeel-ask 加了四條回饋，判決在 [../judgements/2026-11-19-patrol-user-feedback.md](../judgements/2026-11-19-patrol-user-feedback.md)：第 1、4 條併進 G 組，第 2 條併進 F 組（判官題使用者選了只換標題），第 3 條（station 手機版難用）另開 station 重新設計任務，本輪只在 E 組 Task 2 記進 station-103。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| 手機頁 CSS 改動已落地 | B | C | `station-ui/src/components/Mobile.css` 的 `.m-seg` gap 與選項 input 尺寸改完並 commit；C 的 Mobile 重判在其後拍照 |
| Shell.tsx 品牌字已改並 commit | F | C | `station-ui/src/components/Shell.tsx` 的品牌字改成 Fankeel 並 commit；C Task 3 在其後重建 bundle，F 不重建 bundle |
| `station-ui/src/components/Sessions.tsx` | C | B | B 只讀它的 className 寫選擇器；C 只改 `now` 的來源，不改任何 className |
| `station-ui/src/components/TodoPanel.tsx` | C | B | B 只讀它的 className（`.pp-*`）寫選擇器；C 只改字串與註解，不改任何 className |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A pane | [2026-11-19-todo-patrol-2-a-pane.md](2026-11-19-todo-patrol-2-a-pane.md) | Pane｜main 列多餘；Pane｜遠端 chip 沒反應；Pane｜Desktop 實機沒點過 | `hooks/pane-status.ts`, `hooks/pane.ts`, `tests/pane-status.test.js`, `tests/pane-main-spend.test.js`, `tests/pane-remote-press.test.js` | 200 | none | none |
| B ui-css | [2026-11-19-todo-patrol-2-b-ui-css.md](2026-11-19-todo-patrol-2-b-ui-css.md) | 手機 /m 分頁｜間距只有 4px；手機問答框｜選項框僅20px；專案Sessions頁｜點擊區不足；Docs 搜尋列｜專案名被截 | `station-ui/src/components/Mobile.css`, `station-ui/src/components/Projects.css`, `station-ui/src/components/Sessions.css`, `station-ui/src/components/Docs.css`, `station-ui/src/components/Projects.tsx`, `station-ui/src/components/Mobile.test.tsx`, `station-ui/src/components/Docs.test.tsx`, `station-ui/src/components/PageTaps.test.ts` | 150 | 手機頁 CSS 改動已落地 | none |
| C ui-logic | [2026-11-19-todo-patrol-2-c-ui-logic.md](2026-11-19-todo-patrol-2-c-ui-logic.md) | 停了沒收卡｜時長顯示 —；TODO 卡片｜Blocked 英文殘留；Mobile 審查｜等重判 | `station-ui/src/components/Sessions.tsx`, `station-ui/src/components/Sessions.test.tsx`, `station-ui/src/lib/sessions.ts`, `station-ui/src/lib/sessions.test.ts`, `station-ui/src/components/TodoPanel.tsx`, `station-ui/src/components/TodoPanel.test.tsx`, `station-ui/src/components/Project.tsx`, `assets/station-v2/app.js`, `assets/station-v2/app.css`, `.fankeel/build/task-20261119T011018/render-mobile.txt` | 200 | none | B |
| D todo | [2026-11-19-todo-patrol-2-d-todo.md](2026-11-19-todo-patrol-2-d-todo.md) | knip｜未用 export 檢查關著；過渡 re-export｜沒人刪；別專案試跑 | `docs/90-agent/todo/build-17.md`, `docs/90-agent/todo/station-ui-7.md`, `docs/90-agent/todo/foreign-1.md` | 30 | none | none |
| E todo-wait | [2026-11-19-todo-patrol-2-e-todo-wait.md](2026-11-19-todo-patrol-2-e-todo-wait.md) | 七條等待改期 | `docs/90-agent/todo/cache-2.md`, `docs/90-agent/todo/cache-3.md`, `docs/90-agent/todo/prose-1.md`, `docs/90-agent/todo/test-19.md`, `docs/90-agent/todo/station-103.md`, `docs/90-agent/todo/chartroom-1.md`, `docs/90-agent/todo/audit-1.md` | 40 | none | none |
| F title | [2026-11-19-todo-patrol-2-f-title.md](2026-11-19-todo-patrol-2-f-title.md) | 判決第 2 條：station 標題只換成 Fankeel | `station-ui/src/components/Shell.tsx`, `station-ui/src/components/Shell.test.tsx`, `lib/mobile.js`, `tests/mobile-model.test.js` | 30 | Shell.tsx 品牌字已改並 commit | none |
| G design | [2026-11-19-todo-patrol-2-g-design.md](2026-11-19-todo-patrol-2-g-design.md) | 判決第 4 條：design.phone 只問一次；判決第 1 條：design 補讀記成 read at design: | `lib/profile.js`, `lib/designtraits.js`, `skills/fankeel-design/SKILL.md`, `scripts/survey.js`, `skills/fankeel-audit/SKILL.md`, `tests/profile-design-phone.test.js`, `tests/design-traits-phone.test.js`, `tests/survey-miss.test.js`, `tests/survey-module-miss-skills.test.js`, `docs/01-guide/profile.md`, `docs/90-agent/reference/profile-keys.md`, `tests/skill-size.test.js` | 200 | none | none |

build order: A, B, D, E, F, G 同時；C 等 B 與 F（C Task 3 重建 bundle，要收進 F 的 Shell.tsx）；G Task 2 在 G Task 1 之後（兩個都寫 skills/fankeel-design/SKILL.md）。
