---
name: fankeel-ask
description: Interrupt the stage you are in and put one question, or several at once, to a stronger model — a one-shot judge per question whose answer is filed verbatim and then acted on. Use for /fankeel-ask, "問判官", "叫 fable", "這題我們解不開", or when a mid-stage question is worth a model above the one running the session.
argument-hint: "[the question, in one line — or a list of them]"
version: 0.258.3
status: current
last_verified: 2026-11-11
source_of_truth: scripts/judge.js
---

# fankeel-ask

Produces one judgement per question, filed, that the stage then acts on.

**Done when** each brief is on disk, each judge has answered once, `judge.js
record` has filed each answer verbatim, any `ask human:` question has been put
to the user and filed with `judge.js answered`, and one line per judgement has
said what the stage accepted. That list runs out: a second question to the same
judge is what the one-shot shape exists to stop.

- `<plugin>` 是本檔往上兩層；缺 script 即停並報出解析的路徑，不找替代路徑。

## Nothing advertises this

No rule mentions it, on any stage, deliberately: a line riding every prompt
saying a stronger model exists invites deferring to it.

So **you do not reach for this on your own.** It runs when the user types it.

## Not a defect

| Looks like a finding | Why it is not |
|---|---|
| The judge answered and the session proceeded without asking the user | That is the shape: a judgement is input the stage acts on; the gate is still at the end of the stage. |
| The controller asked the user once after the judge answered | `ask human:` is the flow. A gate refusal of a paraphrased question is the check working. |
| Several judges out at once, one per question | One-shot is per judge. A question to a judge that has answered is a new brief, typed by the user, or picked by the user at the follow-up `judge.js answered` prints for an answer outside every option — never a follow-up message to the same judge. The one message that is not a question is `Workflow returned:`, when `dispatch.workflow` is on: it hands the judge back the readers it asked for. |
| An `ask` entry with no task on it | Step 1 opened it so the Pane opens and record files; a later task takes it over. |

## It interrupts the stage

Not a background helper. It stops the stage, spends one judge dispatch per
question plus the readers its profile allows (`dispatch.inflight`), and the
stage resumes on the answers.

**It never opens the gate.** The gate stays at the end of the stage, asked of
the user with `AskUserQuestion`; a judgement does not approve the output.

## Several questions at once

Unrelated questions in one message, or a list, go out together; sources on one
topic stay one brief. Step 1: `judge.js open` once, then one brief per
question, `<n>` counting on. Step 2: every judge in one response, said as
`N judges, on <judge.model>`. Step 3: `record` per brief with its own
`--slug` as each returns, 3b for each `questions:`. `record` commits nothing;
after the last, one commit carries every record, page and index row, then one
version bump where the project releases per change.

## The four steps, in this order

