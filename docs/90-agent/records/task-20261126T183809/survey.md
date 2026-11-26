> fankeel map — 3699 markdown files, 65 planned, not built, 907 retired, 1259 undeclared（HEAD a5c08f851）

> fankeel survey — 4852 files, matching: station-ui, situation, mockup, users
> source: git
> skipped: 3 over the size cap, 1690 with no pattern for their extension

- docs/02-architecture/users.md:46 — Station 只有一個角色 guest，要解決「哪個 session 在等我、它問什麼」；三件工作依序是找、讀、答。
- docs/02-architecture/users.md:90 — 畫面共 12 個：桌面 現在、工作、檔案、回顧、偏好，手機 /m 六個，加上 Pane overview。
- docs/02-architecture/users.md:101 — 現在 有 950 個 session、32 個專案，一年約 4,700；首屏每 3 秒重抓 11,503,049 B。
- station-ui/package.json:1 — 現有前端是 React 19 + Vite + Tailwind 4 + Radix；「全新」版不必沿用它的 DOM。
- lib/profile.js:48 — `design.mockup`（畫頁面用哪個模型的設定）只收 false/auto/sonnet/opus/fable，沒有 haiku；現值 opus。
- hooks/guard.js:384 — guard 擋 `fankeel-mockup` 時只查 design.md，不查 `model`，所以四次派遣可以各帶 fable/opus/sonnet/haiku。
- lib/situation.js:99 — 派 mockup 前，design.md 最後一個 `## Situation` 要有 Q 行、`volume:`、`confirmed:` 與 `mockup:` 行；950 列加 11 MB 超過門檻，所以還要 `## Loading`。
- lib/situation.js:122 — 選 `sketches 4` 時，每張草圖的 prompt 第一行要是 `direction sketch: <字母> <名稱> — …`；草圖是靜態的，不跑審查，最快。

- modules: hooks/guard.js — not touched — 只讀它的擋法
- modules: skills/fankeel-design/direction.md — not touched — 只照它的草圖格式
- modules: agents/fankeel-render-reviewer.md — not touched — 這次只畫草圖，不改程式
- modules: skills/fankeel-build/SKILL.md — not touched — 這次只畫草圖，不改程式
- modules: skills/fankeel-design/SKILL.md — not touched — 這次只畫草圖，不改程式
- modules: skills/fankeel-design/design-guide.md — not touched — 這次只畫草圖，不改程式
- modules: skills/fankeel-survey/SKILL.md — not touched — 這次只畫草圖，不改程式
- modules: skills/fankeel-verify/SKILL.md — not touched — 這次只畫草圖，不改程式
- modules: hooks/brief.js — not touched — 這次只畫草圖，不改程式
- modules: hooks/dispatch-gate.js — not touched — 這次只畫草圖，不改程式
- modules: hooks/gate.js — not touched — 這次只畫草圖，不改程式
- modules: hooks/inject.js — not touched — 這次只畫草圖，不改程式
- modules: hooks/resume.js — not touched — 這次只畫草圖，不改程式
- modules: hooks/stop.js — not touched — 這次只畫草圖，不改程式
- modules: lib/detail.js — not touched — 這次只畫草圖，不改程式
- modules: lib/gatereport.js — not touched — 這次只畫草圖，不改程式
- modules: lib/localdir.js — not touched — 這次只畫草圖，不改程式
- modules: lib/mobile.js — not touched — 這次只畫草圖，不改程式
- modules: lib/onboard.js — not touched — 這次只畫草圖，不改程式
- modules: lib/render.js — not touched — 這次只畫草圖，不改程式
- modules: lib/settingsuggest.js — not touched — 這次只畫草圖，不改程式
- modules: lib/stages.js — not touched — 這次只畫草圖，不改程式
- modules: lib/station.js — not touched — 這次只畫草圖，不改程式
- modules: lib/webpush.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/await.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/bench.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/commit.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/compact-window.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/drive.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/input-check.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/judge.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/land.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/ledger.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/lenses.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/onboard.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/orient.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/phone.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/profile-table.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/station.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/task.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/uninstall.js — not touched — 這次只畫草圖，不改程式
- modules: scripts/weekly.js — not touched — 這次只畫草圖，不改程式
- modules: agents/fankeel-slimmer.md — not touched — 這次只畫草圖，不改程式
- modules: docs/01-guide/design.md — not touched — 這次只畫草圖，不改程式
- modules: docs/01-guide/profile.md — not touched — 這次只畫草圖，不改程式
- modules: skills/fankeel-audit/SKILL.md — not touched — 這次只畫草圖，不改程式
- modules: skills/fankeel-init/SKILL.md — not touched — 這次只畫草圖，不改程式
- modules: skills/fankeel-plan/SKILL.md — not touched — 這次只畫草圖，不改程式
- modules: agents/fankeel-implementer.md — not touched — 這次只畫草圖，不改程式
- modules: agents/fankeel-reader.md — not touched — 這次只畫草圖，不改程式
- modules: agents/fankeel-verifier.md — not touched — 這次只畫草圖，不改程式
- modules: docs/01-guide/troubleshooting.md — not touched — 這次只畫草圖，不改程式
- modules: skills/fankeel-ask/SKILL.md — not touched — 這次只畫草圖，不改程式

