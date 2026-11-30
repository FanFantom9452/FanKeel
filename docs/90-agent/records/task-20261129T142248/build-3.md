# Build 第三輪報告

結論：verify-2 退回的三件事都修好了，work-card 在 1600x1000 拿到 render 審查員的 `disposition: ship`。這一輪的修改還沒提交，commit 檔已寫好等控制端提交。

- assets/station-v2/app.css、app.js +2/-2 — 重新打包，app.css 現在有 `.wk-split:focus-visible{outline:2px solid var(--primary);outline-offset:-2px}`，舊的 `outline:none` 不見了
- station-ui/src/components/Work.tsx +7/-4 — 左欄列的 title 與文字用同一個 `label`，task 為空字串時兩者都顯示 id 前 8 碼；「還欠」的 gate／…關卡連結只在這個 session 正等著回答時才給，沒有開著的關卡就是純文字（因為 Gate 分頁此時是空的）；card-wait 加一行註解
- station-ui/src/components/Work.test.tsx +22/-2 — 兩個新測試：title 等於文字（task 為空與缺）、沒有開著的關卡時連結是純文字；原本的 owed 測試改成帶 `gateAt`
- tests/fixtures/station-card/station.js +13/-3 — fixture 補一個開著的 verify 關卡，「還欠」那一列點下去會落到有問題的 Gate 分頁
- docs/90-agent/records/task-20261129T142248/mockup.html +40/-14 — 把 card-history、card-facts、d-changes 畫進 mockup（見下）；順手修了樣式連結路徑
- docs/90-agent/todo/build-24.md (new) — review 範本缺三項檢查的 TODO
- docs/90-agent/todo/station-ui-34.md (new) — 停下的 session「回 … 關卡」按鈕同樣會落到沒有關卡的分頁

done: 已回頭修 verify 退回的 3 件，ledger 沒有新任務；上一輪的任務維持完成
docs-check: 2 pass 0 fail，沒有新增
task-check: none
listed: none

F2 的真實路徑：問題不只在 fixture。真實資料裡，任務卡「還欠」若寫 `gate`，而 session 沒有開著的關卡，`gateOf`（station-ui/src/lib/model.js:184-186）回 null，Gate 分頁是空的。所以這輪改了連結本身，不只補 fixture。我另外發現同類問題在 Work.tsx:369 的「回 … 關卡」按鈕（停下的 session），那頁會顯示「現在沒有停在關卡」加紀錄，比空白軟，mockup 也畫了這個按鈕，所以只記 TODO station-ui-34，沒改。

card-facts、card-history、d-changes：交棒代答（來自「工作流不穩定問題」那個 session，使用者把這個決定交給它），決定全部保留並畫進 mockup，不刪。理由是它們就是設計 Q5、Q6（design.md:21，使用者 2026-11-29 確認）摺起來的內容。程式不動。新畫的 mockup 經 mockup 的 render 審查回 `fix / polish`：三項都在不屬這三塊的區塊（mockup 沒畫點開的承諾列的 F1 目的地、F2 沒畫目的地、「還欠」連結間距 4px），我沒有改。card-wait 是任務卡狀態條的「等你回答」形式，只要 session 有開著的關卡就會出現，mockup 只畫了「回 verify 關卡」按鈕，所以它是第四個 added 區塊，已加註解並在 render 審查中列為已知；它還沒畫進 mockup。

verify 抓到、build 的 review 沒抓到的三件事：(a) 已提交的打包檔比原始碼舊（原始碼修了，assets 還是舊的）；(b) title 屬性和它所在的文字不一致（只在 task 為空時才露出）；(c) 點擊目標落在空狀態，因為 fixture 沒有資料。要把這三項檢查加進 build skill 的 reviewer 範本（Part 3），但 skills/fankeel-build/SKILL.md 離位元組上限只差 23 位元組，加了會讓 tests/skill-size.test.js 和三個引用該檔行號的測試轉紅，我試過後還原了，改記 TODO build-24。所以這一項只做了一半：抓到了什麼已寫在這裡，檢查本身還沒進 review。

測試：`npm --prefix station-ui test -- Work GatePage` 111 過；`node --test tests/pm-gate-render-rows.test.js tests/gatepage-records.test.js` 25 過；fast suite（還原 SKILL.md 前）8745 過 4 敗，4 敗全是我加的那段 SKILL.md 造成，還原後那四個測試與 stage-registry、sources-doc 重跑 31 過 0 敗；沒有在還原後重跑整個 fast suite。兩個新測試的紅條件是審查員用讀程式推出來的，沒有實際改壞去驗。

我做的事：implementer 一位（sonnet）、reviewer 一位、render 審查員兩位（sonnet，第一次回 fix，原因是 card-wait；註解並列為已知後第二次回 ship）、fixer 三位（sonnet）、todo-writer 兩位、mockup 一位（opus）。兩次 ship 都是在 28901 站（`node tests/fixtures/station-card/station.js`）上拍的，之後已停掉。沒做：`--stress`、`--states`、Tab 鍵走訪。

下一步要 `task.js stage verify --render .fankeel/build/task-20261129T142248/render-ship-3.md`，因為這輪改了頁面。

reads:
.fankeel/build/task-20261129T142248/render-ship-3.md — 這輪 render 審查員的 ship 結論，task.js stage verify --render 要用
station-ui/src/components/Work.tsx — 第 244 行附近的 label、oweTarget、card-wait 註解
tests/fixtures/station-card/station.js — 新加的開著的關卡
docs/90-agent/records/task-20261129T142248/mockup.html — 新畫的 card-history、card-facts、d-changes
docs/90-agent/todo/build-24.md — review 範本缺的三項檢查，尚未加入
.fankeel/build/task-20261129T142248/scratch/mockup-review-folds.md — mockup render 審查的原文，三項 polish

```json gate
{
  "plain": {
    "done": "我派 sonnet implementer 重新打包 station-v2、修左欄 title、改還欠的 gate 連結並給 fixture 補一個開著的關卡，再派 render 審查員重拍 work-card，第二次回 ship。",
    "result": "work-card 在 1600x1000 回 ship，F1、F2 都走通，focus 外框已進打包檔；card-facts、card-history、d-changes 照交棒代答的決定畫進 mockup。",
    "decide": "要不要進 verify；進的話要用 --render 帶 render-ship-3.md，因為這輪改了頁面。",
    "risk": "review 範本的三項新檢查因 SKILL.md 位元組上限沒加進去，只記了 TODO build-24；card-wait 還沒畫進 mockup；新畫的 mockup 經 render 審查回 fix/polish 三項沒修；還原 SKILL.md 後沒重跑整個 fast suite。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 盤點分段注入、完整工作流、任務卡、stage、redesign 設計的完成度，挑出可交棒的，第三輪修完，進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify，用 render-ship-3.md 當 --render；打包檔、title、還欠連結、F2 都已修並拍到 ship。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：先決定 SKILL.md 位元組上限，把三項檢查加進 review，或把 card-wait 畫進 mockup。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡：修改都還沒提交，commit 檔已寫好；等你回來再決定。"
        }
      ]
    }
  ],
  "next": "進 verify：task.js stage verify --render .fankeel/build/task-20261129T142248/render-ship-3.md"
}
```
