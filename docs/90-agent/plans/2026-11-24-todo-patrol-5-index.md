---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）— Index

**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

這一輪做 spec 的 §1 到 §15：survey 判為 do now 的 13 條，加上 design 時你加進來的「Pane 在 plan 前列本輪 TODO」。survey 報告在 `../records/task-20261124T130719/survey.md`，survey 的答覆在 `../records/task-20261124T130719/survey-answer.md`，design 的報告在 `../records/task-20261124T130719/design.md`。畫面的 mockup 在 `.fankeel/build/2026-11-24-mobile-gate-sheet/`（mockup.html 是 F1，mockup-F2.html、mockup-F3.html、mockup-F4.html），各自的 review 在 `.fankeel/build/task-20261124T130719/mockup-review*.md`。

survey 另外交代兩件事要在 build 做，由 M 組負責：Blocked 那幾條重蓋日期；「station｜等版面重新設計任務」的等待條件換成手機三步實測，因為它等的手機版重做已經 merge（146991d1d）；`amend` 沒有 `--state`，所以維持 Blocked，由 N 組實測後關檔。需要你親手做的四條放在 N 組，用 `**Dispatch:** user`，排在最後。

每個 task 做完，都要關掉它那條 TODO：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel/scripts/todo.js done <id> --sha <sha>`。`docs/90-agent/todo/*.md` 一律透過 `scripts/todo.js` 改，不手改；owns 欄列出的條目檔，只是說明這組會關掉或改寫哪幾條。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `judge.js images` 的輸出 | A1 | A2 | 抽圖時每張圖印兩行：`<絕對路徑>`，接著 `url: <stationUrl 給這個檔的網址>`（skill 在題目上方印它）；檔名是 `<n>-<slug>-img-<k>.<ext>`，寫在 `--out` 的資料夾；最後印一行 `images: ask\|local\|git`；沒有圖片時什麼都不印，結束碼 0。`record --git-images <k,...>` 與 `images --record <md> --git <k,...>` 把圖複製到判決檔旁邊，檔名是 `<判決檔名去掉 .md>-img-<k>.<ext>`，每張印一行 `tracked: <repo 相對路徑>` |
| brief 的每張圖描述 | A2 | A1 | ask skill 叫 controller 在 brief 裡每張圖一段，以 `圖 k：<描述>` 開頭（前面可有 `- `、`# `、`**`），不放 brief 第一行；`record` 取第一個這樣開頭的行當描述，找不到寫 `（brief 沒有寫這張圖的描述）` |
| 判決 md 的圖片清單 | A1 | A2 | `## Question` 之後、`## Answer` 之前，加一段 `## Images`；每張一行，進 git 的寫 `![圖 k](<判決檔名>-img-<k>.<ext>) — <描述> — <session>:<transcript 行號>`，只存本機的寫 `[圖 k](<相對於判決資料夾的路徑>) — <描述> — <session>:<transcript 行號>` |
| users.md 的 `## Scale` | B1 | C | `docs/02-architecture/users.md` 裡一個 `## Scale` 標題，底下是表頭 `screen | rows now | rows in a year | first-screen payload` 的表格，每個畫面一列 |
| design 的 `budget:` 行 | B1 | B2 | `## Situation` 底下一行裸文字 `budget: <首屏預算的一句話>`（不加粗、不放別的標題下）；plan 的 task 用 `**Budget:** `<test file>`` 認領，那個檔必須是該 task 的 `Test:` 檔 |
| `docs/90-agent/reference/profile-keys.md` | G | A1 | G 的 Task 3 先把 `station.hide` 那列的行號改好；A1 之後只在 `judge.model` 那列下面插一列 `judge.images`，兩邊都用內容找列、不用行號 |
| `tests/skill-size.test.js` | C | A2 | C 只改 survey（:20）與 audit（:22）兩行；A2 在 C 之後只改 `fankeel-ask` 那一行（:27）的上限，量 `wc -c` 後取到下一個 100 |
| `docs/90-agent/todo/station-103.md` | M | N | M 用 `todo.js amend` 把等待條件換成手機三步實測；N 實測通過後用 `todo.js done station-103` 關檔，失敗就 `amend --append` 記下看到的 |
| `lib/judgepage.js`、`lib/gatepage.js` | A2 | A1 | A1 只讀，用來決定圖檔名與 `## Images` 的寫法；不改 |
| `scripts/judge.js`、`lib/profile.js` | A1 | A2 | A2 只讀 A1 改完的 `images` verb、`record --git-images` 與 `judge.images` 鍵，照它們寫 skill 文字；不改 |
| `hooks/pane.ts` | K | N | N 只在 Desktop 實機點 Pane 六個分頁、按遠端 chip，看 K 改完的畫面；不改 |
| `lib/stages.js` | J | D | D 只讀 :688-700 `handoverLabels` 的交棒標籤字樣，寫進 skill 句子；不改 |
| survey 模板的 `scale:` 行 | C | J | 兩邊同一句：`scale: <the screen's ## Scale row, or "none — no screen">`，C 寫在 `skills/fankeel-survey/SKILL.md`，J 寫在 `lib/stages.js` survey 模板 `users:` 之後 |
| `station-ui/src/components/Mobile.css` | H | L | L 只讀 `.m-away-sum` 的 `overflow-wrap: anywhere` 規則，並拍 305／412 寬；H 改完 Mobile.css 才拍（L after H）；不改 |
| `docs/90-agent/reference/station.md` | G | N | N 只讀手機配對與 /m 三步的說明來做實測；不改 |
| `assets/station-v2/` | L | none | 由 `npm --prefix station-ui run build` 從 H、J 改完並 commit 的 `station-ui/src/**` 產生；L 之外沒有組改它 |
| `scripts/todo.js` | F | M | F 只加寫完後比對 `made.file` 的檢查，`new`、`done`、`list`、`amend` 的用法照舊；M 只跑 `node F:/ymlab/fankeel/scripts/todo.js amend <id> [--timing "<after:\|on:\|upstream:\|if: …>"] [--group "<名>"] [--stamp YYYY-MM-DD] [--append "<一段文字>"]`，改完印 `amended: <path>` |
| `docs/90-agent/reference/station.md` 的 :1131-1135 | G | H | G 改完之後，H 在 phone.json 與 mobile.json 的欄位說明各加一句 `jussay`（引 `lib/jussay.js:33`）；用句子找位置，只動這幾行 |
| `station-ui/src/components/MobileSession.tsx`、`MobileSession.test.tsx` | H | H2 | H 寫好 `GateAsk`、`GateSheet` 之後，H2 只加 `AskState` 與答完了／讀取中／讀不到三格，以及 SessionPage 的 `askState`、`sheetState`；不改 H 的選項與送出 |
| `GET /station/phone.json`、`GET /station/mobile.json` 的 `jussay` 鍵，Composer 的 `voice` | H | H2 | `true` 已裝、`false` 沒裝、`null` 看不出來；舊 station 沒有這個鍵時當成已裝；Composer 的 `voice` 在 phone.json 還沒回時不給（骨架） |
| `scripts/station.js` | G | H | G 只拿掉 `/phone/attach` 的處理（約 :1390）；H 若要在 station 偵測 JUSSAY，把偵測寫在新的 `lib/jussay.js`，由 G 改完之後的 `scripts/station.js` 讀它；H 不改 `scripts/station.js` 與 `docs/90-agent/reference/station.md` 以外的 G 檔案 |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A1 ask-images | [2026-11-24-todo-patrol-5-a1-ask-images.md](2026-11-24-todo-patrol-5-a1-ask-images.md) | §1（第 0 步、`judge.images`、`images` 兩種用法、`record --git-images`、判決 md 的圖片清單） | `scripts/judge.js`, `lib/askimages.js`, `lib/profile.js`, `docs/01-guide/profile.md`, `tests/judge-images.test.js`, `tests/profile-judge-images.test.js` | 500 | `judge.js images` 的輸出、判決 md 的圖片清單 | G |
| A2 ask-pages | [2026-11-24-todo-patrol-5-a2-ask-pages.md](2026-11-24-todo-patrol-5-a2-ask-pages.md) | §1（judgepage 的 `<img>`、gatepage 放行圖檔、fankeel-ask skill 第 1 步與 brief 寫法） | `lib/judgepage.js`, `lib/gatepage.js`, `skills/fankeel-ask/SKILL.md`, `tests/judge-page-images.test.js`, `tests/gatepage-images.test.js`, `docs/90-agent/todo/ask-4.md` | 350 | none | A1, C |
| B1 users-scale | [2026-11-24-todo-patrol-5-b1-users-scale.md](2026-11-24-todo-patrol-5-b1-users-scale.md) | §2（users.md 第 0 步與 `## Scale`、direction.md、`entryProblem`） | `docs/02-architecture/users.md`, `skills/fankeel-design/direction.md`, `lib/situation.js`, `tests/situation-volume.test.js`, `tests/users-doc-scale.test.js`, `tests/situation.test.js`, `tests/guard-entry-lines.test.js`, `tests/guard-situation.test.js` | 300 | users.md 的 `## Scale` | none |
| B2 plan-lint | [2026-11-24-todo-patrol-5-b2-plan-lint.md](2026-11-24-todo-patrol-5-b2-plan-lint.md) | §2（`plantasks` lint 的流程表與 budget、`renderFileRefusal` 的 walk） | `lib/plantasks.js`, `lib/shots.js`, `scripts/ledger.js`, `tests/plantasks-flow-budget.test.js`, `tests/render-walk-claimed.test.js`, `docs/90-agent/todo/design-19.md` | 350 | none | none |
| C skill-text | [2026-11-24-todo-patrol-5-c-skill-text.md](2026-11-24-todo-patrol-5-c-skill-text.md) | §3、§6 | `skills/fankeel-survey/SKILL.md`, `skills/fankeel-audit/SKILL.md`, `tests/skill-size.test.js`, `tests/survey-scale-exports.test.js`, `tests/audit-residue-sweep.test.js`, `docs/90-agent/todo/survey-9.md`, `docs/90-agent/todo/audit-14.md` | 200 | none | B1 |
| D handoff | [2026-11-24-todo-patrol-5-d-handoff.md](2026-11-24-todo-patrol-5-d-handoff.md) | §4 | `scripts/task.js`, `lib/stop.js`, `skills/fankeel/SKILL.md`, `tests/task-handoff-fromgate.test.js`, `tests/stop-handoff.test.js`, `docs/90-agent/todo/handoff-6.md` | 300 | none | none |
| E land-clean | [2026-11-24-todo-patrol-5-e-land-clean.md](2026-11-24-todo-patrol-5-e-land-clean.md) | §5 | `scripts/residue.js`, `skills/fankeel-land/SKILL.md`, `tests/residue-remove.test.js`, `tests/land-skill-unregistered.test.js`, `docs/90-agent/todo/land-19.md`, `docs/90-agent/todo/land-20.md` | 250 | none | none |
| F todo-root | [2026-11-24-todo-patrol-5-f-todo-root.md](2026-11-24-todo-patrol-5-f-todo-root.md) | §7 | `scripts/todo.js`, `agents/fankeel-todo-writer.md`, `tests/todo-root-worktree.test.js`, `docs/90-agent/todo/todo-11.md` | 200 | none | none |
| G probe-attach | [2026-11-24-todo-patrol-5-g-probe-attach.md](2026-11-24-todo-patrol-5-g-probe-attach.md) | §8、§9 | `lib/probes/a11y.js`, `lib/peers.js`, `scripts/station.js`, `docs/90-agent/reference/station.md`, `docs/90-agent/reference/profile-keys.md`, `tests/render-a11y-hidden.test.js`, `tests/station-phone.test.js`, `docs/90-agent/todo/render-11.md`, `docs/90-agent/todo/station-116.md` | 250 | `scripts/station.js` | none |
| H mobile | [2026-11-24-todo-patrol-5-h-mobile.md](2026-11-24-todo-patrol-5-h-mobile.md) | §10、§11、§13 | `station-ui/src/components/Mobile.tsx`, `station-ui/src/components/Mobile.css`, `station-ui/src/components/MobileSession.tsx`, `station-ui/src/components/MobileMedia.tsx`, `station-ui/src/components/MobileSession.test.tsx`, `station-ui/src/components/MobileMedia.test.tsx`, `station-ui/src/components/MobileCss.test.tsx`, `lib/jussay.js`, `tests/jussay.test.js`, `docs/90-agent/todo/mobile-1.md`, `docs/90-agent/todo/station-ui-23.md` | 690 | none | G |
| H2 mobile-states | [2026-11-24-todo-patrol-5-h2-mobile-states.md](2026-11-24-todo-patrol-5-h2-mobile-states.md) | §11、§13 | `docs/03-decisions/2026-11-24-mobile-station-redesign.md`, `docs/90-agent/todo/station-ui-22.md` | 110 | none | H |
| J gate-todos | [2026-11-24-todo-patrol-5-j-gate-todos.md](2026-11-24-todo-patrol-5-j-gate-todos.md) | §12 | `station-ui/src/components/GatePage.tsx`, `station-ui/src/components/GatePage.test.tsx`, `lib/stages.js`, `tests/survey-gate-url.test.js`, `tests/render.test.js`, `skills/registry.json`, `docs/90-agent/todo/survey-8.md` | 400 | none | none |
| K pane-picks | [2026-11-24-todo-patrol-5-k-pane-picks.md](2026-11-24-todo-patrol-5-k-pane-picks.md) | §14 | `hooks/pane-status.ts`, `hooks/pane.ts`, `hooks/pane-svg.ts`, `tests/pane-picks.test.js` | 450 | none | none |
| L bundle-shoot | [2026-11-24-todo-patrol-5-l-bundle-shoot.md](2026-11-24-todo-patrol-5-l-bundle-shoot.md) | §15 | `assets/station-v2/`, `docs/90-agent/todo/station-ui-10.md`, `docs/90-agent/todo/station-ui-12.md` | 80 | `assets/station-v2/` | H, H2, J |
| M todo-amend | [2026-11-24-todo-patrol-5-m-todo-amend.md](2026-11-24-todo-patrol-5-m-todo-amend.md) | survey 報告 `## Blocked` 的重蓋日期，以及「station｜等版面重新設計任務」改等手機三步實測 | `docs/90-agent/todo/audit-1.md`, `docs/90-agent/todo/build-17.md`, `docs/90-agent/todo/chartroom-1.md`, `docs/90-agent/todo/test-19.md`, `docs/90-agent/todo/station-103.md` | 60 | none | F |
| N hands | [2026-11-24-todo-patrol-5-n-hands.md](2026-11-24-todo-patrol-5-n-hands.md) | 需要你親手做的：Pane｜Desktop 實機沒點過、Pane｜遠端 chip 沒反應、k-ready 計畫｜第三項沒做、station｜等版面重新設計任務的手機三步實測 | `docs/90-agent/todo/pane-21.md`, `docs/90-agent/todo/pane-30.md`, `docs/90-agent/todo/station-ui-21.md`, `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md`, `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md`, `docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md`, `docs/90-agent/plans/2026-11-19-station-redesign-k-ready-notes.md`（`scripts/archive.js` 歸檔） | 40 | none | L, M |

build order: B1, B2, D, E, F, G, J and K first, at once; A1 after G; A2 after A1 and C; C after B1; H after G; H2 after H; M after F; L after H, H2 and J; N last, with the user（`**Dispatch:** user`）。
