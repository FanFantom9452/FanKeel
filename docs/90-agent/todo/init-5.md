---
label: init
title: init｜還沒草擬 task 層
description: 現在：交件聯鎖 11-16 落地後被管理專案零個宣告 task 層，init scout 的 suite 草稿只有 daily 與 nightly，Trovara 的 lint、typecheck、check:tokens 一直沒接上。 缺什麼：onboard.js 從專案 package.json 現成的 lint、typecheck、check:* 指令列出 task 候選，scout 併進 suite.json 草稿，使用者核可才寫入。 不補會怎樣：每個被管理專案都要使用者自己手寫 task 層，聯鎖繼續沒有真任務使用，寫法問題到 verify 才被發現。
state: ready
link: lib/onboard.js
accept: d55c894a1a29ef50960b074aa14a8a89d3a445bffc1112e9e5efe9b18327c4cc
---

來源：2026-11-27 判決（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md） [constraint-sink-video](../judgements/2026-11-27-constraint-sink-video.md)。使用者貼可乐AI实验室〈删掉注释！提升Vibe Coding效率，降低token消耗〉（youtube.com/watch?v=YFu_EjlTk_w），二手解說 Lauren Tan 的「約束下沉」。判官 pick：只做一件——init 幫被管理專案草擬 task 層。使用者在 ask human 選了判決假設的選項：從專案現成的 lint 與型別檢查指令草擬清單，看過按同意才寫入。

為什麼是這件（判決（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md） §5）：
- 交件聯鎖 11-16 落地至今，被管理專案零個宣告 task 層；沒宣告時 scripts/suite.js:497 只印 `task-check: no task tier`，build 照常派 reviewer，沒有提醒。
- Trovara 的 .fankeel/suite.json 只有 clean:false 與一條 daily vitest；typecheck、check:tokens、lint 三條指令早在 frontend/package.json:9、:10、:15。11-16 任務留下的 h1（records/2026-11.md:1857，Dispatch: user）一直沒做，條件 7 沒驗過（:1855）。
- init 草擬當初只因範圍延後（pyramid :341「不是這次必要」、rejudge :203「不在第一版」），records/2026-11.md:1854 用字是「放棄了」，判決（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md）照實列出；沒有實質反對理由。

