---
status: design-intent
task: task-20261128T145612
---

# TODO 寫成像 plan 任務：要做的、驗收、不算完成，script 擋繞過

使用者 2026-11-28：「類似 PLAN 會寫這個 TASK 要做甚麼 然後驗收條件是甚麼 然後用 SCRIPT 限制他 禁制透過文字遊戲 或是特定方法繞過去」。
survey（.fankeel/build/task-20261128T145612/survey.md）量到：`todo.js new` 只認一行「完成條件：」開頭（lib/todo.js:35），`--from` 選填所以拿掉就不檢查判決（scripts/todo.js:150），`done` 只看 sha 格式（lib/todo.js:582），14 條 ready／decision 只有 2 條寫了能跑的指令。

使用者在 design 選定：三段格式＋三種驗收行；未結條目全部照新格式重寫（14 條 ready／decision、55 條 watch／blocked，加上主 tree 未 commit 的 inject-8、9、10，共 72 條），770 條已結不動。

原則：擋文字遊戲靠「驗收由程式執行或由 harness 紀錄核對」，不靠詞表。能換句話說就過的檢查不算檢查。

## 1. 條目格式

- 未結條目的 body 有三個標題：`## 要做的`、`## 驗收`、`## 不算完成`，各至少一個 `- ` 項目。來源段照舊寫在三段之前。
- `## 要做的` 每一項以一個 repository 路徑開頭，後面可以接說明。路徑不存在時要寫「（新檔）」，而且它的上層目錄要存在。下列路徑不算數：`package.json`、`CHANGELOG.md`、`.claude-plugin/` 下的檔、`docs/90-agent/todo/`、`docs/90-agent/records/`。
- `## 驗收` 每一項以 `run:`、`measure:` 或 `user:` 開頭，沒有第四種：
  - `run: <指令>` — 完成前紅、完成後綠的指令。
  - `measure: <指令> <比較> <數字>` — 比較是 `<=`、`>=`、`<`、`>`、`==` 之一；只看印出的數字，不看 exit code。
  - `user: <頁面或檔案路徑> 「<使用者要說的話>」`。
- `## 不算完成` 每一項以 `touch:`、`limit:` 或 `skip:` 開頭，沒有散文項目：
  - `touch: <路徑>` — done 的 commit 不准改這個檔。
  - `limit: <路徑>` — done 的 commit 不准讓這個檔裡任何數字變大（例如 tests/skill-size.test.js 的上限）。
  - `skip: <路徑>` — done 的 commit 不准在這個檔加 `.skip`、`.todo`、`skip:`、`--no-verify`，也不准刪掉這個檔裡的 `test(`／`it(`。
- decision 條目的驗收就是使用者的決定：至少一條 `user:`。
- watch／blocked 條目同樣三段；它們的 `run:`／`measure:` 在 new 時不要求紅（觸發條件還沒發生），轉成 ready 時才要求（見 2）。
- 「完成條件：」那一行由 `## 驗收` 取代；docs/90-agent/reference/todo.md 與 agents/fankeel-todo-writer.md 改寫成三段。

## 2. new 時的檢查（新檔 lib/todolint.js，比照 lib/plantasks.js:1027 的 lint：每條違規一行字）

