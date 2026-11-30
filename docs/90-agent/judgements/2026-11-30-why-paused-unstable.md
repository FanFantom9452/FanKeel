---
judged: 2026-11-30T04:18:13.103Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: dcde5e34-2c11-4bb3-b65e-5e4fe4395aa6
stage: ask
human: no
---

# Why did the other session pause again, and why do recent fankeel workflows feel so unstable?

## Question

Why did the other session pause again, and why do recent fankeel workflows feel so unstable?
related: docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md, docs/90-agent/judgements/2026-11-29-neighbour-task-slow.md, docs/90-agent/judgements/2026-11-13-trovara-session-stall.md, docs/90-agent/judgements/2026-11-23-cli-plan-gate-no-handover.md, docs/99-archive/2026-11-16-away-stuck-d-gate.md, docs/99-archive/2026-11-16-away-stuck-g-return.md, docs/99-archive/2026-11-28-todo-patrol-6-f-away.md

## Question

The user (away for the night, came back this morning 2026-11-30) asks, verbatim:
「你去看另一個 SESSION 告訴我 為甚麼又暫停了 最近的工作流怎麼這麼不穩定」

Two parts, one answer:
1. Why exactly did session 「任務進度檢查與工作流設計」 (desktop id local_d26901bf-…, CLI session 75b346b5-ee60-4607-b2d0-6813056b6048, task task-20261129T142248) stop at the verify gate instead of carrying on?
2. Is the "instability" one recurring mechanism or several, and what is the single change that would remove the most of it?

Options for part 2 (pick one, or name another with evidence):
- A. Working as designed — the away rule refuses a second back-to-build on purpose; the pause is correct, the instability is the task's own defects (stale bundle, fixture gap). Change nothing in fankeel; fix the three defects.
- B. The away/handover rule is too strict: a verify→build return with concrete, mechanical fixes (rebuild a bundle, fix one line) should be allowed to run once more while away, with a cap.
- C. The real cause is upstream: build lands work that verify must bounce (e.g. a committed build artifact that nothing rebuilds or freshness-checks), so every task loops verify→build→verify. Add the missing check to build.
- D. The stage machinery itself is churning: gate-check refusals, commit-file format errors, stage-agent resumed 3+ times per round, stop-hook nudges — each round costs ~13 min and several retries. Fix the friction points.

## Background (what this controller already saw)

From the other session's last ~100 messages (via list_events):
- Verify round 2's stage agent (a61a737093c67a453, ~13 min per run, 28–30 tool uses) was resumed at least three times in a row: once for a commit file with no path line after `into` (commit.js read the subject as a path), once after the commit went through (416999f90), once after the gate was refused.
- Its gate recommended "Back to Build". This would be the second verify→build return. The controller said: "While you're away, that move isn't taken automatically. The gate check refused it and asked for the 'Stay' or 'Pause' option to be the recommended one instead." The agent re-marked `暫停` as (Recommended); `gate-check.js` printed `gate ok`; the gate went to pause.
- The three verify defects: (1) `assets/station-v2` bundle committed before the 03:21 source fix, nothing rebuilds or freshness-checks it; (2) clicking 還欠 opens an empty Gate tab because the fixture has no open gate — not confirmed fixture-only; (3) `Work.tsx:244` title uses `s.id`, text uses `s.id.slice(0,8)`.
- Then a Stop hook said "verify is open and nothing in the background will wake this session…"; the controller ended with a summary.
- Fast suite 8749 pass / 2 fail (port tests, pass on retry), at 0db6e21, not re-run at 416999f.
- `.fankeel/build/task-20261129T142248/queued.sh` holds 28 commands queued while the user was away (mostly agent worktree launches).
- The session transcript is 13 MB with 509 subagent transcripts; 4762 messages.
- profile: gate.away off, dispatch.workflow true, dispatch.inflight unlimited.
- Recent commits since 11-26 are dominated by `fix:` lines (skill byte caps, pins and citations moved, gate/pane/todo fixes) — see `git log --since=2026-11-26 --oneline`.

