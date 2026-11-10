# Plan — agent 殘留程序

docs/90-agent/plans/2026-11-10-agent-shell-residue.md — 4 tasks

1. lib/reap.js 與 scripts/reap.js，tmp-clean 不刪仍在用的目錄 — lib/reap.js, scripts/reap.js, scripts/tmp-clean.js, tests/reap.test.js, tests/tmp-clean.test.js（sonnet）
2. render.js 依 profile 收尾、Edge 不重開、`--max` 整體時限 — scripts/render.js, agents/fankeel-render-reviewer.md, tests/render-reap.test.js（opus：要對真 Edge 推理）
3. SessionEnd 收超過 15 分鐘的 render 瀏覽器 — hooks/leave.js, tests/leave-reap.test.js（sonnet）
4. tune serve 同目錄沿用、閒置自結束 — scripts/tune.js, tests/tune-idle.test.js（sonnet）

constraints: 6 lines, from map.md / package.json / 既有測試
lint: fankeel ledger — lint: clean
groups: 1、4 一組先做；2、3 等 Task 1 的 `lib/reap.js`
reviewer: 6 gaps, fixed（tmp-clean 測試補進 Files、拿掉沒人 import 的 export、補「未滿 15 分鐘不殺」測試；render 開頭掃描、map 一列、升版三項 struck 並寫明理由）
neighbours: none

```json gate
{"plain":{"done":"把核准的做法拆成 4 個任務寫進計畫，lint 乾淨，審查員找到 6 個缺口已修","result":"先做清理函式庫與 tune serve，再做 render.js 收尾與 SessionEnd 清理；render 那個任務用 opus，其他用 sonnet","decide":"要不要照這份計畫開始 build","risk":"拿掉 __COMPAT_LAYER 能否擋住 Edge 重開要到 build 才實測；render 開頭不掃描殘留，是為了不讓每次截圖多 1–3 秒"},"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : agent 殘留程序 4 個任務，核准計畫開始 build？","multiSelect":false,"options":[{"label":"Go to Build (Recommended)","description":"開始 build：Task 1、4 先派 sonnet，Task 2（opus）、3 等 lib/reap.js 落地（計畫 2026-11-10-agent-shell-residue.md）"},{"label":"Stay in Plan","description":"想把「render 開頭也掃一次殘留」加回來（每次截圖多 1–3 秒）時選這個"},{"label":"暫停","description":"停在 plan，next 設為「核准 4 任務計畫後進 build」"}]}],"next":"核准 4 任務計畫後進 build"}
```
