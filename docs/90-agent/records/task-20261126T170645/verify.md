# Verify — design-31 scenes 欄

結論：這次改動沒有過 verify，要退回 build。fast suite 紅了 14 條，其中 3 條是這次改動直接弄壞的，另外 adversary 找到一個行為問題：舊設計檔現在會被 lint 擋下。

```
$ npm run test:fast   （在 worktree F:/ymlab/fankeel/.fankeel/worktrees/49e73102，HEAD 7ece3a32d）
ℹ tests 8004 / ℹ pass 7981 / ℹ fail 14
```

```
$ node --test tests/design-scenes.test.js tests/plan-flows.test.js tests/plantasks-flow-budget.test.js tests/render-walk.test.js tests/skill-size.test.js
ℹ pass 41 / ℹ fail 0
```

```
$ node scripts/design-traits.js --scene bogus,auth      → 印出 bogus，exit 1
$ node scripts/design-traits.js --scene auth,none       → exit 0
$ wc -c skills/fankeel-design/SKILL.md                  → 22193（上限 22200）
$ node scripts/docs-check.js                            → 只有舊文件的提示，沒有新壞的參照
```

`suite.js --fast --session` 在這個 worktree 找不到登錄，印出的是別的紀錄（只有 sources-doc 一條紅），所以我改直接跑 `npm run test:fast`，輸出存在 .fankeel/build/task-20261126T170645/scratch/fast.txt。

## 這次改動弄壞的（3 條，已在 worktree 重現，主樹同一條通過）

- tests/design-guide.test.js:61 — 測試要求旗標列含 `[--nature <list>] [--phone]` 後緊接反引號；SKILL.md 加了 `[--scene <list>]` 後不再相符。→ build
- tests/tmp.test.js:54 — 規定只有 tests/tmp.js 可用 mkdtemp；tests/design-scenes.test.js:39、:65 直接用了 mkdtemp，也會漏掉暫存資料夾。→ build
- docs/90-agent/reference/documents.md:226 — 寫 `lib/plantasks.js:410` 是 `trackedFiles(root)` 呼叫；新增一行 import 後它移到 411，tests/docs.test.js 因此紅。只是 docs 頁，但行號會隨 build 的修正再動，所以我沒在這裡修，交給 build 一起改。

## adversary 擋下的（我已打開 scripts/ledger.js:1049-1067 確認）

- `ledger lint` 把 sceneFindings 的每一行都算成 finding，連「提醒：」也算，有任何一行就 exit 1。設計說這幾條只是提醒，實際卻會擋。沒有 `scenes` 欄的舊設計檔因此從乾淨變成 `lint: 1 findings`。→ build
- tests/design-scenes.test.js:82-99（第 5 條）：`scenes/` 底下沒有卡片，迴圈跑零次，名字、行數、來源標籤三個斷言刪掉也不會紅；只有詞表一致那條有牙。設計已說明延到 design-24，所以列為已知缺口，不是這次的錯。
- 正向路徑（卡片存在時印 `scenes/<詞>.md`）沒有測試。

## 其餘紅（與這次改動無關或未能確認）

- tests/sources-doc.test.js：另一個任務的 card.md 沒列入 CACHE-REWRITES-261126，build 報告已說過。
- tests/seen.test.js：主樹上也紅，既有問題。
- tests/judge-page-images.test.js、tests/skill-altitude-text.test.js：主樹通過、worktree 紅；worktree 基底 bf7ab47fc 比主樹舊，看起來是 ask skill 文字落後，不是這次 diff（本次沒碰 ask skill）。我沒在舊基底上單獨重跑，未確認。
- port 與 `git add` 掃描的 5 條（EADDRINUSE、port 0、add -f、neighbour-notify 兩條）：沒在主樹逐條對照，看起來是環境或時間造成；neighbour-notify 在主樹通過。未確認。

## 清單

- scenes 欄、詞表、--scene、5 條 lint 都存在，各有會失敗的測試（第 1–4 條）— held
- SKILL.md 沒超過 22200 — held（22193）
- 相關 5 組測試 — held（41 全過）
- fast suite 全綠 — did not hold（14 紅，其中 3 條是這次造成）
- 舊設計檔不被新 lint 擋下 — did not hold
- docs: docs/90-agent/reference/documents.md:226 現在是錯的（410→411）
- fixed here: none（行號會隨 build 修正再動，交 build）
- adversary: 提醒行會讓 ledger lint exit 1 → build；一次 adversary（fankeel-reviewer，agent 檔指定的模型），因 adversary 只回一點，沒再派確認者，但我自己打開 ledger.js 驗證過。
- 沒做：沒派 mutator，所以「測試能否失敗」只靠 adversary 讀測試推論，沒實際改程式驗證。

reads:
scripts/ledger.js — 1049-1067，lint 把提醒也算成 finding
lib/plantasks.js — sceneFindings（約 741）；新 import 在第 20 行
tests/design-guide.test.js — 61 行的旗標列正規式
tests/design-scenes.test.js — 改掉 mkdtemp，補正向路徑與卡片迴圈
docs/90-agent/reference/documents.md — 226 行的行號
.fankeel/build/task-20261126T170645/scratch/fast.txt — fast suite 完整輸出

```json gate
{
  "plain": {
    "done": "做了什麼：我在 worktree 跑完整 fast suite、5 組相關測試、--scene 與 docs-check，並派一位 adversary 讀證據。",
    "result": "結果：沒過。fast suite 14 紅，其中 3 條是這次改動造成；adversary 另找到提醒行讓 ledger lint 失敗的問題。",
    "decide": "要你決定：退回 build 修這幾處，還是先停下。",
    "risk": "還沒驗過或有風險：沒做 mutation；ask 兩條與 port、git add 五條紅沒在舊基底逐條對照，未確認是否與本次無關。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : 驗證沒過，退回 build 修 3 個壞掉的測試與 lint 行為嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Back to Build (Recommended)", "description": "退回 build 修 3 個壞掉的測試與提醒行；修完再回 verify，細項見報告。"},
        {"label": "Stay in Verify", "description": "留在 verify，先對照舊基底確認其餘 11 條紅是否與本次無關；不改任何檔。"},
        {"label": "暫停 Verify", "description": "先停在這裡；程式已提交，不再改動。"}
      ]
    }
  ],
  "next": "流程表 scenes 欄的 verify 沒過：3 條測試被弄壞、提醒行會擋 lint，等你決定退回 build。"
}
```