## Paths to read

- The other session transcript: C:/Users/user/.claude/projects/F--ymlab-fankeel/75b346b5-ee60-4607-b2d0-6813056b6048.jsonl (read through `node F:/ymlab/fankeel-dist/scripts/conversation.js` where it helps; it is 13 MB — do not cat it whole)
- F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/ — verify.md, verify-2.md, verify-answer.md, verify-2-answer.md, build.md, build-2.md, stalled.md, queued.sh, gate.board
- The rule that refused the second back-to-build: find it in F:/ymlab/fankeel-dist/scripts/gate-check.js, hooks/, lib/ (grep for away / return / back to build / 退回)
- The related judgements and archive plans on the `related:` line
- `git log --since=2026-11-25 --oneline` in F:/ymlab/fankeel, and the task records under docs/90-agent/records/ for tasks of the last five days — how many paused at a gate while away, and on what

## What counts as an answer

- Part 1: the exact rule (file:line) that turned Back to Build into 暫停, and whether it fired as designed.
- Part 2: a count, from records or transcripts of the last ~5 days, of pauses/loops by cause, so "unstable" is measured, not felt. One pick among A–D (or another), with the evidence line that decides it.
- If the pick changes fankeel, name the file(s) and the one-line behaviour change; say whether it is a TODO or a fix for now.

## Answer shape

The judge's seven fields, `ask human:` last, then `## 白話` (≤600 chars, Traditional Chinese, for the user), then `## Summary`.

This is open-ended: swap the nouns for verbs (pausing, looping, bouncing, resuming), then add one or two candidates from another field (e.g. CI flaky-test quarantine, manufacturing andon/jidoka stop-the-line) — borrow a practice, not a role-play. Converge to a single `pick:`.

## Answer

