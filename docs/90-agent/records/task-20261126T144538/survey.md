- do now：dedup-1 規則文字去重｜標為刻意保留；station-ui-26 閘門頁｜點擊區補到 44x44；guard-22 guard｜當掉時擋下；why-3 why.js｜多個詞要全部命中；why-4 why.js｜沒有依檔案彙整的排序；judge-10 判決｜沒記參照哪幾份舊判決；judge-11 判官｜搜漏了沒有記下；ask-7 ask｜提問前不查舊判決；render-13 render｜a11y 沒查控件名稱；render-14 render｜字只放大到 125%；render-15 render｜截圖只模擬寬度和主題；sessions-5 sessions｜Stop 提醒誤算錯誤；mod-2 mod｜strict 型別警告；foreign-model-3 外部模型量測｜只認 Claude；hooks-3 文件｜釘版本的句子要重量；pane-33 Pane TODO｜其餘畫面沒畫；station-ui-25 手機 /m 離開列｜大字下溢出；test-19 測試｜整套太慢，等閒時重量

結論：70 條全部對過一遍，你答完上一輪的三題後，18 條可以現在做；另外 Pane 的本輪 TODO 在 Tasks 和 TODO 兩個分頁各列一次，使用者已定義：TODO 分頁看全部條目、從總覽跳過去，Tasks 分頁放這次帶進來的 TODO 和任務。使用者選了 Go to Plan。其餘在等事件或照舊觀察。我派了 10 個 `fankeel-reader`（讀檔用的唯讀 agent，模型 sonnet）分組重查，並自己抽查了其中 20 處引用的行號。

> fankeel map — 3611 markdown files, 52 planned, not built, 907 retired, 1209 undeclared（HEAD 6bf3771f6）

> fankeel survey — 4786 files, matching: patrol, donowproblem
> source: git
> skipped: 3 over the size cap, 1670 with no pattern for their extension

entries: 70 listed, 70 in TODO

## Ready

