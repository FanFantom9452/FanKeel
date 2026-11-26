---
judged: 2026-11-26T09:24:43.484Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 8ec96464-421e-42cf-abab-9c210fd13901
stage: ask
human: yes
---

# 全部 TODO 與工作流 skill 分段注入：先優化什麼，以及 station 桌面版沒好用前要不要 push

## Question

# 全部 TODO 與工作流 skill 分段注入：先優化什麼，以及 station 桌面版沒好用前要不要 push

## Question

使用者原話（2026-11-26）：

> 幫我看看所有 TODO 還有當前工作流 SKILL 分段注入情況 有甚麼可以優化的 但是 STATION 桌面版本真的太難用 不太想馬上 PUSH 上去

三件事要一起判：

1. **64 條未結 TODO**：哪些該合併、降級、關掉，哪些是同一個根因的一群，下一輪 TODO patrol 先做哪一群。
2. **工作流 skill 的分段注入**：每輪 `hooks/inject.js` → `lib/render.js` 注入的站規則（`lib/stages.js`）、`hooks/resume.js`、`hooks/brief.js`、`hooks/gate.js` 等各段，加上各站 `skills/*/SKILL.md` 本體。哪裡重複、哪裡太大、哪裡注入了當下用不到的段落，能怎麼切。
3. **push**：`main` 比 `origin/main` 和 `gitea/main` 都多 **3228 個 commit**，裡面有大量 station 桌面版（`station-ui/`、`assets/station-v2`）的改動。使用者覺得桌面版「真的太難用」，不想馬上 push。要判斷 push 該等什麼、能不能先把其餘部分推出去、桌面版的「難用」該怎麼變成一個能做的任務。

## Options

- **A. TODO 先收斂**：先處理 64 條 TODO 的重複與過期（例如 flaky-1/3/4/5/6、test-1/8/14、audit-10、await-15 這一群偶發紅；pane-18/21/30/33/34/35 這一群 Pane），再談注入。
- **B. 注入先瘦身**：先量每站每輪注入的字數與 skill 本體大小，切掉或延後載入當下用不到的段落；TODO 照舊巡。
- **C. 先修 station 桌面版可用性，修好才 push**：把「桌面版難用」當下一個任務（從使用者與使用情境開始，見記憶「Design starts from users」），push 等它。
- **D. 分開做**：push 不綁桌面版（例如桌面版入口先藏或標實驗），TODO 收斂與注入瘦身排先後。

答案可以是其中一個，也可以是排了順序的組合；pick 要說第一步做什麼。

**這題是開放題**：請先把名詞換成動詞（例如「TODO」→「把同根因的問題合成一件事」、「注入」→「在對的時機只給需要的規則」、「push」→「把一批改動交給別人用」），再從別的領域借一到兩個做法當候選，寫出借的是哪個實務（例如：運維的 incident 合併與 flaky test 隔離區、出版的分冊與按需附錄、軟體發布的 feature flag / release train）。借的是做法，不是角色扮演；最後仍收斂到一個 `pick:`。

## Background

- 專案是 fankeel 本身（`F:/ymlab/fankeel`，plugin 發佈副本在 `F:/ymlab/fankeel-dist`）。最近 commit `fba396367 chore: 0.256.0 - TODO patrol 11-25`，前一輪巡了 15 條 TODO（`docs/90-agent/records/task-20261125T124742/`）。
- TODO 狀態統計（`node scripts/todo.js list`）：64 open — 23 ready、30 watch、8 blocked、3 decision。全部條目在 `docs/90-agent/todo/*.md`（786 檔，含已結）。未結清單：

