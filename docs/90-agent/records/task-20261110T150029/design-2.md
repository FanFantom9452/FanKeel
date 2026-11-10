# design — 判官題目與判決頁看得懂

判官出題時改用白話規則，題目裡出現選項代號時 `judge.js record` 退回；判決頁對留下的 fankeel 術語自動加一行解釋；判官問人之前先派一個 reader 冷讀題目。

這不算前端工作：判決頁的版面不變，只在「有哪些選擇」上方多一行文字。這個判斷可以推翻。

## 1. 判官的出題規則

- `agents/fankeel-judge.md` 的 `ask human:` 段落加四條規則：選項寫它做什麼，不用 A–E 這類代號；術語第一次出現時，先用一句日常說法解釋；後果寫使用者會看到的事；`reason:` 也照同樣的規則寫。
- 回覆前派一個 `fankeel:fankeel-reader`（sonnet），只給它 `ask human:` 區塊。reader 要用自己的話說出每題在問什麼、每個選項會帶來什麼結果。說不出來或說錯的題目，判官重寫一次，然後在 `checklist:` 記一行 `cold read: 通過｜重寫一次`。做法照 `agents/fankeel-brain.md` 的 writer 冷讀先例。

## 2. 程式檢查

- `lib/plain.js` 加 `optionCodes(text)`：在反引號外找單獨一個 A–H 大寫字母，例如「D 加 C」「（B）」「選項 B」。
- `lib/askhuman.js` 的 `questionProblem` 對 q、label、pro、con、→ 分支、reason 都跑 `optionCodes` 和既有的 `bareCodes`。有命中就退回，訊息寫出是哪一題、哪一欄、哪個字。

## 3. 判決頁的術語解釋

- `lib/plain.js` 加 `TERMS`：fankeel 術語各配一句白話，例如 guard、scratch、land、transcript、worktree、brief、reader、survey、gate。
- `lib/judgepage.js` 的 `glanceOf` 在「有哪些選擇」下方加一行 `名詞：`，只列出這一頁出現過的術語。

| file | change | dispatch |
|---|---|---|
| agents/fankeel-judge.md | 加四條出題規則與冷讀步驟 | implementer, sonnet |
| lib/plain.js | 加 `optionCodes`、`TERMS` | implementer, sonnet |
| lib/askhuman.js | `questionProblem` 檢查每一欄的代號 | implementer, sonnet |
| lib/judgepage.js | `glanceOf` 加 `名詞：` 行 | implementer, sonnet |
| tests/askhuman.test.js, tests/judgepage.test.js | 新斷言 | implementer, sonnet |
| docs/90-agent/reference/plain-language.md | 寫明規則也套到 `ask human:` | implementer, sonnet |

proves it done: 把 `docs/90-agent/judgements/2026-11-10-agent-write-path-rules.md` 的 `ask human:` 交給 `askhuman.problem`，現在回 null，改完後要回「第2題：q 的 "B"」這類退回訊息。另一條測試是含 guard 的判決頁要有 `名詞：` 行，而且裡面只列頁面上出現過的術語。
against the map: docs/90-agent/reference/plain-language.md 和這個做法沒有衝突，要補一句「也套到 ask human」。
unverified: 冷讀只靠文字規則，沒有程式檢查 reader 真的派了；單一大寫字母的檢查會不會誤擋正常的題目，我還沒有拿過往的判決量過。
spec: .fankeel/build/task-20261110T150029/design-2.md

```json gate
{
  "plain": {
    "done": "我讀了判官規則、題目檢查和判決頁程式，寫好一個做法。",
    "result": "做法分三層：判官改規則，程式擋代號，頁面自動解釋術語。",
    "decide": "你要決定是否照這個做法進 build。",
    "risk": "冷讀只靠文字規則。單一字母的檢查可能誤擋正常題目，我還沒有量過。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 判官題目看得懂，照這個做法進 build？",
      "options": [
        {
          "label": "Go to Build (Recommended)",
          "description": "照這份 design 做：判官改規則並冷讀題目，程式擋代號，判決頁加術語解釋；派 sonnet implementer，完成後升 minor。"
        },
        {
          "label": "Stay in Design",
          "description": "你想改做法，例如讓程式也檢查冷讀有沒有做，或改掉術語詞表；我回來改 design。"
        },
        {
          "label": "暫停",
          "description": "停在 design，不動程式。之後可以從這一站接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 build：照這份 design 派 implementer。"
}
```