pick: C（收緊版）— 暫停本身照設計（`hooks/gate.js:221`）；不穩定的主因是 build 修正輪沒自查就交回 verify。把「修正輪要重拍畫面」從一句話改成程式擋：動到頁面的修正輪沒有 render 判決就不能離開 build（`scripts/task.js` 的 `renderRefusal`），現在就修；bundle 新舊檢查另開 TODO。
why: 停下的規則是 `F:/ymlab/fankeel-dist/hooks/gate.js:221`（同一站已自動走過一次 Back to 就不再預答），拒絕訊息在 `hooks/gate.js:309-311`，次數記在 `lib/registry.js:900`；逐字稿第 6195 行（19:35:00Z）逐字相符，照設計觸發。
決定 pick 的一行是 `build-2.md:17-18`：「我沒有啟動任何站，所以沒有重拍…我沒有派 fankeel-reviewer」。`skills/fankeel-build/SKILL.md:595`（build-23，11-29 12:33 上線）正是要求修正輪派這兩種審查，但只有文字，約 14 小時後就被跳過。
量出來：5 天 22 個任務，12 至 13 個被 verify 退回至少一次，6 個第二次又紅，其中 4 個在交棒中，4 個都停在同一行。4 次裡 3 次第二輪紅在畫面，2 次已確認修正輪沒派 render 審查。
D 是真的，但不是停下的原因：verify 第 2 輪從第一次被拒到暫停共 105 秒。整場 gate-check 12 次有 5 次不過、commit.js 21 次有 4 次錯、stage agent 被叫醒 19 次、hook 擋 95 次。
抽查：Stop 訊息被引在 `lib/stop.js:182`，實際在 `:175`；簡報說 gate-check.js 擋的，實際是 `hooks/gate.js`；commit 數 803 重數是 802；其餘相符。
would flip if: 改選 B — 若 `renderRefusal` 的呼叫端（沒讀）其實已經擋修正輪而 agent 仍繞得過，就只剩放寬上限：`hooks/gate.js:221` 的 `>= 1` 改 `>= 2`。樣本裡沒有任何 build-4.md，前三個暫停的任務都是再一輪就收工。
改選 D — 若把 19 次叫醒與 95 次 hook 擋換算成 token 後超過重工的份量（token 沒量，只量了分鐘）。
unread: 簡報點名的路徑都有 reader 讀過。三處只讀了一部分：`docs/90-agent/records/` 的任務紀錄多半只看檔名與攔截日誌的關卡摘要；13 MB 逐字稿只用搜尋與指定行；規則只讀 fankeel-dist 的副本，沒對 F:/ymlab/fankeel 的原始碼。
delegated: 逐字稿 75b346b5….jsonl 與 subagents/（sonnet ×2）；task-20261129T142248 的 verify.md、verify-2.md、verify-answer.md、verify-2-answer.md（sonnet）；同目錄 build.md、build-2.md、stalled.md、queued.sh、gate.board（sonnet）；fankeel-dist 的 scripts/gate-check.js、hooks/gate.js、lib/registry.js、lib/guard.js、lib/profile.js、tests/gate-preanswer.test.js、tests/gate-handover.test.js（opus）；skills/、agents/、lib/stop.js、hooks/stop.js、profile show（sonnet）；四份 related 判斷（sonnet）；三份 archive 計畫（sonnet）；git log（sonnet）；docs/90-agent/records/ 與 .fankeel/build/intercepts/（sonnet）；.fankeel/build/task-2026112*（sonnet）；assets/station-v2、station-ui/package.json、tests/station-bundle-size.test.js（sonnet）；worktree 75b346b5 的 Work.tsx、GatePage.tsx、lib/model.js（sonnet）；其他 33 份 session 逐字稿的計數（sonnet）；docs/90-agent/todo/（sonnet）；scripts/commit.js、agents/fankeel-brain.md（sonnet）；hooks/wake-gate.js、hooks/guard.js（sonnet）。
checklist: 1 逐字稿誰擋的、怎麼知道人不在 — answered；2 逐字稿的拒絕、叫醒、分鐘 — answered；3 兩輪 verify 各退什麼 — answered；4 build-2、stalled、queued、gate.board — answered；5 擋第二次退回的 file:line — answered（在 hooks/gate.js，不在 gate-check.js）；6 skill 文字、Stop hook、gate.away — answered；7 四份判斷 — answered（都沒決定過第二次退回）；8 三份 archive — 部分：上限為什麼是一次，找不到寫下來的理由；9 git log — answered；10 records 五天 — answered（多為推論）；11 task 目錄 — answered；12 bundle 有沒有新舊檢查 — answered（沒有）；13 Work.tsx:244 與「還欠」— answered（「還欠」可能不只是 fixture 缺口，只有 reader 讀過）；14 其他 session — 部分：關鍵字計數不可靠，沒採用；15 TODO — answered；16 commit.js — answered；17 stage agent 被叫醒是不是設計 — answered（是）。cold read: 不適用（ask human 為 nothing）。
ask human: nothing

## 白話

昨晚會停，是規則本來就這樣定；真正該修的是前一站：修完沒自己檢查就交出去。
像餐廳退菜：第一次退回，廚房重做，沒試吃也沒重新裝盤就端出去，同一個問題被退第二次；店規是「老闆不在時，同一道菜退第二次就先停」。
昨晚就是這樣。你 00:18 交棒後，檢查站第一次退回自動走了；修正那一輪改了原始碼，卻沒重新打包、也沒重拍畫面，檢查站看到的還是舊畫面，只好再退，系統在 03:35 照規定停下。
這五天 22 個任務，約 13 個被退回過一次，6 個被退到第二次，其中 4 個剛好你不在，4 個全停在同一條規則。
「修正輪也要重拍畫面」前一天中午才寫進規則，但只是一句話，沒有程式擋，14 小時後就被跳過。建議改成程式擋：修正輪沒拿到畫面審查結果，就不能離開實作站。

## Summary

### 一、為什麼停（Part 1）