1. **Run `node <plugin>/scripts/judge.js open --session <id>`, then write the brief**, to `.fankeel/build/ask/<n>-<slug>-brief.md` —
   `<n>` counting from 1 within this task, `<slug>` lowercase ascii, digits
   and dashes. It holds the question, its options, the background, the paths
   to read, what counts as an answer, and the answer's shape.

   **Earlier judgements, before every brief.** Before writing any brief, run
   `node <plugin>/scripts/why.js --files <中文叫法>,<english name> [<group>...]`
   — each argument is one group, commas join the names one topic goes by in
   either language, and a file is listed only when every group hits. Each
   judgement or decision page it lists that bears on the question goes on one
   header line of the brief, right after `sources:` where there is one:
   `related: <path>, <path>`. When none bears on it, write
   `related: none (<terms tried>)`, the groups exactly as passed. `judge.js
   record` copies the line into the record's frontmatter as `related:`.

   **Pasted images.** Once `<n>-<slug>` is set, and before the brief, run
   `node <plugin>/scripts/judge.js images --session <id> --out .fankeel/build/ask/<n>-<slug>`.
   It prints two lines per image the user pasted — its path, then
   `url: <station url>` — skipping tool results and meta messages, then
   `images: ask|local|git`, the profile's `judge.images`; it prints nothing
   when there is none, and nothing is asked.
   `local`: ask nothing; every image stays on this machine. `git`: ask
   nothing; say the paths — `record` copies every image beside the judgement.
   `ask`: print each image's `url:` line, not its path, one line each, above
   the question, so the phone shows which image it is; then one
   `AskUserQuestion` with one single-choice question per image, at most
   four per call, a second call from the fifth:

   - header `圖 k`, question `圖 k（<一句描述>）要不要跟答案紀錄一起存進 git？`
   - `只存這台電腦 (Recommended)` — 圖留在這台電腦的 fankeel 暫存資料夾，不會被 push；別台電腦只看得到文字描述；之後還能補進 git
   - `存進 git` — 圖複製到答案紀錄旁邊，一起 commit、一起 push；敏感字檢查讀不了圖，進了歷史很難拿掉

   Never one multi-select question with an option per image: one image
   leaves a single option, five do not fit, and away a multi-select is not
   answered for you. Nor fold them into `ask human:` (3b): those are the
   judge's, asked verbatim after `record`; these come first, once per image —
   a second brief does not ask again. Pass the images answered `存進 git` to
   `record` as `--git-images <k,...>`; add every `tracked:` path it prints to
   the commit that carries the judgement. Away, one image is answered `只存這台電腦 (Recommended)` by the hook; two or more are refused. Either
   way the user is not there: keep every image on this machine, run
   `node <plugin>/scripts/task.js note "later: 圖 k 要不要存進 git → 只存這台電腦 <path>" --session <id>`
   per image, and do not ask again. One added to git later goes through
   `node <plugin>/scripts/judge.js images --record <judgement.md> --git <k,...>`,
   which prints `tracked:` lines the same way. Should a clean-up ever empty
   `.fankeel/build/ask/`, the images move to another git-ignored directory
   (2026-11-23-ask-image-retention.md, would flip if).

   **Describing each image.** The brief gives each image one paragraph
   opening `圖 k：<描述>` (record reads that line), never on its first line
   (`judge.js` titles the record from it): what the
   screen is, the words on it that bear on the question, copied exactly, and
   where the user points. A key or password on screen is not copied — write
   畫面上有一組金鑰（未抄錄）. The description sits in a tracked file and
   the commit's sensitive-word check reads it; no check reads pixels. List
   each image under Paths to read, so a reader opens it and the judge
   compares that reader's description with yours. Where no transcript holds
   the images, write only the description, with the session and the message line, and ask nothing.
   Where the question turns on why something is the way it is, run
   `node <plugin>/scripts/why.js <詞或路徑>...` first and paste its rows into
   the background: the pages and commits readers would otherwise hunt for.
   Where the question analyses an outside source — a GitHub repo, a video,
   an account, an article — the brief opens with one `sources:` line, values
   separated by a comma and a space: a repo as `owner/name@<sha>`, anything
   else as its address, `@YYYY-MM-DD` optional. Run
   `node <plugin>/scripts/seen.js find <source>` first and paste what it
   prints into the background; before fetching a TikTok or YouTube account,
   fetch only the posts after the date it prints as 涵蓋到.
   On a controlled stage the guard lets this one controller write through
   (`asksBrief`, `hooks/guard.js`) — no `task.js route` detour.

   **For an open-ended question only**, the brief also tells the judge to swap
   the nouns for verbs, then add one or two candidates from another field,
   naming the practice borrowed. It borrows a practice, not a role-play. The
   output still converges to a single `pick:`. A closed question (which class,
   which of these two files) does not get this.
2. **Dispatch it once**, `subagent_type: fankeel:fankeel-judge`, and read the model
   from the profile's `judge.model` — **never inherited**, the same discipline
   every other dispatch in this plugin carries. `node <plugin>/scripts/task.js
   profile show` prints it. Say how many and on which model in the response
   that sends it — one judge, on whatever `judge.model` answered.
   The judge's agent file pins `effort: xhigh`, so the dispatch carries no `effort:` and the brief no `ultrathink`. The judge
   writes a checklist, sends as many `fankeel:fankeel-reader` as `dispatch.inflight` allows
   in that same response (the judge's brief carries `inflight: <value>` (the
   hook adds it from the profile); the judge decides grouping), related lines to one reader,
   on sonnet, or opus where one figure decides the pick, and returns seven
   fields, `ask human:` last (`nothing` when it asks none), then a `## 白話`
   of at most 600 characters, then a `## Summary` of any length; `delegated:`
   says which reader read what.

   With `dispatch.workflow: true` in the profile, the judge's brief carries
   `workflow: on`, and its first return may be one line, `workflow: <path>`,
   instead of the seven fields. Open it with `Workflow({ scriptPath: "<path>" })`,
   then SendMessage the same judge `Workflow returned:` and the result,
   exactly, once. That message hands back the readers the judge asked for; it
   is not a second question, so one-shot holds. Record from the judge's
   transcript once it answers, as below.
