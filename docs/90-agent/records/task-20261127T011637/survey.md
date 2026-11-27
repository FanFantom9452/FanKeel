# Survey — TODO 全表盤點（2026-11-27，第三版）

結論：78 條全部列出，下一站是 design。你同意加上 design 站，路線改成 survey → design → plan → build → verify → land；Station 四模型重測你選了現在就跑，所以它在 design 站跑，不放進 build。現在能做的有 27 條，其中 3 條是你這次選進來的，1 條是 Station 四模型重測。四模型重測的觸發事件已經發生，因為 design skill 在基準草圖之後改過並發了兩版。另有 2 條會在這輪直接關掉，因為它們的決定已經判完或併進別條。沒有要你另外決定的條目了。其餘 51 條在等日期、等別的工作或等外部事件，Watch 的 43 條也算在裡面；Watch 都還沒過 60 天，所以不必問要不要保留。

> fankeel map — F:\ymlab\fankeel\.fankeel\map.md
> 3758 markdown files, 62 planned, not built, 934 retired, 1284 undeclared
> snapshot of HEAD 5c6783bad

> fankeel survey — 4666 files, matching: todoholders, natures, writebrief
> source: git
> skipped: 3 over the size cap, 1692 with no pattern for their extension
> lib/designtraits.js:12  const NATURES = ['tool', 'saas', 'app', 'landing'];
> lib/designtraits.js:28  function natures(line) {
> lib/todoholders.js:10  function todoHolders(root, selfId, configDir) {
> scripts/ledger.js:833  function writeBrief(root, planOpt, n) {

- do now：task-6 start｜holder 不認 claudeDir；start-1 start 拒絕測試｜缺對照組；suite-11 suite 對照組｜跳過算通過；design-22 nature 未知詞｜靜默丟掉；mod-2 mod｜strict 型別警告；design-35 design｜相反 9 條照判決落地；design-23 設計來源去向表｜沒畫；design-29 designmotionhq 27 條｜沒內文；design-34 總表漏列的來源｜沒讀；design-27 更精確的數值｜沒寫回；design-24 場景卡前 4 張｜沒寫；design-36 design｜元件卡進 brief；away-16 away｜拒絕後繼續 hook；away-17 build⇄verify 來回｜待盤點；suite-12 land 測試落差｜待盤點；card-1 任務卡｜worktree 漏欄；pane-33 Pane TODO｜其餘畫面沒畫；station-ui-12 station 新 bundle｜沒重拍；station-ui-24 盤點五頁面｜render 沒到 ship；station-ui-27 Now 選項 radio｜高 42px；test-19 測試｜整套太慢，等閒時重量；away-15 away｜離開時改成拒絕後繼續；design-26 相反的 9 條規則｜待決；land-23 任務卡｜格式、架構圖、分層；render-16 render｜其餘三種使用者狀態；hooks-4 文件｜其餘釘版本句子沒重量；design-37 四模型草圖｜沒重測

entries: 78 listed, 78 in TODO

你的回答：關卡選 Stay in Survey，要加 Station 四模型重測；兩條任務卡選合成一條；render 其餘三種狀態選這輪一起做；版本句選這輪一起量；四模型重測選現在就跑；並同意加上 design 站。

查證的地方：
- scripts/task.js:680 — 拒絕時仍傳 `live.liveConfigDir()`，沒有用 `claudeDir(opts)`，所以 task-6 仍成立。
- tests/task-todo-holders.test.js:99 — `--force` 案例只斷言結束碼與 todo，沒斷言 worktree，所以 start-1 仍成立。
- tests/station-v2-ui.test.js:13 — 沒裝 station-ui 套件時 vitest 測試被跳過，所以 suite-11 仍成立。
- lib/designtraits.js:28 — `natures()` 還沒修，所以 design-22 仍成立。
- git log 4bfa8875a — design-31（流程表的 scenes 欄）已合進 main，所以 design-24 與 design-36 的前置條件成立。
- 已安裝的 plugin 是 0.263.0，今天 01:04 更新，和原始碼同版；28888 的 station 有回應。所以三條 station 重拍的前置條件看起來成立。
- tasklist 數到 6 個 node.exe，低於 test-19 要求的個位數門檻。
- `.fankeel/tmp/designmotionhq/site/` 有 79 個檔，所以 design-29 讀得到原文。
- docs/90-agent/reports/evidence/2026-11-27-four-model-station/design.md:37 — 四模型基準在這裡。基準是 0.261.2 畫的，21040a9f8 提交；之後 design skill 有 7ece3a32d（scenes 欄）並發了 0.262.0、0.263.0。所以四模型重測等的事件已經發生。

## 四模型重測（Station 前端重新設計草圖，design 站做）

上一次量了什麼：fankeel 0.261.2 時，fable、opus、sonnet、haiku 四個模型各用同一份 Situation 和同一份草圖 prompt，各畫一張全新的 Station 草圖。量的是四件事：草圖繞著什麼組織、第一眼最大的區塊、花了多少 tokens、花了幾秒。

| 模型 | 繞著什麼組織 | 第一眼最大 | tokens | 時間 |
|---|---|---|---|---|
| fable | 回答動作（答題台，鍵盤操作） | 等最久那關的深色答題卡 | 95,548 | 370 s |
| opus | 待答的問題 | 等最久那題和三個大按鈕 | 59,007 | 170 s |
| sonnet | 等待時間 | 等最久的關卡（41 分鐘） | 91,263 | 315 s |
| haiku | 一次只答一關 | 左欄前景關卡卡片 | 89,869 | 188 s |

紀錄放在 docs/90-agent/reports/evidence/2026-11-27-four-model-station/。裡面有四張草圖 sketch-F/O/S/H.html、並排比較頁 compare.html，以及 design.md 的 Situation 和結果表。

這次在 design 站要做的範圍如下：
1. 用同一份 Situation 和同一份草圖 prompt，派四個 `fankeel-mockup`，model 各設 fable、opus、sonnet、haiku，四個一次派出。
2. 新草圖寫到新目錄，compare.html 加一欄舊版對照。
3. 寫下每個模型在四件事上的變化。

要注意一件事。基準之後 design skill 只多了 scenes 欄和它的 lint；場景卡（design-24）和相反 9 條的改寫（design-35）都還沒落地。你選了現在就跑，所以這次量到的是 scenes 欄的影響；那兩條做完後可以再測一次。

## Ready（16 條）

程式小修，一個 session 內做得完：
- task-6 start｜holder 不認 claudeDir — 查過 scripts/task.js:680，仍成立；範圍：改傳 `claudeDir(opts)`，加一條 `--claude-dir` 測試 — do now
- start-1 start 拒絕測試｜缺對照組 — 查過測試檔 :99，仍成立；範圍：在 `--force` 案例加開 worktree 的 profile，並斷言 worktree 存在 — do now
- suite-11 suite 對照組｜跳過算通過 — 查過 station-v2-ui.test.js:13；範圍：對照組把 skip 記成 not run at base，不算通過 — do now
- design-22 nature 未知詞｜靜默丟掉 — 查過 lib/designtraits.js:28；範圍：遇到未知詞時印出該詞並以 1 結束，加一條測試 — do now
- mod-2 mod｜strict 型別警告 — 範圍：修掉 116 條型別警告，先查 TS5097 的設法，再把 development.md:15 改成 `--strict`。工作量中等，跑之前要先清掉 CLAUDE_CODE_CHILD_SESSION — do now

設計規則與來源索引（這些條目有先後順序）：
- design-35 design｜相反 9 條照判決落地 — 範圍：改 data-extremes.md:31、saas.md:39、ui-guide.md:276 — do now
- design-23 設計來源去向表｜沒畫 — 範圍：寫索引檔和可篩選的 HTML，它是 design-27、29、34 的前置 — do now
- design-29 designmotionhq 27 條｜沒內文 — 本機副本在；範圍：派一位 reader 補 27 條內文，寫進索引 — do now
- design-34 總表漏列的來源｜沒讀 — 範圍：把 19 個來源列進索引，標「沒讀到」 — do now
- design-27 更精確的數值｜沒寫回 — 範圍：167 條逐條寫回 rules；量大，要排在索引之後 — do now
- design-36 design｜元件卡進 brief — design-31 已合併，前置條件成立；範圍：元件卡、`writeBrief` 接卡片、lint 四條 — do now

流程與 hook：
- away-16 away｜拒絕後繼續 hook — 範圍：寫 PermissionRequest hook 和三種測試。Desktop 實測要你真的離開一次，那一步會留到之後 — do now
- away-17 build⇄verify 來回｜待盤點 — 範圍：盤點 records 和 registry，提出 build review 規則的改法 — do now
- suite-12 land 測試落差｜待盤點 — 範圍：先盤點過去 land 失敗的原因，再做 1 到 4 項；量大 — do now
- card-1 任務卡｜worktree 漏欄 — 你選了合成一條；範圍：補 trailer 或改讀 merge 範圍，加專門寫卡的 agent，再把格式那條剩下的四件（架構圖、依風險分級的證據段、design 重做幾次、你核可一張真的卡）併進來；sepia 要派 researcher 重讀 — do now

畫面：
- pane-33 Pane TODO｜其餘畫面沒畫 — 卡在 328 寬的 terminal-pane SVG；範圍：讓它縮放或寫豁免，再重審到 ship — do now

## Needs a decision（6 條）

- away-15 away｜離開時改成拒絕後繼續 — 判決已選 D，實作已開成 away-16；範圍：關掉這條 — do now
- design-26 相反的 9 條規則｜待決 — 9 條都判過了，落地已開成 design-35；範圍：關掉這條 — do now
- land-23 任務卡｜格式、架構圖、分層 — 你選了合成一條；範圍：剩下四件併進 card-1，再關掉這條 — do now
- render-16 render｜其餘三種使用者狀態 — 你選了這輪一起做；範圍：先從 render-15 的紀錄查出是哪三種狀態，再照 contrast 的寫法補 render.json 的鍵、CLI 旗標和測試 — do now
- hooks-4 文件｜其餘釘版本句子沒重量 — 你選了這輪一起量；範圍：10 處句子逐句在 2.1.332 實測，把版本和日期寫回句子旁 — do now
- design-21 全部設計提煉總整｜待討論 — 判決選 A，13 條子條目都開了；waiting on design-23 到 design-36 這些子條目做完，再關這條上層條目

## Blocked（12 條）

解除封鎖，轉成現在能做：
- station-ui-12 station 新 bundle｜沒重拍 — plugin 今天已更新到 0.263.0，28888 有回應；範圍：派 render reviewer 重拍 — do now
- station-ui-24 盤點五頁面｜render 沒到 ship — 和 station-ui-12 同一次重拍 — do now
- station-ui-27 Now 選項 radio｜高 42px — 同一次重拍，再跑 a11y 探針確認 — do now
- test-19 測試｜整套太慢，等閒時重量 — 這台機器現在只有 6 個 node.exe；範圍：整套連跑三次量時間，大約 40 分鐘 — do now
- design-24 場景卡前 4 張｜沒寫 — 它等的 design-31 已合併（4bfa8875a）；範圍：寫四張卡，並改成合派一位 reviewer — do now

仍在等：
- design-32 場景卡試跑｜沒量 — waiting on design-24 落地
- design-25 saas.md 四節｜鎖在 SaaS — waiting on design-32 試跑通過
- verify-11 禁用寫法表｜自己先開 task 層 — waiting on 2026-12-25 的 30 天檢討
- agent-4 Code Mode｜推出後再測 — waiting on 上游讓 Code Mode 能在 `-p` 或 Desktop 開
- build-17 knip｜未用 export 檢查關著 — waiting on knip 認得 CJS namespace（上一輪查的 6.48.0 還不認得；這輪沒重查）
- chartroom-1 chartroom｜改動還沒補回上游 — waiting on 你決定把 chartroom 獨立拉出去
- audit-1 Trovara 文件｜等新機器再搬 — waiting on 你換新機器

## Watch（44 條，最舊的蓋章是 11-07，都沒過 60 天）

觸發事件已發生，轉成現在能做：
- design-37 四模型草圖｜沒重測 — design skill 在基準之後改過並發版；在 design 站跑，範圍見上方「四模型重測」一節 — do now

測試偶發紅，等它再紅一次才查：
- audit-10 測試｜serve 重啟測試偶發紅 — keep
- await-15 測試｜await 閘門頁偶發紅 — keep
- flaky-1 測試｜reviewcheck 偶發紅 — keep
- flaky-3 測試｜inject 髒檔偶發紅 — keep
- flaky-4 測試｜task-worktree 偶發紅 — keep
- flaky-5 測試｜serve 整套下偶發紅 — keep
- flaky-6 station｜加入測試偶發紅 — keep
- test-1 測試｜整套偶有重跑就好的紅 — keep
- test-8 測試｜三個失敗原因未查明 — keep
- test-14 測試｜整套才紅的兩個測試偶發 — keep
- stall-1 整機卡頓｜同步監看暫存檔 — keep

要你在實機或真實情境遇到：
- ask-4 ask 截圖｜事後查不回 — keep
- away-5 auto mode 硬停｜沒實測紀錄 — keep
- away-14 離開時｜MCP 伺服器詢問沒人接 — keep
- entry-4 station 圖｜gate 標記未實測 — keep
- pane-34 Pane TODO｜survey 開著卻空白 — keep
- pane-35 Pane 本輪 TODO｜點不開 — keep
- survey-8 盤點 gate｜只給 md 無頁 — keep
- station-99 跨電腦讀檔｜沒指南沒實測 — keep
- station-103 station｜等版面重新設計任務 — keep（四模型重測只畫草圖，不是 Station 版面重新設計任務本身）
- record-7 機器層設定｜換電腦時帶不走 — keep
- record-8 跨專案習慣｜記在單一專案 — keep
- compact-9 濃縮｜不保留使用者糾正 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔 — keep

等 Claude Code 或外部廠商：
- guard-23 guard｜skill 載入指令沒擋 — keep（等 Desktop 跑到 2.1.332，這輪沒查 Desktop 版本）
- plugin-2 plugin｜沒宣告最低版本 — keep（同上）
- pane-18 Pane｜monitor、workflow 沒列 — keep
- pane-21 Pane｜Desktop 實機沒點過 — keep
- pane-30 Pane｜遠端 chip 沒反應 — keep
- station-ui-21 k-ready 計畫｜第三項沒做 — keep
- foreign-model-4 別家訂閱工具｜Codex 觀望 — keep
- foreign-model-5 Gemini 訂閱｜不准程式接 — keep
- entry-1 多平台交付｜等第二平台再定 — keep
- render-2 渲染審查｜UI-TARS 還沒試成 — keep
- survey-1 survey｜只認得內建的幾種語言 — keep
- survey-2 survey｜graphify 還不能接 — keep

設計與其他：
- design-18 設計走查｜缺漏留言待量 — keep
- design-30 designmotionhq 畫面｜未看 — keep（等 design-32）
- design-33 設計來源候選｜沒判 — keep（等 design-32）
- model-3 主控 agent｜模型沒對照過 — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收 — keep
- explain-2 講解影片｜等發版需要時再做 — keep
- tour-2 station 導覽｜已移除待重做 — keep

- modules: scripts/task.js — touched
- modules: lib/designtraits.js — touched — exports: natures, NATURES
- modules: scripts/ledger.js — touched — exports: writeBrief
- modules: lib/todoholders.js — not touched — task-6 只改呼叫端傳的參數
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-judge.md — not checked
- modules: agents/fankeel-render-reviewer.md — not checked
- modules: agents/fankeel-todo-writer.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — not checked
- modules: skills/fankeel-design/direction.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: lib/plantasks.js — not checked
- modules: scripts/design-traits.js — not checked
- modules: skills/fankeel-design/scenes/README.md — not checked

planned, not built: 共 62 頁，這輪沒有逐頁讀；這次盤點不畫新畫面
not found: none
unknown: station 有沒有在 plugin 更新後重啟，要等重拍時才確定；Desktop 的 CLI 版本沒查；knip 最新版這輪沒重查；render-16 指的是哪三種狀態，要等 plan 讀 render-15 才知道
skipped: 1692 個檔沒有可掃的寫法、3 個檔超過大小上限。這次是盤點 TODO 條目，不是掃程式，所以沒有逐一打開
users: docs/02-architecture/users.md
scale: none — 這次盤點沒有畫面變動；四模型重測只畫草圖
considerations: stops=none; away=n; neighbours=none
branch: none（在 main 上）
class: architectural — 這是 patrol 的固定路線，裡面有 design-36、away-16 這種新子系統
route: [survey] → design → plan → build → verify → land（你同意後由 controller 改的）

四模型重測在 design 站先跑。其餘 26 條到 plan 再分成六組：程式小修、設計索引、流程與 hook、任務卡、畫面重拍與 render 狀態、量測（整套測試計時、版本句重量）。

reads:
docs/90-agent/todo/design-37.md — 四模型重測的做法與完成條件，design 站先跑
docs/90-agent/reports/evidence/2026-11-27-four-model-station/design.md — 基準的 Situation、prompt 與結果表
docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md — away-16 的上游判決
docs/90-agent/judgements/2026-11-26-design-extract-census.md — 設計索引系列的上游判決
docs/90-agent/judgements/2026-11-26-nine-contrary-rules.md — design-35 的逐條判決
docs/90-agent/judgements/2026-11-26-component-spec-home.md — design-36 元件卡的上游判決
docs/90-agent/todo/card-1.md — 任務卡新方向，land-23 併進來
docs/90-agent/todo/suite-12.md — land 測試落差五項

```json gate
{
  "plain": {
    "done": "我照你的回答把路線加上 design 站，並把四模型重測改成在 design 站跑。",
    "result": "能做的仍是 27 條；四模型重測在 design 站先跑，其餘 26 條到 plan 再分組。",
    "decide": "你已同意進 design 站，所以這一關只是確認前往 design。",
    "risk": "現在跑只量得到 scenes 欄的影響；station 是否已重啟、Desktop 版本和 knip 新版這輪都沒查。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 全表盤點，前往 design 站先跑四模型重測嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Design (Recommended)", "description": "design 站用同一份 prompt 派 fable、opus、sonnet、haiku 各畫一張 Station 草圖，和 0.261.2 基準並排比較。" },
        { "label": "Stay in Survey", "description": "留在盤點，改哪幾條算能做，或重查某一條。" },
        { "label": "暫停", "description": "先停在這裡，報告留著，之後再從這份盤點接著做。" }
      ]
    }
  ],
  "next": "盤點第三版完成：回來後從 Survey→Design 的關卡前往 design，先跑四模型重測。"
}
```
