- do now：station-119 v3 卡片端點；station-120 變更圖 fk 分支；station-121 任務表專案欄；station-122 PM 詳情頭行；station-123 PM 任務表時間；station-124 PM 任務表缺數；station-ui-29 PM 詳情跳轉；station-ui-30 Escape 連關；station-ui-32 PM 詳情表格；station-ui-33 PM 分頁數量；render-17 圖片 alt；build-23 修正輪派 reviewer；docs-24 users.md 行號；suite-12 land 測試落差；suite-13 ban-check 基線；test-31 設計來源測試；todo-12 todo done 偽造對話；away-16 away 拒絕 hook 實測；init-5 init task 層文件段；design-32 場景卡試跑；pane-39 驗收欄錯字；station-ui-28 TODO 表單三段；design-37 四模型草圖重測；inject-8 design 拆分 eval；await-30 brain 卡住結案；upstream-1 negations 誤報

結論：你在 survey 討論後把範圍定了，這個任務要做 4 塊：每輪注入縮減（照 11-29 四份判決）、三輪 eval 量測、你新提的 4 個問題，加上 26 條 do now TODO。範圍太大，一份計畫裝不下，我建議 plan 站拆成幾組計畫依序做。

> fankeel map — F:\ymlab\fankeel\.fankeel\map.md
> 4045 markdown files, 74 planned, not built, 1031 retired, 1403 undeclared

> fankeel survey — 4890 files, matching: workflow, fanout, inflight
> source: git
> skipped: 3 over the size cap, 1744 with no pattern for their extension
> files whose name matches: docs/90-agent/reports/evidence/2026-10-16-inflight-4-6-8/…（24 個量測檔）、docs/90-agent/todo/workflow-1.md（已結）

entries: 93 listed, 93 in TODO

這一輪的讀法：10 位 fankeel-reader（sonnet）分組重查每一條，我再親自開了 9 處引用核對（lib/station-v3-card.js:438、Detail.tsx:191、scripts/await.js:177、hooks/pane-lang.ts:106、knip.json:4、Now.css:22、design-24.md:5、plugin.json:250、lib/onboard.js:184），都和回報相符；station-120 的行號回報寫 436，實際在 438。

## Ready

