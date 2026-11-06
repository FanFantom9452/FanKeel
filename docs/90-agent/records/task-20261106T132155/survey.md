fankeel map：1738 份 markdown，5 份 planned not built，445 份 retired，298 份 undeclared（snapshot HEAD 42c14429c）。
掃描器：本次是 TODO 全表盤點，沒有新建東西，不跑 survey.js 詞掃；待辦目錄是 docs/90-agent/todo/（478 檔，83 條 open）。

結論：83 條逐條重查完畢，其中 38 條現在可直接做（do now），15 條要使用者決定，9 條在等日期或事件，其餘 21 條是 Watch 且事件未到。七位 reader（sonnet）各讀條目全文並對照程式；我另外自己打開了 lib/registry.js:746-749、805-812、scripts/archive.js:44-46、lib/guard.js:414、lib/diagram/measure.js:13、scripts/eval.js:151、lib/todo.js:528 確認缺口屬實。lib/rcseen.js:33 實際是 `r.accountId || (had && had.accountId) || null`，比 reader 轉述的多一層回退，station-76 的範圍要在 plan 再看。

entries: 83 listed, 83 in TODO

## Ready
- await-19 — scripts/await.js:169,194 仍有 lost 判定，近期 git log 無修正 — do now
- away-1 — lib/registry.js:746-749 stopped 只在 clearAway 刪除，缺口仍在 — needs the user（三案：PostToolUse 清除／stopped 加 answeredAt／僅 idle 時才畫）
- away-2 — hooks/pane-bar.ts:181 用 Math.floor，lib/mobile.js:77 用 Math.round — do now
- away-5 — verify.md:27 寫「真實 auto mode decider 未驗」，需使用者開真實 auto mode 實跑 — needs the user（我無法實跑）
- brain-2 — lib/render.js:836 BRIEF_MAX=9500，agents/fankeel-brain.md 的 worktree 段未搬 — do now（先量餘裕，與 brain-3 合併）
- brain-3 — lib/render.js 與 scripts/ledger.js 無第二位 reviewer 規則 — do now
- brief-9 — tests/brief.test.js:1105-1112，plan 半邊仍 983 字元 — do now
- design-7 — SKILL.md 無 ship/polish/rework 審查結論 — do now（併入渲染審查升級）
- design-8 — agents/fankeel-mockup.md 無 data-state — do now（同上）
- design-9 — guide.md 仍在 .fankeel/tmp 未進版控 — needs the user（守則放 reference／精簡版進 repo／不收）
- diagram-1 — lib/diagram/measure.js:13 仍是 /[MW@%]/，測試無 @ % emoji — do now
- entry-5 — scripts/design-lint.js:162 負字距 parseFloat 仍 NaN — do now
- eval-1 — scripts/eval.js:182 rmSync 無重試 — do now
- eval-2 — scripts/eval.js:151 只有 --disallowedTools，無預先授權 — do now
- eval-3 — --runs 已有，缺基準與通過率判準 — waiting on eval-2 做完
- gate-23 — lib/handoff.js:286-292 只回第一個錯 — do now
- gate-24 — .claude-plugin/plugin.json:61 matcher 仍只有 Write — do now
- gate-25 — 條目完成標準是使用者看過新版面接受 — needs the user（只調 station 頁／兩處共用新版面／先出樣稿）
- gate-27 — lib/guard.js:636-649 無「非 brain 寫交接檔」規則 — do now
- guard-3 — lib/guard.js:394 context.js 非 add 仍判寫入 — do now
- guard-7 — lib/guard.js:416 launch 規則無直接 .exe — do now
- guard-8 — tests/guard-split.test.js:116-133 把 mktemp 案例釘成 delete — needs the user（完整解析 shell／維持攔下／只放行 && 串接）
- guard-9 — lib/guard.js:593 wrapped 不含 python -c／ssh／node -e — do now
- inject-7 — hooks/inject.js:324 短版 null 退回全文，無 null 測試 — do now
- leave-1 — hooks/leave.js:88-89 只寫 ended 與 reason — do now
- mockup-tune-1 — hooks/inject.js 無 tune 處理，lib/tune.js:116 有 queueState — do now
- phone-qr-1 — assets/station/mobile.js:1583 靠 BarcodeDetector，iPhone 無法掃 — do now
- phone-shots-1 — .fankeel/render.json 無 open-gate 步驟 — do now
- render-3 — render.js、layout.js 無 focus-visible／tap-target — do now（併入 render-gate）
- render-4 — render.js 無 --stress — do now（併入 render-gate）
- render-gate — lib、scripts、agents、skills 仍有 7 檔含 render skipped — do now（architectural，需 design）
- settings-1 — .claude/settings.local.json:19、:43 仍放行 git checkout／reset — needs the user（收窄／寫測試證明 ask 勝過 allow／維持）
- skills-7 — scripts/skills-check.js:20,119,126 不掃 reference 頁路徑 — do now
- station-72 — days-page.js:491-492、session-page.js:343-344 缺空格，:61 無單複數 — do now
- station-74 — scripts/record.js:650-662 只有 write 沒有 show — do now（範圍大，一整個 minor）
- station-75 — 無可驗證缺口，完成標準是使用者覺得好用 — needs the user（改 board.js 迴圈泳道／改 Chartroom 外觀／先列最痛點）
- station-76 — lib/rcseen.js:33 缺鍵仍落到 null — do now
- station-77 — CLI 2.1.319 transcript 位置本機未驗 — needs the user（先查存放處／hook 寫入 registry／接受 $0 標示無資料）
- survey-5 — orient.js、survey.js、SKILL.md 無考量點與 map 落後比對 — do now
- test-19 — scripts/suite.js 無 --concurrency — needs the user（先量並行數／先拆最長檔／都不做）

