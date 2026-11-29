---
judged: 2026-11-29T09:21:16.048Z
model: fable 5.2
agent: fankeel-judge
task: "第二批每輪注入縮減：刪改 reader 判為模糊原則的注入文字（站規則、ALWAYS、表頭），前後各跑 eval"
session: 728e91cb-db68-4771-a7ae-8ae037ccd3a0
stage: design
human: no
---

# verify 站「Check that what you claimed to change did change.」刪、改寫或留？

## Question

verify 站「Check that what you claimed to change did change.」刪、改寫或留？
related: docs/90-agent/judgements/2026-11-26-todo-skill-injection.md, docs/90-agent/judgements/2026-11-29-inject-verdicts.md, docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md, docs/90-agent/judgements/2026-11-29-inject-regression-eval.md

## Question

lib/stages.js:340，verify 站本站規則。verify 是受控站：只進 fankeel-brain 的 brief。約 50 bytes。

選項：刪／改寫（附新文字）／留。共通背景、語料、答案條件與格式在 F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md，先讀。

## Background

- 第二載體：同站輸出模板 lib/stages.js:357 `- <what you claimed> — held / did not hold`。skills/fankeel-verify/ 裡找不到同一句。
- inject-cut-or-segment.md:147 把它列為「只在每輪規則、skill 裡沒有，不能直接刪」——那份判決只看了 skill，沒提模板。
- enforcement.md:61 verify.1：none — prose only。
- 要從語料查（子 agent 語料為主）：verify 回報裡 `held / did not hold` 列出現的次數與內容；有沒有 verify 宣稱改了、其實沒改而被抓到（或沒被抓到、之後出事）的紀錄。

## Paths to read

- F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/skills/fankeel-verify/SKILL.md
- F:/ymlab/fankeel/.fankeel/build/ask/corpus-subagents.tsv

## Answer

pick: 刪 — 拿掉 lib/stages.js:340 整句「Check that what you claimed to change did change.」；同站模板列 :357 與 skill 原樣不動。
why: 第二載體存在而且每次同行：106 個 verify 站代理的 transcript（10-30 到 11-29）裡，規則與模板列 106/106 同在第 2 行的注入，106/106 讀了 fankeel-verify/SKILL.md（:361 有模板副本，:59 寫「An agent finished 要看 VCS diff，代理的報告不算」）。
  做事的是模板列不是這句：96 到 103 個寫了填好的列（339 列，其中 68 列 did not hold，分在 44 個 transcript）；0/106 引用或改述這句；lib/gatereport.js:35 解析模板列，這句沒有任何程式或測試讀它。
  沒有事故紀錄：287 個主 session 的 809 則使用者親手訊息裡，「說改了其實沒改」的糾正 0 則（17 個候選全不是）；這句 08-21 初版就在，之後兩次改字都沒提事故。
  先前「不能直接刪」的前提（skill 裡沒有；沒看模板）不成立：a53a88445 的 :345 確實是這句，但模板列同塊注入，skill 也有副本。
  讀者有一處不符：主 session 讀者說 41 個注入 session 只有 1 個填過列、did not hold 0 列；我重數（含工具輸入）是 7 個、44 列 held、2 列 did not hold。
would flip if: 這一批同時改到模板列 :357 或 SKILL.md:49-61 那張表（載體沒了）→ 留。
  刪後接下來約 20 個 verify 站代理的最終報告，有填列的比例明顯低於現在的 95/106，或出現 did not hold 的比例明顯低於 44/106 → 加回並改成改寫。
unread: nothing（brief 點名的四個路徑都有讀者讀；vague-common.md 34 行我自己讀完）
delegated: lib/stages.js、lib/render.js（:243-271 一段）、lib/gatereport.js、tests/、enforcement.md:61、git log — sonnet；skills/fankeel-verify/SKILL.md 與 agents/fankeel-verifier.md 全檔、agents/fankeel-brain.md 與 agents/fankeel-reviewer.md 只 grep — sonnet；四份 related 判決、design.md、docs/90-agent/records、docs/99-archive — sonnet；corpus-subagents.tsv 全 7898 個掃過、V=106 逐檔計數 — opus；corpus-subagents.tsv 抽 6 個讀行為 — sonnet；corpus-500.tsv 287 個計數 — sonnet；corpus-500.tsv 287 個找使用者糾正 — sonnet
checklist: 1 規則與模板原文、bytes — answered（:339-346 八條；這句 49 bytes、注入約 54；本站 1449/1750）
  2 受控站誰收到規則與模板 — 部分 answered（讀者沒讀 controlBlock；語料補上：106/106 代理的第 2 行同時有規則與模板。受控時主 session 收不收模板，沒查）
  3 誰釘住這句 — answered（只有 enforcement.md:61；tests/enforcement.test.js:27 以站名加索引為鍵）
  4 有沒有程式檢查 held 列 — answered（lib/gatereport.js:35、:116-118）
  5 何時為何加入 — answered（句子 a2930da39 08-21，模板列 3dfad645f 08-22，都沒提事故）
  6 skill 的同義句與模板 — answered
  7 agent 檔 — 部分 answered（verifier 全讀；brain、reviewer 只 grep）
  8 四份判決 — answered
  9 design 候選列 — answered（design.md:17 已寫「刪」）
  10 V 的大小與日期 — answered（106，全是 fankeel:fankeel-brain）
  11 第二載體讀取次數 — answered（Read SKILL.md 106/106；Skill 呼叫 0）
  12 填列次數與內容 — answered
  13 抽樣行為 — answered（6 個，3 個沒排除照抄）
  14 主 session 注入與填列 — answered，數字經我更正
  15 使用者糾正 — answered（0 則）
  16 倉庫內事故紀錄 — 部分 answered（records 與 archive 查了；CHANGELOG.md 不存在；TODO 清單沒查）
  cold read: 不適用（ask human: nothing，沒有題目可讀）
