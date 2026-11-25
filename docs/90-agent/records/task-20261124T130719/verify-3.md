# Verify 第三輪：TODO 全表盤點

結論：這輪不能進 Land。probe 的修法在 fixture 上把 11 個假的 tap-spacing 降到 0，兩個 title 也讓 stress 的 cutNoTitle 清空；但 render 審查判 `recapture`，adversary 又指出對照組不乾淨、窄視窗還剩 7 個真的間距問題，所以 ledger 的 H3、H2 T1、J2、J3 仍不能記完成。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 12404e2d-af65-4f62-8036-d871bcdae8e1 --fast
suite: 7675 pass, 0 fail @ f4c83998
$ node --test tests/station-bundle-size.test.js   /   tests/station-v2-bundle.test.js
ℹ pass 6 fail 0   /   ℹ pass 12 fail 0
$ render.js <f-gate-survey> --a11y --act scratch/open.json   (舊 probe = fankeel-dist，新 probe = 工作樹)
預設視窗與 1440x900、1920x1000：舊 11 個 tap-spacing，新 0 個；1024x1000：舊 8，新 7
$ render.js <m-ask> --viewport 412,900 --layout --stress   (新樹 cur-mask 對 43701f3dd 基準 base-mask)
兩邊都有 overflow page、m-phone x、m-phone y；基準另有 2 個 cutNoTitle span，新樹 0 個
```

- probe 在 TODO 頁消掉 11 個假 tap-spacing — 部分成立。fixture（28890，同一個 GatePage 的 56 列）預設視窗 11 → 0；沒有碰正式的 28888。但 adversary 指出舊 probe 對照組是 fankeel-dist 的版本，與基準同一個檔，少了 `clipped()`、`preventScroll`，也少了更早的兩個過濾，所以「降到 0」不能單獨歸功於 `clipped()`。
- 窄視窗（1000、1024 寬）仍有 7 個 — 沒成立。adversary 讀 JSON 確認它們是 `a|button.grid` 3px 等真的間距不足，舊 probe 是 8 個，只少了 1 個。
- 兩個 title 在 stress 下不再列為 cutNoTitle — 成立（m-ask、m-ask-multi 都是空）。另有 `ScopeChip` 的 `<b>`（Mobile.tsx:297）在每個 m-* stress 上列為 cutNoTitle，是這個 task 之前就有，render 審查建議順手加 title。
- 再派 render reviewer 能到 ship — 沒成立：`disposition: recapture`、`quality: polish`。原因一是 m-ask-flip 的 28897 在審查時已因閒置逾時退出（機器卡，審查花了約 50 分鐘）；我重啟後自己拍了：stress 只有同樣的三條舊溢出，a11y 為空，兩張狀態圖都有。原因二是 F1（送出 4/4）、F2（點開一條 TODO）、F3（點 mic）沒有步驟檔，reviewer 判 `stuck`，這是覆蓋缺口而非看到的缺陷。
- m-phone 在 stress 的溢出是舊問題 — m-ask 成立（基準相同）；m-ask-multi 與 m-ask-flip 沒有基準圖（基準 commit 的 fixture 沒有這兩個狀態），而且只比較了名稱、沒比尺寸，不能排除變大。
- @slow 的 station-bundle-size（6/6）與 station-v2-bundle（12/12） — 成立。
- docs: `docs/90-agent/reference/sources.md:160` 沒列 build-3 紀錄頁，`tests/sources-doc.test.js` 因此紅（docs-check 順帶發現）。
- fixed here: `docs/90-agent/reference/sources.md:160`（fixer 補上 build-3.md），單檔重跑 2 過 0 紅；docs-check 剩下的 gone 連結與 `docs/01-guide/migrate.md:39` 都是這個 task 之前就有的，沒動。
- adversary: 派 1 位 fankeel-reviewer，擊破上面三條（對照組不乾淨、7 個殘留沒有結論、基準只比名稱）→ build；安全檢查 `lib/probes/a11y.js` 0 項。沒有第二位確認者，因為前三條是證據範圍的收斂而不是新的程式缺陷。

啟動的 fixture（28889、28890、28891、28892、28895、28896、28897）已全部停掉，只剩 28888 正式 station。

## 補驗（你選了 Stay in Verify 之後）
我自己用 render.js 驅動三條操作並看截圖，沒有重派 render reviewer（上一次花了約 50 分鐘，機器很卡）。
- F1（m-ask-multi 送出 4/4）— 成立：四題依序選完，畫面顯示「已選 4 / 4 題」與「送出 4 個答案」按鈕（scratch/w1/after4.png）。第三題是複選，要按分頁鈕才前進，不是自動跳。
- F2（f-gate-survey 點開一條 TODO）— 成立：點第一列後右側換成 TodoPanel，顯示 Ready 第 1 / 56 條、上一條、下一條、關閉面板（scratch/w2/opened.png）。
- F3（點 mic）— 部分成立：28895 的 null 狀態點 mic 後出現「看不出 JUSSAY 裝了沒有」、「重新偵測 JUSSAY」與「到設定看語音 JUSSAY」（scratch/w3/mic-click.png）。reviewer 問的「怎麼安裝」只在 off 狀態（28889）才有，我沒有驅動那個狀態。
- m-ask-flip：已由我重啟 28897 拍過（flip3），只有同樣的三條舊溢出，a11y 為空。
- 還開著的缺口：1024 寬的 7 個 tap-spacing、對照組不乾淨、m-ask-multi 與 m-ask-flip 沒有基準圖。這三項不是這個 task 想修的 11 個命中，我建議開 TODO 帶進 land，不再回 build。
- 我又停掉自己啟動的 fixture（28890、28895）；28888 沒動。

## 上游對照表

這張表只有這一輪現跑的證據：我在工作樹跑了 `node --test` 的 judge-images、judge-page-images、profile-judge-images、registry 四個測試檔（135 過 0 紅），其中 registry 測試涵蓋 todo-11 的拒絕規則；另跑了 todo-root-worktree 一個檔案。前兩輪的 verify 報告沒有這張表，所以沒有更早的逐行證據可引。

| 上游 path:行 | 證據 |
|---|---|
| docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:108（設定鍵 `judge.images`，值 ask／local／git，預設 ask） | `lib/profile.js:47` 宣告了 `judge.images`，`values: ['ask','local','git']`、`builtin: 'ask'`；`tests/profile-judge-images.test.js` 過 |
| docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:108（在 /fankeel-ask 第一步、寫 brief 之前問） | `skills/fankeel-ask/SKILL.md:58` 寫 `images: ask|local|git` 由 profile 帶出；`scripts/judge.js:195-199` 由 script 讀 profile；`tests/judge-images.test.js` 過 |
| docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:108（git 模式 record 複製進 git；判官頁要能顯示圖） | `tests/judge-page-images.test.js` 過。我沒有手動走 `judge.js record` 一遍，只靠測試 |
| docs/90-agent/judgements/2026-11-23-ask-image-retention.md:107（圖片留存的選項與使用者的選擇「最好都是問或可以設定」） | 同上三個測試；`ask` 是預設，`local` 與 `git` 可設，符合「問或可設定」 |
| docs/90-agent/todo/ask-4.md:12-15（使用者原話：事後要能回查截圖；問或可設定；逐條對照不能漏） | 能回查靠圖檔路徑與 `judge.images`；「問或可設定」見上；逐條對照沒有做完，這一行只做到程式與測試層，沒有逐字比對 ask-4.md 的每條 |
| docs/90-agent/todo/survey-8.md:9-10（survey gate 一律附 station gate 頁網址，頁上列 TODO，每條可點開） | 這輪我用 f-gate-survey 驅動：56 列 `todo-open`，點第一列右側換成 TodoPanel（scratch/w2/opened.png）；`station-ui/src/components/GatePage.test.tsx` 有 gate-todos 測試；沒有跑一次真正的 TODO 全表盤點看 gate 前印網址，那一步沒驗 |
| docs/90-agent/todo/todo-11.md:9-15（todo.js 寫在 --root 之外就拒絕；回報路徑取自 todo.js 輸出） | `scripts/todo.js:8` 與 `:169` 在檔案落在 --root 外時印 `not filed` 並拒絕；`tests/registry.test.js` 與 `tests/todo-root-worktree.test.js` 過；沒有在真的 worktree session 派 todo-writer 實測 |

這張表有兩行沒做到完整：ask-4.md 的逐條對照，以及 survey-8 在真實全表盤點裡的網址。它們不是這輪的問題，但也不是驗過。

reads:
.fankeel/build/task-20261124T130719/scratch/evidence-v3.md — 每個主張對應的檔案與數字
.fankeel/build/task-20261124T130719/scratch/ctl-1024x1000/render.a11y.json — 舊 probe 在 1024 寬的 8 個命中
.fankeel/build/task-20261124T130719/scratch/fix-1024x1000/render.a11y.json — 新 probe 殘留的 7 個命中
.fankeel/build/task-20261124T130719/scratch/base-mask/render.stress.json — m-ask 在基準 commit 的 stress 結果
lib/probes/a11y.js — collect() 的 clipped()，約 111-125 行
station-ui/src/components/Mobile.tsx — 第 297 行 ScopeChip 的 `<b>` 沒有 title
.fankeel/render.json — m-ask-multi 的 act 步驟，要補 F1 的 4/4 送出

reads:
.fankeel/build/task-20261124T130719/scratch/evidence-v3.md — 每個主張對應的檔案與數字
.fankeel/build/task-20261124T130719/scratch/w1/after4.png — F1 補驗截圖
.fankeel/build/task-20261124T130719/scratch/fix-1024x1000/render.a11y.json — 殘留的 7 個命中
lib/probes/a11y.js — collect() 的 clipped()

```json gate
{
  "plain": {
    "done": "你選了留在 verify，我補驅動 F1 到 F3 並看截圖，另外重拍 m-ask-flip，沒有重派 render reviewer。",
    "result": "F1、F2 走得通，F3 的 null 狀態走得通、off 狀態沒驅動；m-ask-flip 只剩舊溢出；但 reviewer 沒重審，所以 ledger 四項仍沒有 ship 證據。",
    "decide": "要不要帶著這幾個缺口進 Land，把 7 個間距與基準圖缺口開成 TODO，ledger 四項留著不記。",
    "risk": "1024 寬 7 個間距未判定；對照組不乾淨；m-ask-multi 與 m-ask-flip 沒有基準圖；正式的 28888 從沒被驗過；F3 的 off 狀態沒看。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，補驗 F1 到 F3 後要進 Land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land，殘留的間距與基準圖缺口開成 TODO，ledger 四項不記完成"
        },
        {
          "label": "Stay in Verify",
          "description": "再留一輪：重派 render reviewer 審到 ship，機器卡，預計很久"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，等你決定要不要批准對正式 28888 做唯讀的 render"
        }
      ]
    }
  ],
  "next": "補驗 F1 到 F3 走得通，缺口開 TODO 後建議進 Land；ledger 四項仍無 ship 證據"
}
```
