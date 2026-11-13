---
status: design-intent
last_verified: 2026-11-13
---

# TODO 條目讓人看懂缺口 — plan 索引

**Spec:** [2026-11-13-todo-gap-design.md](2026-11-13-todo-gap-design.md)

這份工作切成八組，因為一組最多 3 個任務（`TASK_CAP`，lib/planindex.js:13）、一個任務最多改 3 個檔（`FILE_CAP`，lib/plantasks.js:409），而 37 條條目各是一個檔，光改寫就要 13 個任務。A 組做寫入端、檢查用的函式和顯示；B 組改規則文件；C 組讓 todo-check 對缺格式的條目報 error；D1 到 D5 組改寫 37 條條目。各組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可讀。

spec 之外多做的一件事（在 A 組）：station 的「記成 TODO」表單經 `fromLine` 寫條目，而 C 組的新 error 會讓表單拒絕每一條沒有格式的輸入（scripts/station.js:313-334 比對 todo-check 前後的問題，多一個就回 400）。`fromLine` 因此改成：文字裡有 `現在：` 時，它前面的部分當標題、從 `現在：` 起當 description。這樣在表單輸入 `〔test〕測試｜偶發紅 現在：… 缺什麼：… 不補會怎樣：…` 就能存成合格的條目；沒有格式的輸入照樣被拒，訊息就是 todo-check 那條 error。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `GAP_MARKERS = ['現在：', '缺什麼：', '不補會怎樣：']` | A | C | 從 `lib/todo.js` 匯出的陣列，三個全形冒號結尾的標記，照這個順序 |
| `gapOf(description: string) → { now: string, gap: string, cost: string } \| null` | A | C, D1, D2, D3, D4, D5 | 從 `lib/todo.js` 匯出。先把空白壓成一格並 trim；開頭必須是 `現在：`，三個標記各恰好出現一次且照順序，三段 trim 後都不是空字串，才回 `{ now, gap, cost }`（不含標記本身）；否則回 `null` |
| `barTitle(title: string) → boolean` | A | C, D1, D2, D3, D4, D5 | 從 `lib/todo.js` 匯出。title 恰好含一個全形直線 `｜`（U+FF5C），兩邊 trim 後都不是空字串，才回 `true` |
| `fromLine(text, link, state)` | A | C | `lib/todo.js` 既有函式，回傳形狀不變 `{ label, title, description, state, link }`；文字（去掉開頭的 `〔label〕`）含 `現在：` 時，它前面 trim 後的部分當 title、從 `現在：` 起當 description；不含時和現在一樣 |
| `scripts/todo-check.js` | C | A | 既有的 `check(dir) → { problems: [{ line, file, kind, detail, warn? }] }`；A 組只在 tests/todo-new-reason.test.js 讀它，跑在 C 改它之前 |
| `scripts/orient.js` | A | C | `todo:` 區塊在 folder 模式下，「Needs a decision」每一條印成 4 格縮排加 `[id] title`（沒有 title 時退回 description），超過 `TODO_ENTRY_WIDTH`（100）照舊截斷 |
| `todo-check.js` 的 `no gap`、`no bar title` | C | 無（給人看） | `folderProblems` 對 state 不是 `done` 的條目推 error（不是 warn）：`kind: 'no gap'`，detail `the description needs 現在：… 缺什麼：… 不補會怎樣：…, each once and in that order.`；`kind: 'no bar title'`，detail `the title is 對象｜狀態 — one full-width ｜ with text on both sides.` |

## 改寫規則（D1 到 D5 組照這個寫）

使用者 2026-11-13 選定的寫法，每一條都要照：

- 標題寫成 `對象｜狀態`，例如 `測試｜整套才紅的兩個測試偶發`。對象是使用者會用的詞（測試、權限、station、通知），狀態說它現在怎樣。28 欄上限（CJK 一字算 2 欄，`MAX_TITLE_WIDTH`，lib/todo.js:108）。
- description 寫成一行 `現在：<…> 缺什麼：<…> 不補會怎樣：<…>`，三段合計約 80 到 150 個中文字。白話，寫給沒參與過的人看；程式名詞照原樣寫（例如 `stage.agents`），後面接一句白話說它是什麼。不要在 description 結尾再放 ` — markdown 連結`，連結已經在 `link` 欄。
- 只改 `title:` 和 `description:` 兩行，本文和其他欄位一個字都不動。
- 內容從條目自己的本文來，不憑記憶補事實；本文沒說的就不寫。
- 示意頁（`.fankeel/build/2026-11-13-todo-gap/mockup.html` 的 `data-rows`）已經替 test-14、stage-agents-10、flaky-1 寫過範例，可以直接沿用或修順。

