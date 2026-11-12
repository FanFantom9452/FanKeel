docs/90-agent/plans/2026-11-12-station-v2.md — 11 tasks
1. Spike：Vite IIFE 從 file:// 跑得起來 — station-ui/{package.json,vite.config.ts}, station-ui/src/{main.tsx,App.tsx,index.css,test-setup.ts}, assets/station-v2/{index.html,app.js,app.css}
2. /v2 與 /station-v2/* 路由 — scripts/station.js:72-621, lib/remote.js:26-27, docs/90-agent/reference/station.md:1500-1510
3. 資料模型 — station-ui/src/lib/model.js
4. shadcn Radix 底層與 UI 原件 — station-ui/package.json, station-ui/src/index.css, station-ui/{tsconfig.json,components.json,…ui/*.tsx}
5. 外殼與每 3 秒讀取 — station-ui/src/App.tsx, station-ui/src/components/Shell.tsx, station-ui/src/lib/poll.js
6. 首頁三區塊與狀態 — station-ui/src/components/Home.tsx, station-ui/src/components/BlockState.tsx
7. 閘門抽屜、送出與復原 — station-ui/src/components/GateDrawer.tsx, station-ui/src/lib/answer.js
8. ⌘K 指令面板 — station-ui/src/components/Palette.tsx, station-ui/src/lib/palette.js
9. 接起整頁、重建產物、第三方聲明 — station-ui/src/App.tsx, assets/station-v2/{index.html,app.js,app.css}, NOTICE.md
10. 決定記錄與 release clone — docs/03-decisions/2026-11-12-station-react-v2.md, docs/03-decisions/2026-10-24-station-vanilla-modules.md, README.md
11. render.json 的 v2 頁與走查 — .fankeel/render.json
constraints: 15 lines, from map.md
lint: fankeel ledger — lint: clean
reviewer: 4 gaps, fixed

計畫分成 11 個任務，第一個先實跑 file:// 的 spike，因為後面每個任務都靠它。規則審查的每一項都寫明修在哪個任務。審查找到 4 個缺口，我都修了。第一，shadcn 會把套件寫進 dependencies，所以 UI 原件那個任務加了一步，把它們移進 devDependencies。第二，spec 要 /v2 的手機規則與 / 相同，所以路由任務在 `lib/remote.js` 的開放清單加上 /v2。第三，語言控制目前只顯示「繁中」，不能切換。第四，spike 任務補上它交給後面的 `domFromFile`。`task.js intends` 發出警告：「TODO 大批次」也宣告了 `.fankeel/render.json`。

reads:
docs/90-agent/plans/2026-11-12-station-v2-design.md — 每條承諾要對到任務
.fankeel/build/task-20261112T034555/design.md — 規則模組審查的六組發現
scripts/station.js — 路由插入點、tailnet policy 與 /answer 欄位
lib/remote.js — OPEN_GET 與 policy 預設
assets/station/live-page.js — 舊首頁的等你規則
tests/station-serve-docs-settings.test.js — serve 測試的 fixture
.fankeel/render.json — 現有頁與 guest 角色
README.md — release clone 的 sparse-checkout 行

```json gate
{
  "plain": {
    "done": "我把核准的 spec 拆成 11 個任務寫成計畫，lint 是乾淨的，並派一個審查從頭對過一次。",
    "result": "審查找到 4 個缺口，我都修了；第一個任務先實跑 file://，因為後面每個任務都靠這個結論。",
    "decide": "要你決定：照這份計畫進 build，之後各站是走 Recommended，還是每站照問。",
    "risk": "shadcn CLI 的旗標與 Vite 8 的 vitest 版本還沒實跑過；「TODO 大批次」也在改 scripts/station.js 與 render.json，合併時要對齊。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : Station v2 第一段，照這 11 個任務進 build 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准計畫 2026-11-12-station-v2.md：先跑 file:// spike，再做路由、模型、元件、產物、文件與 render 頁；之後每個 gate 都選 Recommended。" },
        { "label": "Go to Build — 每站照問", "description": "核准同一份計畫，但 build、verify、land 的每個 gate 仍停下來問你。" },
        { "label": "Stay in Plan", "description": "還開著的決定：語言目前只顯示「繁中」、不能切換；要在第一段做英文切換就留在 plan 改任務。" },
        { "label": "暫停 Plan", "description": "先不進 build；next 設為「Station v2：plan 待核准，11 個任務」。" }
      ]
    }
  ],
  "next": "Station v2：build 第一段，先實跑 file:// 的 IIFE spike，再依序做路由、模型、元件、產物、文件與 render 頁。"
}
```
