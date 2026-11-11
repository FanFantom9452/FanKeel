# Survey：/fankeel-ask 判官流程為何總是不照格式

fankeel map — 2111 markdown files, 5 planned, not built, 515 retired, 489 undeclared (HEAD 28e904e5f)
fankeel survey — judge, reader, html, ask：source: git；skipped: 1 over the size cap, 1535 with no pattern for their extension；423 declarations by name，其餘 949 列未列出（本題只讀下列檔案）。

結論：判官自己大致守規矩，違規集中在控制端（主 session）的回覆格式，以及「HTML 到底顯示不顯示」這件事被一個 prose 旗標（brief 裡的 `html: yes`）控制。所有規則裡，只有 `judge.js record` 的檔案格式和 `ask human:` 區塊是程式強制的；回覆格式完全沒有任何 hook 或 script 檢查。

我讀了 `C:/Users/user/.claude/projects` 下所有專案的 subagent transcript，找出 82 筆 `fankeel-judge`（2026-10-12 至今），逐筆對照父 session 裡 `judge.js record` 的輸出與控制端接著寫的文字。格式（`plain:` 區塊、`html:`、`station:` 行）是 2026-10-28 才定的，所以違規只算 10-28 之後的 11 筆已歸檔判決（不含本任務自己的判官與已歸檔但另案的現行 session）。

## 發現

- 控制端回覆格式（`skills/fankeel-ask/SKILL.md:130-153`）：11 筆裡完全照做 3 筆（af69b84f、4688ac41 兩筆）。完全沒有 `judged:/model:/filed:/accepted:` 區塊、改用自己的散文摘要 5 筆（2624ae72、20dc4607 三筆、c7a97a6b）。有區塊但漏一行 `station:`（record 明明印了）1 筆（614f0280）。區塊有但 `plain:` 不是照抄、是自己改寫成條列 1 筆（6e217f8d 的 4-archive-retention）。有 `ask human:` 的 3 筆，控制端先問人，之後的格式區塊在後面的訊息才出現或不出現（6e217f8d 一筆有補、20dc4607 兩筆沒補）。
- HTML：`scripts/judge.js:210` 的 `writePage` 對每一筆 record 都無條件寫出 `<record>.html`，磁碟上 11/11 都有。但回覆裡會不會印出 `html:` 這行，取決於 brief 有沒有 `html: yes`（`scripts/judge.js:213`，`lib/judgepage.js:38`）；有 `ask human:` 時改印 `page:`。所以「HTML 沒固定」的真相是：檔案固定有，沒固定的是「有沒有告訴使用者」，而那靠控制端記得在 brief 寫那一行。
- 判官端 `## 白話`：11 筆裡 1 筆沒寫（6e217f8d a8c5ad，record 印出 `plain: none`），其餘都有。
- 判官自己讀檔：10-28 之後 12 筆的 Read 有 8 到 16 次，但整檔讀只有 1 到 3 次（brief 本身），其餘 7 到 15 次都是帶 offset／limit 的單行抽查，那是 `agents/fankeel-judge.md` 的 step 2 要求的（每個 reader 抽 1 個 path:line），不算違規。派 reader 8 到 23 個，sonnet 為主、opus 1 到 4 個。
- reader 回傳長度：10-28 之後平均 1.5k 到 3.4k 字元，最大 5.5k（`hooks/agent-end.js:71` 對判官不套 3000 字上限）。舊式違規是 10-12 到 10-19 的 19 筆判官把 reader 丟背景、再用 Read 讀 `.output`，一次讀到 29k 到 36k（例如 ba5a894e 讀 8 次共 257k 字元）。這種做法 10-22 之後只剩 6e217f8d 一次 15k，已經幾乎消失。
- 判官的 pane 數字：10-28 之後 12 筆為 100k 到 308k，沒有超過 350k；430k 那筆是 10-18 舊式（背景 reader 加整檔讀）。成本問題另有判官在答，這裡不重複。
- 未歸檔：82 筆裡 4 筆沒有 `judge.js record`（fc7d1cbc 本任務、6989f893、94618e2b、5e8287f4，都是 10-21 以前）。
- `--transcript` 使用：10-19 以前的 18 筆沒用（手貼答案，曾歸錯內容，例如 8e505921、90754278），10-22 起全部使用，已修好。

## 規則今天在哪、誰強制

| 規則 | 寫在 | 強制 |
|---|---|---|
| 判官七欄位、`## 白話`、`## Summary` | `agents/fankeel-judge.md:60-117` | 只有 `pick:` 必須存在、`ask human:` 格式（`scripts/judge.js:164-171`）；`## 白話` 缺了只印 `plain: none` |
| 判官 reader 數量上限 | 同檔 step 1，brief 帶 `inflight:`（`lib/render.js:969`） | `hooks/dispatch-gate.js` 超過就問人（真強制） |
| 判官不得整檔讀 | `agents/fankeel-judge.md` Reading step 1 | 無 hook；`lib/guard.js:312` 只擋寫入，不限讀取量 |
| reader 回傳長度 | `agents/fankeel-reader.md`、`RETURN_CAP=3000`（`lib/render.js:604`） | `hooks/agent-end.js:71` 對 `fankeel-judge` 自己放行，對 reader 才擋 |
| `html: yes` | `skills/fankeel-ask/SKILL.md:55-59` | `lib/judgepage.js:38` 只決定印不印 `html:` 行 |
| 控制端回覆格式 | `skills/fankeel-ask/SKILL.md:130-153` | 沒有任何東西（grep `accepted:` 在 hooks、lib、scripts 無命中） |
| `ask human:` 原樣問 | SKILL 3b | `hooks/gate.js` 逐字比對（真強制） |
| pane agent 數字 | `hooks/pane-agents.ts:32` | 純顯示 |

