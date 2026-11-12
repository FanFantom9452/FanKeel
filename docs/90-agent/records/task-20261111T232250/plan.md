docs/90-agent/plans/2026-11-12-todo-batch-index.md — 31 tasks in 13 groups

A 交棒與排隊：1. later 專屬欄與不截斷的排隊清單 — lib/registry.js, lib/queued.js；2. drive 答交棒就交棒 — scripts/drive.js
B 守門：1. 暫存與 scratch 的 Windows 寫法放行 — lib/guard.js
C plan 規則：1. Interfaces 不比對字面值 — lib/plantasks.js；2. planindex 與 index lint — lib/planindex.js, scripts/ledger.js；3. 兩份 skill 與 planner — skills/fankeel-plan, skills/fankeel-build, agents/fankeel-planner.md
D 任務卡：1. 換站提交回答檔 — scripts/record.js, scripts/task.js；2. 合成 card.md — lib/taskcard.js, scripts/task.js；3. land 補交與端到端測試 — scripts/land.js
E 任務卡分頁：1. records 讀取與放行 — lib/gatepage.js, lib/station.js；2. 任務卡分頁 — assets/station/session-page.js, station.js；3. 送出 flows.json — scripts/station.js
F 紅線核心：1. 快照解析與比對 — lib/schema-redline.js；2. profile 兩鍵與落後判定 — lib/profile.js, docs/01-guide/profile.md
G ERD：1. table 形狀；2. 接到欄位的邊 — lib/chartroom/；3. lib/erd.js
H gate 紅線：1. gatereport — lib/gatereport.js；2. 紅線表與 ERD 切換器 — assets/station/gate-tab.js, gate-frame.css, i18n.js
I 流程圖：1. 四張圖與鑽入子圖 — lib/flows.js；2. gen 與 check — scripts/flows.js
J 文件：1. docs-audit 比對 — scripts/docs-audit.js；2. 三頁標記 — docs/02-architecture/pipeline.md 等
K 鑽入：1. 鑽入與麵包屑 — assets/station/diagram.js；2. 樣式 — diagram.css
M 實驗：1. 四個 arm 與整批上限 — scripts/bench.js, lib/bench.js；2. 有／無規則實驗（user）；3. brain 模型實驗（user）
N 收尾：1. Watch 續期 — docs/90-agent/todo/；2. land 前清單（in-session）；3. no verdict 再現（user）

constraints: 12 lines, from map.md, CONTRIBUTING.md, package.json and tests
lint: 13 份組 plan 各自只剩別組的 promise；13 份合起來，spec 每一條 promise 都有任務（交集為 0）
reviewer: 13 位，37 處缺口，已修

我把分組照 spec 第 3 節的新規則拆：索引先寫「共用介面」表，每組宣告擁有的檔案且不重疊，每組最多 3 個任務、code fence 最多 800 行（實測最大是 E 組 763 行）。拆組時 planner 回報了三處缺口：真 station 送不出 flows.json、card 分頁進不了 hash 路由、`det.*` 英文字串與 profile 頁沒有組擁有。我把這三處都改成由單一組擁有，所以沒有任何檔跨組。依賴：D 等 A，H 等 F、G、E，J、K 等 I，N 最後，其餘同時開工。三個 user 任務各放在所屬組的最後。`task.js intends` 對 13 份 plan 回 none，沒有鄰居衝突。

沒驗的部分：plan 裡的 code 大多沒有跑過（B、C、I 三組在 scratch 跑過原型，其餘只過 lint）。80 表 ERD 能否在 4000 ms 與 `maxExpand` 內排出，沒有實測。C 組的 index lint 會把「共用介面」格子裡順帶提到的路徑都算成已列，所以只會少報、不會多報。

reads:
docs/90-agent/plans/2026-11-12-todo-batch-index.md — 共用介面、擁有檔、build order
docs/90-agent/plans/2026-11-12-todo-batch-design.md — spec 九節
F:/ymlab/fankeel/.fankeel/build/task-20261111T232250/context.md — 本任務已讀的事實
docs/90-agent/plans/2026-11-12-todo-batch-e-card-tab.md — 最大的一組，三個缺口的落點

```json gate
{
  "plain": {
    "done": "我把 spec 拆成 13 組共 31 個任務；13 位 reviewer 找出 37 處缺口，planner 都已改好。",
    "result": "每組最多 3 個任務、800 行以內，組間不共用任何檔；依賴是 D 等 A，H 等 F、G、E，J 與 K 等 I，收尾最後。",
    "decide": "要不要照這份 plan 進 build，以及交棒後是全走 Recommended 還是每站照問。",
    "risk": "plan 裡多數程式碼還沒實際跑過；80 表 ERD 的時限沒有實測；兩項付費實驗和再現要你陪同跑，共 $30 上限。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 大批次：設計類、小決定、修正與 Watch 共 35 條，照這份 13 組 plan 開始 build 嗎？",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准 plan 並開始 build；之後每站關卡由 hook 代答 Recommended，硬停排進收工清單。兩項各 $15 的實驗與再現仍會停下等你陪同。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准 plan 並開始 build，之後 verify、audit、land 的關卡照常問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "沒有懸而未決的決定。選這個代表你想改某組的切法或某個任務，說哪一組就好。"
        },
        {
          "label": "暫停 Plan",
          "description": "停在 plan；next 設為「plan 待核准，13 組 31 任務，核准後進 build」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "plan 待核准：13 組 31 任務，核准後進 build"
}
```
