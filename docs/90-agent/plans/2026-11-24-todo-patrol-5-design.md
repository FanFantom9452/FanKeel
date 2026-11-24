---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）— design

本輪做 survey 列為 do now 的 13 條，加上 design 時使用者加進來的「Pane 在 plan 前列本輪 TODO」，共 14 條。
survey 報告：docs/90-agent/records/task-20261124T130719/survey.md。
畫面的 mockup 在 `.fankeel/build/2026-11-24-mobile-gate-sheet/`：mockup.html（F1）、mockup-F2.html、mockup-F3.html、mockup-F4.html；
design.md 與四份 review 在 `.fankeel/build/task-20261124T130719/`。

需要使用者親手做的三條不在本輪的 build 裡：Pane｜Desktop 實機沒點過、k-ready 計畫｜第三項沒做、station 等版面重新設計任務（手機三步實測）。

## 1. 截圖留存（ask 截圖｜事後查不回）

這一節照兩份判決的原文逐條做：2026-11-23-ask-image-retention-rejudge.md 第二節，以及 2026-11-23-ask-image-retention.md 的抽圖、文字描述、敏感資訊三段。下面寫的是 design 定下的入口形狀，和 build 容易漏掉的點；兩者有出入時，以判決原文為準。

- 第 0 步（build 第一件事）：先實測使用者訊息在 controller 跑第一個指令時，是否已經寫進 transcript。測不過，或那個 session 沒有 transcript，就退回只寫文字描述，加上 session 與訊息位置，也不問存放的那一題。
- `lib/profile.js:43` 的 `judge.model` 旁邊加 `judge.images` 鍵，值是 `ask`、`local`、`git`，預設 `ask`；`desc` 照判決原文寫，包含「敏感字檢查讀不了圖」的警告。
- `scripts/judge.js` 加 `images` verb，有兩種用法：
  - 抽圖：`images --session <id> --out .fankeel/build/ask/<n>-<slug>`。從 transcript 抽出使用者訊息裡的圖片，跳過 tool_result 與 isMeta，寫成 `<n>-<slug>-img-<k>.<ext>`，每張圖印一行路徑，最後印一行 `images: ask|local|git`。沒有圖片時什麼都不印。之所以不掛在 `open` 上，是因為 `open` 跑的時候還沒定 `<n>-<slug>`（SKILL.md:49），而且 task 進行中它會提早結束（judge.js:296）。
  - 事後補進 git：`images --record <判決.md> --git <k,...>`。照判決原文，它和 `record` 共用同一個複製函式，複製後補上圖片行，並重畫頁面。
- 抽圖的程式放在新的 `lib/askimages.js`；transcript 用 `lib/detail.js:842` 的 `transcriptOf` 讀。
- `record --git-images <k,...>`：沒給這個旗標時一張都不進 git；profile 是 `git` 時 `record` 自己全部複製，是 `local` 時一張都不複製。檔名照 `freePath` 取，存成判決檔旁邊平鋪的 `<判決檔名>-img-<k>.<ext>`，並印出追蹤路徑，讓這些圖和判決一起 commit。
- 判決 md 的圖片清單：放在 `## Question` 之後、`## Answer` 之前，不放在 brief 第一行（judge.js:105-110 會把它當標題）。每張圖帶三樣東西：文字描述、相對路徑、來源位置（session 與 transcript 行號）。進 git 的圖寫成 `![圖 k](<判決檔名>-img-<k>.<ext>)`；只存本機的寫成一般連結，路徑相對於判決所在的資料夾，經由 build 的路由打開。HTML 頁不把圖內嵌成 data URI。
- `lib/judgepage.js` 的 `inline()`：只有檔名、不含斜線的 `![..](..)` 畫成 `<img>`。`lib/gatepage.js:58` 的 `judged` 放行 `-img-<數字>.(png|jpg|jpeg|webp|gif)`。
- `skills/fankeel-ask/SKILL.md` 第 1 步：
  - 照 profile 決定問不問：`local` 和 `git` 都不問，`git` 時印出路徑；`ask` 時，在抽圖之後、寫 brief 之前，每張圖問一題單選，不用一題多選。
  - 每題的 header 是 `圖 k`，題目寫「圖 k（<一句描述>）要不要跟答案紀錄一起存進 git？」；選項一是 `只存這台電腦 (Recommended)`，選項二是 `存進 git`，兩個選項的說明照判決原文。
  - 一次呼叫最多四題，超過四張再呼叫一次；題目上方先印每張圖的網址，一行一個。
  - 不併進 `ask human:`：圖的題在前，3b 照舊；第二份 brief 不再問同一張圖；SKILL.md:44 不受影響。
  - 離開模式：只有一張圖時 hook 會代答；兩張以上時呼叫會被拒。被拒或被代答都代表使用者不在，所以每張圖都只存本機，並記一筆 `later:`，寫上圖檔路徑，不要重問。