- ask-4 ask 截圖｜事後查不回 — 已開 lib/profile.js:47（`judge.images` 三值）、lib/gatepage.js:22，判決 107、108 的 A1–A14 都已落地 — waiting on 實機驗收（真截圖跑一次 /fankeel-ask，三種值各試一次），移到 Blocked
- ask-7 ask｜提問前不查舊判決 — skills/fankeel-ask/SKILL.md:108 只在問「為什麼」時跑 why.js，沒有 `related:` — do now
- compact-9 濃縮｜不保留使用者糾正 — hooks/compact.ts:60 已保留使用者糾正，tests/compact.test.js:300 有測試 — waiting on 下一次由這個 hook 觸發的濃縮
- dedup-1 規則文字去重｜只比整份記憶檔 — scripts/memory-check.js:221 已有 `--rules`；使用者選「標為刻意保留」，用 memory-check.js 的 judgeRule（:229）把 design skill 與 implementer 那一對段落寫進 .fankeel/audit.json 的 judged，理由是兩邊讀者不同，然後關掉條目 — do now
- foreign-model-3 外部模型量測｜只認 Claude — lib/bench.js:760 已有外部模型那一組（commit 876d10aa2），還缺安全初篩題庫；和 :20 的使用者原話不衝突 — do now（只做題庫和假 runner 測試，實跑要等裝好 ollama）
- guard-22 guard｜當掉時放行還是擋下 — grep 不到 onFailure，沒有 hook 設過；使用者選「只有 guard 擋下」：只在 .claude-plugin/plugin.json 的三處 guard.js（:142、:164、:175）設 onFailure: block，並加測試釘住 — do now
- hooks-3 文件｜釘版本的句子要重量 — hooks/stop.js:71 仍寫 CLI 2.1.319 — do now（先量 stop.js 與 subagents.md 兩處）
- judge-10 判決｜沒記參照哪幾份舊判決 — scripts/judge.js:109 的 HEADER 沒有 `related:` — do now
- judge-11 判官｜搜漏了沒有記下 — agents/fankeel-judge.md 沒有 `missed:`（grep 無命中）— do now
- mod-2 mod｜strict 型別警告 — reader 實跑 `claude plugin validate . --strict` 得到 116 條警告，和條目相符；docs/01-guide/development.md:15 沒有 `--strict` — do now（量大，可切兩批）
- pane-33 Pane TODO｜其餘畫面沒畫 — render 審查回 fix，原因是 328 寬的固定 SVG（hooks/pane-svg.ts）— do now
- pane-34 Pane TODO｜survey 開著卻空白 — hooks/pane.ts:832 的 GATED、tests/pane-todo.test.js:157 都在 — waiting on 使用者重開 Claude Code 後實機看一次
- pane-35 Pane 本輪 TODO｜點不開 — hooks/pane-survey.ts:43 已先用 id 查 — waiting on 同上的實機驗收
- render-13 render｜a11y 沒查控件名稱 — lib/probes/a11y.js 只有六項檢查，沒算 accessible name — do now
- render-14 render｜字只放大到 125% — lib/probes/stress.js:29 只設 20px 一級 — do now
- render-15 render｜截圖只模擬寬度和主題 — scripts/render.js:596-599 只送尺寸與 media 兩種 CDP 指令 — do now（先接 prefers-contrast 一種）
- sessions-5 sessions｜Stop 提醒誤算錯誤 — scripts/sessions.js:320 把每一項 hookErrors 都算成錯誤 — do now
- station-ui-12 station 新 bundle｜沒重拍 — Shell.tsx:85 原始碼已改，但 28888 跑的是舊 dist — waiting on station 重啟後重拍
- station-ui-24 盤點五頁面｜render 沒到 ship — 這條是匯總，要等 12 與 26 收完 — waiting on 同一次重拍
- station-ui-25 手機 /m 離開列｜大字下溢出 — Mobile.css:63 已設換行，但 stress 仍報溢出，元素還沒查出 — do now（先用 `--stress` 重現）
- station-ui-26 閘門頁｜點擊區不足 44x44 — Work.css:10 把手寬 4px，GatePage.tsx:578 的 input 是 13x13；使用者選「讓 input 蓋滿選項」：照 Mobile.css 的做法讓透明 input 蓋滿 44px 高的選項列，把手用偽元素放大命中區 — do now
- station-ui-27 Now 選項 radio｜高 42px — Now.css:111 從 11-20 起已是 44px — waiting on 重拍後的 a11y 掃描確認
- survey-8 盤點 gate｜只給 md 無頁 — lib/stages.js:896 已要求印 gate 頁網址，GatePage.tsx:492 已列出本輪 TODO — waiting on 這一輪 gate 頁上實際點一次
- verify-11 禁用寫法表｜自己先開 task 層 — .fankeel/suite.json:9 已跑 ban-check.js，四項都已落地 — waiting on 2026-12-25 的 30 天檢討
- why-3 why.js｜多個詞要全部命中 — scripts/why.js:169 用 `--all-match`，沒有「任一叫法」— do now
- why-4 why.js｜沒有依檔案彙整的排序 — scripts/why.js:54 只有 LIMIT，沒有 `--files` — do now

## Needs a decision

- 新問題，還沒立條目｜Pane 的本輪 TODO 在兩個分頁重複 — hooks/pane-status.ts:1036 在計畫還沒有步驟時，於 Tasks 分頁畫「本輪 TODO k/n」（picksBlock，讀 registry 的 entry.todo，帶 ●/○ 完成記號）；hooks/pane-status.ts:597 的 TODO 分頁從 survey 報告寫出 gate 那刻起，以「survey 挑的這輪任務」列出同一批條目（surveyBlock，全部是 ○），hooks/pane.ts:857 讓它在之後每一站都還在。所以從 survey gate 到 plan 寫好之間，同一批條目同時出現在兩個分頁，名稱又不同。對過的 Pane 條目都沒有講這件事：pane-33 講 pane-todo 頁少拍的狀態，pane-34 講 survey 時 TODO 分頁空白，pane-35 講條目點不開 — do now。使用者在 gate 自己寫了定義（原話：「不然就是 TODO 可以查看所有的這樣 從 OVERVIEW 跳轉過去的功能 然後 TASKS 是這次包含進來的 TODO 還有任務」）：TODO 分頁是看全部條目的地方，從總覽跳過去；Tasks 分頁只放這次帶進來的 TODO 和計畫步驟。plan 先立條目，再和「Pane TODO｜其餘畫面沒畫」排在同一組
- away-15 away｜離開時改成拒絕後繼續 — hooks/gate.js:445 仍只有 gate.away，grep 不到 denyInsteadOfPrompting — needs the user（這次的問題放不下，留到下一輪）
- design-21 全部設計提煉總整｜待討論 — 判決在，程式沒動 — needs the user（留到下一輪）
- land-23 任務卡｜格式、架構圖、分層 — 卡片格式表已落地（commit 0d660d71e）；lib 裡沒有 renderSvg，架構圖還沒做 — waiting on 架構圖任務 task-20261125T045906 落地