```
ready ask-4 ask 截圖｜事後查不回 / ready ask-5 ask｜一次只收一題 / ready ask-6 ask｜一批判決沒有對照頁
blocked audit-1 Trovara 文件｜等新機器再搬 / watch audit-10 測試｜serve 重啟測試偶發紅 / watch await-15 測試｜await 閘門頁偶發紅
watch away-5 auto mode 硬停｜沒實測紀錄 / watch away-14 離開時｜MCP 伺服器詢問沒人接
blocked build-17 knip｜未用 export 檢查關著 / blocked cache-2 閒置 agent｜等改版後重量 / blocked cache-3 stage 等子｜逐個喚醒等重量
blocked chartroom-1 chartroom｜改動還沒補回上游 / ready compact-9 濃縮｜不保留使用者糾正 / ready dedup-1 規則文字去重｜只比整份記憶檔
watch design-18 設計走查｜缺漏留言待量 / watch entry-1 多平台交付｜等第二平台再定 / watch entry-4 station 圖｜gate 標記未實測
ready eval-4 評測｜不問哪裡難用 / watch explain-2 講解影片｜等發版需要時再做
watch flaky-1 reviewcheck / flaky-3 inject 髒檔 / flaky-4 task-worktree / flaky-5 serve 整套下 / flaky-6 station 加入測試（皆偶發紅）
blocked foreign-1 別專案試跑｜Trovara 試跑中 / ready foreign-model-3 外部模型量測｜只認 Claude / watch foreign-model-4 Codex 觀望 / watch foreign-model-5 Gemini 訂閱｜不准程式接
ready guard-20 guard｜find -name 放行全碟 / decision guard-21 全樹搜尋指令｜沒有時限
ready land-21 land｜自己開的程序沒收 / decision land-23 任務卡｜格式、架構圖、分層 / ready mockup-2 mockup 比對｜沒有 script
watch model-3 主控 agent｜模型沒對照過 / ready notify-3 通知｜gate 開出時手機收不到
watch pane-18 monitor、workflow 沒列 / ready pane-21 Desktop 實機沒點過 / decision pane-30 遠端 chip 沒反應 / ready pane-33 其餘畫面沒畫 / ready pane-34 survey 開著卻空白 / ready pane-35 本輪 TODO 點不開
watch ponytail-1 兩項還沒收 / watch record-7 機器層設定換電腦帶不走 / watch record-8 跨專案習慣記在單一專案
watch render-2 UI-TARS 還沒試成 / watch stage-agents-10 auto 模式偶爾擋下寫檔 / watch stall-1 同步監看暫存檔
watch station-99 跨電腦讀檔｜沒指南沒實測 / blocked station-103 station｜等版面重新設計任務 / ready station-117 Shell.tsx 大字溢出
ready station-ui-10 手機 /m 離開列 305 寬破版 / ready station-ui-12 新 bundle 沒重拍 / ready station-ui-21 k-ready 計畫第三項沒做 / ready station-ui-24 盤點五頁面 render 沒到 ship
watch survey-1 只認得內建語言 / watch survey-2 graphify 還不能接 / ready survey-8 盤點 gate 只給 md 無頁
watch test-1 整套偶有重跑就好的紅 / watch test-8 三個失敗原因未查明 / watch test-14 整套才紅的兩個測試偶發 / blocked test-19 整套太慢等閒時重量
watch tour-2 station 導覽已移除待重做 / ready tune-11 巢狀請求整頁回滾 / ready verify-11 禁用寫法表自己先開 task 層
```

- skill 本體大小（bytes，`wc -c skills/*/SKILL.md`）：build 47499、fankeel 39478、land 34809、survey 27091、audit 24299、plan 23698、design 21733、verify 20519、init 14427、ask 14305、weekly 10900；合計 295660。`lib/stages.js` 65707 bytes（站規則的單一來源）。
- 注入相關的既有決定：2026-11-06 主控注入瘦身「inject.js 依來源分流（機器事件給精簡版）＋ 搬走 skill 四段」（判決 `docs/90-agent/judgements/2026-11-06-hook-volume.md`，決定 `docs/03-decisions/2026-11-06-controller-machine-turns.md`）；`docs/03-decisions/2026-11-05-skill-slim.md`；`docs/90-agent/judgements/2026-10-26-skill-usage-trim.md`、`2026-11-08-skill-brief-compress.md`。每站每輪注入有字數上限，量法在 `lib/render.js:844-865`（`sizeAtReference`、`blockSizes`），上限測試在 `tests/render.test.js`（約 :20-30、:420、:603）。
- 2026-11-25 判決 `docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md` 已量過 skill + agent + memory 語料的規則重複（對應 TODO dedup-1）。
- station 相關：`docs/90-agent/reports/2026-11-24-station-history.md`、判決 `docs/90-agent/judgements/2026-11-24-workflow-users-first.md`（工作流要先從使用者出發）、`2026-11-25-design-skill-next-and-task-cards.md`。TODO station-103 正等「版面重新設計任務」。未 push 的 commit 裡 station 改動很多（`git log --oneline origin/main..main | grep -i station`）。
- 使用者的固定規則（記憶）：每次 fankeel 改動都要發版（bug 修 patch、功能/UI minor）、commit、plugin update；「push 兩邊」= origin + gitea；設計題先從使用者、user story、驗收開始；回覆用繁體中文。
- 工作目錄有未追蹤的大量 `tests/station-*.test.js`、`hooks/pane-band.ts`、`rows2.json` 等（`git status`），可能是別的 session 在做的。

## Paths to read

- `F:/ymlab/fankeel/docs/90-agent/todo/` 中上面 64 條未結條目（`node scripts/todo.js list` 給 id；檔名 `<id>.md`）
- `F:/ymlab/fankeel/hooks/inject.js`、`hooks/resume.js`、`hooks/brief.js`、`hooks/gate.js`、`hooks/compact.ts`
- `F:/ymlab/fankeel/lib/render.js`（尤其 140-235、844-911）、`lib/stages.js`
- `F:/ymlab/fankeel/skills/*/SKILL.md`（至少 build、fankeel、land、survey）
- `F:/ymlab/fankeel/tests/render.test.js`（上限數字）
- 上面 Background 列的判決與決定文件
- `F:/ymlab/fankeel/docs/90-agent/reports/2026-11-24-station-history.md`、`station-ui/`（桌面版入口與頁面，判斷「難用」可能的具體面向；不必全讀）
- `git -C F:/ymlab/fankeel log --oneline origin/main..main`（push 範圍；看 station 與非 station 能不能分開）

## What counts as an answer