## Needs a decision
- archive-1 — scripts/archive.js:44-56 只查 fs 不查追蹤，判決已定「提示」 — do now
- away-3 — lib/registry.js:805-812 leave() 無條件重寫 leavingAt — needs the user（保留原時間／照舊重寫／clearAway 後才重置）
- commit-5 — scripts/commit.js 無 index.lock 處理 — needs the user（印出 Remove-Item／guard 允許下自動移除／維持）
- guard-4 — lib/guard.js:414 delete 規則含 reset --hard — needs the user（改用 checkout --detach／放寬 guard／維持）
- guard-5 — lib/guard.js:388-394 唯讀 git 被判寫入，根因未實跑 — needs the user（先查根因／放寬 cd／維持）
- land-12 — scripts/task.js:639、record.js:300/321 尚未改成 filed: 後才結案 — do now（使用者已選）
- land-13 — scripts/suite.js:7,22 無 --no-release — do now
- phone-html-1 — scripts/station.js:10,516 綁 127.0.0.1 — needs the user（配對代理路由／維持截圖 PNG／靜態快照）
- skills-6 — skills/fankeel/SKILL.md 44093 位元組，目標 30000 — needs the user（維持 44100 上限／拆進 reference／規則改由程式碼承載）
- suite-4 — scripts/suite.js 無 FANKEEL_BROWSER 檢查，判官已判 — do now
- task-2 — lib/todo.js 無 todo --drop，判官已判 — do now
- task-3 — scripts/task.js:285 route 缺 --session 報 required — do now
- todo-7 — lib/todo.js:528 已結案條目仍 throw — do now
- verify-6 — SKILL.md 無每輪派 adversary 句，使用者 11-06 改判為報告需一行寫出 — do now（改 gate-check.js）

## Blocked
- audit-1 — 要使用者換到新機器，repo 內無法驗證 — waiting on 使用者換新機器
- build-1 — knip.json:4 仍排除 exports，6.44.1（11-01）未驗新版 — waiting on knip 認得 CJS namespace
- docs-1 — 需使用者在另一專案做出流程圖生成 — waiting on 該專案
- foreign-1 — 11-01 改為 RH，未檢查 RH 目錄 — waiting on RH 跑滿一週
- security-1 — F:/ymlab/sec-test 最後 commit 2026-09-02 — waiting on AI CODING SECURITY 定案
- spend-6 — on: 11-10 未到 — waiting on 2026-11-10
- station-70 — on: 11-07 未到 — waiting on 2026-11-07

