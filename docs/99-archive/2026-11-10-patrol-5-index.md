---
status: current
last_verified: 2026-11-10
---

# TODO 全表盤點 11-10 — plan 索引

**Spec:** [../90-agent/records/task-20261110T050424/survey.md](../90-agent/records/task-20261110T050424/survey.md)

survey 確認 12 筆 do now、一頁飄移頁，加上使用者在 survey gate 決定的三筆，依檔案切成五組，彼此不共用 `Modify:` 或 `Test:` 路徑。每組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。

使用者在 survey gate（11-10）的決定，各組照此寫：

- 〔guard〕launch 放行名單加寬需要釘住：**縮成小名單加逐名測試** — 名單只留不會啟動任意程式的名稱，每個被排除的名稱各一條測試。
- 〔guard〕預答改規則的比對可繞過：**字串比對加 git 讀取放行** — `git diff`、`git log`、`git show`、`git status` 加進 `PROFILE_READERS`，仍是字串比對，不改 task.js 寫入路徑。條目的六類繞過不在本輪；條目改寫成剩下的部分，不標完成。
- 〔altitude〕追蹤 altitude 幾行有沒有用：**沒有，關掉追蹤** — 條目以 `todo.js done` 標完成，不刪 skill 裡的 altitude 文字。

| group | plan file | spec sections | files | interface it exposes | depends on |
|---|---|---|---|---|---|
| A guard | [2026-11-10-patrol-5-a-guard.md](2026-11-10-patrol-5-a-guard.md) | Ready guard-14、guard-15；Needs a decision guard-13 | `lib/guard.js`、`hooks/guard.js`、`tests/guard*.test.js` | `preanswerFileStop(data, file) → string | null`，由 `lib/guard.js` 匯出、`hooks/guard.js` 匯入；其餘行為只經 hook 的 exit 與 stderr 對外 | none |
| B render | [2026-11-10-patrol-5-b-render.md](2026-11-10-patrol-5-b-render.md) | Ready render-5、render-6 | `scripts/render.js`、`tests/render*.test.js` | `node scripts/render.js ... --session <id>` 接受並忽略，不再印 `render: unknown argument`；`--max <s>` 是整次截圖的總時限 | none |
| C station | [2026-11-10-patrol-5-c-station.md](2026-11-10-patrol-5-c-station.md) | Ready station-90、station-91、station-92 | `assets/station/gate-tab.js`、`lib/mobile.js`、`assets/station/*.css`、站頁字串表、`tests/station*.test.js`、`tests/mobile*.test.js` | `plainOf(plain) → { done?, result?, decide?, risk? } \| null` — 只濾掉缺的段，四段全缺才回 `null` | none |
| D scripts | [2026-11-10-patrol-5-d-scripts.md](2026-11-10-patrol-5-d-scripts.md) | Ready await-24、build-18、design-15、task-4、why-1 | `scripts/await.js`、`lib/handoff.js`、`lib/render.js`、`lib/designtraits.js`、`skills/fankeel-design/rules/saas.md`、`skills/fankeel-design/rules/app.md`、`scripts/design-traits.js`、`scripts/task.js`、`scripts/why.js`、各自的 `tests/*.test.js` | `task.js intends <f>... --session <id>` 收多份 plan，合併 `Modify:`/`Test:` 路徑；handoff 的 commit 檔名多帶 plan 檔名 stem | none |
| E docs | [2026-11-10-patrol-5-e-docs.md](2026-11-10-patrol-5-e-docs.md) | 飄移頁 skills/fankeel-explain/SKILL.md；Watch altitude-1、stage-agents-10 | `skills/fankeel-explain/SKILL.md`、`docs/90-agent/todo/altitude-1.md`、`docs/90-agent/todo/stage-agents-10.md` | none | none |

build order: A、B、C、D、E 同時；E 的 stage-agents-10 重跑是 `Dispatch: user`，排在 E 的最後。
