# Survey：Desktop Pane 全白（兩層 Client 同用 key hit）

> fankeel map — 2482 markdown files, 5 planned, not built, 588 retired, 708 undeclared（HEAD d762091c3）

> fankeel survey — 4193 files, matching: key:, 'hit', pane-tabs, plugin test
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> files whose name matches: hooks/pane-tabs.ts
> declarations: hooks/pane-tabs.ts:6 `type Target = { …; key?: string }`（其餘命中是 tests 的 PLUGIN 常數，與此無關）

結論先講：重複的 Client key 只有一處，改成每層各自的 key 就夠；按壓不靠 key，所以改 key 不影響點擊；repo 裡沒有引擎層級的測試，探針要收進來得新開一條路。

- hooks/pane.ts:1085 — 整個 Pane 唯一的 `h(Client, …)`，key 固定 `'hit'`。外層 Box 的 key 是圖層 id，各層 id 是 `tabs`、`fold-<fold>`（hooks/pane-svg.ts:888，每個區塊一個標頭）、`foot`（:900）、`cards`（:941），彼此不重複，所以 `hit-${id}` 也不會重複。
- hooks/pane.ts:1060-1061 — Button 的 key `station`、`lang` 是 Button 不是 Client，一列各一顆，不在這次的錯誤範圍。
- hooks/pane-tabs.ts:13、:20、:23 — 點擊層每次 `surface.post` 都帶 `props.id`，完全不讀 key。
- hooks/pane.ts:1000 — 收到按壓時用 `state.hits.get(d.id)` 找圖層，也是靠 id。
- tests/pane.test.js:1846-1848 — 現有的 desktop 測試用假的 `h` 與假的 `$.ui.resolve`，以 `props.props.id` 找 Client；它不經過引擎，所以抓不到 key 重複，這正是這次漏掉的原因。
- package.json:11 — `npm test` 只跑 `node --test`；repo 裡沒有任何 `*.test.ts`，也沒有 `claude-code/testing` 的引用。`claude plugin test [dir]`（2.1.325 的 `--help`）會跑 dir 底下所有 `*.test.ts`，每個檔一個子行程。

- modules: docs/01-guide/profile.md — not touched — 只描述 Pane 的畫法，沒寫 Client 的 key
- modules: docs/01-guide/what-runs.md — not touched — 只把 pane.ts 列為 engine module
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked

planned, not built: none（五頁 design-intent 都與 Pane 的 Client 無關）
not found: `claude-code/testing`、`*.test.ts`、`plugin test`（在 lib、scripts、hooks、tests 與 guide 裡都沒有）
unknown: 探針收進 suite 的方式要 design 決定。`claude plugin test` 需要 claude 執行檔，而且終端繼承 `CLAUDE_CODE_CHILD_SESSION` 時會出問題，所以 node 測試去呼叫它時，找不到執行檔就得跳過；這兩點我都沒有實跑。
skipped: 1576 個沒有宣告樣式的檔（json、html 等）與 1 個過大的檔沒有開；這次要找的是 .ts 裡的 Client 與 key，我直接 grep 了 hooks/pane*.ts 與 tests，所以沒有派 reader。
users: none — 這次只改 Pane mod 的圖層 key，不碰 station 的畫面或角色
considerations: stops=none; away=n; neighbours=docs/01-guide/profile.md, docs/01-guide/what-runs.md
class: bounded — 結果是「Desktop 上 Pane 不再因 Client key 重複而整個不畫」，改的是 repo 已有的 Pane 流程
route: unchanged（survey,design,build,verify,land）

reads:
hooks/pane.ts — 1078-1096 行的 layer() 與唯一的 Client，改 key 的地方
hooks/pane-tabs.ts — 確認點擊層只用 props.id
tests/pane.test.js — 1844 行起的 desktop 圖層測試，可加一條「每個 Client key 都不同」
/tmp/fkpane/hooks/pane-probe.test.ts — 主 session 的引擎探針，收進 suite 的底稿

```json gate
{
  "plain": {
    "done": "我查了 Pane 所有畫 Client 的地方、點擊層怎麼找圖層，以及 repo 有沒有跑引擎測試的方式。",
    "result": "重複的 Client key 只有 hooks/pane.ts 一處，按壓靠 id 不靠 key，所以改成 hit-<id> 就修好；repo 目前沒有引擎層級的測試。",
    "decide": "你要決定是否進 design，在那裡定下改法，以及探針要怎麼收進 suite。",
    "risk": "我沒有實跑 claude plugin test，所以它在 suite 裡缺執行檔或繼承子 session 標記時會怎樣，還沒驗證。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : Desktop Pane 全白：兩層 Client 同用 key hit 被 2.1.325 拒絕，要照這份盤點進 design 嗎？",
      "options": [
        { "label": "Go to Design (Recommended)", "description": "接受 bounded：design 定下 key 改成 hit-<id>、在 tests/pane.test.js 加「Client key 不重複」的檢查，並定探針怎麼收進 suite。" },
        { "label": "Stay in Survey", "description": "留在 survey，例如你想先確認 claude plugin test 能不能在 suite 裡跑，再進 design。" },
        { "label": "暫停", "description": "先停在這裡，盤點結果留在 survey.md，下次從 design 接著做。" }
      ]
    }
  ],
  "next": "進 design：定 Client key 改法與引擎探針收進 suite 的方式"
}
```