- 缺標題、標題下沒有項目、項目開頭不是規定的幾種，就拒絕，訊息寫出哪一段哪一項。
- `user:` 沒有路徑、沒有「」引號，分開報。
- `measure:` 沒有比較符號或沒有數字就拒絕。
- 指令不經 shell 執行：拆成 argv 直接 spawn。出現 `;`、`&`、`|`、`` ` ``、`$(`、`>`、`<`（`measure:` 的比較符號除外，它在指令之後）、`..` 就拒絕。開頭只准 `node --test <tests/ 下的檔>`、`node scripts/<檔>`、`node <plugin>/scripts/<檔>`、`npx vitest run <檔>`、`count-bytes <路徑>`、`count-lines <路徑>`、`count-matches <字串> <路徑>`。後三個由 lib/todolint.js 自己在 JS 裡算，不呼叫 `wc`／`grep`，Windows 上也一樣。`<plugin>` 代換成 fankeel skill 的 `## Script paths` 解出的 plugin 根目錄。`node --test` 一定要帶檔名，不准跑全套。
- ready 條目在 new 時把每條 `run:` 實際跑一次，必須紅（exit ≠ 0）；每條 `measure:` 跑一次，數字必須「還不滿足」比較。已經綠的驗收證明不了任何事，直接拒絕（擋 `run: count-lines README.md`、`measure: ... >= 0`）。
- body 出現「判決」兩個字或 `docs/90-agent/judgements/` 下的路徑，就要求每一份被提到的判決都有路徑，而且有對應的 `--from`。只寫「依某某判決」不貼路徑也會被拒（擋 2026-11-28 主 session 拿掉 `--from` 的那招，和換句話說的版本）。
- 通過後把三段的內容算一個 sha256，寫進 frontmatter 的 `accept:`。

## 3. 驗收鎖住，不能手改

- `todo.js done` 先重算三段的 sha256，跟 `accept:` 不同就拒絕：done 前手改驗收的那份不收。
- `node scripts/todo-check.js` 對每條未結條目重算，不同就紅；suite 跑 todo-check，所以手改會在 suite 被抓到。
- 要改驗收只有一條路：新子指令 `todo.js rewrite <id> --body <file> --why <一句話>`。它重跑第 2 節整套 lint（含 ready 的「必須紅」），通過才寫入新 `accept:`，並在 body 末尾追加一行 `驗收改過：<日期> <why>`。state 改成 ready 也只能經 `todo.js amend <id> --state ready`，它同樣重跑 lint。
- 現有 `amend` 的 `--timing/--group/--stamp/--append` 不碰三段，照舊；`--append` 寫到三段裡面就拒絕。

## 4. done 時的檢查（lib/todo.js 的 close）

- `--sha` 必須存在（`git cat-file -e <sha>^{commit}`），是 HEAD 的祖先，而且晚於這條條目第一次被 commit 的那個 commit（條目檔的第一個 commit 是 `--sha` 範圍起點的祖先）。拿舊 commit 充數會被拒。
- 範圍（`<sha>`，或 `--commits a,b,c`）的 diff 至少碰到 `## 要做的` 一個算數的路徑。
- `touch:` 點名的檔被改到、`limit:` 點名的檔有數字變大、`skip:` 點名的檔加了 skip 或刪了測試，就拒絕。
- 每條 `run:` 在目前的 tree 跑，必須綠；每條 `measure:` 的數字必須滿足比較。
- **基準要紅**：在暫存 worktree 檢出範圍起點的上一個 commit，只把範圍裡新增或修改的測試檔放上去，再跑一次 `run:`，必須紅。這擋住「同一個 commit 加一支 `assert(true)` 的測試來認證自己」：那支測試在沒有改動的基準上也是綠的，所以不收。
- 每條 `user:` 由 `--session <id>` 找到那個 session 的對話紀錄（scripts/conversation.js 讀的同一份 transcript），在 AskUserQuestion 的回答或使用者自己打的訊息裡，必須找得到引號裡那句話。對話紀錄由 harness 寫，agent 不能自己寫一份 answer 檔充數；`.fankeel/build/` 和 records 下的檔不算證據。
- `--disposition abandoned` 與 `measured-no-change` 不跑 `run:`，但同樣要對話紀錄裡使用者的話：abandoned 要使用者說了放棄這一條（訊息或回答裡出現這條的 title）；measured-no-change 要至少一條 `measure:` 實際跑出數字，寫進 done 區塊。
- 拒絕訊息逐條寫出哪一項沒過、跑的指令、exit code 或印出的數字。
- land 的 record.js closeLines（scripts/record.js:211）照舊印 done 指令，但要加上 `--session`；done 被拒時 land 停下、把訊息印給使用者，不另開路。

## 5. 判決 negations 的誤抓

- lib/upstream.js:16 的 `NEGATION` 把「別人、別家、別處、別的」排除在外。
- `negations` 照舊掃表格列（判決有 205 處表格列寫了不採用，不能略過），只略過 `使用者原話` 那幾行與 `>` 引用列。
- 改到 scripts/upstream.js:94 的 handoff-upstream 檢查，兩處現有測試照舊通過；回歸例用 inject-8 的兩份判決，誤抓從 9 條和 21 條降到 8 條和 10 條（plan 站量到的數字，寫進測試）。剩下的多半是判決裡使用者原話的段落與選項行，要再降需要新規則，另開一條 TODO，不在這次範圍。

## 6. 72 條未結條目重寫

- 14 條 ready／decision、55 條 watch／blocked、inject-8、9、10，全部改成三段並過 lint（使用者 2026-11-28 選了「69 條未結全改」，加上那三條）。
- ready 條目的 `run:` 照第 2 節必須現在是紅的；寫不出的，改成 decision，驗收是一條 `user:`，讓使用者決定怎麼驗，不用湊數的指令。
- 重寫由 fankeel-todo-writer 分批做，每批跑 `node scripts/todo.js lint --all`（新子指令）與 `node scripts/todo-check.js`。

## 7. 證明做完

- tests/todolint.test.js（新檔），每一種各一個先紅後綠的拒絕案例：缺段、錯開頭、`user:` 缺路徑、`user:` 缺引號、`measure:` 缺比較、shell 字元、`..`、白名單外指令、`node --test` 不帶檔、ready 的 `run:` 已經綠、寫「判決」沒路徑、有路徑沒 `--from`、`不算完成` 散文項目。
- tests/todo-done-verify.test.js（新檔），各一個被拒案例：`accept:` 對不上、sha 不存在、sha 早於條目、只碰不算數路徑、碰 `touch:`、`limit:` 數字變大、`skip:` 加 skip、`run:` 紅、`measure:` 沒達標、基準上測試已綠（`assert(true)`）、`user:` 在對話紀錄找不到、abandoned 沒有使用者的話；以及全部滿足、被收的一個案例。
- tests/todo-rewrite.test.js（新檔）：`rewrite` 重跑 lint、更新 `accept:`、追加「驗收改過」；`amend --state ready` 重跑 lint；`--append` 寫進三段被拒。
- lib/upstream.js 的回歸測試：inject-8 的兩份判決誤抓數。
- verify 的 mutation：lib/todolint.js 與 close 裡每一條檢查各拿掉一次，上面對應的測試要紅；每條檢查都對到一個測試案例。
- `node scripts/todo.js lint --all` exit 0，72 條全過；`node scripts/todo-check.js` 綠。
