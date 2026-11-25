# Verify 第二輪：TODO 全表盤點

結論：這輪不能進 Land。快測單獨跑只剩 1 個紅（`skills/registry.json` 過期，一行指令就能重生），那 11 個 tap-spacing 確定是 probe 的問題；但 2 個 `cutNoTitle span` 是頁面真的把字切掉了，render 審查仍判 fix，所以 H3、H2 T1、J2、J3、L1 還不能在 ledger 記完成。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 12404e2d-af65-4f62-8036-d871bcdae8e1 --fast   （單獨跑，沒有其他東西同時在跑）
suite: 7673 pass, 1 fail @ da9158af — retried tests/fixture-start.test.js, tests/stage-registry.test.js alone, passed: a held port rejects well inside 60s and names EADDRINUSE; still red: tests/stage-registry.test.js
```

- 上一輪的 121 個紅 — 確實是負載造成：單獨跑只剩 1 個。held-port 那條第一次跑仍紅（20 秒才拒絕），重跑單檔過了，是機器卡的計時問題，不是程式。
- 剩下的紅：`tests/stage-registry.test.js:21` 說 `skills/registry.json is stale`（suite.tap 第 33630 行）。原因是 docs-moved.js 把技能頁裡 `lib/stages.js:270` 這類行號刷新成 271 等，registry.json 裡存的是舊字。修法是跑 `node scripts/stage-registry.js` 重生並 commit，屬程式／技能範圍，回 build。
- 這個紅是這輪 build 造成的（行號刷新的副作用）— 與上一輪 build-2 報告「docs-moved 順手更新」同一件事。
- 11 個 tap-spacing — **是 probe，不是頁面**。render reviewer 用同一頁、同一組展開步驟，只改視窗高度：4500 與 1300 是 0 個，700 是 3 個且都不涉及 `button.grid`，1000 是 11 個。命中數跟著內部捲動位置變，不跟版面走。11 個是頂欄的 `a.relative`（nav-now、nav-work、nav-files、nav-review）與分頁連結 `a`，配上 `todo-open` 列（`button.grid`，約 63px 高）。推論：列捲到不透明頂欄與分頁列底下後，仍有非零的矩形，probe 把它們配對。`lib/probes/a11y.js:111` 存的是 `r.top + scrollY`，沒處理內部捲動與被裁掉的元素。沒證實的是哪一列配哪個連結（reviewer 沒能逐元素 dump 座標）。畫面上第一個可見列離分頁列約 13px（估計）。
- 2 個 `cutNoTitle span` — **是頁面**（輕微）。兩處都在 `station-ui/src/components/MobileSession.tsx`：第 630 行 `m-session-head` 的專案名稱 span（`truncate`，沒有 title，旁邊的 machine span 有）；第 130 行 `m-gate-peek` 的問題 span（`truncate`，沒有 title）。不加 stress 時沒被切；stress（字大約 2.5 倍）時真的出現省略號，手機觸控也看不到 title，專案名稱在 session 頭沒有別處可看。我開了這兩行確認 span 的 class 與 reviewer 說的一致。
- render 審查（`fankeel-render-reviewer`，sonnet，派 1 位）：`disposition: fix`、`quality: polish`。還有我沒在這輪判斷的舊問題（沒拍基準圖，所以不敢說是舊的）：m-ask、m-ask-multi 在 stress 下 `overflow page`、`m-phone x/y`；f-gate-survey 在 stress 下 `overflow shell-header x`；f-gate-survey 的 tap-target 有 `div.wk-split` 4x935 與 3 個 13x13 `input`。它沒能存檔（無 Write），內容就是上面這幾行。
- ledger 完成 — **沒記**。render 沒到 ship，H3、H2 T1、J2、J3 不能記；L1 要等頁面定案後的 bundle。ledger 仍是 h-mobile 2/3、h2 1/2、j 1/3、l 0/2。
- docs: none（docs-check 只有「引用沒帶引文所以行號沒被檢查」的 179 條提醒，沒有指出哪頁現在是錯的）。
- fixed here: none（沒有派 fixer，沒有 commit 檔）。
- adversary: 沒派。因為已經有硬的紅（registry）與 render 的 fix 要回 build，再讀證據表只會重複；這是沒做的事，請知道。
- 沒查的事：沒有重跑 build-2 說的 `station-bundle-size` @slow 計時測試與 `station-v2-bundle` 逾時測試（`--fast` 不含 @slow）；沒逐元素 dump 那 11 對；沒有跑突變；`FANKEEL_BROWSER` 未設，render 測試用的是預設的 Edge 或 Chrome。預檢（`render.js preflight`）被 handover 擋下（launch），改由 render reviewer 自己啟動了 fixture 28890，它說跑完就停。

## 回 Build 的清單
1. 跑 `node scripts/stage-registry.js` 重生 `skills/registry.json`，確認 `tests/stage-registry.test.js` 轉綠。
2. `MobileSession.tsx:630` 專案名稱 span 加 `title={v.project}` 或改成可換行；`:130` 問題 span 加 title 或 `line-clamp-2`。
3. `lib/probes/a11y.js` 的 `collect()` 略過被捲動祖先裁掉的目標（去掉那 11 個假警報），補測試。
4. 看一下 stress 下 m-ask／m-ask-multi 的 `m-phone` 溢出與 f-gate-survey 的 `shell-header x`，先拍基準圖判斷是不是舊問題。

reads:
.fankeel/build/task-20261124T130719/suite.tap — 第 33630 行起是 registry 的紅
lib/probes/a11y.js — collect() 約 111 行的座標、classify() 33-41 行的 tap-spacing
station-ui/src/components/MobileSession.tsx — 第 130、630 行兩個無 title 的 truncate span
.fankeel/build/task-20261124T130719/scratch/open.json — 展開所有 TODO 群組的 act 步驟
.fankeel/build/task-20261124T130719/scratch/rr2 — 上一輪的 render 圖

```json gate
{
  "plain": {
    "done": "我單獨跑了完整快測，只剩 1 個紅；並請 render reviewer 重審，確認 11 個 tap-spacing 是 probe 的問題、2 個 cutNoTitle span 是頁面的問題。",
    "result": "快測 7673 過、1 紅（skills/registry.json 過期）；render 仍判 fix，所以 ledger 的 H3、H2、J2、J3、L1 沒記完成，這輪不能進 Land。",
    "decide": "要不要回 Build 修 registry、兩個沒有 title 的省略號 span 與 probe 的捲動座標，修完再驗一輪。",
    "risk": "沒派 adversary，沒逐元素 dump 那 11 對，沒跑 @slow 計時測試，stress 下 m-phone 與 shell-header 溢出沒拍基準圖，不知是不是舊問題。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，快測剩 1 紅、render 仍判 fix，要進 Land 嗎？",
      "options": [
        {"label": "Go to Land", "description": "不建議：registry 紅與頁面 title 缺漏還在，render 沒到 ship，ledger 五項無法記完成，land 會被擋"},
        {"label": "Back to Build", "description": "回 build 修四件事：重生 registry、兩個 span 加 title、probe 略過被裁掉的目標、查 stress 溢出；修完再驗一輪，ledger 完成留到 render ship"},
        {"label": "Stay in Verify", "description": "留在這裡再補查：逐元素 dump 11 對、派 adversary、跑 @slow 計時測試，但不會改任何東西"},
        {"label": "暫停 (Recommended)", "description": "先停在這裡：這輪要改的是程式與技能，驗證階段不能改，等你決定回 build 還是別的做法"}
      ]
    }
  ],
  "next": "快測剩 1 紅（registry 過期），render 仍判 fix；建議回 Build 修 registry、兩個 span 的 title 與 probe 座標"
}
```