ask human: nothing

## 白話

建議把這句刪掉，底下那格「你說改了什麼 — 成立／不成立」的填寫欄留著。
這像表單上方印一句「請確認你填的是真的」，下面又有一格一格要逐項打勾的欄位：真正讓人去核對的是欄位，不是那句話。
過去一個月 106 次驗收，這句話和填寫欄每次都一起送到，驗收手冊每次也都有讀；九成以上照欄位填了，共 339 列，其中 68 列填「不成立」，也就是真的抓到東西。沒有任何一次引用過這句話。
翻了 287 個對話裡你親手打的 809 則訊息，沒有一則在抱怨「說改了其實沒改」。
沒做到的：沒有刪前刪後的對照實驗；主對話只有 287 個，不到 500。刪了之後要回頭數一次填寫比例有沒有掉。

## Summary

### 結論怎麼來的

這句與模板列是同一件事的兩種寫法：句子叫代理「去核對」，模板列叫代理「把每一項宣稱寫成一列並判成立或不成立」。語料顯示模板列被照做、被程式解析，句子沒有任何被引用或被讀取的痕跡，所以刪句子、留模板列。

省下的量很小：verify 是受控站，這句只進 verify 站代理的 brief，約 54 bytes 一次，不是每輪。本站規則塊 1449/1750，沒有上限壓力。這次刪的理由是「沒有判準、沒有東西讀它、義務已有兩個更具體的載體」，不是省 bytes。

### 各讀者找到什麼

程式（sonnet）
- `lib/stages.js:339-346` 是 verify 的八條規則，`:340` 是這句；`:351-361` 是模板，`:357` 是 `- <what you claimed> — held / did not hold`。
- `lib/gatereport.js:35` `const CLAIM = /^- (.+) — (held|did not hold)\s*$/;`，`:116-118` 把它推進 `parts.claims`，`:55` 的 LISTS 有 `verify: ['claims']`。模板列有消費者，句子沒有。
- 釘住句子的只有 `docs/90-agent/reference/enforcement.md:61`（`verify.1 | Check that what you claimed | none — prose only`）。模板列另有 `tests/gatereport-decisions.test.js:44-54`、`tests/render-gate-plain.test.js:22`、`tests/fixtures/focus-station.js:107`。
- 歷史：句子 a2930da39（2026-08-21，初版紀律）加入，9eebc2fe6（09-07）與 a1f9b8b88（10-29）改字；模板列 3dfad645f（08-22）。沒有一個 commit 提事故。
- 讀者沒讀 `controlBlock`，所以「受控時主 session 收不收模板」沒有答案。

skill 與 agent 檔（sonnet）
- `skills/fankeel-verify/SKILL.md:361` 有模板列的副本（brief 背景寫「skill 裡找不到同一句」：句子確實沒有，但模板在）。
- `SKILL.md:59` `| An agent finished | the VCS diff | the agent's report |`；`:56` `| Bug fixed | the original symptom retested | the code changed |`；`:44` `Check the output actually confirms the claim`；`:14` `Done when every claim has a row with the evidence beside it`。這幾列比被判的句子更具體。
- `agents/fankeel-verifier.md:21-24` 要求自己跑檢查，不信任務回報。

判決與紀錄（sonnet）
- `design.md:17` 候選列 D 已寫「刪」，載體欄寫同站模板。
- `inject-verdicts.md:148`：事故後才加的 verify 規則是分母那條（verify 5，fee1e5c9f），不是這句；這句沒有失敗紀錄。
- `docs/90-agent/records` 有 297 份 verify 紀錄，87 份含 did not hold，180 份含 `— held`（我重數相符）。例：`records/task-20261129T020731/verify.md:16-19` 三列 did not hold。

