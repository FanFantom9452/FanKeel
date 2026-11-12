---
status: design-intent
last_verified: 2026-11-13
---

# TODO 全表盤點 11-13 — plan 索引

**Spec:** [../records/task-20261112T194201/survey.md](../records/task-20261112T194201/survey.md)

survey 確認 10 筆 do now，加上使用者在 survey gate 決定的三筆（audit-6 四類格都補並重拍、audit-7 抽到 lib 再測、station-95 關掉條目）與使用者中途要求的開場分組列表，依檔案切成七組。每組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用；一組的 `owns` 是它唯一可以寫的地方，別組只能列在 `Read:`。

使用者在 survey gate（11-13）的決定，各組照此寫：

- 〔render 格〕audit-6：四類格（任務卡分頁、流程圖、ERD 的 light、ERD 的 412 寬）都補進 `.fankeel/render.json`，由 render reviewer 重拍，拿到 ship 才結案。
- 〔bench〕audit-7：把 `scripts/bench.js` 的 `--cap` 上限迴圈判斷抽進 lib 再寫單元測試，不用假的 claude 執行檔。
- 〔元件庫〕station-95：決策文件已記下 v2 選型，條目以 `todo.js done` 關掉。
- 〔開場〕`/fankeel` 開場問「哪個任務」之前，orient 的 todo 區塊把 TODO 條目依分類（Ready、Needs a decision、Blocked、Watch）分組全部列出，不再只列最新三筆或只印時機；不另開 TODO 條目。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/erd.js` 的 `foreignKeys` | G | D | `foreignKeys(list: Array<{table: string, columns: object}>) → Array<{from: string, fromCol: string, to: string, toCol: 'id'}>`，由 `module.exports = { schemasOf, renderErd, foreignKeys }` 匯出 |
| `assets/station/i18n.js` | G | B | 檔案格式不變：`'<key>': '<英文字串>'` 一行一條；G 先寫完，B 在 G 完成後才加自己的鍵 |
| ERD 的 gate 頁畫面 | G | D | 「只看改到的表」開關打開時，畫出改到的表加上與它們外鍵相連的表；D 的 render 格拍這個畫面 |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A 開場與 ledger | [2026-11-13-patrol-a-orient.md](2026-11-13-patrol-a-orient.md) | 加入範圍（開場分組列表）；Ready ledger-1 | `scripts/orient.js`、`skills/fankeel/SKILL.md`、`scripts/ledger.js`、`tests/orient-todo-groups.test.js`、`tests/ledger-prefix-plan.test.js`、`docs/90-agent/todo/ledger-1.md` | 300 | none | none |
| B station | [2026-11-13-patrol-b-station.md](2026-11-13-patrol-b-station.md) | Ready station-97、pane-20 | `scripts/station.js`、`hooks/pane.ts`、`assets/station/session-page.js`、`assets/station-v2/`、`lib/panestate.js`、`tests/station-v2-stale.test.js`、`tests/pane-state.test.js`、`docs/90-agent/todo/station-97.md`、`docs/90-agent/todo/pane-20.md` | 500 | `.fankeel/build/pane/<session>.json` 由 `hooks/pane.ts` 寫、station 讀，形狀由 B 自定，不跨組 | G |
| C retro 重寫倍數 | [2026-11-13-patrol-c-retro.md](2026-11-13-patrol-c-retro.md) | Ready retro-1 | `lib/rewrite.js`、`hooks/pane-agents.ts`、`scripts/conversation.js`、`agents/fankeel-retro.md`、`skills/fankeel-retro-all/SKILL.md`、`tests/rewrite.test.js`、`tests/conversation-rewrite.test.js`、`docs/90-agent/todo/retro-1.md` | 500 | none | none |
| D 渲染格與圖數 | [2026-11-13-patrol-d-render.md](2026-11-13-patrol-d-render.md) | Needs a decision audit-6、audit-9 | `.fankeel/render.json`、`docs/99-archive/2026-11-12-todo-batch-j-flow-docs.md`、`docs/90-agent/todo/audit-6.md`、`docs/90-agent/todo/audit-9.md`、`tests/render-json-cells.test.js` | 200 | none | G |
| E 交棒後停點 | [2026-11-13-patrol-e-away.md](2026-11-13-patrol-e-away.md) | Ready away-12 | `hooks/inject.js`、`hooks/gate.js`、`hooks/guard.js`、`lib/guard.js`、`lib/stagegate.js`、`lib/stages.js`、`docs/90-agent/reference/away-stops.md`、`docs/README.md`、`hooks/wrap-up.js`、`tests/wrap-up-away.test.js`、`tests/away-stops.test.js`、`tests/away-sim.test.js`、`docs/90-agent/todo/away-12.md` | 600 | none | none |
| F 小補丁 | [2026-11-13-patrol-f-small.md](2026-11-13-patrol-f-small.md) | Ready docs-16；Needs a decision audit-7、audit-8；Watch station-95 | `scripts/bench.js`、`lib/benchcap.js`、`tests/benchcap.test.js`、`tests/record-show-card.test.js`、`docs/90-agent/reference/drive.md`、`docs/90-agent/reference/registry.md`、`scripts/docs-health.js`、`tests/docs-health-flows.test.js`、`tests/station-docs-health.test.js`、`docs/90-agent/todo/docs-16.md`、`docs/90-agent/todo/audit-7.md`、`docs/90-agent/todo/audit-8.md`、`docs/90-agent/todo/station-95.md` | 400 | none | none |
| G ERD 相鄰表與 spy | [2026-11-13-patrol-g-erd.md](2026-11-13-patrol-g-erd.md) | Ready verify-9；Needs a decision audit-12 | `lib/erd.js`、`lib/gatereport.js`、`assets/station/gate-tab.js`、`assets/station/i18n.js`、`tests/erd-neighbours.test.js`、`tests/erd-net.test.js`、`tests/gatereport-net.test.js`、`tests/gate-redline.test.js`、`docs/90-agent/todo/verify-9.md`、`docs/90-agent/todo/audit-12.md` | 400 | `foreignKeys` 匯出；gate 頁 ERD 開關含相鄰表 | none |

build order: A、C、E、F、G 同時；B 與 D 等 G 完成後再同時跑。

這個 repo 沒有 `TODO.md`（`CONTRIBUTING.md:27`）：每組關自己條目時用 `node scripts/todo.js done <id>`，只動那條的 `docs/90-agent/todo/<id>.md`。B 組的 Pane 檔落在 `.fankeel/build/pane/`，因為 `.fankeel/.gitignore` 只忽略 `build/`。
