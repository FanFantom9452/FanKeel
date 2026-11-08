---
status: current
task: task-20261107T230812
---

# TODO 全表盤點 11-08 (2) — group D: docs and TODO Implementation Plan

**Goal:** Close TODO station-81 (station.md documents the gate page route, `gate.page` and `lib/gatepage.js`; a report records the real 2.1.319 payload shape and whether `context_window.current_usage` is a snapshot), demote away-5 to Watch, and file a Blocked TODO for porting lib/chartroom back to upstream Chartroom.
**Architecture:** Docs and TODO files only — no code under `lib/`, `hooks/`, `scripts/` or `assets/` changes. The station.md text is written from `lib/gatepage.js`, `lib/mobile.js:280-300` and `scripts/station.js:840-858`; the payload record comes from a real `claude -p` run with a stdin-dumping Stop/SessionEnd hook, and, if the hook payload carries no `context_window`, from an interactive run with a dumping statusLine that the user drives. TODO entries are written through `F:/ymlab/fankeel-dist/scripts/todo.js` where it has a command for it.
**Tech Stack:** Node >=22.13 (`package.json` `engines`), Claude Code 2.1.319 (`claude --version` prints `2.1.319 (Claude Code)`), Git Bash for the probe commands (`mktemp`, `cygpath`, `env -u`).
**Spec:** ../todo/station-81.md

## Global Constraints

- No `CLAUDE.md` exists in `F:/ymlab/fankeel` or `F:/ymlab`; conventions come from `.fankeel/map.md`, `CONTRIBUTING.md`, `package.json` and the tests below.
- Touch only group D's files (`docs/90-agent/plans/2026-11-08-patrol2-index.md`, row D): `docs/90-agent/reference/station.md`, `docs/90-agent/todo/station-81.md`, `docs/90-agent/todo/away-5.md`, one new `docs/90-agent/todo/*.md`, one record under `docs/90-agent/reports/` — plus the one index row for that record in `docs/README.md` (the index `.fankeel/map.md` names: `filing: index: docs/README.md`; `ledger.js ready` does not count `docs/README.md` as a shared file).
- Filing (`.fankeel/map.md`): `docs/90-agent/reference — reference`, `docs/90-agent/reports — report`, `docs/90-agent/todo — todo`. Report pages carry `status:` and `last_verified:` frontmatter, as `docs/90-agent/reports/2026-11-07-quota-share-measurement.md:1-4` does, and are written in 繁體中文; `docs/README.md` rows end `— *繁體中文* |` (`docs/README.md:558`).
- `package.json`: `"version": "0.180.1"`, `"engines": { "node": ">=22.13" }`, `"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`, `"test:fast": "node --test --test-timeout=300000 --test-force-exit --test-skip-pattern=@slow --require ./tests/subprocess-timeout.js"`. No dependency may be added.
- `tests/station-doc.test.js:30-35`: every `url.pathname === '<route>'` in `scripts/station.js` must appear in station.md (the page route is a regex, `lib/gatepage.js` `ROUTE`, so it is not enforced there — Task 1 checks it itself).
- `tests/record-docs.test.js:24`: station.md must match `/last_verified: 2026-10-(19|[23]\d)/` — do not change station.md's `last_verified: 2026-10-30` to 2026-11-08; that test would go red.
- `tests/notify-gone-reference.test.js:12`: station.md must have no notify sender and no `station.chartroom`. `tests/station-board.test.js:85`: station.md keeps documenting the board route.
- station.md is 1746 lines, over `READ_CAP` 1500 (`lib/plantasks.js`): its `Modify:` entries carry line ranges.
- `lib/todo.js:33` `MIN_BODY_CHARS = 200`: `todo.js new --body` needs 200 characters of reason once the description is taken out (`scripts/todo.js` `reasonChars`). `lib/todo.js:106` `MAX_TITLE_WIDTH = 28` columns, a CJK character counts two. `lib/todo.js:506`: `<id> already exists; ids are never reused` — `todo.js new` cannot rewrite an existing entry, and the usage line (`list | new | done | migrate`) has no edit command. States are `ready, decision, blocked, watch` (`lib/todo.js` `add`). A new entry naming a backticked path the tree lacks is refused and its file removed (`scripts/todo.js`, the `checkFile` block after `todo.add`).
- Watch and Blocked entries carry `group:`, `timing:` (`if: …` / `after: …`) and `stamp:` frontmatter, as `docs/90-agent/todo/await-15.md:1-9` does.
- Memory: a terminal that inherits `CLAUDE_CODE_CHILD_SESSION` writes no transcript — every `claude` probe runs under `env -u CLAUDE_CODE_CHILD_SESSION`.
- Memory: a docs-only change runs `node scripts/version.js` and `node scripts/todo-check.js`, not the full suite; the version bump and the release are land's, not these tasks'.
- Commit style: `docs: <what>` (`git log`: `docs: task-20261107T230812 design conclusion`), ending with the attribution line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Risks

