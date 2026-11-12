結論：這次建置不能進 audit。快速測試有 3 項紅，其中 2 項是本任務造成的，要退回 build 修；另 1 項（TODO.md is an index）自 b06a9979d 起就紅，不是本任務。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session ae760e63-2a28-461e-b14b-0cce04b49a55 --fast
suite: 7820 pass, 3 fail @ a4c934aa — workers: 31 — halved for 2 other active sessions
```

三項失敗（從 `.fankeel/build/task-20261112T033902/suite.tap` 讀出）：

- tests/skill-size.test.js:45「every SKILL.md has its own byte cap」：`fankeel-survey is 27808 bytes, cap 26600`。本任務之前是 26510 位元組（`git show 3d1ce85b6~1`），加了 `--neighbours` 與 `modules:` 之後超過上限。這是本任務造成的。
- tests/source.test.js:228「no frontmatter key nothing reads carries a repository path」：`docs/90-agent/plans/2026-11-12-survey-module-miss-design.md — judgement: docs/90-agent/judgements/...`。設計檔的 frontmatter 多了沒人讀的 `judgement:` 路徑欄位。這是 design 站留下的，屬本任務。
- tests/todo-check.test.js:7322「this project's own TODO.md is an index」：先前就紅，非本任務。

- 規格六節是否都做到 — 大致 held。reviewer 讀碼並跑了五個新測試檔，39 項全過；`survey --miss`、`--neighbours`、分站裁切、survey 改 opus（`lib/stages.js:791`）、七站預算迴圈都在。
- 主 session 只拿 context.md 路徑、不拿事實行 — held。`lib/render.js:231` 的 `factsLine` 只印 `facts: <path> (<n>)`；`pushContext` 只被 brain brief（:701）與 subagent brief（:976）呼叫；hooks/inject.js、resume.js、carry.js 沒有 context.md 引用；`tests/render.test.js:1021` 會在事實文字外洩時失敗（只涵蓋 build 站）。未檢查 hooks/carry.js 的 payload 是否含事實行，也沒有測試覆蓋它。
- 現有測試能否失敗 — context-slice-inject 的四項都可能失敗；我們沒有做變異測試，所以「能抓到錯」只是讀碼判斷。
- docs: docs-check 的 `docs/90-agent/todo/model-3.md:12`（引用 `lib/stages.js:773`）不是本任務造成。本任務對 `lib/stages.js` 只改了三處同行文字（hunk 位置 229、367、788），沒有移動任何行號；該句原本就在 :791，773 在本任務之前就已經對不上。其餘 docs-check 提示（`away-12-analysis.md`、`hooks/guard.js:240`）來自其他 session 的未追蹤檔或他人改動。
- fixed here: 無。兩個失敗都在 skills/ 與設計檔 frontmatter，規則上屬 build。
- adversary: 一個 sonnet reviewer，三項，結果如下：(1) 設計 §3 寫 `scripts/context.js` 匯出 `slice`，實際在 `lib/facts.js`，設計沒改（搬動有 CONTRIBUTING.md:20 的理由）→ 文件不一致，建議 build 補一句；(2) `lib/render.js:229` 註解「brief inlines the content (`pushContext`)」已過時，現在只內嵌該站的 slice → build 修註解；(3) 某站 slice 為空且沒有被截斷時，不產生 context 區塊也沒有 `add` 提示（`lib/render.js:836`），progress.md 已裁定保留，屬已知偏離，不算缺陷。這三項沒有另派 confirmer，因為第 (1)(3) 為已知事項、第 (2) 我已打開 :229 與 :972 確認屬實。

調度：1 個 reviewer（sonnet）；沒有派 verifier 與 mutator，因為帳本的任務列互相包含（任務 3 包含 5、6，5 包含 6），我在本階段自己驗證一張表，並以全套快速測試作為證據。

要退回 build 的清單：把 `skills/fankeel-survey/SKILL.md` 縮到 26600 位元組以內（或經使用者同意調高 `tests/skill-size.test.js` 的上限）；設計檔 frontmatter 的 `judgement:` 欄位去掉或改成測試接受的形式；修 `lib/render.js:229` 註解；設計 §3 補上 `slice` 在 `lib/facts.js`。

reads:
.fankeel/build/task-20261112T033902/suite.tap — 3 項失敗的完整輸出（行 26259、27109、45358）
skills/fankeel-survey/SKILL.md — 超過 26600 位元組上限，要縮
tests/skill-size.test.js — 上限的來源，行 45
docs/90-agent/plans/2026-11-12-survey-module-miss-design.md — frontmatter 的 judgement: 欄位
lib/render.js — :229 過時註解、:836 空 slice 行為

```json gate
{"plain":{"done":"跑了快速測試、docs-check，派一個 reviewer 讀碼，並確認主 session 只拿到 context.md 路徑。","result":"快速測試 7820 過、3 紅；其中 survey SKILL.md 超過位元組上限、設計檔 frontmatter 多了沒人讀的路徑，這兩項是本任務造成的，TODO.md is an index 是先前就紅。","decide":"要退回 build 修這兩項與兩處文字，還是仍進 audit。","risk":"沒有做變異測試；hooks/carry.js 的 payload 是否含事實行未檢查；共用工作樹有其他 session 的變更，docs-check 的其他提示來自他們。"},"questions":[{"header":"Verify→Audit","question":"Verify -> Audit | fankeel : survey 漏模組分析，驗證有兩項本任務造成的紅測試，怎麼走？","options":[{"label":"Go to Audit","description":"不建議：survey 的 SKILL.md 超過 26600 位元組上限、設計檔 frontmatter 違反 source.test.js，兩項測試會帶著紅進 audit。"},{"label":"Back to Build (Recommended)","description":"退回 build 修兩項紅測試與兩處文字，修完再 verify；清單在報告末段。"},{"label":"Stay in Verify","description":"留在 verify，例如先請使用者決定是否調高 skill-size 上限；目前沒有可在此階段修的文件頁。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}],"multiSelect":false}],"next":"Verify 有兩項本任務造成的紅測試，建議退回 build 修後再驗。"}
```