## 可以強制的位置

- 讓 `judge.js record` 直接印出整段回覆區塊（`judged:`、`model:`、`filed:`、`html:`、`station:`、`plain:`），只留 `accepted:` 給控制端補一行。目前它已印 filed、plain、station，缺 `judged:`/`model:` 與固定的 `html:`，所以控制端才要自己拼，也就是違規的來源。
- `html:` 固定印：`scripts/judge.js:213` 改成每筆都印（反正 `writePage` 本來就每筆都寫），不再看 brief。這等於「html 永遠開」，brief 的 `html: yes` 變成多餘。
- 回覆格式檢查：Stop hook 已存在（`hooks/stop.js`），可在 `judge.js record` 後記一個旗標，下一個結尾訊息若沒有 `accepted:` 行就擋一次。
- 判官讀檔：`hooks/guard.js` 已有 agent 類型判斷，可對 `fankeel-judge` 的 `Read` 無 `limit` 且檔案非 brief 時擋或警告；reader 回傳上限可把 `agents/fankeel-judge.md` 的 reader brief 加一句 3000 字，並讓 `agent-end.js` 對 judge 派出的 reader 照常擋。
- 缺口：沒讀到 `judge.js answered` 之後的回覆窗口在某些 session 被使用者訊息截斷，上面「有 ask human 但漏格式」2 筆因此是下限，可能更多。

planned, not built: none（5 頁 design-intent 與本題無關）
not found: 無「一律 html」或「reply 格式檢查」的既有程式或 TODO
unknown: 使用者要的「固定 HTML」是檔案固定產生（已是）還是回覆固定印出路徑與站台網址（尚未）；我假設後者
skipped: 1535 個無宣告樣式的檔案與 1 個過大檔不影響本題，本次讀的是 transcript 與上列 8 個檔案；transcript 是逐筆解析 jsonl（去重 requestId），沒有開 reader
users: none — no front end
considerations: stops=none; away=n; neighbours=2624ae72（land 殘留任務，動 agents/fankeel-implementer.md、scripts/land.js、lib/reap.js，與本題的 scripts/judge.js、skills/fankeel-ask/SKILL.md、hooks/stop.js 不重疊，只需注意同一份 docs/README.md 的 Judgements 表）
class: bounded — 結果是「/fankeel-ask 每次回覆都帶固定格式與 HTML 連結」，改的是既有流程（judge.js、SKILL、一個 hook），沒有新子系統
route: unchanged

reads:
scripts/judge.js — record 的輸出組裝（行 164-215），改成印完整回覆區塊與固定 html 的位置
lib/judgepage.js — wantsHtml（行 38）與 plainOf，可能要新增產生回覆區塊的函式
skills/fankeel-ask/SKILL.md — ## Output（行 130-153）要同步改成「複製 record 印的區塊」
hooks/stop.js — 判斷是否能加「record 後必須有 accepted: 行」的檢查
hooks/guard.js — 判官 Read 限制的可能位置（對照 lib/guard.js:312）
agents/fankeel-judge.md — 判官 reader 回傳上限與整檔讀取的規則文字

```json gate
{
  "plain": {
    "done": "我解析了 82 筆判官 transcript。我再對照父 session 的 record 輸出與回覆。最後統計違規並找出規則所在。",
    "result": "判官端大致守規矩。10-28 之後 11 筆歸檔判決，控制端回覆違規 8 筆。html 檔每筆都產生，但 html 行要 brief 寫 html: yes 才印。回覆格式沒有任何程式檢查。",
    "decide": "是否照建議在 design 站處理：讓 record 印完整回覆區塊並固定印 html，再加一個回覆格式檢查。",
    "risk": "有 ask human 的流程回覆窗口被截斷，違規數是下限；我沒有派 reader，也沒有驗證 Stop hook 能否擋住結尾訊息，那留給 design。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 判官流程固定格式與 HTML，要照這個範圍進設計嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded 並進設計：讓 record 印完整回覆區塊、固定印 html，再加回覆格式檢查。因為 11 筆有 8 筆違規，文字規則擋不住。"
        },
        {
          "label": "Stay in Survey",
          "description": "回頭補查。例如把 ask human 之後的回覆窗口拉長重算違規數，或確認「固定 HTML」是只要檔案還是要每次印路徑。"
        },
        {
          "label": "暫停",
          "description": "先停在 survey，不進設計；任務保留，之後用 /fankeel 接續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 design：judge.js record 印完整回覆區塊、html 固定、回覆格式檢查"
}
```