```chartroom
{"chartroom":1,"title":"昨晚為什麼停","root":"flow"}
{"view":"flow","title":"昨晚為什麼停","dir":"TB","render":"mermaid"}
{"node":"plan","in":"flow","label":"00:18 Plan 關卡 交棒"}
{"node":"b1","in":"flow","label":"Build 第 1 輪 159 分"}
{"node":"v1","in":"flow","label":"Verify 第 1 輪 紅"}
{"node":"b2","in":"flow","label":"Build 第 2 輪 沒重打包 沒重拍","strokeWidth":3}
{"node":"v2","in":"flow","label":"Verify 第 2 輪 同一處又紅"}
{"node":"q","in":"flow","label":"第二次退回","shape":"diamond"}
{"node":"pause","in":"flow","label":"03:35 暫停到早上","strokeWidth":3}
{"edge":"e1","in":"flow","from":"plan","to":"b1"}
{"edge":"e2","in":"flow","from":"b1","to":"v1"}
{"edge":"e3","in":"flow","from":"v1","to":"b2","label":"第一次退回 自動走"}
{"edge":"e4","in":"flow","from":"b2","to":"v2"}
{"edge":"e5","in":"flow","from":"v2","to":"q"}
{"edge":"e6","in":"flow","from":"q","to":"pause","label":"gate.js 第 221 行 不自動走","strokeWidth":3}
```

時間軸（逐字稿為 UTC，本地 +8）：

- **16:18:17Z（00:18）** 使用者在 Plan 關卡選了「Go to Build — 交棒，之後全部走 Recommended (Recommended)」（逐字稿第 3851 行，我抽查相符）。「人不在」的狀態來自這個交棒，整場沒有 `task.js away`。
- **約 19:10Z** verify 第 1 輪紅，推薦 Back to Build，hook 自動回答。這是同一站允許的那一次，`lib/registry.js:900` 把 `backs` 記成 1。
- **19:10–19:21Z** build 第 2 輪。`build-2.md:17`：「我沒有啟動任何站，所以沒有重拍…也沒有 render 判決」。`build-2.md:18`：「我沒有派 fankeel-reviewer 逐任務審查，只讀了 diff…且 verify 階段會再審」。`build-2.md:10`：「docs-check: 未跑」。它也沒重打包 `assets/station-v2`。
- **19:21–19:35Z** verify 第 2 輪又紅。`verify-2.md:21`：原始碼 `Work.css:19` 有外框，但 `assets/station-v2/app.css` 還是 `outline:none`（打包於 02:25，修正在 03:21）。`verify-2.md:22`：`Work.tsx:244` 的 title 與文字不一致。`verify-2.md:24`：F2 走不通。
- **19:35:00Z** 控制端照問 Back to Build (Recommended)，被 `hooks/gate.js` 擋下（逐字稿第 6195 行）：「…a second Back to at one stage is not taken. Fix that block — mark the Stay or pause option `(Recommended)`…」。
- **19:35:37Z** agent 把 (Recommended) 移到「暫停」，hook 自動回答，任務停下。
- **19:35:58Z** Stop hook 再推一次「verify is open and nothing in the background will wake this session」（第 6286 行），控制端收尾。

規則的位置（都在 `F:/ymlab/fankeel-dist`，我各抽查過）：

- 上限：`hooks/gate.js:221` `if (BACK.test(marked[0]) && done && done.backs >= 1) return null;`
- 拒絕訊息：`hooks/gate.js:309-311`，由 `awayMiss`（`:301`）在 `awayInForce` 成立時送出。
- 計數：`lib/registry.js:900`，只算 hook 自動回答的 `Back to`。
- 測試：`tests/gate-handover.test.js:311` 釘住「第二次 Back to 以暫停回答時寫一筆 stuck」。拒絕訊息的字面沒有測試釘住（reader 的推論）。
- 這條規則不分「機械式的小修」與「設計層的問題」，凡是 `Back to` 開頭都算一次。

結論：照設計觸發，沒有誤判。

簡報裡要更正的四點：