## 組

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A 寫入端與顯示 | [2026-11-13-todo-gap-a-code.md](2026-11-13-todo-gap-a-code.md) | §1, §2（`gapOf` 與 `todo.js new`）, §3 | `lib/todo.js`, `scripts/todo.js`, `lib/station.js`, `scripts/orient.js`, `assets/station/project-page.js`, `assets/station/project-page.css`, `tests/todo-gap.test.js`, `tests/todo-files.test.js`, `tests/todo-new-reason.test.js`, `tests/orient-todo-title.test.js`, `tests/station-todo-gap.test.js` | 420 | `GAP_MARKERS`, `gapOf`, `barTitle` | none |
| B 規則文件 | [2026-11-13-todo-gap-b-docs.md](2026-11-13-todo-gap-b-docs.md) | §4 | `docs/90-agent/reference/todo.md`, `skills/fankeel/SKILL.md`, `skills/fankeel-land/SKILL.md`, `skills/fankeel-audit/SKILL.md`, `skills/fankeel-build/SKILL.md`, `skills/fankeel-init/SKILL.md`, `skills/fankeel-retro-all/SKILL.md`, `tests/todo-gap-wording-a.test.js`, `tests/todo-gap-wording-b.test.js`, `tests/todo-gap-wording-c.test.js` | 200 | none | none |
| C todo-check 報 error | [2026-11-13-todo-gap-c-check.md](2026-11-13-todo-gap-c-check.md) | §2（todo-check 那條） | `scripts/todo-check.js`, `tests/todo-check-gap.test.js`, `tests/todo-check-folder.test.js`, `tests/todo-check-claims.test.js`, `tests/station-todo-files.test.js` | 220 | `no gap`, `no bar title` | A, D1, D2, D3, D4, D5 |
| D1 改寫 agent 到 design | [2026-11-13-todo-gap-d1-rewrite.md](2026-11-13-todo-gap-d1-rewrite.md) | §5 | `docs/90-agent/todo/agent-2.md`, `docs/90-agent/todo/audit-1.md`, `docs/90-agent/todo/audit-10.md`, `docs/90-agent/todo/await-15.md`, `docs/90-agent/todo/away-5.md`, `docs/90-agent/todo/away-6.md`, `docs/90-agent/todo/build-17.md`, `docs/90-agent/todo/chartroom-1.md`, `docs/90-agent/todo/design-16.md` | 60 | none | A |
| D2 改寫 entry 到 foreign | [2026-11-13-todo-gap-d2-rewrite.md](2026-11-13-todo-gap-d2-rewrite.md) | §5 | `docs/90-agent/todo/entry-1.md`, `docs/90-agent/todo/entry-4.md`, `docs/90-agent/todo/explain-2.md`, `docs/90-agent/todo/flaky-1.md`, `docs/90-agent/todo/flaky-3.md`, `docs/90-agent/todo/flaky-4.md`, `docs/90-agent/todo/flaky-5.md`, `docs/90-agent/todo/flaky-6.md`, `docs/90-agent/todo/foreign-1.md` | 60 | none | A |
| D3 改寫 land 到 render | [2026-11-13-todo-gap-d3-rewrite.md](2026-11-13-todo-gap-d3-rewrite.md) | §5 | `docs/90-agent/todo/land-16.md`, `docs/90-agent/todo/model-3.md`, `docs/90-agent/todo/notify-3.md`, `docs/90-agent/todo/pane-18.md`, `docs/90-agent/todo/phone-qr-1.md`, `docs/90-agent/todo/phone-qr-2.md`, `docs/90-agent/todo/ponytail-1.md`, `docs/90-agent/todo/quota-4.md`, `docs/90-agent/todo/render-2.md` | 60 | none | A |
| D4 改寫 security 到 test | [2026-11-13-todo-gap-d4-rewrite.md](2026-11-13-todo-gap-d4-rewrite.md) | §5 | `docs/90-agent/todo/security-1.md`, `docs/90-agent/todo/stage-agents-10.md`, `docs/90-agent/todo/station-96.md`, `docs/90-agent/todo/survey-1.md`, `docs/90-agent/todo/survey-2.md`, `docs/90-agent/todo/test-1.md`, `docs/90-agent/todo/test-14.md`, `docs/90-agent/todo/test-19.md`, `docs/90-agent/todo/test-8.md` | 60 | none | A |
| D5 改寫 tour | [2026-11-13-todo-gap-d5-rewrite.md](2026-11-13-todo-gap-d5-rewrite.md) | §5 | `docs/90-agent/todo/tour-2.md` | 10 | none | A |

build order: A 和 B 同時跑；A 完成後 D1、D2、D3、D4、D5 同時跑；D1 到 D5 都完成後才跑 C。

C 組排在 D 組全部完成之後，所以這條 error 一開，真實 repo 的 37 條就已經是新格式；C 組自己對 D 組開工前的那個 commit（54697ff37）跑一次 todo-check，記下 37 條各報 `no gap` 與 `no bar title`（成功標準的「改寫前 37 個 error」，37 指條目數），再對改寫後的樹跑一次，記下 0 error。A 組 Task 2 改了 orient 的「待決定」行之後，tests/todo-check-folder.test.js:194 會紅到 C 組改它為止；七組在同一次 land 一起上，build 收尾的整套測試看到的是全部做完的樣子。