## Blocked

- agent-4 Code Mode｜推出後再測 — 上游條件是 Code Mode 開放到 -p 或 Desktop，這次沒有新消息 — waiting on Code Mode 開放（日期改成 2026-11-26）
- audit-1 Trovara 文件｜等新機器再搬 — 條目最後一筆仍在等，repo 裡沒有換機器的紀錄 — waiting on 換新機器（日期改成 2026-11-26）
- build-17 knip｜未用 export 檢查關著 — node_modules/knip 不在，沒辦法重量 — waiting on knip 認得 CJS namespace（日期改成 2026-11-26）
- chartroom-1 chartroom｜改動還沒補回上游 — Chartroom 的 git log -1 仍是 77bef70 — waiting on 使用者說要獨立出去（日期改成 2026-11-26）
- test-19 測試｜整套太慢，等閒時重量 — reader 數到 6 個 node.exe，已在個位數（11-24 是 9 個）— do now，移到 Ready（開跑前再數一次）

## Watch

orient 列的 28 個時間點都不滿 60 天，所以沒有一條是過期的，36 條全部照舊。
- audit-10 測試｜serve 重啟測試偶發紅 — keep
- await-15 測試｜await 閘門頁偶發紅 — keep
- away-5 auto mode 硬停｜沒實測紀錄 — keep
- away-14 離開時｜MCP 伺服器詢問沒人接 — keep
- design-18 設計走查｜缺漏留言待量 — keep
- entry-1 多平台交付｜等第二平台再定 — keep
- entry-4 station 圖｜gate 標記未實測 — keep
- explain-2 講解影片｜等發版需要時再做 — keep
- flaky-1 測試｜reviewcheck 偶發紅 — keep
- flaky-3 測試｜inject 髒檔偶發紅 — keep
- flaky-4 測試｜task-worktree 偶發紅 — keep
- flaky-5 測試｜serve 整套下偶發紅 — keep
- flaky-6 station｜加入測試偶發紅 — keep
- test-1 測試｜整套偶有重跑就好的紅 — keep
- test-8 測試｜三個失敗原因未查明 — keep
- test-14 測試｜整套才紅的兩個測試偶發 — keep
- foreign-model-4 別家訂閱工具｜Codex 觀望 — keep
- foreign-model-5 Gemini 訂閱｜不准程式接 — keep
- guard-23 guard｜skill 載入指令沒擋 — keep
- plugin-2 plugin｜沒宣告最低版本 — keep
- model-3 主控 agent｜模型沒對照過 — keep
- pane-18 Pane｜monitor、workflow 沒列 — keep
- pane-21 Pane｜Desktop 實機沒點過 — keep
- pane-30 Pane｜遠端 chip 沒反應 — keep
- station-ui-21 k-ready 計畫｜第三項沒做 — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收 — keep
- record-7 機器層設定｜換電腦時帶不走 — keep
- record-8 跨專案習慣｜記在單一專案 — keep
- render-2 渲染審查｜UI-TARS 還沒試成 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔 — keep
- stall-1 整機卡頓｜同步監看暫存檔 — keep
- station-99 跨電腦讀檔｜沒指南沒實測 — keep
- station-103 station｜等版面重新設計任務 — keep
- survey-1 survey｜只認得內建的幾種語言 — keep
- survey-2 survey｜graphify 還不能接 — keep
- tour-2 station 導覽｜已移除待重做 — keep

- modules: skills/fankeel-ask/SKILL.md — touched — exports: none（ask-7 要加 `related:` 規則）
- modules: skills/fankeel-survey/SKILL.md — not touched — 只把 why.js 當指令提到
- modules: scripts/record.js — not checked
- modules: skills/fankeel-build/SKILL.md — not touched — 只把 render.js、why.js 當指令提到
- modules: agents/fankeel-mockup.md — not touched — 只提到 render.js 的指令
- modules: agents/fankeel-render-reviewer.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not touched — 只提到 render.js 的指令
- modules: lib/benchcap.js — not checked
- modules: lib/drift.js — not checked
- modules: scripts/bench.js — touched — exports: runnerJob（foreign-model-3 的題庫要接上它）
- modules: docs/01-guide/profile.md — not checked