- 擋下 Back to Build 的是 `hooks/gate.js`（問問題前的 hook），不是 `scripts/gate-check.js`。gate-check.js 在 19:33:52Z 擋過一次，原因是選項說明 151 字超過 100 字上限，與 Back to 無關。
- `gate.away`（目前 off）是另一件事：它管 context 超過 200k 時關卡要不要提醒（`lib/profile.js:88`）。
- `stalled.md` 與這次停下無關，是 58 行舊任務清單（補卡 50、判不出 8）。
- `queued.sh` 的 28 條是刪除 21、啟動 4、併回 3，不是「多半是啟動 worktree」。

### 二、不穩定量出來是什麼（Part 2）

近五天（11-25 至 11-30），來自 records、攔截日誌與 `.fankeel/build/task-*`：

| 現象 | 數字 | 來源 |
|---|---|---|
| 任務數 | 22 | records reader |
| 被 verify 退回至少一次 | 12 至 13（兩位 reader 來源不同，名單略有出入） | task-dirs、records |
| 第二次 verify 又紅 | 6（五個有 build-3.md，加上昨晚這個） | 我用 ls 確認 |
| 交棒中在 verify 暫停 | 4：160536、211413、020731、142248 | records reader，多為推論 |
| 這 4 次停在哪 | 全部是 `hooks/gate.js:221` | 160536 與 142248 我確認過，另兩個只有 reader |
| 攔截日誌的 `away-unanswered` 列 | 五天 13 列，11-13 起共 27 列 | 我用 Grep 計數；land 的幾列被預答接走，不算暫停 |
| 有沒有 build-4.md | 沒有 | ls |

4 次暫停的第二輪紅因：

- 160536：412 寬的關卡圖被裁；修正輪沒派 render 審查（`docs/90-agent/todo/away-17.md:13`）。
- 020731：畫面截圖裡 PM 標頭計數是空的（render；修正輪有沒有派 render 審查沒確認）。
- 142248：bundle 沒重打包、F2 走不通；修正輪沒派 render 審查（`build-2.md:17-18`）。
- 211413：控制字元繞過 `javascript:` 檢查（`lib/mdhtml.js:121`），是對抗審查找到的真 bug；這一輪 build 有拿到 render ship。

3 次紅在畫面，2 次確認是修正輪跳過 render 審查。前三個任務都有 build-3.md 且都已收工，也就是使用者回來後都選了回 build。

更長的盤點早就有了。`docs/90-agent/records/2026-11-28-build-verify-loops.md:42`：交棒過的任務 23 個，退回 31 次。共同漏法（`:48-52`）：build 沒跑的測試與大小上限 11 個任務、靠對抗審查才找到 9 個、沒有畫面證據 6 個、變異 6 個、31 份修正輪報告有 11 份完全沒提 reviewer。同頁 `:8` 寫著路線設計是 build 一次、verify 一次，退回一次就算超過；實際上過半的任務都超過。

這次不是新問題，是預告過的問題：

- `docs/90-agent/todo/build-23.md:4`：「不補會怎樣：同一種漏檢一再讓 verify 退回，交棒中第二次退回就停下等人」。
- build-23 在 11-29 12:33 +0800 以 9446f1ed0 結案。做法是在 `skills/fankeel-build/SKILL.md:595` 加一句話，再加一個釘住那句話的測試。釘住的是句子，不是行為。
- 約 14 小時後（11-30 03:10），昨晚的 build 第 2 輪把 reviewer 與 render 審查都跳過，還在自己的關卡說明寫「進 verify：啟動 28901 站…取得 render 判決」（`build-2-answer.md:9`），把檢查明文推給 verify。

機器本身的摩擦（transcript-counts reader，整場 314 分）：

- 各站分鐘：survey 7、design 54、plan 53、build 159、verify 15、build 2 11、verify 2 14。
- gate-check.js 跑 12 次，5 次不過（3 次字數上限、1 次「Task 3」沒寫名字、1 次找不到 gate 區塊），都由 stage agent 自己修。
- commit.js 跑 21 次，4 次錯。
- fankeel-brain 派 6 次，被叫醒 19 次（build 第 1 輪 9 次、verify 第 2 輪 4 次）。
- hook 擋 95 次：子代理 85 次（唯讀守衛擋 Bash 67、回報超過 3000 字 18），控制端 10 次。
- Stop hook 2 次。
- verify 第 2 輪的三次叫醒落在 19:34:19 到 19:35:06，共不到一分鐘。簡報寫的「每次約 13 分」應是 agent 的累計時間，不是每次叫醒的花費。