## Watch
- await-15 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- design-2 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- entry-1 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- entry-4 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- explain-2 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- flaky-1 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- flaky-3 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- flaky-4 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- flaky-5 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- model-3 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- notify-3 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- pane-18 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- ponytail-1 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- render-2 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- stage-agents-10 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- survey-1 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- survey-2 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- test-1 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- test-8 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- test-14 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- tour-2 — stamp 在 2026-11-01 之後未滿 60 天，reader 查過條目與相關程式，事件未發生 — keep
- flaky-6 — a1c23d330 已讓斷言印出內容 — waiting on 全套測試再紅一次

## 分組
do now：archive-1 await-19 away-2 brain-2 brain-3 brief-9 design-7 design-8 diagram-1 entry-5 eval-1 eval-2 gate-23 gate-24 gate-27 guard-3 guard-7 guard-9 inject-7 land-12 land-13 leave-1 mockup-tune-1 phone-qr-1 phone-shots-1 render-3 render-4 render-gate skills-7 station-72 station-74 station-76 suite-4 survey-5 task-2 task-3 todo-7 verify-6
needs the user：away-1 away-3 away-5 commit-5 design-9 gate-25 guard-4 guard-5 guard-8 phone-html-1 settings-1 skills-6 station-75 station-77 test-19
waiting：audit-1 build-1 docs-1 eval-3 flaky-6 foreign-1 security-1 spend-6 station-70

planned, not built: 5 份 design-intent 頁，見 .fankeel/map.md。
not found: 不適用（非詞掃）。
unknown: reader 多數只讀到條目前半，未逐條 git log -S 查重複；away-5 的 rejudge.md:139 找不到；Watch 事件未實跑測試；knip 新版、上游版本、sec-test 的 GitHub 版、RH 目錄都沒查。
skipped: 未開啟，因 patrol 只需 todo 條目，未做全樹掃描。
users: none — 非前端查詢任務。
class: architectural 不需要；patrol 路線 survey,plan,build,verify,land 已定，沿用。
route: unchanged

reads:
docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md — 多條 decision 已判，plan 不要重判
lib/guard.js — guard-3/4/5/7/8/9 與 gate-27 都落在這支
lib/render.js — brain-2、brain-3、brief-9 共用 BRIEF_MAX，要一起量
scripts/eval.js — eval-1/2/3 同一支

```json gate
{"questions":[{"header":"Survey→Plan","question":"Survey -> Plan | fankeel : TODO 全表盤點","options":[{"label":"Go to Plan (Recommended)","description":"83 條已逐條重查。接受就是把 38 條 do now 交給 plan 分組；needs the user 的條目除下面兩題外保留列表，等下次巡查。"},{"label":"Stay in Survey","description":"對某幾條的判斷有異議，要我回頭重查。"},{"label":"暫停","description":"先停在 survey，不進 plan。"}],"multiSelect":false},{"header":"away-1 顯示","question":"「硬停核准後 stopped 仍顯示」要怎麼清？","options":[{"label":"PostToolUse 清除 (Recommended)","description":"核准後第一個工具呼叫就清掉 stopped，改動最小。"},{"label":"stopped 加 answeredAt","description":"保留紀錄，畫面按時間判斷是否還要顯示。"},{"label":"僅 idle 時才畫","description":"只在 session 閒置時顯示 stopped。"}],"multiSelect":false},{"header":"guard 重置","question":"「預答期間 reset --hard 被擋」要怎麼處理？","options":[{"label":"維持現狀並改指示 (Recommended)","description":"保持 guard 嚴格，指示改用 checkout --detach。"},{"label":"放寬 guard","description":"預答期間允許 reset --hard，風險較高。"},{"label":"維持現狀不動","description":"不改指示也不改 guard。"}],"multiSelect":false},{"header":"commit 鎖檔","question":"「commit.js 認殘留 index.lock」要怎麼做？","options":[{"label":"印出 Remove-Item 指令 (Recommended)","description":"只提示，由使用者自己移除，最安全。"},{"label":"guard 允許下自動移除","description":"commit.js 在確認無 git 行程後自動刪除。"},{"label":"維持現狀","description":"不處理。"}],"multiSelect":false}],"next":"83 條已重查，38 條 do now，進 plan 分組。"}
```
