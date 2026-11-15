# Verify 第二輪：兩列修正成立，突變 5 個殺掉 4 個，10 個敗測沒有一個是這批造成的

結論：上一輪退回的兩列都修好了，各有一個改回去就轉紅的測試；我在 fea1396f3 的 worktree 重跑突變，5 個殺掉 4 個，1 個活下來（`hooks/stop-failure.js:26`，沒有測試覆蓋「未啟用的 session 不記 stuck」）。快速 suite 現在是 12 敗（不是 build-2 報的 10，工作樹又多了兩個鄰居造成的），逐個對照後都不是這批的：這批的尖端 ce2a5d4ab 上 stages、docs、stage-registry 三個測試檔全過，紅燈從鄰居的 892423c35（land.js `--branch`，把 land 階段撐到 2891 位元組，上限 2850）才出現。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 28e40e3d-4626-4119-834f-c28d191ed9fe --fast
suite: 8693 pass, 12 fail @ fea1396f — workers: 31 — halved for 1 other active session
```

```
$ sed -n 391p lib/plantasks.js ; sed -n 285p hooks/inject.js
for (const t of tasks) for (const f of [...t.modify, ...(t.delete || [])]) byFile.set(barePath(f), t.n);
const spoke = Boolean(said.trim()) && !notice;
```

突變（每個在 fea1396f3 的獨立 worktree，opus mutator，結果由它回報、`git diff --stat` 證明已還原）：

| 突變 | 測試 | 前 → 後 | 結果 |
|---|---|---|---|
| `lib/plantasks.js:391` 拿掉 `t.delete` | plantasks、plantasks-delete | 59 過 → 58 過 1 敗 | 殺掉 |
| `hooks/inject.js:285`（`spoke` 那行，上一輪寫 284 是舊行號）重新排除（手機） | inject-stuck | 9 過 → 8 過 1 敗 | 殺掉 |
| `lib/stop.js:130` nudge 上限加 100 | stop | 26 過 → 24 過 2 敗 | 殺掉 |
| `lib/guard.js:891` `NEVER_LISTED` 不再擋 .fankeel/.git | guard-preanswer | 18 過 → 17 過 1 敗 | 殺掉 |
| `hooks/stop-failure.js:26` 拿掉 `mine.active !== true` | stop-failure | 5 過 → 5 過 0 敗 | **活下來** |

突變 applied 5 / killed 4 / survived 1。這次 worktree 一開始仍在 c631d1d9d，mutator 先 detach 到 fea1396f3 才改，所以跑的是現在的程式。

- `Delete:` 在每個計畫讀取處都算寫入（上一輪第一列）— held（突變殺掉）
- 手機回覆也寫 `spokeAt`（上一輪第二列）— held（突變殺掉）
- 快速 suite 的失敗都不是這批造成 — held，對照如下
- 未啟用的 session 不記 StopFailure stuck — 沒有測試釘住（活下來的突變，`hooks/stop-failure.js:26`），風險小：該路徑只會多寫一筆 stuck，但屬覆蓋缺口，不阻擋

12 個敗測歸屬（對照 base f0d5061e9 與 HEAD 的 git archive 副本，兩者都不含鄰居未追蹤檔）：
- base 上就紅（4 個，含 1 個無關的 @slow）：`sources.md` 的 Cited by、`first run scans once`、`TODO.md is an index`。這三個是前人留下的。
- HEAD 副本才紅、且在 ce2a5d4ab（這批尖端）全過、892423c35 起出現（4 個）：三個 land 預算測試（land 2891 / 2850，鄰居的 `land.js --branch`）、`trackedFiles call site`（`lib/settingsuggest.js:92` 與頁面行號差一，鄰居的 settingsuggest 改動）。我沒有再往下二分到 892423c35 與 d1fff14a3 之間的更小範圍。
- 只在工作樹紅、HEAD 副本都過（5 個）：`index says as many pages`、TikTok 四列、frontmatter key、`/fankeel prompt with a station running`、`clean removes the task's scratch`。前三者對應工作樹裡鄰居未追蹤的 `tiktok-sources.md` 與 judgements 頁；後兩者在乾淨副本裡過，我判斷是工作樹或站台狀態造成，沒有逐一查原因。
- 這批的檔案（plantasks、inject、stop、guard、stop-failure、registry 等）沒有一個出現在失敗名單內。

- docs: 沒有這批造成的失真；`docs-check` 的 moved 行號偏移同上一輪，沒有歸因到這批
- fixed here: 無
- adversary: 這一輪我沒有另派對手 reviewer：只有兩個小修加 5 個突變，證據是 mutator 的 before/after 行與我自己開過的原始碼行，不是只靠報告。這是我省略的步驟，不是「沒有可駁」。其中 `stop-failure.js:26` 倖存突變 → 可回 build 補一個測試，不阻擋
- 沒驗：手機卡片與流程圖的 render（沒有 fixture 站台）、StopFailure 的真實 payload 欄位名、@slow 測試

我派了 5 位 mutator（opus，各在 worktree）。

reads:
F:/ymlab/fankeel/hooks/stop-failure.js — 26 行倖存突變，要不要補測試
F:/ymlab/fankeel/tests/stop-failure.test.js — 補「未啟用 session 不寫 stuck」的位置
F:/ymlab/fankeel/.fankeel/build/task-20261115T080608/suite.tap — 12 個敗測原文

```json gate
{
  "plain": {
    "done": "我重驗上一輪退回的兩列、在 commit fea1396f3 跑了 5 個突變，並把快速 suite 的 12 個敗測逐個對照 base 與這批的尖端。",
    "result": "兩列修正成立；突變 5 個殺掉 4 個；12 個敗測都是前人或鄰居造成，這批尖端 commit ce2a5d4ab 上相關測試檔全過。",
    "decide": "要你決定：照現狀進 audit，還是先回 build 補 stop-failure 倖存突變的測試。",
    "risk": "stop-failure.js:26 的突變活下來；這輪沒派對手 reviewer；手機卡片 render 與 StopFailure 真實欄位沒驗；兩個只在工作樹紅的測試沒查出原因。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : 兩列修好、10 敗都非本批造成，進 audit 嗎？",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit；倖存的 stop-failure.js:26 突變只會多記一筆 stuck，會留作已知的覆蓋缺口，audit 照常檢查。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 補一個測試釘住未啟用 session 不寫 stuck，殺掉倖存突變；多一輪，約一個小測試的量。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，要我再補派對手 reviewer 或把 12 個敗測二分到更小的鄰居 commit，不改任何檔案。"
        },
        {
          "label": "暫停",
          "description": "先暫停；結果都寫在這份驗證報告裡，任務停在 verify。"
        }
      ]
    }
  ],
  "next": "兩列修正成立，突變 4/5 殺掉；等你決定進 Audit 或回 Build 補一個測試。"
}
```
