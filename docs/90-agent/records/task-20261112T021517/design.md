# design — design 關先寫 `## Use` 再畫圖，畫完照著走查

來源：判決 84（docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md）pick E 的 design 那一半。survey 漏模組另案（TODO「survey 漏模組：分析怎麼補」），三種設定並排比較另案（TODO design-16，規則改完、用量重置後）。

這次不是前端工作：改的是 skill 與 agent 的文字，沒有畫面，所以不畫 mockup。

## 做法

design 一判定「這題有畫面」，design.md 就以 `## Use` 開頭（每個畫面一行 job story ＋ 角色表），不再看 survey 的 `users:` 行是不是 none；mockup 的 prompt 原文帶 `## Use`，沒有就退回；render-reviewer 照最常做的那件事逐步走查；自查加第六項 **Use**。

## 1. 要改的地方

- `skills/fankeel-design/SKILL.md:45`（step 1）加一句：畫面題先問誰打開它、在什麼情境，再問限制。原文建議："For a screen, ask who opens it and in what situation before asking about constraints."
- `skills/fankeel-design/SKILL.md:81`（Flow before screens）啟動條件改成 design 自己的「這是前端工作」判定：design.md 以 `## Use` 開頭，一個畫面一行 `When <situation>, <who> wants to <verb>, so that <outcome>`，接著原本的角色表；`users:` 指向頁面就讀它，寫 `none` 就從需求寫角色並標 `assumed`，讓 gate 更正。
- `skills/fankeel-design/SKILL.md`（mockup prompt 那段，約 :125-127）：prompt 原文帶 `## Use` 區塊。
- `skills/fankeel-design/SKILL.md:268-272`（自查）加第六項 **Use**：前端工作的 `## Use` 已填、最常做那件事的每一步在 mockup-review.md 都有走查列、沒有 `stuck:` 列沒附修法或取捨。
- `agents/fankeel-mockup.md:40`："Where the prompt names a user map" 前加一段：prompt 帶 `## Use`；前端 prompt 沒帶就回一行要它，不畫。
- `agents/fankeel-render-reviewer.md`（`## Matrix` 之後）加 `## Walkthrough`：每個角色最常做的那件事，從入口畫面一步一列 `| step | control visible without scrolling or opening a menu | label says what it does | screen shows it worked |`，第一個 `no` 寫成 `stuck: <step> — <what is missing>`。
- `skills/fankeel-design/design-guide.md:31` 那句 "who looks at it" 後補 "the situation they open it in and the verb they came to finish"（把 rules/operate.md:13 的意思搬進常駐 guide）。
- `tests/skill-size.test.js:25` 的 `fankeel-design` 上限 17200 → 17900，附註原因；SKILL.md 現在 17150 bytes，新增約 600 bytes。

## 2. 不做的

- 判決 84 第 7 項「gate 帶 `quality:` 卻沒有 `## Use` 就退回」：hooks/gate.js 與 lib/handoff.js 裡沒有任何 `quality:` 檢查（grep 只有一處無關的註解），要另寫程式攔截。這次靠自查第六項與 render-reviewer 走查；五個有畫面的任務後若 `## Use` 常被漏，再加程式檢查。
- 不動 lib/stages.js（design 站的注入規則不變，不碰位元組預算）。

## 表

| file | change | dispatch |
|---|---|---|
| skills/fankeel-design/SKILL.md | step 1 加一句；Flow before screens 改成以 design 的判定啟動並寫 `## Use`；mockup prompt 帶 `## Use`；自查加第六項 Use | implementer, sonnet |
| agents/fankeel-mockup.md | 前端 prompt 沒有 `## Use` 就回一行要它，不畫 | implementer, sonnet |
| agents/fankeel-render-reviewer.md | 加 `## Walkthrough` 逐步走查表與 `stuck:` 列 | implementer, sonnet |
| skills/fankeel-design/design-guide.md | :31 補「情境與來做的那個動詞」 | implementer, sonnet |
| tests/design-use-block.test.js | 新測試：上面四處的句子都在、`## Use` 不再綁 `users:` | implementer, sonnet |
| tests/skill-size.test.js | fankeel-design 上限 17200 → 17900 | implementer, sonnet |

proves it done: 新的 `tests/design-use-block.test.js` 現在會失敗（四個檔都沒有 `## Use`／Walkthrough／情境那句），改完通過；`tests/skill-size.test.js`、`tests/design-skill.test.js`、`tests/mockup-roles.test.js`、`tests/render-reviewer-layout.test.js`、`tests/design-guide.test.js` 照舊通過。
against the map: .fankeel/map.md 的 docs/01-guide/design.md（詳細設計導覽）可能要補一句 `## Use`，verify 時確認；沒有衝突。
unverified: design-guide.md 與兩個 agent 檔有沒有自己的 byte 上限測試（agents.test.js 沒開）。
spec: .fankeel/build/task-20261112T021517/design.md

```json gate
{
  "plain": {
    "done": "我讀了 design skill 和四個要改的檔，查了 gate 的程式，裡面沒有 quality 檢查，所以判決 84 的第 7 項這次不做。",
    "result": "做法是 design 判定有畫面就先寫 `## Use`，mockup 沒拿到就不畫，render-reviewer 照最常做的那件事逐步走查，自查加第六項。",
    "decide": "請確認這個做法和六列的檔案表，再交給 build。",
    "risk": "design SKILL.md 只剩 50 bytes 的上限，要把上限調到 17900；兩個 agent 檔有沒有自己的上限還沒查。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 主控模型評估，design 先寫 `## Use` 再畫、畫完走查，照這六列交給 build 嗎？",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "build 照 design.md 的六列改檔，之後每個 gate 都走 Recommended；push、刪除、merge 和改規則的動作排進收工清單。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "build 照 design.md 的六列改檔，verify、land 的 gate 照樣問你。"
        },
        {
          "label": "Stay in Design",
          "description": "你想改做法或檔案表，例如要把 gate 的程式檢查（第 7 項）也做進來；留在 design。"
        },
        {
          "label": "暫停 Design",
          "description": "停在 design，design.md 保留，之後從這裡接續。"
        }
      ],
      "multiSelect": false
    }
  ]
}
```
