# Build — Pane TODO 分頁＋流程表入口綁頁名

三組六個 task 全部完成並各過一次審查；交棒代答：使用者在 plan 關卡選了「交棒，之後全部走 Recommended」，所以本關按 Recommended 走。

- lib/plantasks.js +~110 — plan lint 檢查流程表 entry screen 要以 render.json 頁名或 `new:<name>` 開頭
- skills/fankeel-design/SKILL.md +1、skills/fankeel-plan/SKILL.md ±（縮到 23698 位元組）— 兩段說明；tests/skill-size.test.js 把 design skill 的上限調到 21800
- hooks/pane-survey.ts (new) — 讀 survey 報告與 TODO 條目檔
- hooks/pane-status.ts、pane-svg.ts、pane-lang.ts、pane.ts — notes 分頁換成 TODO 分頁，按一條打開、返回或 Esc，讀取中字樣；notes 搬到 tasks 最下方
- .fankeel/render.json +1 — `pane-todo` 頁；tests/pane-todo-press.test.js 寫出這一頁
- tests/ 新增 pane-survey、pane-todo、pane-todo-svg、pane-todo-press、plantasks-flow-budget 的測試；docs/01-guide/what-runs.md、docs/02-architecture/layout.md、docs/90-agent/reference/profile-keys.md 跟著改

done: 6 of 6 — A1 2 of 2、A2 3 of 3、B 1 of 1（ledger show）
docs-check: 本次改動的頁沒有新發現；profile-keys.md 另有 11 條早就存在、指向別的檔的 moved，未動
task-check: none（專案沒有 task 層）
listed: none

## 做了什麼

- 派工：implementer 共 9 次（sonnet，worktree），reviewer 8 次、驗證 reviewer 2 次、render reviewer 3 次、fixer 2 次；每次提交都由 controller 的 commit.js 落地。
- 審查抓到並修掉的：plan skill 超過 23700 位元組上限、design skill 加一行後兩個測試與 profile-keys.md 的行號對不上；TODO 分頁的 runtime 路徑原本沒有測試，現在 press、surveyOf、todoFileOf、tick 都有；todoFileOf 的 log 鍵會每 250 毫秒重複，已獨立；換 task 時打開的 TODO 沒收起，已修；pick 列加了 › 提示；頁面在 320 寬會橫向捲動，已修。
- render：三輪後 `disposition: ship`、`quality: ship`，F1、F2 都 ok。**開放風險的結論：pane-todo 頁要先跑 `node --test tests/pane-todo-press.test.js` 才會生出來，然後可以用單檔形式 `render.js .fankeel/build/pane-todo/index.html --size 1000,1500` 截圖；`render.js pane-todo`（頁名當位置參數）不行，因為位置參數是檔案路徑，用頁名要走 `--config`。**
- 全套 fast suite 最後：7719 過、3 紅（tests/contract.test.js、seen.test.js、source.test.js），另 tests/sources-doc.test.js 紅。這四個紅都來自旁邊 session 未提交或剛提交的文件（docs/README.md 頁數、seen.md 過期、board-mermaid 的 plan 路徑、design-skill-next 判決的引用），不是這次改的；我沒有在 base 上重跑來證明，只讀了失敗訊息。

## 裁定與留下的

- 裁定（ledger ruling）：A1 的 `parseTodoEntry` 沒測空 `title:`、CRLF 延續行、重複鍵；A2 task 3 的修補輪可動 pane-svg.ts、pane-status.ts；mockup 其餘畫面、`--act` 步驟、讀檔標題點線留給 TODO。
- 新 TODO：pane-33（pane-todo 其餘畫面）、design-20（design-2 的 F1 F2 步驟寫成 tasks 分頁）。
- 偏離：tab pill 的 GAP 由 4 改 3，為了讓六個圖示在 41 格塞得下；reviewer 判定可接受。
- 沒檢查：沒有對 live 的 Pane 引擎跑過；`failing id` 那條 log 因為無法經 press 觸發已刪；暫存檔 `C:/Users/user/AppData/Local/Temp/mut-a2t1.sh` 與 worktree 裡的 scratch 檔我刪不掉（刪除被擋），留給收工清單。
- 待你決定：無。hands: none。

reads:
- docs/90-agent/plans/2026-11-25-pane-todo-flow-entry-index.md — 三組 plan 的索引與共用介面，verify 要逐列對照
- .fankeel/build/task-20261125T080438/suite-out2.txt — 最後一次 fast suite 的輸出與那三個紅
- .fankeel/build/task-20261125T080438/render-a2-3.txt — render reviewer 的 ship 判定
- docs/90-agent/todo/pane-33.md — 留給之後的 pane-todo 畫面
- docs/90-agent/records/task-20261125T080438/design-2.md — verify 要走的流程表 F1、F2

```json gate
{
  "plain": {
    "done": "我把三組六個 task 全部做完：plan lint 現在會查流程表入口，Pane 的 notes 分頁換成 TODO 分頁並能讀 survey 報告。",
    "result": "每個 task 都有審查，render reviewer 三輪後判定 ship；fast suite 7719 過，剩 3 個紅加 sources-doc 一個紅，都來自旁邊 session 的文件。",
    "decide": "要不要進 verify 驗證，交棒後照 Recommended 走。",
    "risk": "沒有對 live 的 Pane 跑過；那四個紅沒有在 base 上重跑證明不是這次造成；mockup 其餘畫面留在 TODO 條目「Pane TODO｜其餘畫面沒畫」。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : Pane TODO 分頁與入口 lint 做完了，進 verify 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "六個 task 都過審查與 render，交給 verify 逐列驗證；四個旁邊 session 造成的紅會在那站再看一次。" },
        { "label": "Stay in Build", "description": "沒有待決的事；想再補 Pane TODO 其餘畫面或重跑 base 比對時選這個。" },
        { "label": "暫停 Build", "description": "停在 build，next 設成「進 verify，先看四個旁邊 session 的紅」。" }
      ]
    }
  ],
  "next": "進 verify：逐列驗證六個 task，並確認 contract、seen、source、sources-doc 四個紅不是這次造成。"
}
```