- 指得出具體條目與檔案行號：哪幾條 TODO 合成一件、哪幾條該關或降級、理由是條目本身的哪一行。
- 注入的優化要有量到的數字（現在每站每輪注入多少字、上限多少、能省多少），不是「應該可以瘦」。
- push 的判斷要說清楚：等什麼條件才 push、什麼可以先 push、桌面版「難用」要怎麼開成一個從使用者出發的任務。使用者沒說哪裡難用的話，用 `ask human:` 問，不要猜。
- 不要動手改檔。

## Answer shape

七個欄位（`pick:` 是排了順序的前三到五件事，第一件就是下一步），`ask human:` 放最後；然後 `## 白話`（600 字內，繁體中文），然後 `## Summary`（可長，含 TODO 分群表與注入量測表）。

## Answer

pick: 排了順序的組合（push 跟桌面版綁在一起，其餘分開做）：①下一步是一輪只整理、不寫程式的 TODO 收斂（64→55，並列出要使用者親手做的清單）→ ②開「桌面版 station 從使用者出發」任務，第一步由使用者在真畫面逐頁指出卡點 → ③注入先量後切（先量精簡版實際有沒有送出，再搬走進站一次性與分支專用段落）→ ④main 不 push，等②的驗收通過才推 origin 與 gitea
why: 64 條裡 9 條是同一個「整套重跑就好的紅」（同 group、同 `if:`，flaky-1/3/4 內文相同），scripts/suite.js 已有 retryOnce 在記 retried/flaky 卻沒有一條引用它；3 條 decision 只有 guard-21 真的在等人選。
注入已貼著上限：每站每輪全文 2523–2708 字元、上限 2640（餘 9–117），約五成是固定開銷；11-06 已切掉最大一塊，剩下每輪可省 47–339 字元（1.8–13%），skill 的分支專用段落約 63K/296K bytes（21%）是進站一次性成本，所以排第三。
11-06 的精簡版只在 stage.agents 點名的站送出，而 profile 剛從 5 站改成 3 站；決定文件自己寫「真實 payload 帶不帶標記還沒驗，若不帶功能等於沒開」，所以③的第一件事是量，不是切。
遠端 main 停在 11-03，新桌面版在遠端是 0 個路徑；舊桌面版已拿掉、沒有開關，436 筆 commit 混著 station 與其他路徑，拆不開，一推別人就從舊版換成這版。本機外掛走本地 dist，不推對使用者自己的使用沒有影響。
桌面版哪一頁、哪個動作難用，紀錄裡沒有一句（station-103 現在等的是手機三步）；station-history 的診斷是「從沒寫過誰在用、做哪幾件事、資料多少」，所以任務從使用者頁與真畫面走查開始。
would flip if: 從真實 session 量出精簡版其實沒送出（payload 不帶標記）→ ③升到①，因為每個 build 站仍白花 94–118K 字元。
GitHub 的外掛安裝讀的不是預設分支，或 3449f68bd 之前那段其實含新桌面版 → ask human 第二題的「備份分支」「先推 11-12 之前」兩個選項不成立。
unread: 沒有整份略過的；部分涵蓋：station-ui/ 只讀了入口、分頁與各元件行數（brief 允許不必全讀）；多條 TODO 超過約 400 字元的長行被截斷；skills 的 init、ask、weekly 只量了分段大小沒讀完內文；`.fankeel/map.md` 沒讀（brief 沒列）。
delegated: todo-flaky（sonnet）docs/90-agent/todo/{flaky-1,3,4,5,6,test-1,8,14,19,audit-10,await-15}.md、scripts/suite.js；todo-pane（sonnet）todo/pane-{18,21,30,33,34,35}.md、hooks/pane.ts、hooks/pane-band.ts、tests/pane-band.test.js、tests/band-0108.test.js；todo-station（sonnet）todo/{station-99,103,117,station-ui-10,12,21,24,tour-2,entry-4,design-18,eval-4,mockup-2,render-2}.md；todo-ask-gate（sonnet）todo/{ask-4,5,6,away-5,14,notify-3,survey-1,2,8,land-21,23,stage-agents-10,stall-1,compact-9}.md；todo-rest（sonnet）todo/{audit-1,build-17,cache-2,3,chartroom-1,dedup-1,entry-1,explain-2,foreign-1,foreign-model-3,4,5,guard-20,21,model-3,ponytail-1,record-7,8,tune-11,verify-11}.md、judgements/2026-11-25-semantic-dedup-rules.md；todo-patrol（sonnet）docs/90-agent/records/task-20261125T124742/、records/2026-11.md、docs/90-agent/reference/todo.md、lib/todo.js、`scripts/todo.js list`；inject-measure（opus）lib/render.js、tests/render.test.js、lib/stages.js；inject-hooks（sonnet）.claude-plugin/plugin.json、hooks/hooks.json、hooks/inject.js、resume.js、brief.js、gate.js、compact.ts、lib/render.js、lib/context.js；stages-structure（sonnet）lib/stages.js；skills-big4（sonnet）skills/fankeel-build、fankeel、fankeel-land、fankeel-survey 的 SKILL.md；skills-rest（sonnet）skills/fankeel-{audit,plan,design,verify,init,ask,weekly}/SKILL.md；inject-decisions（sonnet）judgements/2026-11-06-hook-volume.md、03-decisions/2026-11-06-controller-machine-turns.md、03-decisions/2026-11-05-skill-slim.md、judgements/2026-10-26-skill-usage-trim.md、2026-11-08-skill-brief-compress.md、2026-11-25-semantic-dedup-rules.md；push-range（sonnet）`git log/diff origin/main..main`；station-entry（sonnet）scripts/station.js、lib/station.js、station-ui/src/components/、assets/station-v2；station-history（sonnet）reports/2026-11-24-station-history.md、judgements/2026-11-24-workflow-users-first.md、2026-11-25-design-skill-next-and-task-cards.md、四個資料夾的抱怨字詞搜尋；worktree-state（sonnet）git status/worktree/branch、.fankeel/build、.fankeel/profile.json 的 diff；distribution（opus）兩邊的 .claude-plugin/marketplace.json、README.md、~/.claude/plugins 的安裝紀錄、fankeel-dist 的 git 狀態；cold read（sonnet）只有 ask human 區塊。
checklist: 1 偶發紅十一條是否同根因 — answered；2 Pane 六條是否同根因、有無別的 session 在做 — answered；3 station 群哪些屬桌面、誰吸收誰、使用者原話 — answered；4 ask/away/land 群的真合併與 land-23 — answered；5 其餘 20 條的過期與專案外條目 — answered；6 上一輪 patrol 與狀態定義、條目年齡 — answered；7 每站每輪注入量、上限、餘裕 — answered（量的是字元，沒換算 token）；8 五支 hook 各送什麼、全文與精簡的分支、重複 — 部分 answered（hook 回饋與「Workflow returned」屬哪一類是推論，沒驗）；9 lib/stages.js 的規則大小與條件式規則 — answered；10 四大 skill 分段與分支專用段落 — answered（分支專用是估計）；11 其餘七個 skill — answered（init、ask、weekly 是猜測值）；12 六份既有判決做了什麼、否決什麼 — answered；13 未 push 範圍與可否拆開 — answered（我複查時已是 3229 筆，比 brief 多 1）；14 桌面版怎麼送出、有無開關、哪裡印網址 — answered（session 開始時啟動 serve 的程式沒讀）；15 station 歷史診斷與使用者說過的抱怨 — answered；16 工作目錄未追蹤檔是誰的 — 部分 answered（屬誰查不到，只知是 11-02 到 11-17 的殘留）；17 不 push 是否真的擋住別人拿到桌面版 — 部分 answered（有沒有人實際從遠端安裝、GitHub 安裝讀哪條分支都沒能確認）；cold read: 重寫一次（把「第 N 步」改成直接說哪件事，補上「過驗收」是什麼、四個分頁的名字）
ask human:
  - q: 桌面版 station 現在是哪一種難用？（紀錄裡只有「整個又變得好難用」，沒有說是哪一頁、哪個動作）
    option: 主要是慢，頁面一次把全部資料讀進來 → 桌面版任務改成先做「分區載入」（每頁只讀眼前要看的那一段）並訂出開頁時間上限，版面先不動
      pro: 你會先看到頁面開得快，不再每隔幾秒整頁重讀。
      con: 東西擺在哪、找不找得到，這一輪不會變。
    option: 主要是畫面上東西太多、找不到要看的 → 桌面版任務改成先畫一張新版面草圖給你挑，再重排四個分頁（現在、工作、檔案、回顧）和「現在」頁上的七個區塊
      pro: 你會先看到草圖，選定了才開始改。
      con: 開頁速度這一輪不會變快。
    option: 主要是點了沒反應、或一件事要點很多下 → 桌面版任務改成先列出你每天在桌面版做的三到五個動作，一個一個實際操作、修到順
      pro: 你最常做的那幾個動作會先變順。
      con: 整體版面和速度不在這一輪。
    option: 現在講不出來，開任務後在真畫面上一頁一頁指 (assumed)
      pro: 你不用先回想，任務第一步就是你在自己螢幕上逐頁指出卡住的地方，每一處都寫成之後能重複檢查的條目。
      con: 開頭要你坐下來走一遍，大約十到二十分鐘，走完之前不會開始改。
    reason: 哪裡卡住只有你在自己螢幕上用的時候才知道；紀錄裡你說過資料量太大、載入慢，但沒有一句指出現在桌面版是哪一頁或哪個動作。
  - q: 11-03 以來三千兩百多筆 commit 現在只存在這台電腦。main 先不推的同時，要不要另外存一份到遠端的「備份分支」？（備份分支是遠端上另開的一條線，別人更新外掛時拿不到它，只是多一份存檔）
    option: 只推到 gitea 的備份分支 → push 這件事改成：現在就把目前進度推到 gitea 的一條備份分支；GitHub 和 gitea 的 main 仍等你在真畫面上走過桌面版、每個卡點都通過才推
      pro: 這台電腦以外多一份存檔，別人更新外掛拿到的東西完全不變。
      con: 進得了 gitea 那個團隊空間的人翻得到這條分支裡還沒修好的桌面版。
    option: GitHub 和 gitea 都推備份分支 → push 這件事改成：現在兩邊各推一條備份分支；兩邊的 main 仍等你在真畫面上走過桌面版、每個卡點都通過才推
      pro: 這台電腦以外多兩份存檔。
      con: GitHub 那份是公開的，任何人都翻得到還沒修好的桌面版。
    option: 把 11-12 新桌面版出現之前的進度先推上 main → push 這件事改成：先把 main 推到新桌面版第一筆改動的前一版，之後的改動等桌面版通過才推
      pro: 別人先拿到 11-03 到 11-12 的修正，而且裡面沒有新桌面版。
      con: 那是兩週前的狀態，11-12 之後的改動在這台電腦以外還是沒有第二份。
    option: 什麼都不推，連備份分支也不要 (assumed)
      pro: 遠端完全停在 11-03 的樣子，沒有人看得到新的桌面版。
      con: 這三週的改動在這台電腦以外沒有第二份，這台電腦出事就拿不回來。
    reason: 這要看你願不願意讓還沒滿意的東西出現在遠端，以及有沒有別人正在用遠端那一份；檔案裡查不到誰在安裝，也查不到你的意願。
  - q: 有 13 條待辦在等這個專案以外的事（換新電腦、別家廠商改條款、上游工具修好、你哪天想錄講解影片）。要留在清單上，還是先關掉？
    option: 關掉，每條留一行「事情發生再重開」 → TODO 收斂後的未結數從 55 條變成 42 條
      pro: 清單上只剩這個專案自己動得了的事，之後每次整理待辦都不會再看到這一批。
      con: 那件事真的發生時，要靠當下遇到的人記得回來重開。
    option: 留著不動 (assumed)
      pro: 條目都還在，事情發生時一找就有。
      con: 未結數會停在五十幾條，每次整理都看到同一批動不了的條目。
    reason: 這些條目留或關都不影響程式，只看你想不想一直在清單上看到它們。

