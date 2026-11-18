# build：TODO 全表盤點

結論：26 個任務裡 22 個已完成並審過，範圍 `883419e60..cc2ab8743`。還開著的四個是花費頁的 I 任務（缺 render 驗證）與 G 組三個（兩個要使用者親手做，一個頁面檔不在 git 裡）。

- 程式與測試：A、B、C、D、E、E2、H 七組全完成；C 的兩輪、A 的兩輪、E2、H 各有 fix 輪，都重審過。
- 文件：F 組三個任務完成（TODO 條目改寫、引用行號、users.md Frame）。
- 我自己多派的修補：`task.js` 的 `foundRefusal` 遇到沒有任務目錄的紀錄會丟 TypeError（讓 `tests/land-queue.test.js` 變紅），已改；`scripts/await.js` 多匯出 `resumeVerdict`（讓 `tests/source.test.js` 變紅），已收回；land skill 多了一句，`tests/todo-gap-wording-c.test.js` 釘的行號改為 243。

done: 22 of 26 — `ledger.js show` 各組：A 3/3、B 3/3、C 2/2、D 3/3、E 3/3、E2 2/2、F 3/3、H 3/3、G 0/3、I 0/1
docs-check: 本次引用已修（registry.md、subagents.md、profile-keys.md、land skill、users.md 重新核對）；剩下的 bare-code 是別人的 decision 與 todo 頁，不是這次造成的
task-check: none（專案沒有 task tier）
listed: none

## 還開著的

hands: 2, 3（G prose 的任務 2、3，`Dispatch: user`，要在 verify 與使用者一起做）

- G 任務 1：頁面 `prose-compare.html` 已寫在 `.fankeel/build/task-20261117T232931/`，但被 gitignore，沒有 commit；`ledger.js complete` 要 `--range` 與 render 驗證，我沒有可給的範圍，所以留著沒記完成。
- I 任務 1：任務與修補都已 commit 並審過（clean），但 `ledger.js complete` 擋住，因為 render reviewer 回 `recapture`。原因是 28888 的站台服務的是 `F:\ymlab\fankeel-dist`（舊程式，標籤還是 `12:00 帳號`），不是這個 checkout；我已把 `spend` 頁格子加進 `.fankeel/render.json`，但沒辦法啟動站台，所以沒拍到新標籤。要用這個 checkout 重啟站台後再拍一次。已記入 `task.js note "later:"`。

## 審查結果與我做的 ruling

- 子殼層裡 `case x in a)` 的 `)` 會提早還原 `here`（`lib/guard.js:1340`）：要刻意構造才碰得到，守衛本來就是絆線，記成 ruling 不修。
- controlled stage 的 brain 沒拿到 `found:` 規則：brain 簡報已在 9499／9500，不升 `BRIEF_MAX`；`task.js stage` 的拒絕已兜底；計畫與索引第 21 行仍寫有這一半，land 時要改字（已記 `later:`）。
- `tierAt`（`scripts/suite.js`）把 git 失敗當「沒有檔」：舊行為，非這次引入，不修。
- Pane 的 TODO 與花費區塊鏡像稿畫了載入／讀取失敗兩個狀態，H 任務 2 的簡報沒有，所以沒做；讀取失敗會畫成 0 條。
- E 任務 2 先沒做防護 (4)(5)，是計畫本來就放在 E 任務 3，已做完。

## 沒驗證的

- 全 fast suite 最後一次：`7073 pass, 5 fail @ b6b75b16`，其中四個失敗不是這次造成的：`tests/contract.test.js`「as many pages as docs/ has」與 `tests/seen.test.js`（鄰居 session 未追蹤的 `tiktok-sources.md`、`docs/README.md`）、`tests/source.test.js:228`（三個 todo 條目 description 帶路徑，不在範圍）、`tests/land.test.js` 的 `clean` 測試（機器上的鄰居行程）。第五個（land skill 的行號釘）已用 cc2ab8743 修好，但修好後我沒有再跑一次整個 suite。
- `tests/sources-doc.test.js`（docs 層）紅，因為鄰居未追蹤的 `docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md` 沒列入，不是這次造成的。
- 不少 implementer 沒看過新測試先紅，reviewer 因唯讀 hook 多半用讀程式推理，沒實跑 mutation。
- H 任務 3 的 Pane 沒有在 Claude Desktop 實機看過（`pane-21` 本來就是這條）。
- 版本不在這裡升，land 在 main 合併後升 minor。

reads:
- docs/90-agent/plans/2026-11-18-todo-patrol-index.md — 十組索引與 build order
- .fankeel/build/task-20261117T232931/build-g1.md — 第一批的審查與 ruling 紀錄
- .fankeel/build/task-20261117T232931/prose-compare.html — G 任務 2 要使用者並排比的頁面
- docs/90-agent/plans/2026-11-18-todo-patrol-g-prose.md — verify 時 G 任務 2、3 的步驟
- .fankeel/render.json — 新增的 spend 格子
- docs/90-agent/plans/2026-11-18-todo-patrol-d-stages.md — `found:` 規則缺的那一半（索引第 21 行要改字）

```json gate
{
  "plain": {
    "done": "26 個任務裡 22 個已建好、審過並 commit：任務接手、found: 檢查、自動壓縮、遞迴搜尋、suite 鎖、ledger、Pane 圓環與 foot、文件引用都改完。",
    "result": "程式、測試與文件都已 commit 在 main 上。fast suite 最後一次剩 5 個紅，其中 4 個是鄰居 session 的檔案或機器狀態，第 5 個（行號釘）已修但沒重跑整個 suite。",
    "decide": "要不要現在進 verify：G 的兩個親手任務就是在 verify 跟你一起做；花費頁的 render 要用這個 checkout 重啟站台才拍得到，要不要現在做。",
    "risk": "花費頁新標籤沒有拍到畫面，只靠原始碼與測試；Pane 沒在 Claude Desktop 實機看過；多數新測試沒看過先紅；子殼層 case 模式的守衛漏洞留著不修。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，要現在進 verify 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：G 的兩個親手任務（白話版並排挑選、結果寫入）在那裡跟你一起做；花費頁的 render 重拍也放在那裡。因為 22 個任務都審過且 commit，這一步不會丟東西。"
        },
        {
          "label": "Stay in Build",
          "description": "先用這個 checkout 重啟 28888 站台，再叫我重拍花費頁並記完 I 任務；因為現在站台服務的是 fankeel-dist 的舊程式，不重啟就拍不到新標籤。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再接；已 commit 的內容不受影響，I 與 G 任務留著開著。"
        }
      ]
    }
  ],
  "next": "Build 完成 22 of 26；等你決定進 verify（G 親手任務、花費頁重拍）。"
}
```
