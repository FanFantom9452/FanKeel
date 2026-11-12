# design — Station v2 第一段

在 `station-ui/` 用 React 19 + Vite + Tailwind v4 + shadcn/ui（Radix）+ Sonner + Vaul + cmdk + NumberFlow 重寫外殼、⌘K、首頁與閘門抽屜，打成單一 IIFE 檔 commit 進 `assets/station-v2/`，由 `scripts/station.js` 在 `/v2` 服務，舊頁不動。

| file | change | dispatch |
|---|---|---|
| station-ui/（新） | Vite + React 子專案，只有 devDependencies；shadcn `-b radix`；外殼、⌘K、首頁、閘門抽屜、toast | implementer, sonnet |
| assets/station-v2/{index.html,app.js,app.css}（新） | `build.lib.formats:['iife']` 的產物，classic script，commit 進 repo | implementer, sonnet |
| scripts/station.js | 加 `GET /v2` 與 `/station-v2/*` 靜態檔，其他路由不動 | implementer, sonnet |
| tests/station-v2-serve.test.js、tests/station-v2-bundle.test.js（新） | 路由 200、產物只有三個檔且無頂層 import/export | implementer, sonnet |
| .fankeel/render.json | 加 v2-home、v2-gate、v2-m-home（412） | implementer, sonnet |
| docs/03-decisions/2026-11-12-station-react-v2.md（新） | 取代 2026-10-24 的 vanilla 決定 | implementer, sonnet |

proves it done: `tests/station-v2-serve.test.js` 的 `GET /v2` 與 `GET /station-v2/app.js` 現在 404、做完 200；`tests/station-v2-bundle.test.js` 現在目錄不存在而失敗；同一份 `station-data.js` 下 v2 首頁「等你」張數等於舊首頁；render reviewer 的 `--act` 走完「首頁 → 開閘門 → 選 → 送出 → toast」。
against the map: `.fankeel/map.md` 把 `assets/station/` 記為 station 頁，v2 放在旁邊不衝突；`docs/03-decisions/2026-10-24-station-vanilla-modules.md`（current）被新決定取代；`docs/02-architecture/users.md` 的 Frame「Framework: none」在 v2 上線後變假，audit 改寫。
unverified: IIFE 產物實際從 `file://` 打開能跑——researcher 沒有實跑，build 的第一個任務先做這個 spike。
spec: docs/90-agent/plans/2026-11-12-station-v2-design.md（commit 7732a0e2e，worktree fk/48f63efa）；mockup .fankeel/build/2026-11-12-station-v2/mockup.html
quality: polish — .fankeel/build/task-20261112T034555/mockup-review.md（polish 已套用一次，lint clean，未重新截圖）

frontend work: 是——整段都是畫面。scale: replace the shell。phone frame: 有（render.json 宣告 412）。

## 規則模組審查（未送進 tune，等使用者決定）

- motion：花費數字滾動 640ms 超出 150–250ms；按壓回應 120ms 太短（tab、ibtn、btn、gate）。
- mobile-web：side-nav、home-running、gate-drawer 選項、⌘K 項目、搜尋沒有 `:active`；`.btn.primary`／`.btn.sm`／`.ibtn.sm` 的特異度蓋掉 coarse pointer 放大；toast 沒有 safe-area；手機頂列 inset 吃掉列高。
- universal：2px 間距與 -8px 負邊距；巢狀圓角不對；首頁沒有實心主按鈕；載入／錯誤狀態的「送出」沒寫受詞、停用沒說原因；錯誤訊息缺原因與下一步；主題與鈴鐺只有圖示。
- operate：12px 不在 4/8/16 級距；群組間距不到組內的兩倍；按鈕與輸入缺錯誤、載入、停用樣式；手機頂列按鈕 44px 超過 28–40px（與 mobile-web 衝突：取點擊區 44、列高 40）；錯誤缺最後讀到的時間；沒有「缺值」灰色短線。
- a11y：抽屜與 ⌘K 是 `<dialog open>`，沒有焦點鎖、Esc、焦點歸還（React 版由 Radix Dialog／Vaul 提供）；關著的抽屜仍在 Tab 順序；呼吸燈無限動畫無暫停；stale 卡片對比約 3:1；兩個連結不到 24px；320px 時鈴鐺與主題被切掉。
- data-extremes：320px 頂列溢出（同 a11y）；沒有 RTL 規則；「等了 剛剛」（已修）。

```json gate
{
  "plain": {
    "done": "我定了 v2 的技術棧與第一段範圍，寫了 spec 並 commit，請 opus 畫了 mockup，派 7 個審查看過，並把 render 審查的 polish 修正套用一次。",
    "result": "mockup 的 lint 是乾淨的，render 審查判定 polish；6 份規則審查另外列出間距、按壓狀態、焦點與小螢幕溢出等修正，還沒套用。",
    "decide": "要你決定：照這份 mockup 與 spec 進 plan，或先把 6 份規則審查的修正當一個請求送回 mockup 再看一次。",
    "risk": "IIFE 產物從 file:// 打開能不能跑還沒實跑；polish 後沒有重新截圖；另一個 session 也在改 scripts/station.js，合併時要對齊。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : Station v2 第一段，照這份 mockup 與 spec 進 plan 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "核准 mockup 與 spec station-v2-design.md：React+Vite 單檔在 /v2、舊頁不動；規則審查的修正在 build 做，先實跑 file://。" },
        { "label": "Stay in Design", "description": "還開著的決定：先把 6 份規則審查（間距、:active、焦點、320px 溢出等）當一個請求送回 mockup 修完、重新截圖，再回來問。" },
        { "label": "暫停", "description": "先不進 plan；next 設為「Station v2：design 待核准 mockup，6 份規則審查未套用」。" }
      ]
    }
  ],
  "next": "Station v2：plan 第一段（spike file://、station-ui、/v2 路由、測試、決定記錄）。"
}
```