- station-119 v3 卡片端點｜blocks 沒測 — tests/station-v3-card.test.js:562 仍只測 cardOf，/card 端點沒測 — do now
- station-120 變更圖｜fk 分支新提交不更新 — lib/station-v3-card.js:438 快取鍵不含 fk 分支 ref — do now
- station-121 任務表專案欄｜單 repo 空白 — lib/station-v3-tasks.js:137 只取 head.project，沒有退回資料夾名 — do now
- station-122 PM 詳情頭行｜開頭多分隔點 — station-ui/src/v3/pm/Detail.tsx:191 無條件印 project 與 · — do now
- station-123 PM 任務表｜列沒有時間 — lib/station-v3-tasks.js:137 回傳的列沒有 updatedAt — do now（和 station-121 改同一個函式，要排在一起）
- station-124 PM 任務表｜缺數和詳情不同 — lib/thread.js:133 和 :286 兩種算法仍不同 — do now
- station-ui-29 PM 詳情｜程式跳轉捲整頁 — Detail.tsx:20 仍用 scrollIntoView — do now
- station-ui-30 PM 詳情｜Escape 連關更多選單 — station-ui/src/v3/pm/Shell.tsx:60 沒有 preventDefault — do now
- station-ui-31 v3 舊首頁閘門頁｜到不了 — station-ui/src/v3/route.ts:48-57 仍把首頁送去 PM；要先抽出 GatePage 的 renderer — waiting on station-ui-32
- station-ui-32 PM 詳情｜全文沒渲染表格 — Detail.tsx:38 全文仍放在 pre 裡（條目寫的 :23 已位移） — do now
- station-ui-33 PM shell 四個分頁｜沒有數量 — lib/station-v3-tasks.js 回應沒有 counts 欄位 — do now
- pane-38 Pane｜build 任務完成數與耗時 — hooks/pane-status.ts:584-590 只算 done/total，ledger 沒有每個任務的時間 — needs the user（只記開始結束時間／連舊 ledger 一起回填／等總覽改版）
- render-17 圖片 alt｜可注入屬性 — lib/mdhtml.js:12-31 先處理圖片再處理連結，alt 會被改寫；測試沒有 onerror 例子 — do now
- away-16 away｜拒絕後繼續 hook — .claude-plugin/plugin.json:250 已註冊 hooks/away-deny.js；只剩 eval.js -p 實跑，Desktop 實測要你做 — do now（只做 eval 那半）
- build-23 build｜修正輪也派 reviewer — skills/fankeel-build/SKILL.md 搜「fix round with no plan」0 處 — do now
- docs-24 users.md｜行號引用位移 — scripts/docs-check.js 仍報 users.md:34、:35 位移 — do now
- init-5 init｜還沒草擬 task 層 — lib/onboard.js:184 已在 10a8c464a 落地；docs/01-guide/development.md 還沒有 suite task 一段 — do now（只補文件）
- suite-12 land 測試落差｜待盤點 — land-test-gaps.md 仍有 3 項「沒有」、1 項「一半」 — do now（工作量大，可能要拆）
- suite-13 ban-check｜基線全紅 — hooks、lib、scripts 仍有 12 處 renameSync( — do now
- test-31 設計來源測試｜篩選拿掉仍綠 — tests/design-sources.test.js:100-113 只讀已提交的 html — do now
- todo-12 todo done｜認不出偽造對話 — tests/todo-done-forged.test.js 不存在，lib/detail.js:788 仍是舊碼 — do now

## Needs a decision

- await-30 await.js｜brain 卡住無訊號 — scripts/await.js:177 的 unsentNow 已在 067569e55 落地；你同意結案 — do now（只做結案）
- design-21 全部設計提煉總整｜待討論 — lib/designtraits.js:15 已有 scenes 詞表，剩場景定義與卡片規則 — needs the user
- hooks-4 文件｜其餘釘版本句子沒重量 — 條目全文讀過，量測沒做 — needs the user（現在量／只量兩處／等 CLI 改版）
- inject-8 design 拆分｜沒量 eval — git log 看 design SKILL.md，eval 仍沒跑；你選照判決分開量 — do now
- inject-10 每輪注入依段落給｜待討論 — 你定了標準：縮減後 design 站分段還能再省一成（約 200 字）才做 — waiting on 縮減後重量字數
- land-24 land 併回｜撞名未追蹤檔 — scripts/land.js:255-264 仍只查 worktree 未提交檔 — needs the user（自動移開撞名檔／只改 foundRefusal／不做）
- mod-2 mod｜strict 型別警告 — docs/01-guide/development.md:15 已帶 --strict — needs the user（suite 也加 --strict／只留文件／結案）
- pane-33 Pane TODO｜其餘畫面沒畫 — pane-33.md:14 剩 328 寬 SVG 的點擊目標太小 — needs the user（縮放 SVG／render.json 記豁免／不動）
- pane-37 Pane 總覽｜改版沒先給人看 — pane-37.md:13 剩新舊並排給你看 — needs the user（還原舊版／合併／重畫）
- render-16 render｜其餘三種使用者狀態 — scripts/render.js:58-60 只有 --contrast — needs the user（先做 reduced-motion／先做 forced-colors／擱置）
- suite-11 suite 對照組｜跳過算通過 — tests/suite-not-run-base.test.js 已在 039405424 落地 — needs the user（結案／再補／改接 node_modules）
- test-30 source 測試｜related 沒人讀 — node --test tests/source.test.js 仍紅 — needs the user（測試放行 related:／讓 why.js 的讀法被認得／judge.js 不寫路徑）
- todo-13 todo 驗收｜補測試條目寫不出 — lib/todolint.js:285-290 仍拒絕「只因檔案不存在而紅」 — needs the user（A 放行新檔／B／維持）

## Blocked

- agent-4 Code Mode｜推出後再測 — claude --version 2.1.332，Code Mode 仍只在互動終端機 — waiting on Code Mode 進 claude -p 或 Desktop
- audit-1 Trovara 文件｜等新機器再搬 — audit-1.md:8 沒有換機器紀錄 — waiting on 你換到新機器
- build-17 knip｜未用 export 檢查關著 — knip.json:4 仍排除 exports — waiting on knip 認得 CJS namespace 的新版
- chartroom-1 chartroom｜改動還沒補回上游 — Chartroom 上游 HEAD 仍是 77bef70 — waiting on 你決定把 chartroom 獨立出來
- design-25 saas.md 四節｜鎖在 SaaS — saas.md 仍 230 行，design-32 還沒試跑 — waiting on design-32
- design-32 場景卡試跑｜沒量 — docs/90-agent/todo/design-24.md:5 已是 done，這條的 blocked 已過時 — do now（先確認重畫次數上了任務卡）
- inject-9 下一站拆分｜等 eval — docs/90-agent/reports 沒有 design 拆分的 eval 結果 — waiting on inject-8 的 eval
- station-ui-12 station 新 bundle｜沒重拍 — station-ui/src/components/Shell.tsx:85 已改，沒有重拍紀錄 — waiting on plugin update 並重啟 station 後重拍
- station-ui-24 盤點五頁面｜render 沒到 ship — station-ui-24.md:7 卡在重啟後重拍 — waiting on plugin update 並重啟 station 後重拍
- station-ui-27 Now 選項 radio｜高 42px — station-ui/src/components/Now.css:22 仍是 36px — waiting on 重啟後重拍（缺口本身也還沒修）
- test-19 測試｜整套太慢，等閒時重量 — tasklist 有 14 個 node.exe — waiting on node.exe 降到個位數
- verify-11 禁用寫法表｜自己先開 task 層 — verify-11.md:7 訂 12-25 — waiting on 12-25

## Watch

- ask-4 ask 截圖｜事後查不回 — scripts/judge.js:238 已實作，缺真截圖驗收 — waiting on 你貼真截圖試三種值
- audit-10 測試｜serve 重啟測試偶發紅 — git log tests/serve.test.js 11-11 後沒再紅 — keep
- await-15 測試｜await 閘門頁偶發紅 — tests/await.test.js:555 沒有新紅紀錄 — keep
- away-5 auto mode 硬停｜沒實測紀錄 — 條目末段，硬停還沒遇到 — keep
- away-14 離開時｜MCP 伺服器詢問沒人接 — grep Elicitation 無命中 — keep
- compact-9 濃縮｜不保留使用者糾正 — hooks/compact.ts:48 已在 52b84350b 加入 — waiting on 下一次 hook 觸發的濃縮
- design-18 設計走查｜缺漏留言待量 — 條目全文，三個畫面任務還沒做完 — keep
- design-30 designmotionhq 畫面｜未看 — design-32 仍 blocked — waiting on design-32
- design-33 設計來源候選｜沒判 — design-32 仍 blocked — waiting on design-32
- design-37 四模型草圖｜沒重測 — git log skills/fankeel-design 有 0.268.0／0.269.0 改動，條件到了 — do now（要跑四個模型，有花費）
- entry-1 多平台交付｜等第二平台再定 — docs/03-decisions 沒有 multi-host 決定 — keep
- entry-4 station 圖｜gate 標記未實測 — 條目末段，第 2 步仍待你在真 gate 標記 — keep
- explain-2 講解影片｜等發版需要時再做 — 條目全文 — keep
- flaky-1 測試｜reviewcheck 偶發紅 — 10-16 連跑三次全綠 — keep
- flaky-3 測試｜inject 髒檔偶發紅 — 10-16 無法重現 — keep
- flaky-4 測試｜task-worktree 偶發紅 — 10-16 全綠 — keep
- flaky-5 測試｜serve 整套下偶發紅 — 02c71c72d 修過 — keep
- flaky-6 station｜加入測試偶發紅 — 11-29 核對無新紅 — keep
- foreign-model-4 別家訂閱工具｜Codex 觀望 — 沒上網查，條目無新證據 — keep
- foreign-model-5 Gemini 訂閱｜不准程式接 — 沒上網查 — keep
- guard-23 guard｜skill 載入指令沒擋 — grep PreSkillShellCommand 0 處 — waiting on Desktop 升到 2.1.332
- model-3 主控 agent｜模型沒對照過 — lib/stages.js:910-914 仍只三站送 opus — keep
- pane-18 Pane｜monitor、workflow 沒列 — grep background_tasks 無命中 — keep
- pane-21 Pane｜Desktop 實機沒點過 — 條目全文 — keep
- pane-30 Pane｜遠端 chip 沒反應 — 你 11-26 說先不要 — keep
- pane-34 Pane TODO｜survey 開著卻空白 — 修正已在 0.256.3 — waiting on 你重開後看一次
- pane-35 Pane 本輪 TODO｜點不開 — 修正已送出 — waiting on 你重開後點一次
- pane-39 Pane TODO｜驗收欄標錯字 — hooks/pane-lang.ts:106 仍是「完成條件：」，觸發的任務已 land — do now
- plugin-2 plugin｜沒宣告最低版本 — plugin.json 沒有 engines — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收 — 條目末段 — keep
- record-7 機器層設定｜換電腦時帶不走 — lib/migrate-pack.js 不帶 profile — keep
- record-8 跨專案習慣｜記在單一專案 — scripts/memory-check.js 無 user-level — keep
- render-2 渲染審查｜UI-TARS 還沒試成 — judge.sh:23 仍寫 moondream — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔 — no verdict 沒再發生 — keep
- stall-1 整機卡頓｜同步監看暫存檔 — lib/timing.js 無 LOCALAPPDATA — keep
- station-99 跨電腦讀檔｜沒指南沒實測 — 條目末段 — keep
- station-103 station｜等版面重新設計任務 — 11-26 手機版已 merge — waiting on 你手機實測回報
- station-ui-21 k-ready 計畫｜第三項沒做 — 剩遠端 chip 實按 — keep
- station-ui-28 TODO 表單｜沒顯示三段 — 27ad60586 已 merge，tests/station-todo-form.test.js 不存在 — do now
- survey-1 survey｜只認得內建的幾種語言 — scripts/survey.js 12 種 ext — keep
- survey-2 survey｜graphify 還不能接 — 條目末段 — keep
- survey-8 盤點 gate｜只給 md 無頁 — 11-26 已做好 — waiting on 你在盤點 gate 頁點一次
- test-1 測試｜整套偶有重跑就好的紅 — 10-21 後沒新紅 — keep
- test-8 測試｜三個失敗原因未查明 — 10-18 後三項沒再失敗 — keep
- test-14 測試｜整套才紅的兩個測試偶發 — 只紅過一次 — keep
- tour-2 station 導覽｜已移除待重做 — docs/90-agent/reference/station.md:1017 仍寫沒有導覽 — keep
- upstream-1 negations｜誤報引用與選項行 — tests/upstream-negation-lines.test.js 不存在；你決定這輪一起修 — do now

## 你在 survey 定下的事

1. design 拆分的 eval 要跑，照判決 docs/90-agent/judgements/2026-11-29-inject-regression-eval.md:56 分開量。第一輪在 main 跑 `node scripts/eval.js --all --model sonnet --runs 3`（約 4.35 美元），和 docs/90-agent/reports/eval-baseline.json 比。縮減落地後同一指令再跑一次，compare 要印 `same-or-better`。design 拆分本身不另寫 eval 題，改翻真實對話紀錄查。
2. 「await.js｜brain 卡住無訊號」同意結案。
3. 「negations｜誤報引用與選項行」這輪一起修。
4. 每輪注入先縮減。縮完之後 design 站若分段還能再省一成（約 200 字），才做「每輪注入依段落給」，否則關掉那條。
5. 縮減的範圍由 f4a78be04 的四份判決決定：
   - docs/90-agent/judgements/2026-11-29-inject-verdicts.md:65：「已由腳本擋」8 列整類重判，以 docs/90-agent/reference/enforcement.md 為底；「進站讀 skill」那句不能搬走。
   - docs/90-agent/judgements/2026-11-29-inject-cap.md:61：上限拆成表頭 360、ALWAYS 880、本站自有 1750 bytes，合計 2990。
   - docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md:65：先縮「腳本已擋」與「固定動作改腳本」兩類，「模糊原則」排最後並跟著 eval。
   - docs/90-agent/judgements/2026-11-29-inject-regression-eval.md:56：量法同第 1 點。
6. 你新提的 4 個問題併進這個任務，不開 TODO：
   - land 站每輪注入超過上限：input-check.js 量到 2661，上限 BLOCK_CAP 是 2640（lib/render.js:850）。上限拆三段時一起處理。
   - eval 基準有四題 0/3：gate-shape、handoff、stage-skip-said、subagent-no-entry（docs/90-agent/reports/eval-baseline.json:12、:23、:158、:170）。原因還沒查。
   - 表頭沒有上限：任務名不限長（lib/render.js:45 的 taskOf），鄰居 session 有幾個就印幾行（lib/render.js:383）。
   - workflow 扇出的指令超過約 8,000 字元會寫腳本失敗（docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md:188，判官自己也說沒驗證）。
7. 判決那個 commit 的版本號留到 land 再跳；它只改文件，所以只跑 version.js 和 todo-check.js。

## 這個任務的範圍

- 注入縮減與上限：照四份判決改 lib/stages.js、lib/render.js、lib/stage-registry.js、scripts/task.js 與對應測試，表頭上限和 land 超限一起做。
- 量測：縮減前後各一輪 eval（共約 8.7 美元），加查四題 0/3 的原因。
- 扇出指令長度：fanout.js 寫腳本的長度限制。
- negations 誤報、await-30 結案。
- 23 條原本的 do now TODO：PM 任務表與詳情 10 條、build 修正輪派 reviewer、圖片 alt 漏洞、測試與文件幾條、四模型草圖重測。

順序有一個硬限制：第一輪 eval 必須在 main 上、縮減動工前跑，因為它是比較的基準。

planned, not built: 74 頁 design-intent，這次盤點不設計新東西，沒有逐頁對照
not found: none
unknown: design-37 的觸發是 reader 從 git log 標題推的，沒開 diff；pane-38 的 ledger 寫入端沒開；foreign-model-4／5 沒上網查
skipped: 1744 個沒有樣式的檔與 3 個過大的檔，盤點逐條讀 TODO，不靠掃描，所以沒有補讀
users: none — 盤點不畫畫面
scale: none — no screen
considerations: stops=none; away=n; neighbours=none
branch: main
class: architectural — 盤點會帶出跨子系統的多組任務，沿用 patrol 路線
route: unchanged

兩份判決讀過，範圍不變：away 拒絕 hook 的判決（:59）定的 hook 已落地，這次只補 eval.js -p 實跑，Desktop 實測若不觸發就照 :65 退回只記缺口；init 草擬 task 層的判決（:91）只做草擬指令清單，這次只補 docs/01-guide/development.md 一段。

reads:
docs/90-agent/judgements/2026-11-29-inject-cap.md — 上限拆三段與要改的檔
docs/90-agent/judgements/2026-11-29-inject-verdicts.md — 哪些規則可以縮
docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md — 縮減的順序
docs/90-agent/judgements/2026-11-29-inject-regression-eval.md — eval 指令與門檻
docs/90-agent/reference/enforcement.md — 規則由誰擋的對照表
lib/render.js — 上限、表頭與鄰居行
docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md — away 拒絕 hook 的判決與翻轉條件
docs/90-agent/judgements/2026-11-27-constraint-sink-video.md — init 草擬 task 層的判決與不做的項

```json gate
{
  "plain": {
    "done": "你在 survey 定了範圍：注入縮減、兩輪 eval、你提的四個問題，加上 26 條 TODO 都併進這個任務。",
    "result": "範圍太大，一份計畫裝不下，所以我建議 plan 站拆成幾組計畫依序做。",
    "decide": "你要決定 plan 站拆成幾組照順序做，還是先只做注入縮減這一半。",
    "risk": "兩輪 eval 共約 8.7 美元；四題 eval 0/3 的原因沒人查過，所以縮減後的比較可能被它干擾。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，plan 要怎麼排這次的範圍？",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "plan 站把範圍拆成幾組計畫依序做：先在 main 跑第一輪 eval 當基準，再做注入縮減與四個新問題，跑第二輪 eval，23 條 TODO 另成幾組。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 再調範圍，例如拿掉四模型草圖重測或 land 測試落差這種工作量大的條目。"
        },
        {
          "label": "Go to Plan — 只做注入",
          "description": "這個任務只做注入縮減、兩輪 eval 和你提的四個問題；23 條 TODO 留給下一輪盤點，任務會短很多。"
        },
        {
          "label": "暫停",
          "description": "停在 survey，範圍和決定都留在報告裡，下次回來直接走 plan。"
        }
      ]
    }
  ],
  "next": "範圍已定：注入縮減、兩輪 eval、四個新問題與 26 條 TODO；回來走 plan 拆組。"
}
```
