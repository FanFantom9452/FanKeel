---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 — group I reports Implementation Plan

**Goal:** turn the survey's two measurements into reports — the cache-rewrite re-measure that closes cache-2 and cache-3, and the Trovara week's breakdown that closes foreign-1 — and correct the project slug and report path in the foreign-1 entry.
**Architecture:** no source change. Each task re-runs the one read-only command the survey ran, checks the printed numbers against the ones already written into this plan (measured at plan time, 2026-11-26), and writes the report. The entries are closed at land through `record.js write`, not here; Task 2 only rewrites foreign-1's body where it names the wrong project folder and report file.
**Tech Stack:** Node `>=22.13` (`package.json:8`), `scripts/conversation.js --rewrites`, `scripts/sessions.js --breakdowns`, Git Bash.
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md)
**Planned at:** eb7009bb5

## Global Constraints

- Reports live in `docs/90-agent/reports` (`role: report`, `.fankeel/map.md:27`), frontmatter `status: current` and `last_verified: <date>` as in `docs/90-agent/reports/2026-11-26-todo-patrol.md:1-4`; written in 繁體中文; code, paths and commands unchanged.
- The config dir is `C:/Users/user/.claude`; transcripts are `<config dir>/projects/<slug>/<id>.jsonl` (`scripts/conversation.js:28-29`). The Trovara slug is `F--ymlab-SBIR-ProjectWorkspace` — the sessions' `cwd` is `F:\ymlab\SBIR\ProjectWorkspace`, not `…\Trovara` (`context.md` fact 17).
- `--rewrites` prints per transcript and agent the cache writes over its largest context, and for each at ×1.5 or more every request that rewrote it whole (`scripts/conversation.js:25-26`); the threshold is `lib/rewrite.js`'s.
- `--breakdowns` counts four kinds, each with its line's timestamp (`scripts/sessions.js:25-33`): `backToBuild`, `stoodDown`, `refused` (regex `scripts/sessions.js:39`), `hookErrors` (one per entry of a `system` line's `hookErrors` array). Output shape `{ breakdowns: [{ file, backToBuild, stoodDown, refused, hookErrors }], totals }` (`scripts/sessions.js:379-382`); each item is `{ at }`.
- Timestamps are UTC (`Z`); the user's day is UTC+8. `--since 2026-11-19` starts at `2026-11-18T16:00:00Z`, so an item at `2026-11-18T18:51Z` is 11-19 02:51 local and inside the week — the survey's "some 11-18, before window" was a UTC reading.
- Scratch output goes to `.fankeel/build/task-20261126T085711/scratch/` (ignored), never the system temp.
- Entries are closed at land through `record.js write` (index, last paragraph) — do not change `state:` in any entry file. `docs/README.md` is not this group's file: the index rows for the two reports are in `2026-11-26-todo-patrol-i-reports-notes.md`.
- `.fankeel/profile.json` `"land.push": false` — nothing is pushed.

## Risks

- A Trovara session after plan time adds items, so the totals differ from this plan's — Task 2 — step 1 compares `totals` with `{"sessions":14,"backToBuild":7,"stoodDown":4,"refused":83,"hookErrors":20}`; on any difference it writes the numbers it got and recounts the per-session table from its own output.
- `conversation.js` cannot find session `69d3790a` by prefix — Task 1 — step 1 passes the full id `69d3790a-cfb1-4b95-8dc6-948250145e5f`, the file name found under `projects/F--ymlab-fankeel/`.
- `hookErrors` items read as hook failures when they are not — Task 2 — step 2 lists each in-window item's text; at plan time all 20 were fankeel's own Stop-hook nudge (`fankeel: <stage> is open and nothing in the background will wake this session…`), so the report says 0 real hook errors.

## Task 1: Cache rewrite re-measure report (cache-2, cache-3)

**Files:**
- Modify: `docs/90-agent/reports/2026-11-26-cache-rewrites.md` — new report: the session measured, the command, its line, the conclusion closing cache-2 and cache-3
- Read: `docs/90-agent/todo/cache-2.md` — 完成條件 (line 14) the report answers
- Read: `docs/90-agent/todo/cache-3.md` — 完成條件 (line 13) the report answers
- Read: `scripts/conversation.js` — `--rewrites` help, lines 25-26

**Interfaces:**
- Consumes: none
- Produces: `docs/90-agent/reports/2026-11-26-cache-rewrites.md`, cited by land's `record.js write` when it closes cache-2 and cache-3

**Dispatch:** implementer, sonnet — the plan carries the report text; one re-run and a comparison.

1. Re-run the measurement and check the session is after b0efa8a07:

```
cd F:/ymlab/fankeel
node scripts/conversation.js --session 69d3790a-cfb1-4b95-8dc6-948250145e5f --rewrites > .fankeel/build/task-20261126T085711/scratch/i-rewrites.txt
cat .fankeel/build/task-20261126T085711/scratch/i-rewrites.txt
git log -1 --format='%h %ci %s' b0efa8a07
head -c 400 C:/Users/user/.claude/projects/F--ymlab-fankeel/69d3790a-cfb1-4b95-8dc6-948250145e5f.jsonl | grep -o '"timestamp":"[^"]*"' | head -1
```

Expected: `rewrites: 36 transcripts read, 0 at ×1.5 or more`; b0efa8a07 dated 2026-11-19; the session's first timestamp on 2026-11-24. Any transcript at ×1.5 or more: write its lines under `## 量到的` in step 2, change the conclusion to 「未歸零」, and say in the report that cache-2 and cache-3 stay open with the number.

2. Write the report. In `docs/90-agent/reports/2026-11-26-cache-rewrites.md`, write:

```md
---
status: current
last_verified: 2026-11-26
---

# 快取重寫重量（11-26）：等子 agent、等背景指令

一句話：在 b0efa8a07（11-19，stage agent 把扇出交回主控）之後跑過扇出的 session 69d3790a 上重量，36 份 transcript 沒有一份的快取寫入到最大 context 的 ×1.5，等子 agent 與等背景指令造成的整份重寫都是 0。cache-2「閒置 agent｜等改版後重量」與 cache-3「stage 等子｜逐個喚醒等重量」照完成條件關檔。

## 量的是哪個 session

- session `69d3790a-cfb1-4b95-8dc6-948250145e5f`，2026-11-24，本 repo（`projects/F--ymlab-fankeel`），主控加 22 個子 agent。
- 在 b0efa8a07 之後：那個 commit 讓 `lib/children.js` 的擋下訊息（heldReason，`lib/children.js:58`）叫 stage agent 把下一次扇出交給主控，不再自己結束回合等子 agent 逐個喚醒。

## 量到的

指令：

    node scripts/conversation.js --session 69d3790a-cfb1-4b95-8dc6-948250145e5f --rewrites

印出：

    rewrites: 36 transcripts read, 0 at ×1.5 or more

`--rewrites` 對主控與每個 agent 算快取寫入相對最大 context 的倍數（Pane 的 ♻×N，`lib/rewrite.js`），到 ×1.5 才逐筆列出整份重寫的請求、間隔、原因與快取 TTL（`scripts/conversation.js:25-26`）。這次沒有一份到門檻，所以沒有任何一筆要歸因。

## 結論

| 條目 | 完成條件 | 量到 | 結果 |
|---|---|---|---|
| cache-2 | 等子 agent 與等背景指令造成的重寫都為 0 | 36 份、0 份到 ×1.5 | 關檔 |
| cache-3 | 等子 agent 造成的重寫為 0 | 同上 | 關檔 |

沒量到的：只量了一個 session。之後若 Pane 的 ♻×N 又在等待後跳高，用同一行指令重量，新開條目。
```

3. Commit:

```
git -C F:/ymlab/fankeel add docs/90-agent/reports/2026-11-26-cache-rewrites.md
git -C F:/ymlab/fankeel commit -m "docs: task-20261126T085711 cache rewrite re-measure report"
```

## Task 2: Trovara week report and the foreign-1 slug fix

**Files:**
- Modify: `docs/90-agent/reports/2026-11-26-trovara-trial.md` — new report: the four numbers, per-session table with session ids, what the hookErrors items are, one-sentence conclusion
- Modify: `docs/90-agent/todo/foreign-1.md` — body: the slug `F--ymlab-SBIR-ProjectWorkspace-Trovara` → `F--ymlab-SBIR-ProjectWorkspace`, the report path `2026-11-26-foreign-week.md` → `2026-11-26-trovara-trial.md`; frontmatter unchanged
- Read: `scripts/sessions.js` — the four kinds (lines 25-39) and the output shape (lines 378-382)

**Interfaces:**
- Consumes: none
- Produces: `docs/90-agent/reports/2026-11-26-trovara-trial.md`, cited by land's `record.js write` when it closes foreign-1

**Dispatch:** implementer, sonnet — the plan carries the report text and the counts; re-run, compare, transcribe.

1. Re-run the breakdown and print the totals and per-session counts:

```
cd F:/ymlab/fankeel
node scripts/sessions.js --breakdowns --project F--ymlab-SBIR-ProjectWorkspace --since 2026-11-19 > .fankeel/build/task-20261126T085711/scratch/i-breakdowns.json
node -e "const j=require('./.fankeel/build/task-20261126T085711/scratch/i-breakdowns.json');console.log(JSON.stringify(j.totals));for(const b of j.breakdowns){const c=k=>b[k].length;console.log(b.file.slice(0,8),c('backToBuild'),c('stoodDown'),c('refused'),c('hookErrors'))}for(const k of ['backToBuild','stoodDown','refused','hookErrors']){const a=j.breakdowns.flatMap(b=>b[k].map(r=>r.at)).sort();console.log(k,'before 2026-11-18T16:00Z:',a.filter(t=>t<'2026-11-18T16:00:00Z').length)}"
```

Expected: `{"sessions":14,"backToBuild":7,"stoodDown":4,"refused":83,"hookErrors":20}`, the per-session rows of the table in step 3, and `0` before the local start for all four kinds. A different total: use what it printed in step 3.

2. List what each in-window hookErrors item says:

```
node -e "const fs=require('fs');const P='C:/Users/user/.claude/projects/F--ymlab-SBIR-ProjectWorkspace/';const j=require('./.fankeel/build/task-20261126T085711/scratch/i-breakdowns.json');for(const b of j.breakdowns)for(const l of fs.readFileSync(P+b.file,'utf8').split('\n')){if(!l.includes('\"hookErrors\":[\"'))continue;let o;try{o=JSON.parse(l)}catch{continue}if(o.timestamp<'2026-11-18T16:00:00Z')continue;for(const e of o.hookErrors)console.log(b.file.slice(0,8),o.timestamp.slice(0,16),String(e).slice(0,70))}"
```

Expected: 20 lines, every one `fankeel: <plan|verify|land|build|survey|design> is open and nothing in the background will wake this se…`. A line of any other text is a real hook error: count those in step 3's `hook 逾時或出錯（真的）` row and quote each.

3. Write the report. In `docs/90-agent/reports/2026-11-26-trovara-trial.md`, write:

```md
---
status: current
last_verified: 2026-11-26
---

# 別專案試跑：Trovara 一週（11-19 到 11-26）

一句話：Trovara 一週 14 個 session 走 fankeel，verify 退回 build 7 次、沒到 land 就停下 4 次、hook 拒絕 83 次、hook 逾時或出錯 20 筆；但那 20 筆全是 fankeel 自己的 Stop hook 提醒，真的 hook 錯誤是 0。崩得最多的是 hook 拒絕。

## 怎麼量的

    node scripts/sessions.js --breakdowns --project F--ymlab-SBIR-ProjectWorkspace --since 2026-11-19

- 專案資料夾是 `projects/F--ymlab-SBIR-ProjectWorkspace`：這 14 個 session 的 `cwd` 都是 `F:\ymlab\SBIR\ProjectWorkspace`，不是條目原本寫的 `…-Trovara`。
- 時間是 UTC。`--since 2026-11-19` 從 `2026-11-18T16:00Z`（本地 11-19 00:00）算起；盤點時看到的「有幾筆在 11-18」是 UTC 的讀法，四種都沒有一筆在本地 11-19 之前。
- 四種的定義見 `scripts/sessions.js:25-33`。

## 四個數字

| 種類 | 次數 | 最早 | 最晚 |
|---|---|---|---|
| verify 退回 build（backToBuild） | 7 | 2026-11-19T03:49Z | 2026-11-24T19:45Z |
| 沒到 land 就停下（stoodDown） | 4 | 2026-11-20T02:03Z | 2026-11-25T04:22Z |
| hook 拒絕（refused） | 83 | 2026-11-18T18:51Z | 2026-11-25T04:17Z |
| hook 逾時或出錯（hookErrors） | 20 | 2026-11-19T02:16Z | 2026-11-25T02:26Z |
| hook 逾時或出錯（真的） | 0 | — | — |

## 每個 session

| session id | 退回 build | 停下 | 拒絕 | hookErrors |
|---|---|---|---|---|
| `0b135ec3-8be2-48e5-927d-3bed80a0385a` | 2 | 0 | 15 | 4 |
| `1552c7fd-0d14-4bdf-801f-ad3150ddd9f9` | 1 | 0 | 9 | 4 |
| `51ecc91d-ce43-48d9-8e5c-7fb456f0274c` | 0 | 1 | 1 | 0 |
| `577255d7-c765-4129-9880-11c2e7a83928` | 0 | 0 | 15 | 1 |
| `931ba548-5475-4b10-b794-f1913be6a81d` | 0 | 0 | 1 | 0 |
| `9f66b885-10ef-4730-a9ec-43d577ad51f6` | 0 | 1 | 4 | 1 |
| `a4375540-6d6a-4af6-9ef4-c1c052af969d` | 1 | 0 | 1 | 0 |
| `a4852488-cc3b-49dd-809b-659483de4360` | 1 | 0 | 11 | 1 |
| `a53bdce9-8f42-45a6-9662-e94a2ff7895f` | 1 | 0 | 7 | 0 |
| `b99d658d-56bb-4e64-9fa4-f98273af89dd` | 1 | 0 | 7 | 0 |
| `ed3e101e-4cef-438b-a6c3-5beabf4bedd9` | 0 | 2 | 12 | 9 |
| `26731897-52e6-48e6-8c25-08c3e669a15c` | 0 | 0 | 0 | 0 |
| `59420225-202c-47c6-bedb-bd35d29fe330` | 0 | 0 | 0 | 0 |
| `b772497f-c93f-47c6-b8f0-3e856f907d24` | 0 | 0 | 0 | 0 |

退回 build 與停下的每一筆：

| session | 種類 | 時間（UTC） |
|---|---|---|
| `0b135ec3` | 退回 build | 2026-11-19T03:49、2026-11-19T05:08 |
| `1552c7fd` | 退回 build | 2026-11-24T19:45 |
| `a4375540` | 退回 build | 2026-11-23T02:14 |
| `a4852488` | 退回 build | 2026-11-21T11:12 |
| `a53bdce9` | 退回 build | 2026-11-19T13:32 |
| `b99d658d` | 退回 build | 2026-11-24T09:05 |
| `51ecc91d` | 停下 | 2026-11-25T04:22 |
| `9f66b885` | 停下 | 2026-11-20T10:18 |
| `ed3e101e` | 停下 | 2026-11-20T02:03、2026-11-20T10:13 |

## hookErrors 一項長什麼樣

`scripts/sessions.js:34-38` 記著：本機只見過空的 `hookErrors`，一項的形狀等這一週核對。核對結果：一項是一個字串，就是 Stop hook 擋下回合時給的理由。這一週 20 項全是 fankeel 自己的提醒，例如

    fankeel: design is open and nothing in the background will wake this session. Do the next step now: …

它們是 hook 正常擋下、叫 session 繼續做事，不是 hook 逾時或出錯。所以 `hookErrors` 現在把 fankeel 自己的 Stop 提醒也算進「出錯」，這個數字要扣掉它們才是真的錯誤：這一週是 0。

## 結論

Trovara 一週崩了 94 次（退回 build 7、停下 4、拒絕 83；hook 錯誤 0），最多的是 hook 拒絕，平均每個 session 約 6 次，集中在 controlled stage 擋 Bash 與 gate 送不出去兩類。
```