- brief 的寫法：每張圖寫一段文字描述，包含畫面是什麼、和問題有關的字照抄、使用者指的是哪裡；Paths to read 列出圖檔，讓 reader 打開來比對。畫面上的金鑰和密碼不抄錄，只寫「畫面上有一組金鑰（未抄錄）」。描述寫在會被追蹤的檔案裡，照常會被 commit 的敏感字檢查掃到。
- `.fankeel/build/ask/` 如果日後被清理流程清掉，圖要改存到另一個 git 忽略的資料夾；這是判決寫明的翻案條件，build 要記在 skill 裡。
- 驗收：新的 `tests/judge-images.test.js` 用一份 fixture transcript，內含使用者的 png、一張 tool_result 圖片和一張 isMeta 圖片，斷言只寫出 `1-s-img-1.png`，位元組相同；它現在會失敗，因為 `images` 是未知的 verb。另外要逐條對照 docs/90-agent/todo/ask-4.md 的 A1 到 A14 與判決原文；三種 profile 值，以及 `--record --git` 的事後補存，各有一案。

## 2. 工作流從使用者出發（第 0 步與任務一）

依 2026-11-24-workflow-users-first.md 與 docs/90-agent/todo/design-19.md。

- `docs/02-architecture/users.md` 加入口、三件依序的事、不顯示什麼、成功條件（秒數或點擊數），以及 `## Scale`（現在幾列、一年後幾列、首屏資料量）；並把 users.md:16 和 11-18 的導覽用詞統一成一種說法。
- `skills/fankeel-design/direction.md` 規定 design.md 在 `confirmed:` 上方寫 `volume:` 與 `budget:`，超過 200 列或 500 KB 時再寫 `## Loading`。
- `lib/situation.js` 的 `entryProblem` 遇到沒有 `volume:` 的 design.md，或超過門檻卻沒有 `## Loading` 的，會拒絕派 mockup。
- `lib/plantasks.js` 的 lint 會標出缺少流程表的 plan，以及 budget 沒有對應任務的 plan。
- `lib/shots.js` 的 `renderFileRefusal` 要求每一條被認領的流程都有 `walk F<n>: ok`。
- 驗收：`tests/situation.test.js` 加一案（有 `confirmed:`、有合法的 `mockup:`、沒有 `volume:`，要被拒絕）；`tests/render-walk.test.js` 加一案（只有 `walk F1: ok`、跳過已認領的 F2，要被拒絕）；`tests/plantasks.test.js` 每種 lint 一案；`tests/users-doc.test.js` 斷言有 `## Scale`。

## 3. survey 漏看多台機器（使用者選：只加兩項）

- `skills/fankeel-survey/SKILL.md` 對畫面任務加一行規模，數字取自 users.md 的 `## Scale`。
- 同一個檔要求列出被動模組的 export。
- 這個 skill 目前 26494 bytes，上限 26600，所以 `tests/skill-size.test.js:20` 的上限放寬到能容下這兩項，或在同一個檔裡等量刪字；plan 決定用哪一種，並在任務裡寫明。
- 驗收：`tests/survey-user-map.test.js` 斷言有規模那一行；`tests/survey-module-miss-skills.test.js` 斷言有 export 那一項。

## 4. 交棒（away 被當 handoff）

- `scripts/task.js:1442` 的 `next --handoff --from-gate` 在目前這一站沒有 gate 時，改讀 `data.gateAnswered.stage` 那一站的 gate。
- `lib/stop.js:157` 的 `awayAt` 判斷之後，如果 `data.handoff` 是字串，就回「這個 session 已交棒，等新 session Adopt」，不再回「dispatch it」。
- 交棒和離開的差別，以及 plan gate 上的離開選項，寫進對應 skill 的文字（docs/90-agent/todo/handoff-6.md 的第 1、2 項）。
- 驗收：`tests/task-control.test.js` 加一案（答完 survey 的 gate，`stage design`，再跑 `next --handoff --from-gate`，結束碼是 0）。這一案現在會失敗，訊息是 `/No gate block/`。`tests/stop.test.js` 加一案（帶有 `handoff` 的 entry，回覆不含 `/dispatch it/`）。