commit 面（git-log reader，我重數過總數與 fix 數）：五天 802 個 commit，fix 180、feat 158；約 66 個 fix 是在修同五天內的東西（靠標題關鍵字推論，沒讀 diff）；版本 0.253.0 到 0.272.0。

### 三、四個選項

- **A（照設計，什麼都不改）**：前半對，暫停沒有誤判。後半不成立：這不是這個任務自己的三個缺陷，同一種漏檢 11-26 出現、11-28 盤點、11-29 中午寫進規則、11-30 凌晨又出現。
- **B（放寬交棒規則）**：一行就能改，且樣本裡 4 次暫停全都會繼續跑；前三個使用者回來都選了回 build，也沒有任何任務需要第四輪 build。但它不減少來回，只是讓來回在沒人看時多跑一輪。昨晚第二次紅有兩項是第一輪同一個問題沒修到（`verify-2.md:21`、`:24`），屬於「修了沒生效」，正是上限要攔的情形。上限為什麼是一次，三份 archive 都沒寫理由。
- **C（上游漏檢）**：選這個，但要收緊。簡報舉的「bundle 沒人重打包」只佔 25 個退回缺陷裡的 2 個；真正反覆的是「修正輪不自查」。寫成一句話已經試過，失敗了，所以要改成程式擋。
- **D（機器本身在空轉）**：數字是真的，值得另外處理，但它花的是 token 與幾分鐘，不是那一夜。上一份判斷（`2026-11-29-neighbour-task-slow.md:88`）量到的 fankeel 開銷約 2%，重工 27%，方向一致。

借來的兩個做法：

- 工廠的「停線」：同一個缺陷第二次出現就停線，修的是做出缺陷的那一站，不是把警報關小。防呆的做法是做一個裝不進去的治具，而不是貼一張「請記得檢查」。對應到這裡：暫停留著，把檢查做成離不開 build 的擋。
- CI 的「必過檢查」與「重試額度」：重試額度是給偶發失敗用的，昨晚的失敗每次都會發生，不適合靠多試一次。兩個偶發的埠測試（`verify-2.md:7`、`:20`）已有 flaky-5、flaky-6 等 TODO 在看，不是這次的原因。

### 四、要改什麼

現在就修（bug 修正）：

- 檔案：`scripts/task.js` 的 `renderRefusal`（我讀的是 `F:/ymlab/fankeel-dist/scripts/task.js:966-1006`，原始碼在 `F:/ymlab/fankeel/scripts/task.js`），連同 `skills/fankeel-build/SKILL.md:494-495` 那句「With no plan…the same check runs when the task leaves build」。
- 行為改成一句話：verify 退回後的 build 修正輪，只要這一輪動到頁面檔，沒有 `--render <判決檔>` 就不能離開 build，不管任務有沒有計畫。
- 為什麼擋得住昨晚：render 審查看的是已提交的 bundle，修正輪若被迫拿判決，就會在 build 裡看到舊外框與 F2 走不通。
- 沒確認的一點：昨晚的任務有計畫，但修正輪沒有 ledger（`build-2.md:9`），所以兩道既有的擋都沒作用。這是從 skill 文字推出來的，`renderRefusal` 的呼叫端我沒讀，動手前要先讀。

另開 TODO：