4. Correct the entry's slug and report path. In the paragraph of `docs/90-agent/todo/foreign-1.md` starting `2026-11-19 TODO 全表盤點（第二輪）survey`, replace `--project F--ymlab-SBIR-ProjectWorkspace-Trovara` with `--project F--ymlab-SBIR-ProjectWorkspace`, and the report file name `2026-11-26-foreign-week.md` with `2026-11-26-trovara-trial.md`.

5. Replace the entry's last line, the one starting `完成條件：` that names the old report file name.

In `docs/90-agent/todo/foreign-1.md`, the new last lines:

```md
完成條件：docs/90-agent/reports/2026-11-26-trovara-trial.md 寫出四個數字與每筆的 session id，結論一句說這套設計在 Trovara 上崩了幾次、哪一種最多。

2026-11-26 TODO 全表盤點 plan：Trovara 的 transcript 在 `projects/F--ymlab-SBIR-ProjectWorkspace`（session 的 cwd 是 ProjectWorkspace，不是 Trovara 子目錄），上面的 `--project` 已改；報告檔名改為 2026-11-26-trovara-trial.md。
```

6. Check nothing else in the entry still names the old slug or file, then commit:

```
grep -n "ProjectWorkspace-Trovara\|foreign-week" F:/ymlab/fankeel/docs/90-agent/todo/foreign-1.md
git -C F:/ymlab/fankeel add docs/90-agent/reports/2026-11-26-trovara-trial.md docs/90-agent/todo/foreign-1.md
git -C F:/ymlab/fankeel commit -m "docs: task-20261126T085711 Trovara week report, foreign-1 slug fixed"
```

Expected: the grep prints nothing.

## Coverage

| promise | task |
|---|---|
| cache-2 「閒置 agent｜等改版後重量」 and cache-3 「stage 等子｜逐個喚醒等重量」: the survey measured session 69d3790a | Task 1 |
| foreign-1 「別專案試跑｜Trovara 試跑中」: write the trial report from `scripts/sessions.js --breakdowns --since 2026-11-19` | Task 2 |
| every closed entry names its commit | struck — closes run at land through `record.js write` (index, last paragraph); this group's commits are what land cites |
