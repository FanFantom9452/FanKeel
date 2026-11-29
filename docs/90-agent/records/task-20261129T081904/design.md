# design — 第二批每輪注入縮減（模糊原則）

## Situation

誰讀：主 session 與 stage agent（brain）的模型，每輪讀 hook 注入的 ALWAYS、本站規則、表頭；受控站（survey、build、verify）的本站規則只進 brain 的 brief，每輪注入的是主控規則（主控不收 ALWAYS，lib/render.js:909）。沒有人看的畫面。

Q1. 哪幾句是「沒有判準、也沒有東西檢查」的模糊原則，刪了或改寫後規則不會消失？
Q2. 刪改後 eval（`--all --model sonnet --runs 3`）是否同樣或更好？

使用者要求：每一句交給一個判官，結合近期 session transcript 判斷（語料實際只有 287 個主 session、7,898 個子 agent transcript，不足 500）。七份判決 commit ca18ac045。

## 判決（docs/90-agent/judgements/2026-11-29-inject-vague-*.md）

| # | 句子（lib/stages.js @ 6046601d6） | 判決 | 檔 |
|---|---|---|---|
| A | ALWAYS[2] 後半 `If rule and shape clash, the constraint wins and the shape stays.`（:126） | 刪；前半留 | inject-vague-always2-clash |
| B | design `Cut whatever the stated ask does not require. Reach for what is here before adding anything.`（:264） | 改寫：刪句，模板加 `costliest:` 行 | inject-vague-design-cut |
| C | build `Every changed line traces to the ask. …orphaned.`（:319） | 刪 | inject-vague-build-traces |
| D | verify `Check that what you claimed to change did change.`（:340） | 刪 | inject-vague-verify-claimed |
| E | land `做了什麼: one line per thing someone can now do.`（:406） | 刪；模板 :423-424 留 | inject-vague-land-done-lines |
| F | survey `Read whatever documents this area; say if code differs.`（:228） | 留（無第二載體）；改寫成 `doc differs:` 模板行記為 land 的 TODO | inject-vague-survey-read-docs |
| G | survey `Get the one-line ask confirmed.`（:229） | 刪 | inject-vague-survey-ask-confirmed |

表頭不動：只有 `class:` 一句，bounded 那句帶真規則，spike 那句是 spike 唯一的範圍限制。

## Approach

照七份判決刪 A、C、D、E、G 五句，B 換成 design 模板的 `costliest: <part> — without it the user <sees or does what instead>` 行（在檔案表之後、`proves it done:` 之前），F 留；把每句的釘測試、enforcement.md 列號、pipeline.md 副本、skill 裡過時的 `lib/stages.js:<n>` 引用一起改，前後各跑一次 eval。

| file | change | dispatch |
|---|---|---|
| lib/stages.js | 刪 :126 後半句、:229、:264、:319、:340、:406；design 模板加 `costliest:` 行 | implementer, sonnet（全部列共用 lib/stages.js 與 tests/stages.test.js，一個 implementer） |
| tests/stages.test.js | :796-801 後半句測試刪；:94-98 改釘 skills/fankeel-build/SKILL.md:220-223 與 `Extra:` 行（regex 容許換行）；:446 改斷言模板行；design 模板斷言加 `costliest:` | 同上 |
| lib/gatereport.js | :44 design KEYS 加 `costliest` | 同上 |
| tests/gatereport.test.js | :287 跟著 `costliest` | 同上 |
| docs/90-agent/reference/enforcement.md | 刪 survey.4、design.1、build.3、verify.1、land.3 五列，後面重編號；:102 `land.9` 等 id 交叉引用改後再 grep | 同上 |
| docs/02-architecture/pipeline.md | :124、:211 ALWAYS 副本；:129、:216 build 副本與 mermaid 節點 :926；:1165 land（pipeline-doc.test.js:99 逐字比對） | 同上 |
| tests/pipeline-doc.test.js | :23 build 錨點 `do not improve adjacent code` 換成 build 站留下的一句，pipeline.md `### build` 段跟著引用 | 同上 |
| skills/fankeel/SKILL.md | :488 刪「`ALWAYS[2]` carries this for every stage.」 | 同上 |
| skills/fankeel-{design,build,land}/SKILL.md | Not a defect 表 design :26、build :28、land :25 指向被刪的句子：刪列或改寫，不只改行號；design :200-213 模板副本加 `costliest:`（docs/01-guide/design.md 若抄模板也加） | 同上 |
| docs/90-agent/reference/improvement-brief.md、docs/90-agent/reports/inject-segment-measure.md | :908-910 補記、:22 位元組數過時 | 同上 |
| tests/stages-branch.test.js、tests/enforcement.test.js、tests/inject-caps.test.js | 只跑，失敗才改（prompt_bytes vs skills/registry.json 會變，重生 registry） | 同上 |
| docs/90-agent/reports/eval-after-cut-2.json | 新：after eval，與 eval-before-cut-2.json compare | in-session：controller 跑 eval.js |