## 白話

建議先花一輪把待辦清單整理乾淨（只整理、不寫程式），接著開「桌面版好不好用」的任務，注入瘦身排第三；這段時間 main 先不推。
待辦像急診掛號，要看的是「每張單在等什麼」：64 張裡有 9 張是同一個毛病（整套測試偶爾紅、重跑就好），併成一張；13 張在等外面的事，誰也動不了；真正等你做決定的只有 1 張。
每輪塞給模型的規則像機師手上的檢查表：每站約 2600 字，離上限只剩 9 到 117 字，一半是每站都一樣的固定段落。還能省的每輪只有 2% 到 13%，所以不急；該先量的是上次做的「精簡版」有沒有真的送出去。
不推是對的：遠端還停在 11-03，新桌面版一個檔都沒上去；舊桌面版已拿掉、也沒有開關可藏，一推別人就直接換成你覺得難用的這版。你自己用的是本機那份，不推對你沒差，但這三週的改動只有這台電腦有。
桌面版哪裡難用，紀錄裡找不到你指過哪一頁、哪個動作，所以那個任務第一步是請你在真畫面上指，指完才動工。

## Summary

### 先把名詞換成動詞，再借做法

- TODO →「把同一個原因的問題合成一件事，並分清每件事在等誰」。借的是急診檢傷分類（按「在等什麼」分流，不按掛號順序），加上運維的事故合併與偶發失敗帳本（同根因只開一張單；偶發失敗看測試工具記下的失敗次數，不靠人剛好遇到再回報）。
- 注入 →「在對的時機只給需要的規則」。借的是航空的一般檢查表與非正常程序手冊（平常只拿一般檢查表，某個警示亮了才翻那一張卡），以及出版的分冊與按需附錄。
- push → 其實是兩個動詞：「把改動存到別處」和「把改動交給別人用」。借的是軟體發布把部署和發布分開（暗部署、功能開關）與發布列車（到點就開，沒準備好的車廂等下一班）。這裡功能開關不可行（沒有舊桌面版可退）；發布列車對應「先推 11-12 之前那段」；暗部署對應「備份分支」。兩者都放進 ask human 第二題，預設是都不做。

