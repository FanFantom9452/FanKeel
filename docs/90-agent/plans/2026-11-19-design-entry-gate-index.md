---
status: design-intent
task: task-20261119T094337
---

# design 畫面入口關卡 — Plan Index

**Goal:** design 對每件前端工作在畫之前固定問關卡 A 三題、選發散就畫四張只排版草圖再問關卡 B 挑方向，guard 對 `mockup:`／`direction:` 兩行把關，手機不再被 render.json 代答。
**Spec:** [2026-11-19-design-entry-gate-design.md](2026-11-19-design-entry-gate-design.md)
**Planned at:** e2d4bfa37

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `mockup:` 行格式 | D | A, F | `mockup: <none\|one\|sketches 4 <layout\|detail>> · phone <no\|<寬度數字>> — 使用者：「<原話>」`，在 design.md 最後一個 `## Situation` 的 `confirmed:` 之後；`離開中，照建議` 可接在行尾 |
| `direction:` 行格式 | D | A, F | `direction: <字母> <名字>[，加 <字母> 的<哪一塊>] — 使用者：「…」（<草圖檔名>）`，同一節、`mockup:` 之後 |
| `direction sketch:` prompt 前綴 | D | A, E | 派 `fankeel:fankeel-mockup` 的 prompt 第一行以 `direction sketch: <字母> <名字> — <繞著什麼組織>` 開頭 |
| `grain:` 與 `add to:` prompt 行 | D | E | `direction sketch:` 行之後固定一行 `grain: <layout\|detail>`（預設 `layout`）；加畫時再一行 `add to: <既有草圖路徑>`，agent 只在那張上多畫一個主要操作畫面 |
| `skills/fankeel-design/SKILL.md` | D | B, C, F | D 完成後的檔；B、C 只 grep 含 `關卡 A 題 2` 的那一行（須含反引號 `design.phone`）與 `--phone`，不寫死行號 |
| `lib/designtraits.js` | B | C | B 完成後的檔；C 只 grep 是否仍含 `'design.phone'`，決定 `profile-keys.md` 那列引哪個檔 |
| `tests/design-traits-phone.test.js` | B | C | B 改寫後的證明測試；C 只在 `profile-keys.md` 判決欄引用其路徑 |
| `docs/90-agent/reference/profile-keys.md` | C | B | B 只讀 e2d4bfa37 時的 `design.phone` 列（:30）以確認它引 `lib/designtraits.js:65`；改寫歸 C |
| `lib/profile.js` | C | B | B 只讀 `KEYS['design.phone']`（:46）確認鍵名，不改；改寫歸 C |
| `scripts/design-traits.js` | B | F | B 完成後的檔；F 只 grep `--phone` 旗標 |
| `hooks/guard.js` | A | F | A 完成後的檔；F 只 grep 四條拒絕與 `also draw a phone frame`，照它寫文件 |
| `also draw a phone frame` 片語 | 既有（`agents/fankeel-mockup.md:121`） | A | guard 在 `phone no` 時拒絕含此片語（不分大小寫）的 mockup prompt |
| `lib/situation.js` `entryLines` | A | A | `entryLines(text) → { mockup: { kind: 'none'\|'one'\|'sketches', count: number\|null, grain: 'layout'\|'detail'\|null, phone: 'no'\|number } \| null, direction: string \| null }`，讀最後一個 `## Situation` |
| `scripts/design-traits.js --phone` | B | D, C, F | `node <plugin>/scripts/design-traits.js [--root <dir>] [--phone]`；不給 `--phone` 時輸出永不列 `mobile-web`，給了就列；`mockup:` 行寫 `phone <寬度>` 時（含任務本身是手機畫面）session 一律傳 `--phone`；`--project <dir>` 照舊可用 |
| `lib/shots.js` `mobileDeclared` | B | B, D, F | `mobileDeclared(root) → number \| null`：render.json 中最窄且 ≤480 的頁寬，沒有回 `null` |
| `skills/fankeel-design/direction.md` `## Sketch reading` | D | E | 該節一張表 `| 來源 | 讀哪一節 |`，列草圖可讀的 guide 節與模組 `## Draw`；E 的草圖分支照這節讀，不另抄清單 |
| SKILL.md 手機句位置 | D | B, C | D 完成後 SKILL.md 中含 `關卡 A 題 2` 的那一行；B 的 `design-traits-phone.test.js` 與 C 的 `profile-keys.md` 以 grep 該句求行號，不寫死數字 |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A guard | [2026-11-19-design-entry-gate-a-guard.md](2026-11-19-design-entry-gate-a-guard.md) | §2, §5, Success 1 | `lib/situation.js`, `hooks/guard.js`, `tests/situation.test.js`, `tests/guard-situation.test.js`, `tests/guard-entry-lines.test.js` | 300 | `lib/situation.js` `entryLines` | none |
| D skill | [2026-11-19-design-entry-gate-d-skill.md](2026-11-19-design-entry-gate-d-skill.md) | §1, §3, §4, §6（SKILL 與 screen-jobs 兩點）, §9 前兩點, Success 4 | `skills/fankeel-design/direction.md`, `skills/fankeel-design/SKILL.md`, `skills/fankeel-design/rules/screen-jobs.md`, `tests/skill-size.test.js`, `tests/design-skill-inject.test.js`, `tests/design-guide.test.js`, `tests/design-direction.test.js` | 450 | `direction.md` `## Sketch reading`、SKILL.md 手機句 | none |
| B phone | [2026-11-19-design-entry-gate-b-phone.md](2026-11-19-design-entry-gate-b-phone.md) | §6（designtraits、shots 兩點）, Success 2 | `lib/designtraits.js`, `scripts/design-traits.js`, `lib/shots.js`, `tests/design-traits-phone.test.js`, `tests/shots-mobile.test.js`, `tests/design-traits.test.js`, `tests/design-traits-nature.test.js`, `tests/design-widths.test.js` | 300 | `--phone`、`mobileDeclared` | D |
| E agent | [2026-11-19-design-entry-gate-e-agent.md](2026-11-19-design-entry-gate-e-agent.md) | §8 | `agents/fankeel-mockup.md`, `tests/mockup-sketch.test.js` | 200 | none | D |
| C profile | [2026-11-19-design-entry-gate-c-profile.md](2026-11-19-design-entry-gate-c-profile.md) | §7, Success 3 | `lib/profile.js`, `tests/profile.test.js`, `tests/profile-design-phone.test.js`, `docs/01-guide/profile.md`, `docs/90-agent/reference/profile-keys.md` | 200 | none | B, D |
| F docs | [2026-11-19-design-entry-gate-f-docs.md](2026-11-19-design-entry-gate-f-docs.md) | §9 後三點 | `docs/03-decisions/2026-11-19-design-entry-gate.md`, `docs/01-guide/design.md`, `docs/02-architecture/pipeline.md:700-780` | 200 | none | A, B, C, D, E |

build order: A 與 D 同時；D 完成後 B 與 E 同時；B 完成後 C；全部完成後 F。B 完成到 C 完成之間 `tests/hook-reads-profile.test.js` 會因 `profile-keys.md` 的 `design.phone` 列仍引 `lib/designtraits.js` 而紅，C 改寫該列後轉綠。

不在任何組的承諾：§9「三份判決一起 commit 進來」已在 `e2d4bfa37` 完成；Success 5（全套 suite 綠）由 verify 跑；Success 6（接下來十件前端任務）是 land 之後的觀察，不擋這次 land。
