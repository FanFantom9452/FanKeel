---
status: design-intent
task: task-20261123T160542
todo: docs/90-agent/todo/handoff-5.md
---

# 換手對回上游：上游清單、否定句比對、冷讀對照

任務：TODO「換手｜細節一層層流失」（`docs/90-agent/todo/handoff-5.md`），task-20261123T160542。
survey：`docs/90-agent/records/task-20261123T160542/survey.md`；情境與使用者的選擇：`.fankeel/build/task-20261123T160542/design.md`。
使用者在 design 選定補四個換手點：判決→TODO、TODO→survey、design 對上游、verify 對判決。

「上游原文」在這份 spec 裡指兩樣：判決檔（`judge.js record` 原樣存的 brief 與回答），以及使用者原話。TODO 只當索引，用來找到這兩樣，本身不算上游。

## 換手點清單（survey 量到的現況）

| 換手點 | 下一層拿到 | 對回上游的檢查 |
|---|---|---|
| 原話 → ask brief（`skills/fankeel-ask/SKILL.md:49`） | 轉述，主控自寫 | 無 |
| brief → 判官 → 判決檔（`scripts/judge.js:6`） | 原文，`record` 照存 | 只查回答格式 |
| 判決 → TODO（`scripts/todo.js:123`） | 轉述加 path:行號 | `checkFile` 只查引文還在那一行，不比內容 |
| TODO → survey（`scripts/task.js:677`、`lib/render.js:651`） | 一行 task 標題與 id | 無 |
| survey → design（`lib/render.js:723`） | 上一站報告路徑與 `reads:` | 無 |
| design → plan index（`lib/render.js:723`） | design 路徑 | plan review：一位 reviewer 對 design 與 plan（`lib/stages.js:297`），不對 TODO 或判決 |
| plan index → planner 群組計畫（`skills/fankeel-plan/SKILL.md:95`、`agents/fankeel-planner.md:12`） | index 列、design 路徑與節號 | `ledger.js lint` 文字比對 design 的 promise（`lib/plantasks.js:762`），加每份群組計畫一位 reviewer（`skills/fankeel-plan/SKILL.md:101`），都只對 design |
| 群組計畫 → implementer brief（`scripts/ledger.js:811`） | plan 原文，不含 design | 無 |
| implementer → 每題 reviewer（`skills/fankeel-build/SKILL.md:364`） | brief 與 Coverage 列 | 只對 plan |
| build → verify（`skills/fankeel-verify/SKILL.md:60`） | plan | 逐條需求對 plan，從不打開判決或原話 |
| 判官回答前（`agents/fankeel-judge.md:121`） | — | 唯一的冷讀，只查題意讀得懂 |

案例：ask-4 第一版草稿在 session 31f404f6 的 transcript 第 391 行（Write，3437 字）；冷讀回覆在該 session `subagents/agent-a0d3529ff81b79c5f.jsonl` 第 31 行。handoff-5 記的是 16 處漏寫、7 處走樣；回覆原文逐條數是 21 筆 MISSING、7 筆 CHANGED。完成條件說的「16 處的案例」就是這份草稿，§8 拿它重跑，報告裡兩個數並列，並在 land 時把 handoff-5 的 16 改正。

## 成本（每輪冷讀約 4.5 萬 token、80 秒，`handoff-5.md:20`）

| 換手點 | 檢查 | 每次花費 |
|---|---|---|
| 判決 → TODO | §2 否定句比對（script）＋ §3 冷讀 1 到 2 輪 | script 不花 token；冷讀每條 TODO 約 4.5 到 9 萬 token、80 到 160 秒，只在開 TODO 時付一次 |
| TODO → survey | §5 read first 帶上游，離開 survey 時查 `reads:` | 不花 token |
| design 對上游 | §3 冷讀 1 輪 | 每個有上游的任務約 4.5 萬 token、80 秒 |
| verify 對上游 | §7 adversary reviewer 多讀上游 | verify 本來就派這位 reviewer，只多讀判決，增量小於一輪 |
| plan、implementer brief、每題 reviewer | 不加 | 0；這三層都對 plan 原文，verify 一次對回上游比每層各付一輪划算 |

## 1. 上游清單

- `lib/upstream.js` 的 `sources(root, todoIds)` 回傳每個 TODO 檔的路徑（標成索引）、TODO 正文裡用 markdown 連結指到 `judgements/` 的每份判決路徑與判決 H1 的編號（`# 108 — …` 的 108），以及 TODO 正文「使用者原話」小節的 path:行號範圍。
- `scripts/upstream.js sources --todo <id>...` 或 `--session <id>`（取 entry 的 `todo` 欄）把 `sources` 一行一個印出；沒有判決也沒有使用者原話時印 `upstream: none` 並 exit 0（只有 TODO 不算上游，它是索引）。

## 2. 否定句比對（script 抓得到的一類）

- `lib/upstream.js` 的 `negations(upstreamFiles, productText)` 從上游每份檔抽出含「不要／不用／不准／不得／不能／不可／別／禁止／不採用／走不通／never／do not／don't」的行；關鍵詞取該行第一個「…」引號裡的字，沒有引號就取否定詞前後最近的片段，都切到第一個「、，。；：」為止（判決 108 第 138 行「不採用「一題多選、每張圖一個選項」」的關鍵詞是「一題多選」）。
- 產出裡出現該關鍵詞，或出現該行的引用（`<判決編號>:<行>`、從該行起頭的 `<編號>:<行>-<迄>`（起點在別行的寬範圍不算：草稿引 `108:127-144` 卻漏了 138 行，寬引用正是漏寫藏身的地方）、或 `<path>:<行>`），就算有寫到；否則回一筆 `MISSING: <path>:<行> 「<關鍵詞>」`。
- `scripts/upstream.js negations --upstream <file>... --product <file>` 印出每筆 MISSING，有任何一筆 exit 1，沒有就印 `negations: clean`。