## 5. land 的清理（land claude/*｜刪不乾淨；land clean 未登記行｜沒交代）

- `scripts/residue.js` 加 `--remove <path>`，可以給很多次；它走 :611 已有的 `removeWorktree(root, p, { force: true })`，然後印出 removed、left 或 refused。
- `skills/fankeel-land/SKILL.md:489` 把「逐行 `git worktree remove`」改成 `residue.js --remove <path>`。
- 同一個檔在 :466 附近補一句：`unregistered <path>` 寫進報告、不重試，由 sweep 刪掉（`scripts/land.js:359`）。
- land skill 已經用到上限 33400 bytes，所以要刪掉等量的字，例如 :463 那句重複 :456 的話。
- 驗收：`tests/residue-sweep-gc.test.js` 建一棵含 junction 的樹，跑 `--remove <path>` 之後目錄不見，也不在 `git worktree list` 裡；`tests/land-skill-handover.test.js` 斷言有 `/unregistered/`。

## 6. audit 技能沒提 sweep

- `skills/fankeel-audit/SKILL.md:90` 的 residue 段補上：`--dry-run` 只列出，`--sweep` 刪掉用完的樹與分支（land 會跑），並連到 `../../docs/01-guide/scanners.md`。
- 這段約 150 B，但只剩 40 B，所以要放寬 `tests/skill-size.test.js:22` 的上限，或在同一個檔裡等量刪字。
- 驗收：新測試斷言這一段有 `/--sweep/`、`/--dry-run/` 和 `/scanners\.md/`。

## 7. todo-writer 寫到主 checkout

- `scripts/todo.js new` 寫完檔之後，比對 `made.file` 在不在 `--root` 底下；不在就 refuse，並說明原因。相對路徑的 `--root` 會被 `lib/registry.js:135` 接在 `findStateRoot(cwd)` 上，所以也要一併擋下。
- `agents/fankeel-todo-writer.md` 規定一律用 brief 給的絕對 root；回報的路徑取自 todo.js 印出的 `fankeel todo:` 那一行，不自己拼。
- 驗收（`tests/todo-files.test.js`）：
  - 在 worktree 建一筆 TODO，檔案要出現在 worktree 的 docs/90-agent/todo/，編號接 worktree 既有的號。
  - 刻意製造會落到主 checkout 的情況，todo.js 要拒絕，主 checkout 也沒有多出檔案。這兩案對應原來的兩個症狀：回報的路徑和實際位置不符，以及撞號。

## 8. a11y 探針在 modal 開著時也算

- `lib/probes/a11y.js:53` 的 `FOCUSABLE` 篩選排除 `[aria-hidden="true"]`、`[inert]` 底下的元素，以及 `:disabled`。:99 的點擊目標用同一份清單，所以一起修好。
- 驗收：`tests/render-a11y.test.js` 的 fixture 裡有 aria-hidden、inert、disabled 三種鈕，它們都不出現在 focus 清單和點擊目標裡。

## 9. `/phone/attach` 沒人呼叫

- 從 `lib/peers.js:175` 的 POST 白名單拿掉這條路由，也從 `scripts/station.js` 的處理（約 :1390）和 station.md 的 :1102、:1155、:1177 拿掉。
- 驗收：`tests/station-phone.test.js:82`、`:130`、`:144` 原本斷言回 201，改成斷言回 404，或刪掉這幾案；最後 `git grep phone/attach` 找不到程式碼裡的呼叫。

## 10. 範圍面板｜點擊間距 2px

- `station-ui/src/components/Mobile.tsx:335` 範圍面板的搜尋框 `.m-own`，和相鄰的點擊目標之間至少留 8px。相鄰的是哪一個元素，build 用 render 實際量過再定。
- 驗收：`MobileCss.test.tsx` 斷言 `[data-block="m-scope-sheet"] .m-own` 的 margin 或 gap 至少 8px。

## 11. 手機 gate 面板（F1，mockup.html）

方向：A 選項先行，加 B 的左右切題（使用者在 tune 時要求）。