planned, not built: 52 頁 design-intent，沒有一頁跟本輪這 15 條有關
not found: none
picks owner: Tasks 分頁的 picksBlock 是 2026-11-24 加的（commit 271c1e181），TODO 分頁的 surveyBlock 是 2026-11-25 design-2 加的；docs/90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md:83 當時把 survey 塊放在 Tasks 分頁的本輪 TODO 上方，後來搬進 TODO 分頁時沒有拿掉 Tasks 那一份
unknown: 有兩份判決 reader 沒有全文讀完（qmd-local-search 只讀了第七節，semantic-dedup-rules 只看了標題），所以 why.js 那一組的細節要在 plan 對回判決原文
skipped: 1670 個檔沒有可解析的宣告寫法，3 個檔超過大小上限；這輪要查的是 TODO 條目，不是掃宣告，所以沒有派人去讀
users: docs/02-architecture/users.md
scale: none — 這輪沒有新畫面；Pane 那一題只改既有分頁裡畫哪一塊
considerations: stops=none; away=n; neighbours=none
branch: none
class: architectural — 這次盤點的路線已經定好，而且 render-15 會在 render.json 加新的鍵，其他檔案會讀到它
route: unchanged

reads:
docs/90-agent/judgements/2026-11-26-qmd-local-search.md — why.js 與判決參照那五條的上游原文，第七節列出順序
docs/90-agent/judgements/2026-11-26-mobile-agent-testers.md — render 三條的上游原文
docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md — 規則去重的上游原文，reader 只看了標題，plan 要整份讀
docs/90-agent/judgements/2026-11-23-ask-image-retention.md — 判決 107，ask 截圖保留的上游原文
docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md — 判決 108，ask 截圖保留重判
docs/90-agent/judgements/2026-11-25-other-model-experiment.md — 外部模型量測的上游原文
docs/90-agent/judgements/2026-11-25-other-cli-subscription.md — 別家訂閱工具的上游原文
docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md — 本輪條目引用的借鏡判決
docs/90-agent/judgements/2026-11-26-threads-adr-restart.md — 本輪條目引用的判決
hooks/pane-status.ts — picksBlock（:517）與 surveyBlock（:593）兩處列出本輪 TODO，:1036 決定 Tasks 分頁何時畫

```json gate
{
  "plain": {
    "done": "我照你上一輪的三個答案改了報告，並查了 Pane 的兩個分頁各從哪裡讀出本輪 TODO。",
    "result": "現在 18 條可以進 plan；Pane 的本輪 TODO 在 Tasks 和 TODO 兩個分頁各列一次，因為 Tasks 那一塊是 11-24 做的，TODO 分頁是 11-25 加的，加的時候沒拿掉舊的。",
    "decide": "你要決定本輪 TODO 在哪一站歸哪個分頁，以及要不要帶著 18 條進 plan。",
    "risk": "兩份判決 reader 沒有全文讀完，所以 plan 要回頭對原文；Pane 那一題還沒立 TODO 條目，plan 要先立。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，要把 18 條 do now 和 Pane 分頁那一題帶進 plan 嗎？",
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "plan 會拿到 18 條 do now 和你在第二題選的分頁定義，分組寫計畫；已做完只剩驗收的 8 條移到 Blocked。" },
        { "label": "Stay in Survey", "description": "留在 survey，再改條目清單或某條的分類。" },
        { "label": "暫停", "description": "先停在這裡，報告留著，下次從這份清單接著做。" }
      ]
    },
    {
      "header": "清單歸屬",
      "question": "survey 選出的本輪 TODO 現在在 Tasks 和 TODO 兩個分頁各列一次，要怎麼定義哪一站歸哪個分頁？",
      "options": [
        { "label": "survey 後交給 Tasks (Recommended)", "description": "survey 答完 gate 前，清單只在 TODO 分頁；答完後清單搬到 Tasks 分頁、帶完成記號，TODO 分頁只留其餘分組；plan 寫好後 Tasks 換成計畫步驟。" },
        { "label": "一律歸 TODO 分頁", "description": "每一站都只在 TODO 分頁列清單，完成記號也搬過去；Tasks 分頁在計畫寫好前只畫一行「本輪 TODO k/n 在 TODO 分頁」，按了跳過去。" },
        { "label": "兩處都留、改名", "description": "兩個分頁照舊都列，只把 Tasks 那一塊改名為「帶進這輪的條目」，好和 TODO 分頁分開；同一批條目仍會出現兩次。" }
      ]
    }
  ],
  "next": "帶著 18 條 do now 和清單歸屬的答案進 plan；plan 先替 Pane 分頁那一題立條目，和「Pane TODO｜其餘畫面沒畫」排在同一組。"
}
```