要做（判決（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md） §6）：
1. lib/onboard.js 與 scripts/onboard.js：讀 <root>/package.json 與下一層 <root>/*/package.json 的 scripts，名稱等於 lint、typecheck 或以 check: 開頭的，各印一行 `suite task <dir> — npm run <name> — <path:line>`。test、build、含 format 或 fix 的不列。專案已有非空 task 時不印。
2. agents/fankeel-init-scout.md:71-74：drafts 多一種 `suite task …`，照抄 onboard.js 的行；草稿形狀多 "task": [...]。
3. skills/fankeel-init/SKILL.md:76-77：有 task 草稿時一句話說核可後會怎樣；.fankeel/suite.json 已存在時只併入 task 一鍵，其他鍵不動。
4. 使用者文件補一段（docs/01-guide/development.md:40-47 是 suite 段落，判官未親開）。

不做（判決（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md） pick 與 §4、§5）：
- 不產生或修改 eslint、tsconfig、ruff 設定；不寫 bans 列（four-slogans :336、:329 每列要有事故依據）。
- 禁用表外推成高危清單、目錄規約檢查、註解檢查三個候選都不採用。
- 全禁註解、寫入當下就擋、取代 linter 的拒絕維持；React 寫法（useEffect）仍歸專案 linter（threads-useeffect-taste :73、:75）。
- task 層不跑測試與 build（rejudge :237）。
- Python 的 ruff、mypy 指令形狀從設定檔推不出來，第一版要不要列成「找到設定、指令請填」由 design 定。

未查（判決（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md） §9）：scripts/onboard.js 怎麼走目錄只 grep 沒讀；init 對已有 suite.json 的專案重跑會不會再顯示 suite 草稿；verify 的 lint 只讀根目錄 ./package.json（skills/fankeel-verify/SKILL.md:75-81），Trovara 的 lint 在 frontend/ 下找不找得到。

判決裡的否定句與取捨（逐行對照 docs/90-agent/judgements/2026-11-27-constraint-sink-video.md）：
- :30 名詞換動詞，「註釋」→「讓讀者花 token 讀程式碼已經說過的話」；判決（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md）不把註解做成檢查。
- :38 候選 D「init 幫你寫好」就是本條；但只草擬指令清單，不起嚴格 lint 設定。
- :43 不要假設影片說了摘要以外的話：本條只依使用者貼的摘要，沒看影片。
- :45 「AI 用 React `useEffect` 等易出 bug 的功能」的封殺仍歸專案 linter，不進本條。
- :61 「不准用 disable 註解繞過檢查）」：implementer 這條規則本條不改。
- :81 影片的 token 節省不要估：fankeel 沒有數字可驗，本條不拿它當理由。
- :105 「5. suite.json 與 ban-check 現況、能不能對別的專案跑 — answered」：本條不動 ban-check。
- :119 使用者選的選項：從專案現成的檢查指令草擬好清單，看過按同意才寫入。
- :125 未選的選項「你貼的這支影片，fankeel 這次不加新功能」不採用。
- :133 「禁掉容易寫錯的寫法」已有禁用表，本條不擴充。
- :196 借的做法「把要自己動手才有，改成預設列好、不要的才劃掉」。
- :208 判決（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md）給的標題「init 草擬 task 層｜接專案時把現成的 lint 與型別檢查列成每任務檢查」，因標題上限縮短。

判決（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md）全貌（第一輪冷讀補上的背景）：
- 題目：使用者要「深度分析，看看 FANKEEL 可以參考甚麼」。原演講 youtube.com/watch?v=O_zcc6Xl12g 就是 Lauren Tan〈All code is slop〉；seen.js 找不到這支影片（near: O_zcc6Xl12g、ZZ19zhYnDKY），本條落地時要把它記進 seen。判官沒重跑 seen.js find，pipeline.md 只 grep 過，plain-language.md 沒讀。
- 名詞換動詞：「資料夾結構」→ 讓 agent 不用讀 prompt 也能猜到檔案該放哪；「Lint 牢籠」→ 讓違規在交件那一刻由程式退回。換完之後問題不在 lint 夠不夠嚴，而在「誰負責把檢查接上」。
- 五條主張的現況（判決（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md） §2）：
  - 核心「約束下沉」：fankeel 自己的流程已有，被管理專案有機制、沒人用；63 條注入規則裡 hook 強制 7、script 強制 4、跑了才查 12、只有文字 40（verify-11.md:18）。
  - 1 封殺高危功能（部分）：bans 目前只擋 writeSession(、renameSync( 兩條（.fankeel/suite.json:11-24）；ban-check.js 用 --root 讀該專案自己的 suite.json；Trovara 沒有 bans；沒有教使用者加列的頁。
  - 2 結構即上下文（04:49，部分，走更硬的路）：計畫的 Files 區塊點名路徑，init 第 6 步逐列核可目錄職責，map.md 有 50 列目錄職責；import 邊界交專案 linter。
  - 3 禁用 99% 註釋（規則是文字）：implementer 規則在 agents/fankeel-implementer.md:87-91，是 prompt 文字不是程式檢查；reviewer 讀新增註解但沒有「重述程式碼」一類；程式只管跳過檢查的註解（lib/lenses.js:136）。全禁的拒絕理由是「與本 repo 註解寫為什麼的慣例相反」。
  - 一鍵初始化（沒有）：scout 只認 CI 裡 test／pytest／e2e 的 run: 行（agents/fankeel-init-scout.md:34-38）；scripts/onboard.js 與 lib/onboard.js 對 suite、lint、package.json 零命中。
- 已判、已落地：pyramid 做了交件聯鎖，跳過檢查註解列到 gate；rejudge 定了擋／列分級與跳過檢查註解分級，Trovara 五條檢查是 npm run lint、npm run typecheck、npm run check:tokens、uv run --extra dev ruff check src、uv run --extra dev mypy src；four-slogans 只做口號 3，禁用表已落地（scripts/ban-check.js，ead75cb5b、174b01f8c）；2026-11-11 agent-token-cost 做了 token 的四處改動。第一版已落地，fankeel 自己的 task 層在跑（.fankeel/suite.json:8-10）。
- token：usage 按 requestId 記，不連到哪一次 Read；工具回傳只記字數；註解行佔比 20.2%／21.84% 是行數，不是 token。影片說的 Grok Bot 與 Cursor 成本下降無從驗。
- 照舊不動：禁用表 30 天檢討（four-slogans :346，verify-11，12-25）。口號 2 與口號 4 這支影片沒碰。
- 三份前判的 would flip 都指向同一個前提：要有一個被管理專案真的在交件時跑檢查（four-slogans :118、threads-useeffect-taste :75、rejudge :81-82）。
- 長期方向：fankeel 長成整套 suite。這仍是「交給外部工具」的判定：規則內容留在專案 linter，fankeel 只確保它每個任務都被跑到。設計照使用者偏好從使用者出發：使用者就是你，接專案或重跑 init 時；今天有 lint 的被管理專案只有 Trovara 一個。
- 借的兩個做法：退休金自動加入（預設加入、不要的才退出）；交屋機電驗收（變成接專案那一步的固定一列，沒測過不交屋）。白話版比喻是煙霧警報器：線路 11-16 拉好了，電池（task 層）沒人裝。
- 抽查更正：verify-11 是 blocked 等 12-25，不是「Not built」；threads-useeffect-taste 的 pick 在 :69，不在 :162；lib/plantasks.js:537 是 reviewer 的派工文字。
- would flip：docs/03-decisions/2026-11-16-task-check.md 寫明 init 草擬永久不做並附實質理由 → pick 改成只記 seen；Trovara 開 task 層後出現 rejudge :81-82 說的誤擋 → 先修分級，草擬延後。
- 問人：reason 是 Trovara 的安排檔案裡看不到。第一選項 pro：重跑 init 就看到列好的清單，以後接新專案也一樣；con：要等草擬功能做完，清單可能多列或少列。第二選項（自己手寫先試跑，pick 變成不加新功能）沒選。
- 未查：Trovara 的 git status 與後端 lint 設定。

第二輪冷讀剩下的缺口多半是判官自己的流程（delegated、checklist、workflow 截斷），另有各主張的細部引文、未選選項的 pro／con、兩組註解行數。這些不影響做法，動手前讀判決（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md）全文 §2–§9。

2026-11-29 重寫三段時的現況：要做的 1–3 已在 10a8c464a 落地——lib/onboard.js 與 scripts/onboard.js 印 `suite task …` 行並有 --write-task，agents/fankeel-init-scout.md:74 與 skills/fankeel-init/SKILL.md:77 已改；舊完成條件 1–3 由 tests/onboard.test.js:150、:159、:182 三個測試釘住，現在都綠。還沒做的是：使用者文件（docs/01-guide/development.md 的 suite 段落沒有提 task 草稿與 --write-task，grep write-task 0 處），以及舊完成條件 4 的 Trovara 真實驗收。

2026-11-29 補（修正 seen 一項）：原演講不用再記進 seen——`node scripts/seen.js find youtube.com/watch?v=O_zcc6Xl12g` 報第一次看 2026-11-15、最近一次 2026-11-25（11-15 rejudge 與 11-25 four-slogans 兩份前判的 sources: 行），`node scripts/seen.js find youtube.com/watch?v=YFu_EjlTk_w` 也報 2026-11-27（docs/90-agent/judgements/2026-11-27-constraint-sink-video.md）。判決全貌那段說 seen.js 找不到，是判官沒重跑 find；上一版要做的與驗收裡的 seen 項因此拿掉。

## 要做的
- docs/01-guide/development.md — suite 段落（:40-47）補一段：init 從專案 package.json 的 lint、typecheck、check:* 草擬 task 層，使用者核可後由 onboard.js --write-task 只併入 task 一鍵
- skills/fankeel-init/SKILL.md — Trovara 重跑 init 時照 :76-77 顯示 task 草稿，草稿含 npm run lint、npm run typecheck、npm run check:tokens；核可後 Trovara 下一個 build 任務的紀錄有 task 檢查判定，同時補上 11-16 的條件 7

## 驗收
- measure: count-matches write-task docs/01-guide/development.md >= 1
- user: skills/fankeel-init/SKILL.md 「Trovara 的 task 草稿同意寫入」

## 不算完成
- skip: tests/onboard.test.js
- touch: scripts/ban-check.js

驗收改過：2026-11-29 改成三段驗收；1–3 已落地，剩文件、seen 與 Trovara 實測

驗收改過：2026-11-29 seen 已記有原演講與本影片，拿掉 seen 項與它的 measure