子 agent 語料計數（opus）
- 7898 個全掃，V = 106，全是 `fankeel:fankeel-brain`，10-30 到 11-29；每週 8、27、33、19、19。句子在第 2 行，是 `SubagentStart` 的注入，不是 brief 正文。
- 模板列同在前 15 行：106/106。Read `fankeel-verify/SKILL.md`：106/106；Skill 工具呼叫 0。
- 填好的列：96 個 transcript，339 列（271 held、68 did not hold）。最終報告有列的 95/106；11 個沒有，其中 4 個沒寫報告檔。
- did not hold 之後的建議去向：回 build 25、去 land 11、去 audit 4、其他 4。讀者自己標 INFERRED：多數是檢查沒過（套件紅、重拍、文件不符），少數是「宣稱做了其實沒做」，例 `agent-a39337fc4b26ac544.jsonl:75`「C 組：樹對話框右側顯示定義 — did not hold（沒做）」。

子 agent 行為抽樣（sonnet）
- 6 個樣本全部寫了 held 列，全部重跑或重讀了東西；2 個用 git diff 或 git show，另 3 個（11-13、10-31、10-30）沒排除照抄 build 報告。
- 全 V：助理自己的文字出現 claimed to change、what you claimed 的 0/106；有列的 103/106（與上一位的 96 口徑不同：這位把對話文字也算）；跑過 git diff 或 git show 的 88/106。

主 session 計數（sonnet）
- 287 個（不足 500）。含這句的 43 個，41 個是每輪注入，10-12 到 11-18；10-20 之後只有 5 個。
- 到過 verify 的 152 個裡，載入 skill 的 22 個（19 個 Skill 呼叫、3 個 Read），約 14%。

主 session 使用者糾正（sonnet）
- 809 則親手訊息，兩輪關鍵字共 17 個候選，真正是「說改了其實沒改」的 0 則。最接近的 `a53a88445...` 不是；`a53bdce9:734` 是從錯的根目錄讀佇列，不是假完成。

### 抽查結果

- `lib/stages.js:340`、`:357`、`lib/gatereport.js:35`、`:116-118`、`SKILL.md:44`、`:59`、`:361`、`records/task-20261129T020731/verify.md:16-19`：都與讀者所說相符。
- `agent-a43a006898b48d9d8.jsonl:59`（did not hold 列）、`agent-a2699dfedca1f09fc.jsonl:61`（git show）與 `:73`（held 列）、兩檔第 2 行同時有規則與模板：相符。
- `5e8287f4` 第 744 行四列 held、`a4e0e54f:86`「你確定我們沒有改嗎?」是問句：相符。
- 不符一：主 session 讀者說 41 個注入 session 只有 1 個有填列、0 列 did not hold。它只數助理文字裡以 `- ` 開頭的行。我用同一份清單重數助理行（含工具輸入）：7 個 session、44 列 held、2 列 did not hold（`0a472fe9:1155`「p16/p17 重複 — did not hold」）。其餘 34 個有沒有寫 verify 報告，我沒查。
- 不符二：判決讀者說這句「9eebc2fe6 進來」；`git log -S` 顯示 a2930da39（08-21）就有，09-07 只是改字。
- `git show a53a88445:lib/stages.js` 第 345 行確實是這句，所以先前判決說的「verify :345」就是它。

### 刪的時候要一起動的

- `tests/enforcement.test.js:27` 以 `站名.索引` 加規則前五個字為鍵，`:43-55` 兩個測試會比對。刪掉索引 1 之後，`enforcement.md` 的 verify.1 那列要刪，verify.2 到 verify.7 要改成 verify.1 到 verify.6，否則測試紅。
- 模板列 `:357` 與 `SKILL.md:361` 不動；`gatereport.js:35` 靠它。

### 沒查、沒做到的

- 沒有刪前刪後的對照；現有 eval 沒有任何 grader 碰 verify 的宣稱列，所以 eval「同等或更好」證明不了這一刀安全。可量的替代指標是上面兩個比例（95/106、44/106）。
- 填 held 的列事後有沒有被證明是錯的，沒查。
- 主 session 語料 287 個，不足 500；1500 字以上的使用者訊息被排除。
- TODO 清單沒查；`CHANGELOG.md` 不存在。
- 讀者的暫存檔被 guard 擋下，V 清單沒存檔，每一步都重掃。

### 順帶看到、不在這題範圍

`lib/gatereport.js:35` 的樣式要求行尾緊接 held 或 did not hold。實際報告常在後面接說明，例 `records/task-20261129T020731/verify.md:16`「— did not hold：沒有在 HEAD 重跑…」。這種列對不上樣式；gate 頁怎麼處理對不上的行，我沒查。

### 相關檔案

- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/gatereport.js
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/skills/fankeel-verify/SKILL.md
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/docs/90-agent/reference/enforcement.md
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/tests/enforcement.test.js
- F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/workflow-ask-3.js
- F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/context.md（新增三筆：gatereport.js:35、enforcement.test.js:27、SKILL.md:59）
