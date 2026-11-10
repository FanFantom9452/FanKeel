fankeel map — 2081 markdown files, 5 planned not built, 512 retired, 464 undeclared (HEAD 13ff70c0b)
fankeel survey — 3917 files, source: git, matching: 判官, judge, ask human, 冷讀, cold-reader, ruleproblem
skipped: 1 over the size cap, 1535 with no pattern for their extension
declarations: lib/handoff.js:373 ruleProblem, lib/askhuman.js:89 questionProblem, lib/judgepage.js:217 glanceOf

我沒有派 reader，直接讀了六個檔案。

- agents/fankeel-judge.md:76-109 — `ask human:` 的格式只要求 q、option、pro、con、reason；白話規則只套在 `## 白話`，沒有套到題目與選項。
- lib/askhuman.js:89-121 — `questionProblem` 只查結構（2 到 4 個選項、恰好一個 assumed、pro/con 不空），不查用字，所以 `A. 文字規則` 這種代號標籤過得了 `judge.js record`。
- lib/judgepage.js:217-262 — 「有哪些選擇」與比較表直接印 option 的 label、pro、con；流程圖（chartOf, :180）用 q 與 label 當節點，所以代號會原樣進頁面。
- lib/plain.js:62 與 lib/handoff.js:373 — `proseProblem` 的代號檢查只掛在 gate 上，judge 的 `ask human:` 不經過它，這是缺口所在。
- agents/fankeel-brain.md（commit 994a5c3ae）— cold-reader 已有先例：writer 交頁後派一個 reader，只給頁面路徑和五個初見者問題，答不出的退回 writer 一次。judge 有 Agent 工具，可照做。
- docs/90-agent/judgements/2026-11-10-agent-write-path-rules.md:84-114 與 .html — 實例：選項寫「D 先、C 接著」「guard」「scratch」，使用者看不懂。

planned, not built: 5 頁 design-intent，與本題無關。
not found: 冷讀、cold-reader 在 lib 與 skills 裡沒有程式實作，只有 brain 的一段文字規則。
unknown: 冷讀失敗時退回判官重寫的次數上限（建議一次）；殘留術語的詞表放哪裡（建議 lib/plain.js 旁，與現有詞表一起）。
skipped: 1535 個無宣告樣式的檔案（多為文件與圖檔），與 judge 的改動無關，不開。
users: none — 這是外掛內部的判官流程，沒有給終端使用者的前端角色。
considerations: stops=none; away=n; neighbours=none
class: bounded — 結果是「判官問人的題目與判決頁，不看判官內部背景也讀得懂」；judge、askhuman、judgepage 都已在此 repo，只是補規則與檢查。
route: survey → design → build → verify → land（原 survey → build，從 spike 升為 bounded，task.js route 已執行）

建議的做法有三層。第一，改 agents/fankeel-judge.md，把白話四條規則明寫到 `ask human:`：選項寫它做什麼、術語第一次先用一句日常話、後果寫使用者看得到的事。第二，在 lib/askhuman.js 的 `problem` 加程式檢查，擋 `A.`、`選項 B` 這類代號標籤與詞表裡的術語，讓 `judge.js record` 退回。第三，判官在回覆前派一位便宜 reader 冷讀題目，答不出題目在問什麼就重寫；lib/judgepage.js 對殘留術語在頁面上方加一行解釋。這是新功能，版本升 minor。

reads:
agents/fankeel-judge.md — 白話規則與 ask human 格式，要改的主檔
lib/askhuman.js — questionProblem，加代號與術語檢查
lib/plain.js — 現有詞表與 proseProblem，重用而不另建
lib/judgepage.js — glanceOf、chartOf、badgeOf，加術語說明行
agents/fankeel-brain.md — 994a5c3ae 的 cold-reader 寫法，照抄
docs/90-agent/judgements/2026-11-10-agent-write-path-rules.md — 實例，可當測試 fixture
tests/askhuman.test.js — 現有測試，補新檢查

```json gate
{
  "plain": {
    "done": "我讀了判官格式、askhuman 檢查、判決頁程式和 brain 的先例。我也把路線改成 survey、design、build、verify、land。",
    "result": "缺口很明確：ask human 的題目和選項沒有任何用字檢查，所以代號和術語能直接進到判決頁。",
    "decide": "你要確認這個任務歸為 bounded，並且按建議的三層做法（改規則、程式擋代號與術語、冷讀退回）往 design 走。",
    "risk": "術語詞表要寫多全沒有定論，詞表太短會漏，太長會誤擋正常用字；冷讀會多一次便宜模型的呼叫，成本我沒有量過。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 判官題目看得懂，歸為 bounded、走 design 嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded 與新路線。design 會定判官規則、askhuman 擋哪些詞、冷讀最多退回幾次；完成後升 minor。"
        },
        {
          "label": "Stay in Survey",
          "description": "你想改歸類或補充範圍，例如把冷讀拆成另一個任務。路線維持現狀，我回來改報告。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，不進 design。路線已經是 survey → design → build → verify → land，之後可從 design 接著做。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "確認 bounded 後進 design：定判官規則、askhuman 檢查與冷讀退回次數。"
}
```