### 一、64 條 TODO 的分群

數字對過：`node scripts/todo.js list` 是 64 open（ready 23、watch 30、blocked 8、decision 3）；目錄 786 檔、722 已結。

| 群 | 條目 | 同根因的證據／在等什麼 | 建議 |
|---|---|---|---|
| A 整套偶發紅（9 條併 1） | flaky-1、flaky-3、flaky-4、flaky-5、flaky-6、test-1、test-14、await-15、audit-10 | 同 group「整套再紅一次」、同 `if:`（`docs/90-agent/todo/flaky-1.md:6-7`，已複查）；flaky-1/3/4 的來源段與 10-16 註記相同（各檔 :12、:14）；test-14 自己寫 station-cli:248 那一半 test-1 已涵蓋（`test-14.md:14`）；await-15 與 test-1 的 await:567 重疊（`test-1.md:38`）；flaky-5 與 audit-10 同檔 tests/serve.test.js | 併成一條「偶發紅帳本」，資料來源用 `scripts/suite.js:18-19` 的 retryOnce 已在記的 retried/flaky（目前沒有任何條目引用它）；audit-10 的「連 20 次綠」與 flaky-6 的兩個猜測留成帳本裡的列註 |
| A′ 留著分開 | test-8、test-19 | test-8 是記憶體用盡類（`test-8.md:8`），不是負載時序；test-19 是慢不是偶發，等「node.exe 個位數」的安靜機器，11-17、11-19、11-24 三次都沒等到（`test-19.md:25-29`） | test-19 的等待條件本身要改，否則永遠 blocked |
| B 桌面版任務會吸收 | station-ui-12、station-ui-21、station-ui-24、station-117 | `station-ui-24.md:24` 自己列出 ship 後一起關的條目；station-117 是 Shell 標頭在 2.5 倍字級溢出 | 併進②的範圍，不單獨巡 |
| C 手機 | station-103、station-ui-10 | station-103 原本等的手機版重做已 merge（146991d1d），剩使用者手機三步（`station-103.md:27`，已複查） | station-ui-10 可直接修；station-103 進親手清單 |
| D 要使用者親手做 | pane-21、pane-30、entry-4、eval-4 | Desktop 點六個分頁、遠端 chip 閒置與忙碌各按一次（`pane-30.md:9`，已複查）、真 gate 頁標一個節點、付費跑一次 eval | 連同 station-103 排成一張約十五分鐘的清單，一次做完 |
| E 狀態寫錯 | land-23、guard-21 | land-23 標 decision，但使用者 11-25 已答（`land-23.md:28`），實際在等 `after:` board 任務（:8，已複查）→ 應是 blocked；pane-30 標 decision 卻沒有選項。真正等人選的只有 guard-21（三選：拒絕沒包 timeout 的全樹搜尋／hook 自動包 timeout／看門狗清孤兒，`guard-21.md:9`） | 改狀態；guard-21 留給下一個 gate |
| F 等專案外的事（13） | audit-1、build-17、chartroom-1、entry-1、foreign-model-4、foreign-model-5、record-7、away-14、survey-2、render-2、explain-2、tour-2、pane-18 | 新機器、knip 上游、上游 repo、第二個 host、OpenAI 與 Google 條款、沒有會發詢問的 MCP server、Windows hook 問題、引擎 API | 留或關由使用者定（ask human 第三題） |
| G 這一輪就能結 | foreign-1、cache-2、cache-3、stage-agents-10 | foreign-1 `on: 11-26` 今天到期（`foreign-1.md:8`，已複查）；`cache-3.md:4` 寫明同一次量測關兩條；`stage-agents-10.md:43` 寫「重跑不再發生就關」卻沒有重跑紀錄 | 跑掉、併成一條、重跑後關 |
| H 獨立的 ready | guard-20、pane-34、pane-35、pane-33、survey-8、ask-5、ask-6、ask-4、compact-9、dedup-1、land-21、tune-11、verify-11、mockup-2、notify-3、foreign-model-3 | ask-6 `after: ask-5`；guard-20 對應 11-24/25 全碟搜尋卡機；guard-20 與 guard-21、record-7 與 record-8、ask-6 與 survey-8 都只是同題不同修法，不併 | 收斂輪之後的 patrol 從 guard-20、pane-34、pane-35 起 |
| I 觸發不到的 watch | model-3、ponytail-1、record-8、survey-1、stall-1、away-5、design-18、station-99 | 事件沒發生 | 不動 |

