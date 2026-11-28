# Design — TODO 寫成像 plan 任務，script 擋繞過

不是前端工作：改的是 CLI 和 TODO 檔格式，沒有畫面，所以沒有 mockup。

TODO 的 body 改成「要做的／驗收／不算完成」三段，每一項都有固定開頭；new 時實跑驗收要求現在是紅的並鎖住三段的 hash，done 時實跑要求綠、在基準上要紅、使用者確認從對話紀錄核對，不靠詞表擋文字遊戲。

| file | change | dispatch |
|---|---|---|
| lib/todolint.js（新檔） | 三段格式 lint、指令白名單與不經 shell 的執行器、count-bytes/lines/matches、accept hash | implementer, opus |
| lib/todo.js | close 加 sha 範圍、要做的／不算完成 diff 檢查、run/measure、基準要紅、user 對話紀錄核對 | implementer, opus |
| scripts/todo.js | new 接 lint 與 --from 強制；新 rewrite、lint --all；amend --state ready 重跑 lint | implementer, sonnet |
| scripts/todo-check.js | 未結條目重算 accept hash | implementer, sonnet |
| lib/upstream.js | NEGATION 排除別人／別家／別處／別的；略過使用者原話與引用列 | implementer, sonnet |
| scripts/record.js | closeLines 的 done 指令加 --session | implementer, sonnet |
| docs/90-agent/reference/todo.md、agents/fankeel-todo-writer.md | 改寫成三段格式 | implementer, sonnet |
| 72 條未結 TODO | 分批重寫成三段並過 lint | fankeel-todo-writer, sonnet |
| tests/todolint.test.js、tests/todo-done-verify.test.js、tests/todo-rewrite.test.js（新檔） | 每條檢查一個先紅後綠的案例 | implementer, opus |

costliest: done 的「基準要紅」— 每次 done 要開暫存 worktree 在基準上重跑測試，land 會變慢；不做的話，你會看到同一個 commit 加一支 assert(true) 的測試就能把 TODO 關掉。
proves it done: tests/todolint.test.js 與 tests/todo-done-verify.test.js 的每個拒絕案例先紅後綠；`node scripts/todo.js lint --all` 對 72 條 exit 0；拿掉任一條檢查對應測試會紅。
against the map: docs/90-agent/reference/todo.md（current）會被改寫，這次一起改；沒有其他衝突。
unverified: 對話紀錄裡 AskUserQuestion 回答的格式，scripts/conversation.js 是否已能取出，還沒讀。
spec: docs/90-agent/plans/2026-11-28-todo-acceptance-design.md（worktree，259f4d72d）

## Design review

1. 直接改檔繞過 lint → fixed（§3 accept hash，done 與 todo-check 重算；改驗收只走 rewrite）
2. 恆綠的 run → fixed（§2 ready 的 run/measure 在 new 時必須紅）
3. 自寫 assert(true) 測試 → fixed（§4 基準要紅）
4. 白名單接 shell、`..`、<plugin>、Windows 的 wc/grep → fixed（§2 不經 shell、禁字元、JS 內建計數）
5. 寬鬆門檻與 grep exit code → fixed（§1 只看數字；§2 new 時必須還不滿足）
6. 要做的路徑湊數、舊 sha → fixed（§1 不算數路徑清單；§4 sha 要晚於條目）
7. 假造 user 回答檔 → fixed（§4 改從 harness 寫的對話紀錄核對）
8. abandoned 逃生口 → fixed（§4 要使用者的話或實跑數字）
9. 詞表換字就過 → fixed（不靠詞表，驗收結構化由程式執行）
10. --from 換句話說 → fixed（§2 出現「判決」就要路徑與 --from）
11. 不算完成沒強制力 → fixed（§1 touch/limit/skip 三種開頭）
12. decision 矛盾 → fixed（§1 decision 驗收是一條 user:）
13. 69 與 72 不一致 → fixed（72 條）
14. 略過表格列漏掉不採用 → fixed（§5 照掃表格列）
15. watch／blocked 重寫可刪 → kept: 使用者在 design 選了「69 條未結全改」；watch 的 run/measure 在 new 時不要求紅
16. mutation 承諾兜不起來 → fixed（§7 測試清單補齊，每條檢查一個案例）

- design-review: 16 items, 15 fixed

upstream: none

```json gate
{
  "plain": {
    "done": "我照你選的三段格式和 72 條重寫寫了設計稿，派一個 reviewer 找繞法，它找到 16 個洞，我修了 15 個。",
    "result": "驗收改由程式實跑：new 時要紅並鎖住，done 時要綠、基準上要紅，使用者確認從對話紀錄核對，所以換字、手改、自寫測試都過不了。",
    "decide": "你要決定這套檢查可不可以，特別是 done 每次要在基準上重跑測試，會讓 land 變慢。",
    "risk": "對話紀錄裡的回答格式能不能取出還沒讀；72 條裡寫不出指令的會改成 decision 等你決定。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 驗收三段與 script 擋繞過，照這份設計拆計畫嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "核准設計稿 2026-11-28-todo-acceptance-design.md：三段格式、new 要紅並鎖 hash、done 要綠且基準要紅、72 條重寫。" },
        { "label": "Stay in Design", "description": "待決的是基準要紅這條：拿掉它 land 比較快，但同一個 commit 加 assert(true) 測試就能關 TODO。" },
        { "label": "暫停", "description": "先停在這裡；next 記成 design 待核准。" }
      ]
    }
  ],
  "next": "design 待核准：TODO 驗收三段設計稿"
}
```