costliest: `costliest:` 模板行 — 沒有它，design 站失去「砍掉沒被要求的東西」的唯一載體，使用者在 gate 看不到哪一塊最貴、可以砍。
proves it done: tests/stages.test.js 新斷言（design 模板含 `costliest:`、ALWAYS[2] 不含 `shape stays`、五句不在各站規則）現在紅、改後綠；全套 `suite.js --baseline 6046601d6` 無新紅；`eval.js compare eval-before-cut-2.json eval-after-cut-2.json` 同樣或更好（基線兩次之間雜訊到 3 中 2）。
against the map: .fankeel/map.md 的 lib/stages.js 列（:64）與 render.js 列（:65）— no conflict。
unverified: eval 沒有任何對應這七句的 grader，所以 same-or-better 證明不了刪後沒變差；判官都列為 would-flip 條件。
spec: in chat（本檔即 build handoff）
## Design review

1 個 fankeel-reviewer（sonnet）回報 4 項，全修進上表：
1. tests/pipeline-doc.test.js:23 錨在被刪的 build 句，漏列 → 加列，pipeline.md :926 一併。
2. enforcement.md design.1、land.3 是刪不是改述，:102 id 引用會過時 → 改列。
3. skills/fankeel-design/SKILL.md:200-213 模板副本沒有 `costliest:` → 加。
4. 三份 SKILL.md 的 Not a defect 列前提消失 → 刪或改寫。
沒有 hook 或 lib 讀這六句；registry.json 重生；design 本站 1581 < 1750。

- design-review: 4 items, 4 fixed

```json gate
{
  "plain": {
    "done": "我照你說的把七句各交給一個判官，判官讀了 287 個 session 和七千多個子代理紀錄，七份判決都存檔 commit 了。",
    "result": "五句刪掉、一句換成 design 輸出格式裡的一行 costliest:、一句留著；沒有一句找到使用者為它糾正過或真的被用上的紀錄。",
    "decide": "你要決定照這份清單動手：刪五句、改一句，連同釘它們的測試和文件副本一起改。",
    "risk": "eval 沒有題目測這七句，所以前後一樣不代表沒變差；助手的內心推理大多看不到，默默起作用排除不了。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 第二批注入縮減，照七份判決動手嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准刪五句、design 那句換成 costliest: 模板行、survey 讀文件那句留；依據 judgements/2026-11-29-inject-vague-*.md。之後自動走推薦。" },
        { "label": "Go to Build — 每站照問", "description": "同一份方案，但 build、verify、land 的關卡照常停下來問你。" },
        { "label": "Stay in Design", "description": "待決：survey 的 Read whatever documents 要不要這次就改寫成 doc differs: 模板行，而不是留到 TODO。" },
        { "label": "暫停 Design", "description": "先停；next 記成 design 待核准，七份判決已 commit。" }
      ]
    }
  ],
  "next": "Design 待核准：刪五句、B 改 costliest:、F 留。"
}
```