合併的淨效果：A 少 8 條、cache 少 1 條，64→55。下一輪 patrol 先做 A 群（最大的一群同根因，資料來源現成）。

另外三點：
- watch 條目滿 60 天算過期、巡時只問留不留（`docs/90-agent/reference/todo.md:85`，已複查；`lib/todo.js:64`）。stamp 是 11-07 的那批約 17 條，會在 2027-01-06 一起到期，到時會一次冒出一波「留不留」。
- 上一輪 patrol 留下 7 個頁面 task「已做但缺畫面審查判 ship，所以不記完成、條目不關」（`docs/90-agent/records/task-20261125T124742/build.md:43`）。它們對應哪幾條 TODO 沒查；收斂輪要先對這一筆，H 群裡可能有已經做完的。
- 上一輪 15 條是 14 修好、1 放棄，沒有任何合併或過期關閉，所以「合併」這一類整理從沒做過。

### 二、注入：量到的數字

每站每輪（單位是字元；`lib/render.js:843` `BLOCK_CAP = 2640`，`tests/render.test.js:582` survey 2720、land 2670，兩處已複查）：

| 站 | 全文 | 精簡版 | 上限 | 餘裕 | 固定開銷 | 每輪都送、其實只需一次或有條件的規則 |
|---|---|---|---|---|---|---|
| survey | 2708 | 1359 | 2720 | 12 | 1360（50%） | 進站讀 skill 101＋fankeel 專用 52＝153 |
| design | 2611 | 1226 | 2640 | 29 | 1287（49%） | 進站讀 skill 73＋無 plan 路線 134＝207 |
| plan | 2610 | 1218 | 2640 | 30 | 1389（53%） | 81 |
| build | 2613 | 1363 | 2640 | 27 | 1354（52%） | 進站讀 skill 158＋From a plan 181＝339 |
| verify | 2523 | 1226 | 2640 | 117 | 1354（54%） | 79 |
| audit | 2617 | 1100 | 2640 | 23 | 1357（52%） | 81＋55＋雙週 120＋workflow 62＝318 |
| land | 2661 | 1069 | 2670 | 9 | 1340（50%） | 47 |