## 3. 冷讀對照的 brief 與計數

- `scripts/upstream.js brief --upstream <file>... --product <file> --out <path>` 寫一份給 `fankeel:fankeel-reader` 的 prompt：只給上游與產出的路徑，不帶主控的結論；要 reader 逐條列上游的每一條規定、條件、數字與禁止事項，只回 `MISSING: <上游 path:行> — <缺什麼>`、`CHANGED: <上游 path:行> → <產出 path:行> — <怎麼走樣>`（含照被取代的舊句寫）、或一行 `clean`。
- `scripts/upstream.js tally <reply-file> --upstream <file>...` 檢查每筆引用的上游 path:行號存在於該檔行數內（不存在的列成 `bad cite:`），印 `cold read: <n> MISSING, <m> CHANGED, <k> bad cite`；n、m、k 全為 0 才 exit 0。

## 4. 判決 → TODO

- `scripts/todo.js new` 多一個可重複的 `--from <判決路徑>`；有給時，寫檔後對每份判決跑 §2 的 `negations`，有 MISSING 就和 `checkFile` 一樣拒收並刪掉剛寫的檔，印出每筆 MISSING。
- `skills/fankeel-ask/SKILL.md` 在「照判決開 TODO」那一步寫明：開 TODO 時帶 `--from`；寫好後用 §3 的 `brief` 派一位 `fankeel:fankeel-reader`（sonnet）冷讀，補完 MISSING／CHANGED 再派第二位，直到 `tally` 為 0 或兩輪；最後一輪的 `cold read:` 行寫進 commit 訊息。
- `agents/fankeel-todo-writer.md` 在問題引了判決時，把判決路徑當 `--from` 傳給 `todo.js new`。

## 5. TODO → survey

- `lib/render.js` 的第一站 read first（現在是 `none — the map (.fankeel/map.md) and the task line.`）在 entry 有 `todo` 時，改成列出 §1 `sources` 的每個路徑，判決在前、TODO 在後，並寫明「判決與原話是上游原文，整份讀；TODO 是索引」。
- `scripts/task.js` 離開 survey 時（`:1017` 的 `found:` 檢查旁），§1 有上游而 survey 報告的 `reads:` 沒列出其中每份判決，就拒絕離開並印出缺的路徑。

## 6. design 對上游

- `skills/fankeel-design/SKILL.md` 第 8 步自我檢查加一項：task 有 §1 的上游時，gate 前用 §3 的 `brief` 派一位 reader 拿 design 的產出（spec 檔，沒有 spec 時用 design.md）對上游，`tally` 的結果寫成 design.md gate 區塊上方的一行 `upstream: <cold read 行> — <reply 路徑>`；留下的每筆 MISSING／CHANGED 都要在 design.md 寫明是改了，還是刻意不做及理由。
- `scripts/task.js` 離開 design 時，§1 有上游而 design.md 沒有 `upstream:` 行，或它指的 reply 檔不存在，就拒絕離開。

## 7. verify 對上游

- `skills/fankeel-verify/SKILL.md:60` 的需求來源改成 §1 的判決與使用者原話，plan 與 TODO 只當參考；verify 報告多一張 `| 上游 path:行 | 證據 |` 表，每條判決規定與每句原話一列。
- verify 的 adversary reviewer 的 brief 加上 §1 的判決與原話路徑，要它找做出來的東西和上游原文對不上的地方。
- `scripts/task.js` 離開 verify 時，§1 有上游而 verify 報告沒有那張表，就拒絕離開。

## 8. 用 ask-4 案例重跑

- `tests/fixtures/upstream/ask-4-draft.md` 存案例的第一版草稿原文（從 transcript 第 391 行抽出，一字不改）。
- `tests/upstream.test.js`：`negations` 拿判決 108 與該草稿（草稿裡「一題多選」出現 0 次），結果含 `2026-11-23-ask-image-retention-rejudge.md:138 「一題多選」` 這筆 MISSING（冷讀回覆的 MISSING 第 1 筆）；拿同一份判決與現行 `docs/90-agent/todo/ask-4.md`（第 38 行寫了「一題多選」並引 108:138-143），這一筆不出現。這個測試現在失敗（沒有 `lib/upstream.js`），做完後通過。
- `tests/upstream.test.js`：`sources` 對 ask-4 回傳兩份判決路徑與編號 107、108，並標 ask-4 本身是索引；`tally` 對一份含不存在行號的回覆回報 `bad cite`。
- `tests/task-upstream.test.js`：一個有上游的任務，survey 報告 `reads:` 沒列判決時 `task.js stage design` 被拒；design.md 沒有 `upstream:` 行時 `task.js stage plan` 被拒；補上後兩者都放行。
- verify 時實跑一次 §3：`brief` 拿 107、108 與草稿派一位 reader，`tally` 的 MISSING 數要大於 0，並和原本的 21／7（handoff-5 記 16／7）並列寫進 verify 報告。

## 不做

- 不在 plan、implementer brief、每題 reviewer 加冷讀，理由見成本表。
- 不讓 script 判斷「改變行為的條件」與「走樣」：只有 reader 抓得到，交給 §3 的冷讀。
- 不給判決加 supersedes 欄位：被取代的句子由冷讀的 CHANGED 抓。
- 不驗證 TODO「使用者原話」小節和 transcript 一字不差：那需要讀 transcript，留作後續。
