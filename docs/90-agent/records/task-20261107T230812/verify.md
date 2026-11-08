# Verify：TODO 全表盤點 11-08 (2)

結論：功能都成立，但有三件事要回 build 處理（`brief.test.js` 與路徑長度綁在一起、整套 `test-19` 目標沒達成、statusLine 探針未跑），另有一條 verify 這裡修掉的文件紅。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session a14cabe8-4598-4d7a-a2dd-b32479f93a46 --fast   （在主目錄 F:/ymlab/fankeel）
suite: 7148 pass, 1 fail @ b3c87e41 — 279 秒
$ node --test tests/sources-doc.test.js   （修完後）
ℹ pass 2 / ℹ fail 0
$ node --test tests/brief.test.js   （主目錄 / 70 字元路徑的 git archive 副本）
ℹ pass 83 fail 0 / ℹ pass 78 fail 5（build brain brief is 9587 chars 等）
```

- 手機「細節」按鈕 click——held。用 `/tmp/fx/ms.js`（fixture 的複本，只多一條 100 字以上的說明）在真的 Chrome 以 412×900 跑 `render.js --act`：按一次後說明展開、箭頭翻轉、`aria-expanded` 變 true，再按一次收回、DOM 回到 `hidden`。我看過 before.png 與 after.png。限制：用的是複本，repo 裡的 fixture 與測試仍沒有這顆按鈕；另見到展開後，上方題幹第二行被卡片捲動區蓋住一部分，是小瑕疵，未列入 TODO。
- 整套穩定性與「全是負載造成」——部分成立。主目錄跑 `--fast` 只要 279 秒、只有 1 條紅，而且那條紅不是負載：build 結論頁 `docs/90-agent/records/task-20261107T230812/build.md` 引了 `HOOK-USAGE-PAYLOAD-261108` 卻沒列進 `sources.md` 的 Cited by（`tests/sources-doc.test.js:61`）。這支持「先前每次不同的紅是負載」，但 `--fast` 不含 `@slow`，不能拿來證明整套 711 到 841 秒的目標；我沒有再跑整套，所以「4 分鐘內三次連綠」仍未達成，`test-19` 維持開著。
- `tests/brief.test.js` 與路徑長度——不是只有 worktree 的偶發，是測試缺陷。`lib/render.js:776-781, 840-849` 設計上以 59 字元的參考根量 brief（`sizeAtReference`），但 `tests/brief.test.js:1093、1113、1128`（以及 :420、:766 等）用的是原始 `text.length`。我在 70 字元路徑的複本重現：5 條紅（9587、9577、9525、9525），主目錄 83 條綠。也就是主目錄是靠路徑短（16 字元）才過；這幾個情境在參考根下其實大約 9510 到 9538，超過 `BRIEF_MAX` 9500，`2026-11-08-skill-brief-compress.md` 只量了主目錄所以沒看到。實際風險小（Claude Code 的上限是 10000，且正式 plugin 路徑較短），但測試要改成 `sizeAtReference`，並讓 `fit` 把這幾個情境壓進 9500；這要測試與程式改動，回 build。
- 證明做完清單（denominator：5 條）——5 of 5 條有跑過的證據，附限制：
  1. gate-frame 4 題畫 4 張卡：`tests/gate-frame-steps.test.js` 13/13，斷言 :38 數 `gs-step` 為 4；單送出鈕、未答題擋送出（`aria-disabled`，點了才標出）。held。
  2. `formatProblems` 拒絕無決定句題幹與 101 字說明、放行 100 字：實跑 snippet，`handoff-decision` 6/6。held；舊紀錄 h2 退回 task 標題只靠程式與測試，沒在頁面上看。
  3. `lanes-fork.board`：`board.js check` 結束碼 0；讀後寫 `Buffer.compare` 為 0（記憶體內）；lane 與 fork 測試 7、7、6、7 全綠；非字串 `lane`、無入或無出的 fork 皆被 `checkBoard` 判 1（CLI 對改過的檔沒跑成，因為唯讀沙盒）。held，但 fork 同層的斷言偏弱（路徑長度相同就會過）。
  4. 從總覽下鑽到 9 個 view：badge 點擊 9 個 view 都有斷言（`board-edit-drill.test.js:146`）；Enter、麵包屑、跳到只在 2 view 的 stub 上有斷言，審查者用 node 探針在真檔補跑，8 個 detail view 各 8 次皆成功。held，限制是都是 stub DOM，沒有真滑鼠。
  5. 圖例各類相加等於 node 數：`board-edit-legend.test.js:40` 對 9 個 view 全部成立；fork 項只在 `lanes-fork` 上被用到。held。
- statusLine 探針（D 任務 5）——沒做，維持開著：hook payload 報告仍以 `statusline 待量：見下一節。` 結尾，`station-81` 不關。build.md 的「done: 31 of 31」實際是 D 4/5 加一項 user 任務；使用者要最後做，步驟在 build.md 與 `2026-11-08-patrol2-d-docs.md` 任務 5。
- 各 agent 的模型（讀 subagents 的 transcript）：實作者 39 個全是 opus（與「實作者跑 sonnet」的說法不同，達到 architectural 的 floor）；stage brain 4 個、reviewer 26 個、render-reviewer 9 個、fixer 6 個都是 sonnet（reviewer 與 render-reviewer 的 agent 檔本來就固定 sonnet，brain 低於 architectural 的 opus floor）；reader 4 個 sonnet、4 個 opus；mockup 3 個與 general-purpose 5 個 opus；judge 1 個 fable。
- docs：`docs/90-agent/reference/sources.md:95` 原本漏列 build 結論頁，已修；`docs-check` 其餘為更早就有的長句與 bare-code（例 `todo/notify-2.md:18`）。
- fixed here: `docs/90-agent/reference/sources.md:95`，`sources-doc` 2/2 綠，已由 controller 提交為 d92755ee7；`docs-check` 沒有新增項目。
- adversary: （sonnet reviewer，一個）打掉兩條，皆合理並已寫入上面——brief 測試不分路徑是缺陷 → build；`7148 pass` 只是 `--fast`，不能當整套綠。它也指出 click 證據是複本、且它沒看圖；圖我自己看了。Security 與 lenses（`silent-failure`、`comment`）沒有發現。

reads:
- tests/brief.test.js — 1093、1113、1128 等行改用 `sizeAtReference`
- lib/render.js — 776 到 849 行的 `BRIEF_MAX` 與 `fit`，要讓三個情境在參考根下 ≤ 9500
- docs/90-agent/todo/test-19.md — 整套目標未達成，仍開著
- docs/90-agent/plans/2026-11-08-patrol2-d-docs.md — 任務 5 的探針步驟
- tests/fixtures/mobile-station.js — 可補一條長說明讓細節按鈕有 click 測試

```json gate
{"questions":[{"header":"Verify→Audit","question":"Verify -> Audit | fankeel : TODO 全表盤點 11-08 (2)，三個缺口（brief 測試、整套目標、statusLine 探針）是否帶著進 audit？","options":[{"label":"Go to Audit (Recommended)","description":"功能與證明做完清單都成立；缺口寫進 audit，brief 測試與路徑綁定留作 TODO，整套與 statusLine 仍開著。"},{"label":"Back to Build","description":"回 build 把 brief.test.js 的原始長度改成 sizeAtReference 並壓進 9500，另補細節按鈕的 click 測試。"},{"label":"Stay in Verify","description":"先在主目錄、機器閒時跑一次完整整套（非 fast）再決定，約 12 分鐘。"},{"label":"暫停","description":"停在這裡，修好的 sources.md 已提交，之後從 audit 或 build 接著做。"}],"multiSelect":false}],"next":"進 audit；brief 測試路徑缺陷、整套目標與 statusLine 探針仍開著"}
```
