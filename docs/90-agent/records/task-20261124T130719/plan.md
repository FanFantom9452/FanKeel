# plan — TODO 全表盤點

docs/90-agent/plans/2026-11-24-todo-patrol-5-index.md — 16 groups, 41 tasks

- A1 ask-images — 3：第 0 步實測與 `judge.images`；`judge.js images` 抽圖；`record --git-images` 與補存
- A2 ask-pages — 3：判決頁與手機頁看得到圖；`/fankeel-ask` 逐張問；帶真截圖跑三種設定，關 ask-4
- B1 users-scale — 3：users.md 的 `## Scale`；`volume:`、`budget:`、`## Loading`；fixture 補 `volume:`
- B2 plan-lint — 3：flow 表與 budget；renderFileRefusal 要求 flow 走完；ledger.js 接上
- C skill-text — 2：survey 問規模與 export；audit 寫 `--sweep` 與 `--dry-run`
- D handoff — 2：`--from-gate` 與交棒句子；Stop hook 對已交棒的 entry 說等 Adopt
- E land-clean — 2：`residue.js --remove`；land skill 的 `unregistered` 行
- F todo-root — 2：todo.js new 拒絕相對 root；todo-writer 用絕對 root
- G probe-attach — 3：a11y 略過 aria-hidden、inert、disabled；拿掉 `/phone/attach`；station.hide 引用
- H mobile — 3：範圍面板間距與一次一題 gate 面板；偵測 JUSSAY；沒裝時麥克風灰掉
- H2 mobile-states — 2：gate 面板三格狀態；/m 設計記下 JUSSAY，關 station-ui-22
- J gate-todos — 3：survey gate 印桌面與手機網址、`scale:` 行；gate 頁 TODO 清單；點一列開 TodoPanel
- K pane-picks — 2：tasks 分頁與 overview 畫本輪 TODO；mod 從 TODO bucket 讀
- L bundle-shoot — 2：重建 `assets/station-v2/`；重拍並關 station-ui-10、station-ui-12
- M todo-amend — 2：Blocked 重蓋日期；station-103 改等手機三步實測
- N hands — 3：Desktop 上點 Pane（pane-21）；遠端 chip（pane-30、station-ui-21）；手機 /m 三步（station-103）

build order: B1, B2, D, E, F, G, J, K 先一起；A1 在 G 後；A2 在 A1、C 後；C 在 B1 後；H 在 G 後；H2 在 H 後；M 在 F 後；L 在 H、H2、J 後；N 最後，要使用者動手。

constraints: 每份 group plan 的 Global Constraints，從 map.js 來
lint: index clean；各組 lint 只剩別組的「promise with no task」
reviewer: 16 組各一次，A1、A2、B2、D、G、H、J、L、N 有缺，已修；H 超過行數上限拆成 H2
delete: 不刪任何檔

```json gate
{
  "plain": {
    "done": "做了什麼：我把 14 條 TODO 排成 16 組、41 個 task，每組都經過 reviewer，有缺的都改過。",
    "result": "結果：index lint clean，每個檔只歸一組；H 太長拆成 H 和 H2；不刪任何檔。",
    "decide": "要你決定：照這份 plan 進 build，並且交棒、之後全部走 Recommended 嗎？",
    "risk": "還沒驗過或有風險：計畫裡的測試指令都還沒實跑；截圖要先實測 transcript 寫入時間；N 組三條要你在 Desktop 和手機上親手測。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照 16 組 41 個 task 進 build 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "照 index 的順序跑 41 個 task，每站自動選 Recommended；不刪任何檔；N 組三條要你動手時會停下來。" },
        { "label": "Go to Build — 每站照問", "description": "一樣照 index 跑，但 build、verify、land 每一站都停下來問你。" },
        { "label": "Stay in Plan", "description": "沒有還沒決定的事；選這個就是你想先看某一組 plan 再說。" },
        { "label": "暫停 Plan", "description": "先停在 plan，next 設成「從 plan gate 接著問進 build」。" }
      ]
    }
  ],
  "next": "照 index 的 build order 派 implementer，B1、B2、D、E、F、G、J、K 先一起跑。"
}
```
