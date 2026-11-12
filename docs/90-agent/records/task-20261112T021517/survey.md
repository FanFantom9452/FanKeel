# survey：design 一判定有畫面就必寫 `## Use`（判決 84 的 design 那一半）

fankeel map — 2179 markdown files, 6 planned, not built, 524 retired, 525 undeclared（HEAD 9df0291dc）

```
fankeel survey — 3967 files, matching: flow before screens, mockup-review, use, design-lint
source: git
skipped: 1 over the size cap, 1535 with no pattern for their extension
excluded: 524 archive files, 3 plan files, 116 decision files, 776 report files ...
files whose name matches: scripts/design-lint.js, tests/design-lint*.test.js, docs/02-architecture/users.md ...
```

我查了判決 84 Summary 列的七處，現況與它說的一致，沒有程式與文件不符的地方。

- skills/fankeel-design/SKILL.md:45 — step 1 只問 "Purpose, constraints, success criteria"，沒有「誰」。
- skills/fankeel-design/SKILL.md:81 — `Flow before screens` 開頭是 "Where the survey report has a `users:` line"，綁在 survey 的那一行。
- skills/fankeel-design/SKILL.md:268-272 — gate 前自查五項，全部查文件。
- skills/fankeel-design/design-guide.md:31 — 常駐那句只有 "the surface, who looks at it"。
- agents/fankeel-mockup.md:40 — 只在 "Where the prompt names a user map" 才讀使用者地圖。
- agents/fankeel-render-reviewer.md:80 — 只有角色乘區塊的矩陣，沒有走查。
- lib/profile.js:739-747 — mockup 的 prompt 子句只帶 skills 與路徑，不帶 `## Use`。
- 全倉庫 grep `## Use`：skills、agents、lib 裡一處都沒有，是全新欄位。

**TODO 兩條（已先對過 docs/90-agent/todo 全部標題，沒有重複）：**
- docs/90-agent/todo/survey-6.md（ready）— survey 漏模組另開 session 分析，引用判決 84 症狀二與 would-flip 門檻，方向含優化 map、modules 對帳列、`--affected` 改必做、survey-miss 後攔、brain 升 opus，不預設解法。
- docs/90-agent/todo/design-16.md（blocked，after: 規則改完且每週用量重置）— 三種設定並排畫同一張示意頁。
- 相關舊條目 model-3（brain 用 opus 還是 sonnet，watch）未動，survey-6 內有互相呼應。

planned, not built: none 與本題相關（6 頁 design-intent 皆與 design 規則無關）
not found: 無（`## Use` 為待新增）
unknown: gate 的 `quality:` 檢查在 hooks/gate.js、lib/handoff.js 哪裡，判決 84 也沒人開過，design 動手前要先確認；lib/stages.js 的 design 規則有位元組預算，新增句子要從別處省。
skipped: 1535 個無 pattern 檔是文件與資產，與本題無關，只回報數字；1 個超大檔未開。
users: none — 本題改的是 skill 與 agent 說明書，沒有新畫面；使用者已在判決 84 選定做法。
considerations: stops=none; away=n; neighbours=none
class: bounded — 結果是「有畫面的 design 一定先寫出誰在用、怎麼走並被走查」，改的是既有 design 流程，路線依使用者指示 survey,design,build,verify,land，plan 與 audit 跳過。
route: unchanged（task.js route 回報 5 stages，skipping plan, audit）

reads:
- docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md — Summary 的「要改的檔案與要加的句子（design）」七項是設計起點
- skills/fankeel-design/SKILL.md — 45、81、268-272 行是要改的位置
- skills/fankeel-design/design-guide.md — 第 31 行
- agents/fankeel-mockup.md — 第 40 行
- agents/fankeel-render-reviewer.md — 第 78-92 行，加走查
- lib/profile.js — 739-747 行，mockup prompt 子句
- hooks/gate.js 與 lib/handoff.js — 找 `quality:` 檢查位置（判決 84 第 7 項，尚未開過）

```json gate
{
  "plain": {
    "done": "我核對了判決 84 對 design 規則的描述，現況全部相符，並開了兩條 TODO：survey 漏模組的另案分析，以及三種設定的並排比較。",
    "result": "design 缺口確認在規則：step 1 沒問使用者，流程表綁在 survey 的 users 行，自查五項只查文件，mockup 的 prompt 不帶使用情境。",
    "decide": "請確認以 bounded 路線 survey、design、build、verify、land 進 design，跳過 plan 與 audit。",
    "risk": "gate 的 quality 檢查位置還沒人開過，lib/stages.js 的位元組預算可能擋住新增句子，這兩件到 design 才能確認。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : design 加 `## Use` 與走查，進 design 嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded 分類，路線 survey,design,build,verify,land；design 照判決 84 的七項改規則。"
        },
        {
          "label": "Stay in Survey",
          "description": "你想改 TODO 的內容或範圍，或要我再核對別的檔案；留在 survey，不進 design。"
        },
        {
          "label": "暫停",
          "description": "先停在 survey，兩條 TODO 與分類都保留，之後再從 design 接續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "確認 bounded 路線後進 design，改七處規則並確認 gate 的 quality 檢查位置。"
}
```