- 可省的每輪 47–339 字元，占 1.8–13%。更實際的好處是把餘裕從 9–30 字元拉開：現在加一條規則就得先刪一條。
- 現成的機制：`when` 清單經 `holds()` 過濾（`lib/stages.js:141`、`:654`，已複查），但只看 profile 值，不看路線或第幾輪；`rules` 是不過濾直接串接（`:657`）。進站一次性的文字已有另一條路（`lib/stages.js:661-668` 註解說的 openingLines）。所以「進站讀 skill」那七句有現成的搬法。
- 精簡版的涵蓋範圍才是大槓桿：一次精簡輪省 1250–1590 字元（48–60%）。但它只在 `controlling(stage)` 為真時才走（`hooks/inject.js:349-357`，已複查），而且只認 peer 與 task-notification 兩種來源。`.fankeel/profile.json` 的未提交改動把 stage.agents 從 5 站改成 survey、build、verify 3 站，plan 與 audit 因此退回每輪全文。
- 11-06 的量測是每個 build 站 55 次注入、169,926 字元，八成是機器觸發，估可省 94–118K。決定文件自己列了「還沒驗」：真實 payload 帶不帶標記要從新 session 的紀錄量 `hook_additional_context` 長度才知道，「若不帶，功能等於沒開」（`docs/03-decisions/2026-11-06-controller-machine-turns.md:33-34`，已複查）。沒有找到之後量過的紀錄。③的第一件事就是這一量：數一個近期 session 裡全文（約 2600）與精簡（約 1300）各幾次。
- 重複：`hooks/resume.js` 在每次 gate 回答後送同一份規則（11-06 量到 11 次、24,899 字元），是刻意的，不算缺陷。`hooks/gate.js` 與 `hooks/compact.ts` 不注入規則。
- skill 與每輪規則的句子約一半互相對照，也是刻意的：11-08 的判決要求搬走的規則必須有第二個載體；11-06 的判決記了「21 次探測有 20 次漏掉只寫在 skill 的規則」。所以不建議砍每輪規則本身。

skill 本體（bytes，進站載入一次；分支專用是讀者估計）：

| skill | 大小 | 分支專用 | 最大的分支段落 |
|---|---|---|---|
| build | 47,499 | 約 13,400（28%） | workflow 分組 4,100；頁面 task 第二審 2,977（`skills/fankeel-build/SKILL.md:472`，已複查） |
| survey | 27,091 | 約 14,100（52%） | 4b 5,869；patrol 5,648；4c 前端 2,639 |
| design | 21,733 | 約 10,900（50%） | 第 3 步 mockup「frontend work only」10,052（`skills/fankeel-design/SKILL.md:82`，已複查） |
| land | 34,809 | 約 7,500（22%） | 自帶 worktree 的 task 3,297 |
| fankeel | 39,478 | 約 5,400–6,000（14–15%） | dispatch.workflow 2,511；stage.agents 1,501 |
| verify | 20,519 | 約 4,400（21%） | 有 ledger 才用的逐 task verifier |
| plan | 23,698 | 約 3,700（16%） | Splitting |
| audit | 24,299 | 約 3,200（13%） | — |

合計約 63K／296K（21%）。借檢查表的做法：把分支段落拆成按條件才讀的卡，由進站那一行依 profile 與任務類別點名「這次讀哪一張」。這避開 11-06 否決「一行指標」的理由（讓模型自己回頭找規則），因為判斷條件的是 hook。但要注意：「把 skill 長段落搬進 reference」在 11-06 是使用者自己在 plan 站撤掉的（同檔 :27，已複查），所以這一項要在③的設計時重新問，不該直接做。

### 三、push

- 範圍：origin（GitHub FanFantom9452/FanKeel）與 gitea（CIL-Team/FanKeel）的 main 都停在 c631d1d9d（2026-11-03）；遠端沒有本機缺的東西。讀者量到 3228 筆，我複查時是 3229（這期間又進了一筆）。裡面有 145 次發版（0.154.1→0.256.0），3650 檔、+474,554／−52,585。
- 桌面新版：station-ui 與 assets/station-v2 在遠端 main 是 0 個路徑（已複查），首見於 3449f68bd（11-12）；302 筆 commit 動到它們，另有 436 筆同時動 station 與非 station 路徑，所以按 commit 拆不乾淨，只能按時間切。
- 沒有退路也沒有開關：`/` 與 `/v2` 都送新版（`scripts/station.js:738-741`，已複查），舊桌面版在 11-17 切換後不再提供；gate 連結也指進新版頁面。所以「推上去但把桌面入口藏起來」不可行。
- 誰會拿到：README 教別人從 GitHub 安裝（`README.md:11`，已複查）。本機外掛裝的是本地目錄 F:/ymlab/fankeel-dist（0.255.0），它只從本機 source 拉、不對外推。所以不推確實擋住別人拿到新桌面版，而且對使用者自己的日常使用沒有影響。
- 代價：11-03 以來的全部改動在這台電腦以外沒有第二份。
- 檔名掃過沒有 .env、金鑰類；最大的單檔 0.8 MB，沒有二進位檔。只比對了檔名，沒看內容。
- push 的條件（三項都過才推兩邊）：一、station 的使用者頁寫好（誰、什麼情況、做哪幾件事、資料多少）；二、三到五條使用情境各帶驗收與量級，載入上限沿用使用者自己說過的 500 毫秒；三、使用者在真的桌面版上逐條走過，每個卡點都有一個能重複跑的檢查而且通過（`station-103.md:21` 的寫法）。