planned, not built: none（跟這次有關的）
not found: none
unknown: 草圖規則要求連結專案既有的 stylesheet，這跟「全新」衝突；design 要在 prompt 裡寫明「不沿用 station-ui 的樣式」。另外 haiku 畫完整 mockup（還要自己派審查）能不能跑完，沒有驗過。
skipped: 1690 個無宣告模式的檔案，大多是 md、json 與圖檔，這次不需要讀
users: docs/02-architecture/users.md
scale: | 現在 | 950 sessions across 32 projects | about 4,700 | 11,503,049 B |
considerations: stops=none; away=n; neighbours=49e73102（已在 land，claim 的是 lib/plantasks.js、lib/designtraits.js、scripts/design-traits.js、skills/fankeel-design/scenes/README.md，這次都不改）
branch: main
class: spike — 這次要產出的是一份比較：四個模型對同一份情境各畫一版，看它們差在哪；不 build。
route: unchanged（survey,design）

reads:
docs/02-architecture/users.md — 角色、畫面、Scale 表，Situation 的 volume 數字從這裡抄
lib/situation.js — mockup 派遣前 design.md 必須有的行
skills/fankeel-design/direction.md — 四張草圖的格式與關卡 B
agents/fankeel-mockup.md — 草圖模式的規則（靜態、單一桌面寬度）

```json gate
{
  "plain": {
    "done": "我盤點了 Station 的使用者、畫面、資料量，也查了 design 站怎麼派四個模型畫圖。",
    "result": "四個模型可以各派一張草圖，因為 guard 不查 model；所以 haiku 也能派，只是 design.mockup 這個設定不收它。",
    "decide": "你要決定進 design，並選四張是靜態草圖（快）還是完整 mockup（慢、會審查）。",
    "risk": "草圖規則預設連結既有樣式，所以 prompt 要寫明全新；haiku 畫完整 mockup 能不能跑完還沒驗過。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 四模型各畫一版全新 Station，要進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 spike 分類：design 先寫 Situation，再一次派 Fable、Opus、Sonnet、Haiku 各畫一張。角色 guest 的對照見報告。"
        },
        {
          "label": "Stay in Survey",
          "description": "如果使用者對照有錯，或要補畫面，就留在 survey 改 users.md 的判讀，再問一次。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告留著，下次從 design 接著做。"
        }
      ]
    },
    {
      "header": "畫多細",
      "question": "四個模型各畫的版本要多完整？",
      "multiSelect": false,
      "options": [
        {
          "label": "靜態草圖 (Recommended)",
          "description": "最快：每張只畫桌面首屏，加一個主要操作畫面，不跑審查，四張同時派。"
        },
        {
          "label": "完整 mockup",
          "description": "比較慢：每張會自己派 render 審查和規則審查；haiku 能不能撐完，還沒驗過。"
        }
      ]
    }
  ],
  "next": "回來時進 design：寫 Situation，再派四模型草圖。"
}
```
