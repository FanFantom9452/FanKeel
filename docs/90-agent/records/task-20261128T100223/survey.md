# survey — 收集內部系統版型截圖並依頁面骨架分類（design-sources）

> fankeel map — 3873 markdown files, 51 planned, not built, 987 retired, 1335 undeclared（snapshot of HEAD 6fb99c9fa）

> fankeel survey — 4771 files, matching: design-sources, screenshot, layout, skeleton
> source: git
> skipped: 3 over the size cap, 1697 with no pattern for their extension
> files whose name matches: docs/90-agent/reference/design-sources.md、design-sources/{build.js, html.js, index.html, rows.jsonl, dmhq-fill.json, designmotionhq-precise.md}、tests/design-sources.test.js、tests/design-sources-fill.test.js

結論：現有素材全是「規則條文」，沒有任何一張按頁面骨架分類的內部系統截圖，這次要從零收；候選來源除了 Mobbin 都還沒抓過。

- docs/90-agent/judgements/2026-11-28-template-first-design.md:240 — 使用者選了「大量收集真實內部系統截圖，幾十到上百張，分類後再用」，判決改成先收集、收完才改設計流程。
- docs/90-agent/judgements/2026-11-28-template-first-design.md:172 — 每種排法要寫「在多少資料時會壞」；判決自承沒查證常見骨架是不是一小組封閉集合（:227）。
- docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md:116 — 使用者沒有 Mobbin 帳號也不打算付；Mobbin 條款不准另建截圖庫，圖片網址 30 天失效，所以 Mobbin 不能當圖源。
- docs/90-agent/reference/design-sources.md:8 — 現行格式：`build.js` 生成的去向表（來源、本機路徑、條數、讀了沒、寫進哪裡），逐條在 `rows.jsonl`，篩選頁 `index.html` 由 `html.js` 生成，不可手改；1353 列裡沒有骨架分類欄。
- docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:40 — 以前的截圖方法：已登入 TikTok 的 Playwright，在播放器每 4 秒畫到 canvas，共 482 張。
- .fankeel/.gitignore:17 — 圖片都放在 `.fankeel/tmp/`（git 忽略，ux_snacks 298M、designmotionhq 14M）；全 repo 進 git 的圖只有 11 張。
- F:/ymlab/fankeel-dist/skills/fankeel-design/rules/screen-jobs.md:14 — 現有 `kind` 只有 dashboard、pricing、sign-in 等七種，沒有 master-detail、看板、設定頁。
- seen.js find — mobbin 只看過 mobbin/skills repo；refero、saasframe、saaslandingpage、dribbble、pageflows、nicelydone、behance 都 `not seen`；五個 TikTok 帳號已抽完，內容是 UX 規則不是後台版型。

- modules: skills/fankeel-design/scenes/README.md — not touched — 任務明說不改 fankeel-design skill
- modules: skills/fankeel-design/scenes/destructive.md — not touched — 任務只收集與分類，不改 skill
- modules: skills/fankeel-design/scenes/edit-save.md — not touched — 任務只收集與分類，不改 skill
- modules: skills/fankeel-design/scenes/search-filter.md — not touched — 任務只收集與分類，不改 skill
- modules: skills/fankeel-design/scenes/wait-feedback.md — not touched — 任務只收集與分類，不改 skill
- modules: skills/fankeel-init/SKILL.md — not touched — 任務只收集與分類，不改 skill
- modules: skills/fankeel/SKILL.md — not touched — 任務只收集與分類，不改 skill
- modules: agents/fankeel-researcher.md — not touched — design 可能派它查圖源條款，但不改它

planned, not built: none（51 頁 design-intent 都和這次無關）
not found: 依骨架分類的截圖、master-detail、kanban 類別
unknown: 站頁怎麼讓使用者看這份索引（lib/serve.js 沒找到直接開 docs 下 HTML 的路由，design 要定）
skipped: 1697 個沒有樣式的檔與 3 個過大的檔沒開，因為這次讀的是文件與 seen.js，不靠程式宣告
users: docs/02-architecture/users.md（沒對照，這次不改任何畫面）
scale: none — no screen
considerations: stops=none; away=n; neighbours=skills/fankeel-design/scenes/README.md
branch: fk/f04f976c（worktree F:/ymlab/fankeel/.fankeel/worktrees/f04f976c）
class: bounded — 結果本身已是成果句；擴充既有的 design-sources 區，不動介面
route: unchanged

reads:
docs/90-agent/judgements/2026-11-28-template-first-design.md — 使用者的選擇與「會壞的資料量」要求
docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md — Mobbin 為何不能當圖源
docs/90-agent/reference/design-sources.md — 現行去向表格式
docs/90-agent/reference/design-sources/build.js — 表與篩選頁怎麼生成
docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md — 以前的 Playwright 截圖方法
.fankeel/build/task-20261128T100223/context.md — 這站記下的事實

```json gate
{
  "plain": {
    "done": "我讀了三份判決、design-sources 去向表與它的生成程式，也用 seen.js 查了十幾個候選圖源。",
    "result": "現有素材都是規則條文，沒有按骨架分類的後台截圖，所以要從零收；除了 Mobbin，候選圖源都還沒抓過。",
    "decide": "你要決定要不要照 bounded 類進 design，由 design 提收集方法，並問你圖片要不要進 git。",
    "risk": "我沒上網查各圖源的使用條款，所以哪些網站准許存圖還不知道；站頁怎麼開這份索引也還沒查到。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 收集內部系統版型截圖並依頁面骨架分類（design-sources），要照 bounded 類進 design 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Design (Recommended)", "description": "接受 bounded 類、路線不變。design 會提出圖源、截圖方法、骨架分類法，並問你圖片要不要進 git。" },
        { "label": "Stay in Survey", "description": "留在 survey 多查一件事，例如先上網查各圖源准不准存圖。design 會晚一點開始。" },
        { "label": "暫停", "description": "先停在這裡，報告留著；之後回來從 design 接著做。" }
      ]
    }
  ],
  "next": "survey 完成，等你決定進 design；design 會提圖源、截圖方法與圖片進不進 git。"
}
```
