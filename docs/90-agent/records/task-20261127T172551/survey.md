# Survey — TODO 全表盤點

- do now：pane-37 Pane 總覽｜改版沒先給人看；await-30 `await.js`｜brain 卡住無訊號；away-16 away｜拒絕後繼續 hook；away-17 build⇄verify 來回｜待盤點；design-22 nature 未知詞｜靜默丟掉；design-23 設計來源去向表｜沒畫；design-24 場景卡前 4 張｜沒寫；design-27 更精確的數值｜沒寫回；design-29 designmotionhq 27 條｜沒內文；design-34 總表漏列的來源｜沒讀；design-35 design｜相反 9 條照判決落地；design-36 design｜元件卡進 brief；init-5 init｜還沒草擬 task 層；mod-2 mod｜strict 型別警告；pane-33 Pane TODO｜其餘畫面沒畫；start-1 start 拒絕測試｜缺對照組；station-118 v3 分頁｜重啟後不重載；suite-11 suite 對照組｜跳過算通過；suite-12 land 測試落差｜待盤點；task-6 start｜holder 不認 claudeDir；away-15 away｜離開時改成拒絕後繼續；design-26 相反的 9 條規則｜待決；station-ui-12 station 新 bundle｜沒重拍；station-ui-24 盤點五頁面｜render 沒到 ship；station-ui-27 Now 選項 radio｜高 42px

結論：82 條都看過，第一優先是新開的 Pane 總覽那條，所以路線加了 design：先把 Pane 上一版和現在並排畫給你看，再決定還原、合併還是重畫。另有 24 條可以這輪做，其餘在等事件或條件。

Pane 的來龍去脈：Station v3 任務（task-20261127T011637）在 11-27 的 c308268a3、70a4ba669、2f9698864、d48fac483 四個 commit，照 mockup-F6.html 把 Pane overview 改成文字列（docs/99-archive/2026-11-27-station-v3-design.md:95-99）。可是同一份設計的 Pane 區塊表寫的是「保留順序」，原本是關卡倒數環、ctx／5h／7d、花費、TODO 環這些圖形（.fankeel/build/task-20261127T011637/design-2.md:85-90）。F6 只有 render reviewer 回 ship（.fankeel/build/2026-11-27-station-redesign/mockup-review-F6.md），design-2.md 沒有你針對 Pane 圖的原話。你說的「盡量視覺化」，我在判決、TODO、plan、reference 與 memory 裡都找不到，表示它從沒被記下來；逐字稿我沒有搜。上一版的程式在 c308268a3^ 的 hooks/pane-svg.ts。

設計提煉那組的前置條件已經解開，因為流程表 scenes 欄（design-31）已合進 main（4bfa8875a），所以場景卡與元件卡兩條從等待改成可做。

> fankeel map — 3811 markdown files, 62 planned, not built, 963 retired, 1303 undeclared（snapshot 2702a9172；鄰居 session 之後又推了 f4228a160 的 0.264.2）

> fankeel survey — 4740 files, matching: permissionrequest, natures, stalled, components, onboard, taskcard
> source: git
> skipped: 3 over the size cap, 1699 with no pattern for their extension
> declarations: lib/designtraits.js:12 NATURES、:28 natures()；lib/onboard.js:106 cheap()（沒有 suite／lint 相關宣告）；lib/taskcard.js:24 mergeOf()

entries: 82 listed, 82 in TODO

## Ready