- `assets/station-v2` 沒有任何新舊檢查。`tests/station-bundle-size.test.js:17-30` 只管大小；11-20 以來 29 個碰到 bundle 的 commit 有 7 個是純補打包。目前沒有 TODO 要求這件事。
- `lib/stop.js:126-134` 與 `hooks/gate.js:305-306` 對「人在不在」判斷不一致：使用者交棒後說過話，gate 仍當交棒中而擋問題，stop 卻當不是交棒而催「做下一步」。昨晚規定的暫停之後又被催一次，就是這個。
- commit 檔格式沒寫在 stage agent 讀得到的地方：`agents/fankeel-brain.md:33` 只說第一行是 `into <path>`，路徑行與空行的規則只在 `scripts/commit.js` 檔頭；`scripts/commit.js:36` 會把空行前的每一行當路徑。
- gate 被擋後的設計做法就是叫醒整個 stage agent（`hooks/gate.js:842-844`「Do not write the question yourself」），控制端不能自己改一個標籤。這是 19 次叫醒的來源，要不要鬆是另一題。

那個 session 現在的狀態：停在 verify 關卡，還沒收工；fast suite 在 0db6e21 是 8749 過 2 敗，416999f 沒重跑；`queued.sh` 有 28 條等收工清單。回去選 Back to Build 要做三件：在 station-ui 重新打包、修 `Work.tsx:244`、處理 F2。reader 讀程式後認為 F2 可能不只是 fixture 缺口：`Work.tsx:334` 只看卡片文字決定連到關卡頁，`station-ui/src/lib/model.js:184-186` 在沒有開著的關卡時回 null，真實資料也會開到空頁。這一點我沒抽查。另有三塊 mockup 沒畫的區塊（`verify-2.md:26`）要使用者決定留或刪。

### 五、各 reader 找到什麼、抽查結果

- transcript-gate：擋的是 hooks/gate.js；交棒在第 3851 行。抽查第 3851、6195、6286 行，相符。
- transcript-counts：上面的計數與分鐘。抽查第 687 行（另一次 Stop hook），相符。
- task-verify：兩輪缺陷與新舊。抽查 `verify-2.md:21-26`，相符。
- task-build：build-2 沒重打包、沒重拍。抽查 `build-2.md:1-21`，相符。
- rule-gate-check（opus）：`hooks/gate.js:221`、`:302-311`、`lib/registry.js:900`。三處都抽查，相符。
- rule-skill-text：skill 裡沒有交棒時 verify 關卡的文字，規則只在程式。抽查 `lib/stop.js`：訊息在 `:175`，不是它說的 `:182`；交棒分支在 `:174`。內容相符，行號錯。
- judgements-related：四份判斷都沒決定過「交棒中第二次退回要不要跑」。抽查 `2026-11-29-neighbour-task-slow.md:88-91`，相符。
- archive-plans：三份都不是上限的出處。抽查 `2026-11-28-todo-patrol-6-f-away.md:502`，相符。
- git-log：抽查重數，fix 180、feat 158 相符，總數 802（它說 803）。
- records：五天的表。抽查攔截日誌 `away-unanswered` 計數，量級相符；它自己註明多為推論。
- task-dirs：各任務退回次數與缺陷分類。抽查 `task-20261127T011637/verify-3.md:3`，相符。
- bundle-freshness：沒有新舊檢查。抽查 `tests/station-bundle-size.test.js:17-40`，相符。
- defects-2-3：抽查 worktree 的 `Work.tsx:244`，相符。
- other-sessions：關鍵字計數，幾乎每個檔都有 4 到 5 個固定字樣，不可靠，沒採用。抽查 75b346b5 的 Stop 字樣計數為 4，相符。
- todos-open：抽查 `away-17.md:1-22`，相符，並由此找到 build-23 與盤點紀錄。
- commit-js：抽查 `scripts/commit.js:33-42`，相符。
- stage-agent-resume：抽查 `hooks/gate.js:838-845`，相符。

沒查的：

- `renderRefusal` 的呼叫端，以及修正輪為什麼能不帶 `--render` 離開 build。
- 211413 與 020731 暫停的內文。
- token 花費。
- F:/ymlab/fankeel 原始碼與 dist 是否一致。
- 上限定為一次的原始理由。
- 昨晚那一輪 build 的 brief 有沒有把 verify 新加的檢查列進去。
