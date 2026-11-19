# survey — design 畫面入口關卡

> fankeel map — .fankeel/worktrees/69d3790a/.fankeel/map.md
> 3061 markdown files, 17 planned, not built, 771 retired, 973 undeclared

> fankeel survey — 4216 files, matching: mobiledeclared, direction.md, direction sketch, mockup:, designtraits, situation
> source: git
> skipped: 2 over the size cap, 1576 with no pattern for their extension
> declarations: hooks/guard.js:444 mockupSituationReason；lib/shots.js:160 mobileDeclared；lib/situation.js:15/24/31；lib/designtraits.js:11/40
> 「direction sketch」與「mockup:」沒有任何程式命中。

結論：改動的檔都在，但三份判決要的新行為一件都還沒有；另有六支測試和兩頁說明綁著舊的手機規則，改了會壞。

- skills/fankeel-design/direction.md — 不存在。第三份判決 :191-388 有草稿，但草稿是「關卡 A 兩題、關卡 B 兩題」的版本，使用者最後選了「畫之前另開一題問粗細」（:395），草稿要改寫。
- docs/90-agent/judgements/2026-11-19-design-*.md — 三份都只在主目錄、沒有 commit，worktree 裡讀不到。
- hooks/guard.js:444 — `mockupSituationReason` 只查 `## Situation` 和 `confirmed:`；沒有程式讀 `mockup:` 或 `direction:`。
- lib/situation.js:15 — `situationLines` 取第一個 `## Situation`；第一份判決要的是最後一個。
- lib/designtraits.js:62-67 — render.json 有 480 寬以下的頁就載入 mobile-web，否則看 `design.phone`。這就是 Trovara 被誤判的地方。scripts/design-traits.js:20 只有 `--surface`、`--nature`、`--motion`、`--saas`，沒有手機旗標，也沒有「只列版面層」的選項。
- lib/shots.js:156-172 — `mobileDeclared`，唯一的程式使用處是 designtraits.js:63。
- lib/profile.js:44、:46、:851-858 — `design.mockup` 說明寫「auto 前端工作不問就畫」；`design.phone` 說明寫「未設時問一次、寫回」；`mockupClause` 的 auto 開頭帶 `unasked`。
- skills/fankeel-design/SKILL.md:170-190 — auto 不問就畫一段，加上手機三步（render.json 優先）。檔案 21003 bytes，上限 21100（tests/skill-size.test.js:25）。
- agents/fankeel-mockup.md:16-42、:168-201 — 沒有草圖分支：每次讀整份 guide 和所有模組、沒有 `## Use` 就拒畫、每次都派 review。
- lib/stages.js:274 — design 規則區塊的 mockup 那一列填 `mockupClause`；區塊上限 2640，量過 2601。
- 綁舊規則的測試：tests/design-traits-phone.test.js:40-55（要求 SKILL 第 180 行、designtraits 第 65 行）、design-widths.test.js:16、design-traits.test.js:22、design-traits-nature.test.js:34、shots-mobile.test.js、design-guide.test.js:29（要 skill 寫著 `design.mockup: auto`）、profile.test.js:614-619。
- 行號被別處引用：tests/design-skill-inject.test.js:22-25 要 SKILL 第 158 行有 `design.skill`；tests/hook-reads-profile.test.js:43-62 要 docs/90-agent/reference/profile-keys.md:30 引用的行仍寫著 `design.phone`。
- 會變成錯的說明：docs/01-guide/design.md:85、:101（只畫一張）；docs/01-guide/profile.md:45、:47；docs/02-architecture/pipeline.md:726-760；skills/fankeel-design/rules/screen-jobs.md:22（說 render.json 宣告手機就載入 mobile-web）。
- docs/90-agent/todo/station-ui-13.md — 設定頁沒有 `design.phone` 開關；鍵還在，這筆仍成立。