3. **Record the answer verbatim:**

   ```
   node <plugin>/scripts/judge.js record --session <id> --brief <path> --transcript <session>/subagents/agent-<id>.jsonl --slug <slug> --model <m>
   ```

   Point it at the judge's transcript, never a retyped answer. It writes
   the file, dated, under the project's judgements bucket (`.fankeel/docs.json`
   declares one, else `docs/judgements/`) and adds its row to the `## Judgements`
   table where the project has one.

   The frontmatter carries `judged`, `model`, `agent: fankeel-judge`, `task`,
   `session`, `stage` and `human`, plus `sources` when the brief opens with one; the brief and the answer follow it whole. A
   `--slug` already on disk gets `-2`; a missing flag exits 1 before anything
   is written. `--model` is `fable` when left off; `--root
   <dir>` names the registry and `--project <dir>` the project.

   `--transcript` takes the message of the judge's `SubagentHandback` call, and
   the last assistant text only where there is none. `tasks/<id>.output` of a
   background dispatch is 0 bytes, never the source. `--answer <path|->`
   takes the text directly; `record` refuses any answer with no `pick:` line.

   After the filed line and its `index row:` line (or `no ## Judgements table` when the index has none), `record` prints `plain:` and the judge's `## 白話`
   section, cut at 600 characters (`PLAIN_MAX`, `lib/judgepage.js`), or
   `plain: none — …` when the answer has none. It prints `html: <path>` per record; `node <plugin>/scripts/judge.js html
   <judgement.md>` draws that page again for a record already filed.
   From the second record on it prints `batch: <path>`, all on one
   page; open it after the last.

   **3b. If record prints `questions:`**, open the printed `page:` in the
   browser pane, then `AskUserQuestion` once with the `questions` copied
   verbatim — the gate refuses a paraphrase. Pipe the
   `answers` map to `node <plugin>/scripts/judge.js answered --session <id>
   --record <path> --answers -` and follow its `decision:` line: the assumed
   option means `pick:`, another its `→` branch. An answer outside every
   option prints `decision: 分支外 — 照 questions: 追問` and a second
   `questions:` line: ask those verbatim too, the gate holds them like the
   first, and pipe the answers to
   `node <plugin>/scripts/judge.js followup --session <id> --record <path> --answers -`. Its `decision: 重問 — 寫第二份
   brief` means you write the second brief — its first line
   `record: <path>` (convention only), the person's answer and any `supplement:` line in its
   Question — and run this skill again; `照 pick:` carries on with the pick;
   `先不做` leaves the stage as it was; `追問也在分支外 — 照回答處理` means
   follow the person's answer as given, no further follow-up.

   **3c. Count `missed:`.** When the filed record has a line opening
   `missed:` (the judge writes one per earlier page its brief missed), run
   `git grep -c "^missed:" -- <judgements bucket>` and add up the counts. At
   8 or more, open a TODO with `todo.js new --from <the judgement that waits on the count>`
   to rejudge it — in this repository docs/90-agent/judgements/2026-11-26-qmd-local-search.md.

4. **Say what the stage accepted, in one line, and carry on.** Name the file
   the record landed in. At the next gate, option one's description names it
   too, so approving the stage's output also shows what it was decided on.
   Carry on in this same turn: the stage's own work follows the reply.

   **Whenever a TODO is opened from a judgement**, at whichever step, it goes
   through `todo.js new` with `--from <judgement path>`, once per judgement;
   each `MISSING:` it prints is a rule the entry left out — add it and run
   again. Then cold-read it. Run `node <plugin>/scripts/upstream.js sources --todo <id>`
   and pass every `judgement <path>` and every `words <path>:<from>-<to>` it
   prints, never the whole TODO (it is an index), as the `--upstream` list of both:
   `node <plugin>/scripts/upstream.js brief --upstream <each> --product <entry> --out .fankeel/build/ask/<n>-<slug>-coldread-<r>.md`,
   one `fankeel:fankeel-reader` on sonnet with that file, its reply saved
   beside it as `-reply-<r>.md`, then `upstream.js tally <reply> --upstream <each>`.
   Fix every MISSING and CHANGED and send a second reader; stop at all zeros
   or after two rounds. The last `cold read:` line goes in the commit message.

## When it is worth the money

Not here: that judgement is the user's, and the criteria live in
[docs/subagents.md](../../docs/90-agent/reference/subagents.md). If you are
reading this, the decision has been made.

## Output

`judge.js record` prints the reply last, under a line `reply:` —
`judged:`, `model:`, `filed:`, `html:`, `station:` when there is one, then the
`## 白話` text. Copy those lines whole, without `reply:`, and add one line,
per record when several were filed:

    accepted: <what the stage now does differently, one line>

`hooks/stop.js` refuses, once, a turn that filed a judgement and ends without
every line of that block and an `accepted:` line (`lib/askreply.js`); with
`questions:` it waits for `judge.js answered`. The seven fields and
`## Summary` stay in the file.