- pane-37 Pane 總覽｜改版沒先給人看 — 今天新開；reader 查過 pane-33、pane-34、pane-35、station-103 等 8 條，沒有一條講同一件事 — do now（第一優先）
- await-30 `await.js`｜brain 卡住無訊號 — 查 scripts/await.js:326-330，busy 分支仍只叫人再跑 await，沒有偵測閒置的 brain — do now
- away-16 away｜拒絕後繼續 hook — 查 hooks/hooks.json 與 hooks/*.js 都沒有 PermissionRequest 註冊；動工前要先在 Desktop 實測 — do now
- away-17 build⇄verify 來回｜待盤點 — git log 沒有任何盤點的 commit，紀錄在 docs/90-agent/records/task-20261126T160536/ — do now
- card-1 任務卡｜worktree 漏欄 — 查 lib/taskcard.js:263-266，仍用 Fankeel-Task trailer 在合併範圍內找 commit，trailer 缺時欄位照樣是空的；使用者 11-27 要改成專門 agent 寫敘事卡，和任務卡重設計是同一張卡 — needs the user
- design-22 nature 未知詞｜靜默丟掉 — 查 lib/designtraits.js:28，natures() 仍直接濾掉未知詞 — do now
- design-23 設計來源去向表｜沒畫 — docs/90-agent/reference 下沒有索引檔（sources.md 是別的頁） — do now
- design-27 更精確的數值｜沒寫回 — skills/fankeel-design/rules 沒有一個檔帶 [designmotionhq] 標籤 — do now
- design-29 designmotionhq 27 條｜沒內文 — 本機 .fankeel/tmp/designmotionhq/site/ 還在，可以讀 — do now
- design-34 總表漏列的來源｜沒讀 — 索引檔還不存在，所以這 19 列也沒有 — do now
- design-35 design｜相反 9 條照判決落地 — skills/fankeel-design/rules/data-extremes.md:31 仍是「disabled while pending」舊句，ui-guide.md 沒有 FAQ 註記 — do now
- design-36 design｜元件卡進 brief — 它等的 scenes 欄 commit 7ece3a32d 已在 main；reference/components 目錄還不存在 — do now
- init-5 init｜還沒草擬 task 層 — lib/onboard.js 與 scripts/onboard.js 對 suite task、lint、typecheck 零命中 — do now
- mod-2 mod｜strict 型別警告 — 我沒有重跑 `claude plugin validate . --strict`，git log 沒有修型別的 commit — do now
- pane-33 Pane TODO｜其餘畫面沒畫 — .fankeel/render.json:35 已有 states 與 act，剩 11-26 render reviewer 回 fix 的 328 寬 SVG 問題（縮放或豁免由 plan 定） — do now
- start-1 start 拒絕測試｜缺對照組 — tests/task-todo-holders.test.js:99-105 的 --force 案例只斷言 registry，沒斷言 worktree — do now
- station-118 v3 分頁｜重啟後不重載 — scripts/station.js:747 只在載入 /v3 頁時檢查過期，station-ui/src/v3/Shell.tsx 沒有任何重啟比對 — do now
- suite-11 suite 對照組｜跳過算通過 — scripts/suite.js:456 只有 red at base，沒有 not run at base 的分類 — do now
- suite-12 land 測試落差｜待盤點 — git log 沒有盤點或修正的 commit — do now
- task-6 start｜holder 不認 claudeDir — scripts/task.js:680 仍傳 live.liveConfigDir()，lib/live.js:29 只讀環境變數 — do now

## Needs a decision

- away-15 away｜離開時改成拒絕後繼續 — 判決 2026-11-26-away-deny-instead-of-prompting 已選 D，實作另開成條目；這條在 plan 收掉 — do now
- design-21 全部設計提煉總整｜待討論 — 已選 A，13 條子項還開著；改成 Blocked — waiting on 13 條子項落地
- design-26 相反的 9 條規則｜待決 — 判決 2026-11-26-nine-contrary-rules 九條都判了，落地另開成條目；這條在 plan 收掉 — do now
- hooks-4 文件｜其餘釘版本句子沒重量 — 本文列 hooks/agent-end.js:45、hooks/title.js:6 等 10 處，沒有任何重量的 commit — needs the user
- land-23 任務卡｜格式、架構圖、分層 — 它等的 board Mermaid（574a9a1cd）已在 main，時機到了；剩架構圖、證據段、重做次數、核可真卡四件 — needs the user
- render-16 render｜其餘三種使用者狀態 — scripts/render.js 只會拍高對比，沒有其他狀態的旗標；這輪 gate 沒有空位，留到下次盤點 — needs the user

## Blocked

- agent-4 Code Mode｜推出後再測 — upstream 我沒有上網查，stamp 11-26 — waiting on Code Mode 在 -p 或 Desktop 開放
- audit-1 Trovara 文件｜等新機器再搬 — fankeel 還有 24 條要做 — waiting on 其餘功能落地與換新機器
- build-17 knip｜未用 export 檢查關著 — upstream 我沒有上網查 — waiting on knip 認得 CJS namespace
- chartroom-1 chartroom｜改動還沒補回上游 — 沒有要獨立拉出去的紀錄 — waiting on 決定把 chartroom 拉出去
- design-24 場景卡前 4 張｜沒寫 — 它等的 design-31 已合進 main，skills/fankeel-design/scenes/ 只有 README.md；升回 Ready — do now
- design-25 saas.md 四節｜鎖在 SaaS — 前一條場景卡試跑還沒做 — waiting on 場景卡試跑
- design-32 場景卡試跑｜沒量 — 前 4 張場景卡還沒寫 — waiting on 前 4 張場景卡
- station-ui-12 station 新 bundle｜沒重拍 — 已裝 plugin 0.264.2；station 有沒有重啟我沒確認，:28888/health 回 not here — do now（先確認 station 重啟再重拍）
- station-ui-24 盤點五頁面｜render 沒到 ship — 同一個重拍條件 — do now（同上）
- station-ui-27 Now 選項 radio｜高 42px — 同一個重拍條件 — do now（同上）
- test-19 測試｜整套太慢，等閒時重量 — 現在有 12 個 node.exe，不是個位數；restamp 11-28 — waiting on 機器閒下來
- verify-11 禁用寫法表｜自己先開 task 層 — on: 12-25 還沒到 — waiting on 12-25

## Watch

所有 Watch 的 stamp 都在 11-07 之後，沒有滿 60 天的，所以這輪不問要不要留。

- ask-4 ask 截圖｜事後查不回 — keep
- audit-10 測試｜serve 重啟測試偶發紅 — keep
- await-15 測試｜await 閘門頁偶發紅 — keep
- away-5 auto mode 硬停｜沒實測紀錄 — keep
- away-14 離開時｜MCP 伺服器詢問沒人接 — keep
- compact-9 濃縮｜不保留使用者糾正 — keep
- design-18 設計走查｜缺漏留言待量 — keep
- design-30 designmotionhq 畫面｜未看 — keep
- design-33 設計來源候選｜沒判 — keep
- design-37 四模型草圖｜沒重測 — 它等的事件已發生：design-31 改了 skills/fankeel-design/SKILL.md 並發版 0.262.0；這輪沒有空位問 — needs the user
- entry-1 多平台交付｜等第二平台再定 — keep
- entry-4 station 圖｜gate 標記未實測 — keep
- explain-2 講解影片｜等發版需要時再做 — keep
- flaky-1 測試｜reviewcheck 偶發紅 — keep
- flaky-3 測試｜inject 髒檔偶發紅 — keep
- flaky-4 測試｜task-worktree 偶發紅 — keep
- flaky-5 測試｜serve 整套下偶發紅 — keep
- flaky-6 station｜加入測試偶發紅 — keep
- foreign-model-4 別家訂閱工具｜Codex 觀望 — keep
- foreign-model-5 Gemini 訂閱｜不准程式接 — keep
- guard-23 guard｜skill 載入指令沒擋 — keep
- model-3 主控 agent｜模型沒對照過 — keep
- pane-18 Pane｜monitor、workflow 沒列 — keep
- pane-21 Pane｜Desktop 實機沒點過 — keep
- pane-30 Pane｜遠端 chip 沒反應 — keep
- pane-34 Pane TODO｜survey 開著卻空白 — keep
- pane-35 Pane 本輪 TODO｜點不開 — keep
- plugin-2 plugin｜沒宣告最低版本 — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收 — keep
- record-7 機器層設定｜換電腦時帶不走 — keep
- record-8 跨專案習慣｜記在單一專案 — keep
- render-2 渲染審查｜UI-TARS 還沒試成 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔 — keep
- stall-1 整機卡頓｜同步監看暫存檔 — keep
- station-99 跨電腦讀檔｜沒指南沒實測 — keep
- station-103 station｜等版面重新設計任務 — keep
- station-ui-21 k-ready 計畫｜第三項沒做 — keep
- survey-1 survey｜只認得內建的幾種語言 — keep
- survey-2 survey｜graphify 還不能接 — keep
- survey-8 盤點 gate｜只給 md 無頁 — keep
- test-1 測試｜整套偶有重跑就好的紅 — keep
- test-8 測試｜三個失敗原因未查明 — keep
- test-14 測試｜整套才紅的兩個測試偶發 — keep
- tour-2 station 導覽｜已移除待重做 — keep

## Modules

- modules: skills/fankeel-build/SKILL.md — not checked
- modules: lib/station.js — not checked
- modules: scripts/record.js — not checked
- modules: lib/plantasks.js — not touched — 元件卡的 plan lint 會改它，plan 時再讀
- modules: scripts/design-traits.js — not touched — nature 報錯會改它，plan 時再讀
- modules: skills/fankeel-design/scenes/README.md — not touched — 場景卡照它的詞表寫
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-planner.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not touched — 只讀了流程
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: scripts/onboard.js — not touched — grep 過，沒有 suite 草稿
- modules: agents/fankeel-init-scout.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: skills/fankeel-station/SKILL.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: +15 more — not checked

planned, not built: 62 頁（map.md 列出；這輪沒有逐頁讀）
not found: PermissionRequest 只出現在型別檔 .claude-plugin/types/，沒有任何 hook 用它
unknown: station 有沒有重啟；mod-2 的 116 條警告現在剩幾條；兩個 upstream 條件沒上網查
skipped: 1699 個沒有宣告樣式的檔（多是 md、json、css），條目都是我直接 grep 核對的，所以沒派 reader；3 個超過大小上限的檔沒有開
users: docs/02-architecture/users.md
scale: | 現在 | 950 sessions across 32 projects | about 4,700 | 11,503,049 B |（v3 分頁重載那條碰到這張畫面）
considerations: stops=none; away=n; neighbours=docs/02-architecture/users.md
branch: none — 在 main 上，另有一個 live session 在 ask
class: architectural — 盤點路線固定，而且元件卡會改 plan 與 build 共用的 brief 介面
route: fankeel — route: survey → design → plan → build → verify → land（因為 Pane 要先畫圖給你看，所以加 design；任務卡若選先畫卡，也在同一個 design 畫）

我沒有整份讀完五份判決，只讀了條目裡抄錄的判決行與邊界；plan 動手前要逐行讀。

reads:
docs/90-agent/todo/pane-37.md — 第一優先：Pane 改版的出處與完成條件
docs/90-agent/judgements/2026-11-26-design-extract-census.md — 設計提煉 9 條的禁止與限制
docs/90-agent/judgements/2026-11-26-nine-contrary-rules.md — 相反 9 條的原文與排除原因
docs/90-agent/judgements/2026-11-26-component-spec-home.md — 元件卡的位置、lint 與測試
docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md — 拒絕 hook 的邊界與實測前提
docs/90-agent/judgements/2026-11-27-constraint-sink-video.md — init 草擬 task 層的做與不做
.fankeel/build/task-20261127T172551/context.md — 這輪已核對的程式位置

```json gate
{
  "plain": {
    "done": "我逐條看完 82 條 TODO。我也查出 Pane 的改版出處：11-27 的 Station v3 任務照 F6 設計稿把它改成文字列。",
    "result": "Pane 那條新開成第一優先，路線因此加了 design；另有 24 條可以這輪做，其餘在等事件或條件。",
    "decide": "你要決定 Pane 先並排看圖還是直接還原，以及任務卡和版本句子兩件怎麼處理。",
    "risk": "你說的「盡量視覺化」沒有記在任何檔案，我沒搜逐字稿；我也沒重跑 plugin 型別檢查，沒確認 station 已重啟。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 全表盤點，先在 design 處理 Pane，再把其餘可做的排進 plan？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 先處理第一優先的 Pane 總覽：把上一版和現在並排畫給你看，照你的選擇定方向，改設計前一定先給圖再問。之後 plan 把其餘 24 條分組排工。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在盤點，你可以改某一條的處置或優先順序。"
        },
        {
          "label": "暫停",
          "description": "現在停下，清單留在報告裡，下次回來從 design 的 Pane 那條接著做。"
        }
      ]
    },
    {
      "header": "Pane 方向",
      "question": "Pane 總覽被 11-27 的 Station v3 改成文字列，要怎麼回到你要的樣子？",
      "multiSelect": false,
      "options": [
        {
          "label": "先並排看圖再定 (Recommended)",
          "description": "design 把上一版（圖形的環與長條）和現在的文字列並排畫出來，你看過再選還原、合併或重畫。這樣多一輪看圖，但不會再沒看過就改。"
        },
        {
          "label": "直接還原上一版",
          "description": "build 把 Pane overview 退回 11-27 改版前的畫法，不先畫圖。v3 加的「需不需要你」第一列也會跟著拿掉，除非另外補回。"
        },
        {
          "label": "保留現在只修小處",
          "description": "文字列留著，只把個別區塊改回圖形。你說的視覺化方向不會整個回來。"
        }
      ]
    },
    {
      "header": "任務卡重做",
      "question": "任務卡的兩條（worktree 漏欄、格式與架構圖）要怎麼做？",
      "multiSelect": false,
      "options": [
        {
          "label": "併成一件先畫卡 (Recommended)",
          "description": "兩條改的是同一張卡，所以併成一件。在同一個 design 先畫一張敘事版任務卡給你看，再補 worktree 漏欄與架構圖。"
        },
        {
          "label": "只補 worktree 漏欄",
          "description": "這輪只讓 worktree 任務的卡有 commit 與檔案欄。敘事卡與架構圖留到下次。"
        },
        {
          "label": "這輪不做",
          "description": "兩條都留著，任務卡維持現狀，worktree 任務的卡仍是空欄。"
        }
      ]
    },
    {
      "header": "版本句子",
      "question": "文件裡 10 處釘了 Claude Code 版本的句子，要不要這輪在目前版本重量？",
      "multiSelect": false,
      "options": [
        {
          "label": "這輪一起重量 (Recommended)",
          "description": "build 逐句在目前 CLI 實測，句子旁寫上版本與日期，被推翻的改寫。量之前要先清掉子 session 記號。"
        },
        {
          "label": "等下次升版再量",
          "description": "這條改成等 Claude Code 下一次升版。句子的量測日期會繼續變舊。"
        },
        {
          "label": "不量，刪掉條目",
          "description": "不再追這些句子的版本，條目刪掉。之後分不出行為是變了還是沒驗過。"
        }
      ]
    }
  ],
  "next": "回來後從 design 接著做：先把 Pane 上一版和現在並排畫給你看，再處理其餘 24 條。"
}
```