### 四、桌面版「難用」怎麼開成任務

- 既有判決已指路：11-24 的 workflow-users-first 判決的第 0 步就是補 station 的使用者頁，讀者推論還沒做（使用者頁只有一列 guest）。station-history 記下使用者自己講過的用法從沒被留下：同時開很多 session、從對話網址跳進來審 plan、用手機回 gate（`docs/90-agent/reports/2026-11-24-station-history.md:8` 已複查，`:110`）。
- 走查的範圍：四個分頁（現在、工作、檔案、回顧）加設定；「現在」頁約七個區塊；另有 Session、GatePage、Board、Docs、Weekly、Spend 等頁（`station-ui/src/components/Shell.tsx:19-24`）。每個卡點分成慢、找不到、點不到三類（`station-103.md:19`，已複查）。
- 可當起點的既有抱怨：11-24 資料量過大、要分區不要全部讀取；11-17 每 3 秒整頁重抓；10-20 載入要 500 毫秒內；10-21 一次畫面太多、兩種風格打架；10-24 還要上下滑；10-16 通知一直跳到最上面。但沒有一句指出「現在的桌面版是哪一頁、哪個動作」，所以放進 ask human 第一題，不猜。
- 開工前要處理的殘留：工作目錄有 220 個未提交路徑，其中 198 個未追蹤的 tests/station-*.test.js（已複查數字）日期在 11-02 到 11-17，依賴的輔助檔未追蹤、部分目標檔已不存在，讀者判斷是一次沒提交的 station 重做留下的。屬於誰查不到；留著會干擾新任務，但刪不刪要使用者說。目前看不到有 station 或 Pane 的 build 正在進行（推論）。

### 複查結果

17 位讀者各抽一處，共 17 處，內容都與讀者所述相符。唯一變動的數字是未 push 的筆數（3228→3229）。brief 寫的 `skills/<名>/SKILL.md` 實際路徑是 `skills/fankeel-<名>/SKILL.md`（fankeel 本身除外）。

### 沒能確認的

- 精簡版在真實 session 裡的實際佔比；hook 回饋與「Workflow returned」屬於哪一種來源。
- 有沒有人實際從 GitHub 或 gitea 安裝；GitHub 的外掛安裝讀哪一條分支（備份分支選項依賴「讀預設分支」）。
- 3449f68bd 之前那一段有幾筆、是不是乾淨的發版點。
- 上一輪 7 個缺 ship 的頁面 task 對應哪幾條 TODO。
- token 數（全部以字元或 bytes 計）。

### 過程中的兩件事

- 第一次把 17 份讀者指示用一個 heredoc 送進 fanout.js 失敗（指令過長時 bash 回報引號未結束）；改成先分九段存成暫存檔再合併送入。除了 workflow 腳本與五筆 context.md 記錄，我只建了這九個暫存檔。
- 三位讀者的回報被系統標記為「含有像指令的字樣」；看過內容，是引用檔案裡的設定檔名與訊息標記，沒有任何要求我做事的文字。

相關路徑：
- F:/ymlab/fankeel/.fankeel/build/task-20261126T085925/workflow-ask-1.js
- F:/ymlab/fankeel/.fankeel/build/task-20261126T085925/context.md
- F:/ymlab/fankeel/.fankeel/build/task-20261126T085925/scratch/judge-items-01.json 到 judge-items-09.json（暫存，可刪）
- F:/ymlab/fankeel/.fankeel/build/ask/1-todo-skill-injection-brief.md

## 人類的回答

answered: 2026-11-26T09:28:09.940Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 桌面版 station 現在是哪一種難用？（紀錄裡只有「整個又變得好難用」，沒有說是哪一頁、哪個動作） | 現在講不出來，開任務後在真畫面上一頁一頁指 | 第一個 慢 沒有做分段 LOADING 就是需要的才LOADING 第二 畫面上東西太多 分類不夠明確 請站在開發者 或是 PM 開發者角度來看 | 分支外 |
| 11-03 以來三千兩百多筆 commit 現在只存在這台電腦。main 先不推的同時，要不要另外存一份到遠端的「備份分支」？（備份分支是遠端上另開的一條線，別人更新外掛時拿不到它，只是多一份存檔） | 什麼都不推，連備份分支也不要 | 先都不推送 因為 STATION 就是不滿意 | 分支外 |
| 有 13 條待辦在等這個專案以外的事（換新電腦、別家廠商改條款、上游工具修好、你哪天想錄講解影片）。要留在清單上，還是先關掉？ | 留著不動 | 關掉，每條留一行「事情發生再重開」 | TODO 收斂後的未結數從 55 條變成 42 條 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-26T09:35:15.395Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