- modules: agents/fankeel-mockup.md — touched
- modules: agents/fankeel-reader.md — not checked
- modules: agents/fankeel-render-reviewer.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: docs/01-guide/design.md — touched
- modules: docs/01-guide/profile.md — touched
- modules: hooks/guard.js — touched
- modules: lib/designtraits.js — touched
- modules: scripts/design-traits.js — touched
- modules: scripts/ledger.js — not touched — 只用 shots.js 的 nearestTargets 等其他函式
- modules: scripts/render.js — not checked
- modules: scripts/suite.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/verify-map.js — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — touched
- modules: skills/fankeel-survey/SKILL.md — not touched — 只在使用者地圖一節引用 screen-jobs.md
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not touched — 判決定 :401-406 的 412 檢查不動
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-retro-all/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: hooks/stop.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/localdir.js — not checked
- modules: lib/mobile.js — not touched — 是手機監控頁的資料，不是手機版面
- modules: lib/onboard.js — not checked
- modules: lib/render.js — not touched — 呼叫 mockupClause，介面不變
- modules: lib/settingsuggest.js — not checked
- modules: lib/stages.js — not touched — 規則列文字不動，只吃 mockupClause 的新內容
- modules: lib/station.js — not checked
- modules: lib/flows.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: lib/stagegate.js — not checked
- modules: scripts/await.js — not checked
- modules: scripts/commit.js — not checked
- modules: scripts/compact-window.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/input-check.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/lenses.js — not checked
- modules: scripts/onboard.js — not checked
- modules: scripts/phone.js — not checked
- modules: scripts/profile-table.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/uninstall.js — not checked
- modules: scripts/weekly.js — not checked
- modules: scripts/flows.js — not checked
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-mover.md — not checked
- modules: agents/fankeel-mutator.md — not checked
- modules: agents/fankeel-researcher.md — not checked
- modules: agents/fankeel-writer.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/development.md — not checked

（lib/profile.js 的鄰居多半只讀別的 profile 鍵；這次 profile.js 只改兩個鍵的說明和 `mockupClause`，所以標 not checked 的那些大概不受影響，但我沒有逐一打開。）

planned, not built: docs/90-agent/plans/2026-11-19-station-redesign-design.md（另一個 session 的桌面 station 重設計，和這次無關，不改）
not found: `direction sketch`、`mockup:`、`direction:`、`版面層`（程式與 skill 都沒有）
unknown: 關卡 B 只剩「挑方向」一題，四張草圖就佔滿四個選項，「都不對，重談」和「看完想加畫」沒有位置，要在 design 決定走自由答案還是別的出口。哪些規則模組算「版面層」，判決自己說是推論（entry-gate :278），要讀過每個模組的 `## Draw` 才定。
skipped: 1576 個沒有宣告樣式的檔（JSON、HTML、圖片、vendor）沒開，這次要找的是 js 與 md，影響小；2 個超過大小上限的檔沒開。
users: docs/02-architecture/users.md — 沒有重新核對，因為這次改的是 design 流程，不改 fankeel 自己的任何畫面。
considerations: stops=architectural; away=n; neighbours=none
branch: fk/69d3790a，worktree 從 main 848cecd96 開出
class: architectural — 「動到畫面的工作，畫圖前一律先問使用者三題，草圖挑定方向才畫完整圖」。guard 的拒絕規則是每個專案派 mockup 都會經過的介面，改動跨 skill、agent、hook、三個 lib、測試和說明。歷史這一面我自己跑了 why.js 和 git log，沒有另派 reader。
route: unchanged — 已經是七站

reads:
F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-19-design-gate-wording.md — :191-388 是 direction.md 草稿，:389 起是使用者最後的選擇
F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-19-design-entry-gate.md — :262-335 是版面層表格、guard 五條、要改的檔、成功判準
skills/fankeel-design/SKILL.md — :41-56 情境、:170-190 auto 與手機三步
agents/fankeel-mockup.md — :16-42 畫之前讀什麼、:168-201 自己派 review
hooks/guard.js — :444-458 mockupSituationReason
lib/designtraits.js — :40-74 traits
tests/design-traits-phone.test.js — :40-55 綁住舊順序與行號

```json gate
{
  "plain": {
    "done": "我讀了三份判決，也對過 design 流程的每個檔，因為要知道哪些已經有、哪些會被改壞。",
    "result": "新行為一件都還沒有；另外有六支測試和兩頁說明綁著舊的手機規則，所以都要跟著改。",
    "decide": "你要確認這次的目標那一句話，以及分類是 architectural、走完七站。",
    "risk": "關卡 B 只剩挑方向一題，四張草圖已經用掉四個選項，所以「都不對」和「想加畫」要到 design 另外安排。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : design 畫面入口關卡，目標那一句和 architectural 分類對嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "照這句做：動到畫面的工作，畫圖前一律先問三題，草圖挑定方向才畫完整圖。分類是 architectural，走完七站，design 會寫一份 spec。"
        },
        {
          "label": "Stay in Survey",
          "description": "目標那一句或分類要改；你說哪裡不對，我改完再問一次。"
        },
        {
          "label": "暫停",
          "description": "先停在 survey，報告已經存好，之後從這裡接著做。"
        }
      ]
    }
  ],
  "next": "回來後從 survey 關卡接著做：確認目標那一句和 architectural 分類，再進 design。"
}
```