- `station-ui/src/components/MobileSession.tsx` 的 GateSheet 與 MobileAsk 一次只顯示一題，用 ‹ › 切題，也可以左右滑；底部的題號 chips 1–4 可以直接跳到某一題，目前那一題用 `aria-current` 標出。
- 選一個選項後，220 ms 後自動跳到下一題；選「其他」時不跳。
- 報告收成一列「為什麼這樣建議」，收起時不顯示摘要句。
- 底部釘住兩樣東西：「已選 n/4」和送出鈕（`data-action="send"`）。送出鈕在答完 4/4 之前也能按，沒選的題目照建議送出，鈕上寫「n 題照建議」。
- 驗收：`MobileSession.test.tsx` 斷言在報告很長時，選項和送出鈕都在報告的捲動區之外；按 › 會換題；chips 能跳題。

## 12. 盤點 gate 頁的 TODO 清單（F2，mockup-F2.html）

- 盤點的 survey gate 一律在 gate 前印出 station gate 頁的網址，桌面與手機各一行。
- gate 頁新增 `gate-todos` 區塊，最上面是「這輪要帶的」TODO，也就是 survey 判為 do now 的那幾條。其他看過的條目放在下面，依 Ready、待決定、卡住、Watch 分組，可以收起來。每列先寫結論，再寫標題和 id。
- 點一列（`data-action="todo-open"`）會打開 `todo-panel`，裡面有上一條／下一條，以及回到 gate 頁的「關閉面板」。
- 資料來自 survey 報告的 do now 行，以及各個 `## <heading>` 段落裡的列。
- 驗收：GatePage 的測試用一份有 56 列的 survey 報告，斷言最上面是 do now 的 13 列，下面依分組排；點一列會打開面板。另外要實跑一次盤點的 survey gate，確認 gate 前印出了網址。

## 13. 手機語音 JUSSAY（F3，mockup-F3.html；使用者選：偵測，沒裝就灰掉）

- station 偵測有沒有裝 JUSSAY，把結果寫進 `phone.json` 的一個旗標。
- `station-ui/src/components/MobileMedia.tsx:178` 的麥克風鈕在旗標是 false 時照樣畫出來，但灰掉並加一圈虛線外框，底下寫「麥克風灰著：還沒裝 JUSSAY，點它看怎麼裝 · 打字照樣能送」。
- 點了會出現 `m-mic-hint`，連到 `#/set/voice`；`Mobile.tsx:386` 那一列寫已裝或還沒裝。
- 提示裡不寫安裝指令，因為 JUSSAY 要怎麼裝還沒定。
- 驗收：`MobileMedia.test.tsx` 斷言旗標是 false 時鈕是 disabled 的樣子，點了出現提示。

## 14. Pane 在 plan 前列本輪 TODO（F4，mockup-F4.html；使用者在 design 加入）

- `hooks/pane-status.ts`：task 有挑選的 TODO、但還沒有 plan 時，tasks 分頁畫 `pane-picks` 區塊，每條 TODO 一列，格式是 `對象｜狀態（id）`；`todo.js done` 關掉的那條改成 ● 完成的記號。清單全部列出，不在 6 條收起來；太長時可以捲動，也可以用 ▾ 把整塊收起來。
- 同一個檔讓 overview 的 `pane-ov-task` 多一行「本輪 TODO n 條（完成 k）」。
- `hooks/pane.ts` 把 entry 的 `todo` id 和它們的標題傳給 status。mod 讀不到 `lib/`，所以標題要由 pane.ts 自己讀 todo 檔，或由 hook 寫進一個 mod 讀得到的檔；plan 決定用哪一種。
- 驗收：`tests/pane-status*.test.*` 斷言在有 `todo`、沒有 plan 的 entry 上，tasks 分頁畫出 15 列，overview 有「本輪 TODO 15 條」；有 plan 時照舊畫 plan 的 tasks。

## 15. 只要關檔或重拍的兩條

- 手機 /m 離開列｜305 寬破版：`Mobile.css:61` 已經有 `overflow-wrap: anywhere`，`Mobile.test.tsx:469` 也有測試守住，所以只要關檔。
- station 新 bundle｜沒重拍：plugin update 並重啟 28888 上的 station 之後，派 render reviewer 重拍那條 TODO 列出的每一列，每一列都要回 ship；有 finding 的就另外開一條 TODO。