- A dispatched implementer's shell refused `claude -p` on 11-07 (`.fankeel/build/task-20261107T175528/build-e-g1.md:12`) — Task 2 — it runs `claude --version` first; if the probe is refused it returns BLOCKED with the exact probe command, and the controller runs it in-session and hands the output back.
- The 2.1.319 Stop payload may carry no `context_window` at all (the comment at `lib/hookusage.js:22-23` says `context_window` and `{ id, display_name }` models are a status line's shape) — Task 2 and Task 5 — Task 2 records that as a finding, and only then does Task 5 run the interactive statusLine probe; Task 5 opens by reading Task 2's verdict line.
- The probe loads the user's plugins, so fankeel's own hooks also fire on the probe session — Task 2 — the probe runs in a fresh `mktemp -d` directory, so any registry it makes is there, never in `F:/ymlab/fankeel`.
- station.md lines moved since this plan was written — Task 1 — it greps for the anchor string `for a session not on this station. The phone acts on a session with` before editing and stops if it is not exactly one hit.
- `todo.js new` refuses the body (reason under 200, or a backticked path missing) — Task 4 — step 2 prints `fankeel todo: not filed …` or `--body has <n> characters of reason`; the step's expected output is `fankeel todo: docs/90-agent/todo/chartroom-1.md`.

## Task 1: station.md documents the gate page route, `gate.page` and `lib/gatepage.js`

**Files:**
- Modify: `docs/90-agent/reference/station.md:1-5` — `source_of_truth:` gains `lib/gatepage.js`
- Modify: `docs/90-agent/reference/station.md:1518-1521` — two paragraphs after the `GET /station/phone.json?id=<session>` paragraph
- Read: `lib/gatepage.js` — `ROUTE`, `TYPES`, `CSP`, `pageFile`, `pagePath`, `parseRoute`, `rewriteLinks`, `mockupHref`
- Read: `lib/mobile.js` — `phoneModel` at :285-300, where `gate.page` and the rewritten links are set
- Read: `scripts/station.js` — :525-560 (`remote.policy`, 401 for `device` without a paired cookie) and :840-858 (the route handler)
- Read: `lib/gatereport.js` — :269-275, where `parts.mockup.path` comes from the report's `spec:`
- Read: `assets/station/mobile.js` — :1315, where the 關卡 pane links `p.gate.page`

**Interfaces:**
- Consumes: none
- Produces: none (prose only)

**Dispatch:** implementer, opus

1. Run the check and watch it fail (it prints `missing …` lines and exits 1):

   ```sh
   cd F:/ymlab/fankeel && node - <<'EOF'
   const t = require('fs').readFileSync('docs/90-agent/reference/station.md', 'utf8');
   const fm = t.split('\n---')[0];
   const need = ['/station/page/<session>/<path>', 'also carries `page`', '`mockupHref`', '`rewriteLinks`', '`pageFile`', "script-src 'none'", 'no such page for that session'];
   for (const s of need) if (!t.includes(s)) { console.log('missing ' + s); process.exitCode = 1; }
   if (!/source_of_truth:.*lib\/gatepage\.js/.test(fm)) { console.log('missing source_of_truth lib/gatepage.js'); process.exitCode = 1; }
   EOF
   ```

2. Confirm the anchor is there exactly once (prints `1`); stop if not:

   ```sh
   cd F:/ymlab/fankeel && grep -c "for a session not on this station. The phone acts on a session with" docs/90-agent/reference/station.md
   ```

3. In `docs/90-agent/reference/station.md`, on line 4, append `, lib/gatepage.js` to the end of the `source_of_truth:` line (after its last entry, lib/hookusage.js). Leave `last_verified: 2026-10-30` as it is (tests/record-docs.test.js:24 pins it to 2026-10).

4. In `docs/90-agent/reference/station.md`, replace `for a session not on this station. The phone acts on a session with` with `for a session not on this station.`, a blank line, the two paragraphs below, a blank line, and `The phone acts on a session with` (the rest of that sentence, `` `POST `` onward, stays where it is). Before writing, check each claim against the Read files above; if one no longer holds, write what the code does and say so in your report.

   Insert into `docs/90-agent/reference/station.md`:

   ```md
   The held `gate` also carries `page`: the gate page route below for the design report's mockup — `lib/gatereport.js` takes `parts.mockup.path` from the report's `spec:` — when that path is an `.html` page under `.fankeel/build/`, and null otherwise (`mockupHref` in `lib/gatepage.js`, called from `phoneModel` in `lib/mobile.js`). The /m 關卡 pane links it when the links it already draws do not include it (`assets/station/mobile.js:1315`). Every url in a gate question, in an option's description and in a chat line that points at 127.0.0.1 or localhost with `.fankeel/build/` in its path is rewritten to the same route (`rewriteLinks`), so a page `scripts/tune.js` printed for this machine opens on a phone too; any other url is left as written.

   `GET /station/page/<session>/<path>` serves the gate's mockup page and the files it loads, so a paired phone on the tailnet can open what `scripts/tune.js` serves on 127.0.0.1 only (`lib/gatepage.js`, docs/90-agent/todo/phone-html-2.md). `<session>` is a session id (`[0-9A-Za-z-]+`) and `<path>` the file's path from that session's project root, each segment percent-encoded (`pagePath`), so a relative link in the page resolves to the file it names on disk. The root is the one of the registry that holds the session, never taken from the request. Under `.fankeel/build/` the route serves html, css and the image and font types in `TYPES`; elsewhere in the project only a `.css`, and none in a hidden directory or node_modules; a path with a backslash or a NUL, or one that leaves the root through `..` or a symlink, is out (`pageFile`). Anything refused is 404 `no such page for that session`. The answer carries `content-security-policy: script-src 'none'` (`CSP`), `x-content-type-options: nosniff` and `cache-control: no-store`: the page is view only, so it has no tune overlay and a mockup's own script never runs with a paired phone's cookie. `remote.policy` has no row for the route, so through the tailnet it is `device` — 401 without a paired phone's cookie — and from this machine it is answered as it is.
   ```

5. Run the check from step 1 again and watch it pass (no output, exit 0).

6. Run the station.md tests and the reference check; all pass, and docs-check prints no line naming station.md:

   ```sh
   cd F:/ymlab/fankeel && node --test tests/station-doc.test.js tests/record-docs.test.js tests/notify-gone-reference.test.js tests/station-board.test.js
   cd F:/ymlab/fankeel && node scripts/docs-check.js 2>&1 | grep "reference/station.md" ; echo "grep exit $? (1 = no finding)"
   ```

7. Commit: `git add docs/90-agent/reference/station.md && git commit -m "docs: station.md documents /station/page and gate.page"` (with the attribution line).

## Task 2: Probe the 2.1.319 hook payload and write the record

**Files:**
- Modify: `docs/90-agent/reports/2026-11-08-hook-usage-payload.md` — new: the probe, the payload shape, the verdict
- Modify: `docs/README.md` — one row for the new report, after the `reports/2026-11-07-eval-baseline.md` row
- Read: `lib/hookusage.js` — `fromPayload`'s three shapes (:33-49), `addTo`
- Read: `hooks/stop.js` — :58, `fromPayload` is only called when the session has no transcript
- Read: `docs/99-archive/2026-11-08-patrol-e-spend.md` — :52-77, the earlier probe this one extends

**Interfaces:**
- Consumes: none
- Produces: `docs/90-agent/reports/2026-11-08-hook-usage-payload.md` with a first-paragraph verdict line starting `結論：` and the headings `## 方法`, `## Stop／SessionEnd payload（claude -p，2.1.319）`, `## 判定`; when the Stop payload has no `context_window`, the `## 判定` section ends with the exact line `statusline 待量：見下一節。` — Task 5 reads that line and appends `## statusline payload（互動，2.1.319）` under it

**Dispatch:** implementer, opus

1. Run `claude --version` and confirm it prints `2.1.319 (Claude Code)`. If not 2.1.319, stop and report the version.

2. Run the probe (two `claude -p` turns, the second `--continue`, haiku to keep it cheap; it writes only to a temp directory). Keep the printed `dir:`:

   ```sh
   D=$(mktemp -d) && DW=$(cygpath -m "$D") && cd "$D" && cat > dump.js <<'EOF'
   const fs = require('fs');
   let s = '';
   process.stdin.on('data', (c) => { s += c; }).on('end', () => {
       let p = {};
       try { p = JSON.parse(s); } catch (e) { p = { unparsed: s.slice(0, 200) }; }
       fs.appendFileSync(process.argv[2], JSON.stringify({ event: p.hook_event_name || null, keys: Object.keys(p), payload: p }) + '\n');
   });
   EOF
   cat > settings.json <<EOF
   {"hooks":{"Stop":[{"hooks":[{"type":"command","command":"node $DW/dump.js $DW/hooks.jsonl"}]}],"SessionEnd":[{"hooks":[{"type":"command","command":"node $DW/dump.js $DW/hooks.jsonl"}]}]}}
   EOF
   env -u CLAUDE_CODE_CHILD_SESSION claude -p "say ok" --model haiku --settings "$DW/settings.json" --output-format json > r1.json
   env -u CLAUDE_CODE_CHILD_SESSION claude -p "now name three colours, one word each" --continue --model haiku --settings "$DW/settings.json" --output-format json > r2.json
   echo "dir: $DW"
   ```

   If the shell refuses `claude`, return BLOCKED with this block verbatim; the controller runs it.

3. Read the dump against the transcript (replace `<dir>` with the printed `dir:`):

   ```sh
   node - "<dir>" <<'EOF'
   const fs = require('fs');
   const dir = process.argv[2];
   const rows = fs.readFileSync(dir + '/hooks.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l));
   for (const r of rows) {
       const p = r.payload;
       console.log(r.event, 'keys:', r.keys.join(','));
       console.log('  usage:', JSON.stringify(p.usage || null), ' message.usage:', JSON.stringify((p.message && p.message.usage) || null));
       console.log('  context_window:', JSON.stringify(p.context_window || null), ' model:', JSON.stringify(p.model || null));
       if (p.transcript_path && fs.existsSync(p.transcript_path)) {
           const a = fs.readFileSync(p.transcript_path, 'utf8').trim().split('\n')
               .map((l) => { try { return JSON.parse(l); } catch (e) { return {}; } })
               .filter((e) => e.type === 'assistant' && e.message && e.message.usage);
           console.log('  transcript assistant usages:', a.length);
           for (const e of a) console.log('    ', e.message.id, JSON.stringify(e.message.usage));
       } else console.log('  transcript:', p.transcript_path || null, 'missing');
   }
   for (const f of ['r1.json', 'r2.json']) {
       const r = JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8'));
       console.log(f, 'usage:', JSON.stringify(r.usage), ' total_cost_usd:', r.total_cost_usd);
   }
   EOF
   ```

4. Decide the verdict from that output, by these rules only:
   - Some Stop payload has `context_window.current_usage`: compare turn 2's value with turn 2's last transcript assistant `usage` and with the sum of every assistant usage so far. Equal to the last one → `快照（最後一次請求的 usage）`: `addTo` adds one request per turn, so a turn with several requests is undercounted, not double-counted; equal to the running sum → `累計`: summing it per turn double-counts. Neither → write both numbers and `無法歸類`.
   - No Stop payload has `context_window`: `hooks/stop.js` never reaches `fromPayload`'s third shape on 2.1.319 through a hook; the snapshot question is about the statusLine payload, and `## 判定` ends with `statusline 待量：見下一節。`
   - Also state which of `usage`, `message.usage` the Stop payload carries, and whether `transcript_path` existed (if it did, `hooks/stop.js:58` never calls `fromPayload` for that session).

5. Write the record, filling every `<…>` from steps 1-4's real output (the key lists and usage objects pasted as printed, not paraphrased).

   Write `docs/90-agent/reports/2026-11-08-hook-usage-payload.md`:

   ```md
   ---
   status: current
   last_verified: 2026-11-08
   ---

   # 2.1.319 hook payload 的 usage 形狀（11-08）

   結論：<一句：Stop payload 是否帶 context_window.current_usage；若帶，是快照或累計；若不帶，statusline 待量>。

   來源：TODO station-81；`lib/hookusage.js` `fromPayload` 認三種形狀（`payload.usage`、`payload.message.usage`、`payload.context_window.current_usage`），第三種在 11-07 的 build 沒有實測過（.fankeel/build/task-20261107T175528/build-e-g1.md:12）。

   ## 方法

   `claude --version`：<輸出>。在 `mktemp -d` 的空目錄，以 `env -u CLAUDE_CODE_CHILD_SESSION` 跑兩輪 `claude -p --model haiku --settings <dir>/settings.json --output-format json`（第二輪 `--continue`），Stop 與 SessionEnd 各掛一個把 stdin 原樣寫進 hooks.jsonl 的 hook，再把每個 payload 與它的 `transcript_path` 裡每筆 assistant `message.usage` 對照。指令全文見 docs/90-agent/plans/2026-11-08-patrol2-d-docs.md 的 Task 2。

   ## Stop／SessionEnd payload（claude -p，2.1.319）

   | 事件 | 輪 | keys | usage | message.usage | context_window | model | transcript |
   |---|---|---|---|---|---|---|---|
   | <每列一個 payload，照輸出貼> |

   transcript 的 assistant usage：<每筆 id 與 usage>。r1.json／r2.json 的 `usage` 與 `total_cost_usd`：<照輸出>。

   ## 判定

   <依 Task 2 第 4 步的規則寫判定與理由，附比較的數字>。
   ```

6. In `docs/README.md`, after the line holding reports/2026-11-07-eval-baseline.md, add:

   ```md
   | 2.1.319 hook payload 的 usage 形狀（11-08）：Stop／SessionEnd 帶哪些鍵，`context_window.current_usage` 是快照還是累計 | [reports/2026-11-08-hook-usage-payload.md](90-agent/reports/2026-11-08-hook-usage-payload.md) — *繁體中文* |
   ```

7. Check: the record has no `<` placeholder left and the reference check is clean for it (first command prints nothing; the second's grep exits 1):

   ```sh
   cd F:/ymlab/fankeel && grep -n "<[^>]*>" docs/90-agent/reports/2026-11-08-hook-usage-payload.md | grep -v "settings.json\|<dir>"
   cd F:/ymlab/fankeel && node scripts/docs-check.js 2>&1 | grep "hook-usage-payload\|docs/README.md" ; echo "grep exit $? (1 = no finding)"
   ```

8. Commit: `git add docs/90-agent/reports/2026-11-08-hook-usage-payload.md docs/README.md && git commit -m "docs: record the 2.1.319 hook payload's usage shape"` (with the attribution line). Report the verdict line and whether it ends `statusline 待量：見下一節。`

## Task 3: Demote away-5 to Watch

**Files:**
- Modify: `docs/90-agent/todo/away-5.md` — `state: watch`, `group:`, `timing:`, `stamp: 2026-11-08`, one body line saying why
- Read: `lib/todo.js` — :506, `todo.js new` refuses an existing id, so it cannot rewrite this entry

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** in-session — one Bash call: `todo.js` has no command that changes an entry's state (usage `list | new | done | migrate`; `new` on an existing id throws at `lib/todo.js:506`), so a node one-liner rewrites the frontmatter and `todo-check.js` runs in the same call.

1. Run, in one call (it exits 1 and writes nothing if the frontmatter is not what this plan read):

   ```sh
   cd F:/ymlab/fankeel && node - <<'EOF' && node scripts/todo-check.js && node F:/ymlab/fankeel-dist/scripts/todo.js list --root F:/ymlab/fankeel | grep away-5
   const fs = require('fs');
   const f = 'docs/90-agent/todo/away-5.md';
   const before = fs.readFileSync(f, 'utf8');
   if (!before.includes('state: ready\n') || !before.includes('stamp: 2026-11-06\n')) { console.error('away-5 frontmatter is not as the plan read it'); process.exit(1); }
   let t = before.replace('state: ready\n', 'state: watch\n')
       .replace('stamp: 2026-11-06\n', 'group: auto mode 硬停\ntiming: if: 有人在真實 auto mode 遇到硬停\nstamp: 2026-11-08\n');
   t = t.trimEnd() + '\n\n11-08：task-20261107T230812 的 survey gate 上，使用者決定由 Ready 降為 Watch，不主動實跑；等有人在真實 auto mode 遇到硬停，再拿那次的紀錄對照 lib/guard.js 的 decider。\n';
   fs.writeFileSync(f, t);
   EOF
   ```

   Expected: todo-check prints no finding for away-5, and the list line reads `watch away-5 — 確認 auto mode 硬停實測`.

2. Commit: `git add docs/90-agent/todo/away-5.md && git commit -m "docs: away-5 waits on a real auto-mode hard stop"` (with the attribution line).

## Task 4: File the Blocked TODO to port lib/chartroom back to Chartroom

**Files:**
- Modify: `docs/90-agent/todo/chartroom-1.md` — new, written by `todo.js new`
- Read: `lib/chartroom/README.md` — the vendoring note the body cites
- Read: `lib/chartroom/geometry/measure.js` — :13 `BADGE_ROOM`
- Read: `lib/chartroom/geometry/layout.js` — :133, TB row centring
- Read: `lib/chartroom/core/util.js` — the body names it as changed since upstream
- Read: `lib/chartroom/geometry/lanes.js` — the body names it as absent upstream

**Interfaces:**
- Consumes: none
- Produces: TODO entry id `chartroom-1`, state `blocked`, group `本輪 board 改動`, timing `after: 本輪 board 改動 land`

**Dispatch:** in-session — one tool call: a single `todo.js new` command, whose text this plan already holds.

1. Open each Read file and check that the body's claim about it still holds before filing: `lib/chartroom/README.md` still says it was copied verbatim from 47506de and must not be edited, unless group B has already rewritten it, in which case quote what it says now; `lib/chartroom/geometry/measure.js` declares `BADGE_ROOM`; `lib/chartroom/geometry/layout.js` centres TB rows on the widest row (the comment at :133); `lib/chartroom/core/util.js` and `lib/chartroom/geometry/lanes.js` exist. Then compare against upstream. This command prints the two files' upstream status, which is missing or differs from fankeel's:

   ```sh
   for f in core/util.js geometry/lanes.js; do if [ -f "F:/ymlab/Latex/production/Chartroom/src/$f" ]; then cmp -s "F:/ymlab/fankeel/lib/chartroom/$f" "F:/ymlab/Latex/production/Chartroom/src/$f" && echo "$f same" || echo "$f differs"; else echo "$f missing upstream"; fi; done
   ```

   If a claim fails (a file prints `same`, or a symbol is gone), take that item out of the body in step 2 and say so in the report.

2. Run (single-quoted `--body`, because it holds backticks):

   ```sh
   cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/todo.js new --root F:/ymlab/fankeel --label chartroom --title "chartroom 改動補回上游" --description "fankeel 的 lib/chartroom 比上游 Chartroom（77bef70）新，要補回去讓兩份一致" --state blocked --group "本輪 board 改動" --timing "after: 本輪 board 改動 land" --stamp 2026-11-08 --link lib/chartroom/README.md --body '來源：task-20261107T230812（TODO 全表盤點 11-08 (2)）的 survey。`lib/chartroom/README.md` 寫的是從 _ext/chartroom 的 47506de 原樣複製、不可修改，但 repo 裡這份已經比上游 F:/ymlab/Latex/production/Chartroom（HEAD 77bef70）新：`lib/chartroom/core/util.js`、`lib/chartroom/geometry/lanes.js`、`lib/chartroom/geometry/measure.js` 的 BADGE_ROOM（節點兩側留給鑽入標記的寬度）、`lib/chartroom/geometry/layout.js` 的 TB 每列依最寬一列置中，以及本輪 board 的 to／lane／fork 改動，上游都沒有。使用者在 survey 定案：直接改 fankeel 這份，README 改為以這份為準，補回上游另記一條，就是這條。應成為：把上述改動移植回 Chartroom 的 src/core 與 src/geometry，讓兩份再次一致。完成：Chartroom 自己的 npm test（vitest run）帶著這些改動全綠，且 `lib/chartroom/README.md` 寫明上游對應的 commit。'
   ```

   Expected: `fankeel todo: docs/90-agent/todo/chartroom-1.md`. If it prints another id, use that id in the commit; if it prints `not filed` or `--body has`, fix the named problem in the body and rerun.

3. Run `cd F:/ymlab/fankeel && node scripts/todo-check.js` — no finding for the new entry.

4. Commit: `git add docs/90-agent/todo/chartroom-1.md && git commit -m "docs: TODO to port lib/chartroom back to Chartroom"` (with the attribution line).

## Task 5: Measure the statusLine payload with the user, then close station-81

**Files:**
- Modify: `docs/90-agent/reports/2026-11-08-hook-usage-payload.md` — appends `## statusline payload（互動，2.1.319）` and rewrites the `結論：` line, only when Task 2's `## 判定` ends `statusline 待量：見下一節。`
- Modify: `docs/90-agent/todo/station-81.md` — closed by `todo.js done`
- Read: `lib/hookusage.js` — `fromPayload`'s third shape and `addTo`'s id hash

**Interfaces:**
- Consumes: Task 2's `docs/90-agent/reports/2026-11-08-hook-usage-payload.md` and its `## 判定` last line; Task 1's commit
- Produces: none

**Dispatch:** user — the statusLine only runs in an interactive `claude`, which `claude -p` cannot stand in for; the user types two prompts in a terminal and exits.

1. Read the last line of `## 判定` in the record. If it is not `statusline 待量：見下一節。`, skip to step 5.

2. The session prepares the probe directory and prints the command for the user:

   ```sh
   D=$(mktemp -d) && DW=$(cygpath -m "$D") && cat > "$D/dump.js" <<'EOF'
   const fs = require('fs');
   let s = '';
   process.stdin.on('data', (c) => { s += c; }).on('end', () => {
       let p = {};
       try { p = JSON.parse(s); } catch (e) { p = { unparsed: s.slice(0, 200) }; }
       fs.appendFileSync(process.argv[2], JSON.stringify({ at: Date.now(), keys: Object.keys(p), context_window: p.context_window || null, model: p.model || null, transcript: p.transcript_path || null }) + '\n');
       process.stdout.write('probe');
   });
   EOF
   cat > "$D/settings.json" <<EOF
   {"statusLine":{"type":"command","command":"node $DW/dump.js $DW/status.jsonl"}}
   EOF
   echo "user runs, in a new terminal: cd $DW && env -u CLAUDE_CODE_CHILD_SESSION claude --model haiku --settings $DW/settings.json"
   ```

3. The user runs that command, sends `say ok`, waits for the reply, sends `now name three colours, one word each`, waits, then `/exit`, and says done.

4. The session reads `status.jsonl` and the transcript it names (the same comparison as Task 2 step 3: each distinct `context_window.current_usage` against the transcript's assistant usages), applies Task 2 step 4's first rule to it, and appends to the record, filling `<…>` from that output:

   Append to `docs/90-agent/reports/2026-11-08-hook-usage-payload.md`:

   ```md
   ## statusline payload（互動，2.1.319）

   使用者在互動 `claude --model haiku` 下送兩輪，statusLine 指令把 stdin 寫進 status.jsonl：共 <n> 筆，keys：<照輸出>。`context_window` 的形狀：<照輸出貼一筆>。每輪最後的 `current_usage` 與 transcript 最後一筆 assistant usage：<數字>；與累計：<數字>。判定：<快照／累計／無法歸類>，<理由>。
   ```

   Then rewrite the `結論：` line at the top to the combined verdict.

5. Commit the record if it changed: `git add docs/90-agent/reports/2026-11-08-hook-usage-payload.md && git commit -m "docs: statusLine payload shape on 2.1.319"` (with the attribution line).

6. Close station-81 against the commit that finished the record (Task 2's commit, or step 5's when there is one):

   ```sh
   cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/todo.js done station-81 --root F:/ymlab/fankeel --sha "$(git log -1 --format=%h -- docs/90-agent/reports/2026-11-08-hook-usage-payload.md)" && node scripts/todo-check.js
   ```

   Expected: `fankeel todo: closed docs/90-agent/todo/station-81.md`, then todo-check clean. Commit: `git add docs/90-agent/todo/station-81.md && git commit -m "docs: close station-81"` (with the attribution line).

## Coverage

| promise | task |
|---|---|
| station.md 補 GET /station/page/<id>/<path> | Task 1 |
| phone.json gate.page 欄位 | Task 1 |
| lib/gatepage.js(source_of_truth) | Task 1 |
| 用 2.1.319 實測 hookusage.js:46-49 的 context_window.current_usage 是否為快照,避免重複加總 | Task 2, Task 5 |
| 完成:兩頁寫入且 payload 形狀有實測紀錄 | Task 1, Task 2, Task 5 (closes station-81) |
| index row D: away-5 (to Watch, `if:` a real auto-mode run hits a hard stop) | Task 3 |
| index row D: a new TODO: port lib/chartroom back to F:/ymlab/Latex/production/Chartroom | Task 4 |
