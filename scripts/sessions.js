#!/usr/bin/env node
'use strict';

// 升格自 .fankeel/build/ask/measure-sessions.js（09-11 一次性量測腳本）。09-11 的
// 那張表——峰值中位數與 p90、subagent 回傳佔比、倒退次數——現在是這支腳本的輸出，
// 而不是一次跑完就丟的手稿：09-18 拿掉主 session 大輸出提醒的那個 PostToolUse hook
// 前，就是靠這支腳本改前跑一次、改後跑一次比較，量出 bigPerSession 不降反升。
// --waits（2026-11-11，TODO sessions-4）：每個工具呼叫從送出到回來等了多久，依
// docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md 的十一條規則分類，
// 前景封頂 15 分、背景用 task-notification 補回、等人另列。
// --intercepts [--since --until --session --task --root]（2026-11-11）：hook 攔截日誌
// 依 hook 與規則加總；日期只收 YYYY-MM-DD，--until 含當天，--task '' 只算沒有 task 的列。

const fs = require('fs');
const path = require('path');
const os = require('os');
const readline = require('readline');
const { parseArgs: parseArgv } = require('node:util');
const { entriesOf } = require('../lib/usage.js');

const FULL_ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const routeIndex = new Map(FULL_ROUTE.map((s, i) => [s, i]));
// 拿掉的那個提醒 hook 用的同一個門檻：改前改後量的就是它曾經提醒的那一種輸出。
const BIG = 20000;
// --breakdowns, 2026-10-09: four things that count as the discipline failing,
// each kept with the transcript line's timestamp so it can be looked up.
//   backToBuild  a `task.js stage build` after a `task.js stage verify`
//   stoodDown    a `task.js down` in a task (from one `task.js start` on) with no `task.js stage land`
//   refused      a tool_result whose text starts `fankeel: ` (the gate hook, bare) or
//                `PreToolUse:<Tool> hook error: fankeel: ` (a hooks/guard.js denial,
//                which Claude Code wraps; guard writes the `fankeel: ` text at its lines 91, 136, 163)
//   hookErrors   one per entry of a `system` line's hookErrors array (stop_hook_summary),
//                plus one for a `system` line whose text says a hook timed out, failed or error
// and, kept apart from the fourth (sessions-5):
//   stopNudges   either hookErrors shape when its text is fankeel's own Stop nudge
//                (lib/stop.js:175) — a Stop hook blocking a turn on purpose, not a hook
//                failing. fankeel's other Stop blocks still count as hookErrors.
// Measured 2026-10-09 on this machine's transcripts: both refusal shapes above;
// 131 system lines with `"hookErrors":[]`, every one empty. Measured on Trovara,
// 2026-11-19 to 11-25 (docs/90-agent/reports/2026-11-26-trovara-trial.md:64): an item
// inside a non-empty hookErrors is a string, the reason the Stop hook blocked with,
// and all 20 were the nudge. Still assumed: the text form of a timeout notice.
const REFUSED = /^(?:PreToolUse:\w+ hook error: )?fankeel: /;
const HOOK_ERROR = /\bhook\b.*\b(timed out|failed|error)\b/i;
const STOP_NUDGE = /fankeel: \S+ is open and nothing in the background will wake this session/;
// A hookErrors item is a string on every host measured; anything else is read whole.
const hookErrorText = (item) => (typeof item === 'string' ? item : JSON.stringify(item) || '');
// --waits: a foreground call counts at most 15 minutes; a background one is not capped.
const WAIT_CAP = 15 * 60 * 1000;
// docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md:277-291, first match wins.
const WAIT_KINDS = [
  ['suite', /\bsuite\.js\b/],
  ['await', /\bawait\.js\b/],
  ['node-test', /\bnode\b[^|;&\n]*\s--test\b/],
  ['claude-cli', /(^|[\s;&|(`'"])claude(\.exe)?\s+\S/],
  ['render', /render\.js|playwright|chrome/i],
  ['sleep', /(^|[\s;&|(])(sleep|until|while)\b|(^|[\s;&|(])timeout\s+\d|Start-Sleep/],
  ['git-push', /(^|[\s;&|(])git\s+(-C\s+\S+\s+)?push\b/],
  ['git-other', /(^|[\s;&|(])git\s/],
  ['install', /\bnpm\s+(install|ci|i)\b|\bpnpm\b|\byarn\b/],
  ['tsc-lint', /\btsc\b|\beslint\b|\bnpm\s+run\s+(build|lint|typecheck)\b/],
];
const WAIT_SCRIPT = /\bnode\s+(?:-\S+\s+)*["']?[^\s"']*scripts[\/\\]([\w.-]+)\.js/;

function kindOf(name, command) {
  if (name === 'AskUserQuestion') return 'ask-user';
  if (name !== 'Bash' && name !== 'PowerShell') return String(name);
  const cmd = String(command || '');
  for (const [kind, re] of WAIT_KINDS) if (re.test(cmd)) return kind;
  const m = cmd.match(WAIT_SCRIPT);
  return m ? 'script:' + m[1] : 'other';
}

// Each tool_use paired by id with what ended it: its tool_result, or for a
// run_in_background call the task-notification naming it (the result is only
// its launch). The same tool_use_id to tool_result pairing as gateWaitsOf
// (lib/detail.js:689-705), widened to all tools and with the task-notification
// path; kept apart because that one feeds spansOf.
function waitsOf(entries) {
  const uses = new Map();
  const out = [];
  const end = (id, at) => {
    const u = uses.get(id);
    uses.delete(id);
    if (Number.isFinite(u.at) && Number.isFinite(at)) out.push({ kind: kindOf(u.name, u.command), bg: u.bg, ms: at - u.at, at: u.at });
  };
  for (const e of entries) {
    if (!e || !e.message) continue;
    const at = Date.parse(e.timestamp);
    const content = e.message.content;
    if (e.type === 'assistant' && Array.isArray(content)) {
      for (const b of content) {
        if (b && b.type === 'tool_use' && b.id) uses.set(b.id, { name: b.name, command: b.input && b.input.command, bg: Boolean(b.input && b.input.run_in_background === true), at });
      }
      continue;
    }
    if (e.type !== 'user') continue;
    const note = typeof content === 'string' ? content
      : Array.isArray(content) ? content.filter((b) => b && b.type === 'text').map((b) => b.text).join('') : '';
    if (note.indexOf('<task-notification>') !== -1) {
      const m = note.match(/<tool-use-id>([^<]*)<\/tool-use-id>/);
      if (m && uses.has(m[1]) && uses.get(m[1]).bg) end(m[1], at);
      continue;
    }
    if (!Array.isArray(content)) continue;
    for (const b of content) {
      if (!b || b.type !== 'tool_result' || !uses.has(b.tool_use_id) || uses.get(b.tool_use_id).bg) continue;
      end(b.tool_use_id, at);
    }
  }
  return out;
}

function summariseWaits(waits) {
  const groups = new Map();
  for (const w of waits) {
    const key = w.bg ? w.kind + ' (bg)' : w.kind;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  const total = (xs) => xs.reduce((a, b) => a + b, 0);
  const rows = [];
  for (const [kind, ws] of groups) {
    const kept = ws.map((w) => (w.bg ? w.ms : Math.min(w.ms, WAIT_CAP)));
    rows.push({
      kind, count: ws.length,
      hours: total(kept) / 36e5, rawHours: total(ws.map((w) => w.ms)) / 36e5,
      median: percentile(kept, 50) / 1000, p90: percentile(kept, 90) / 1000,
      capped: ws.filter((w) => !w.bg && w.ms > WAIT_CAP).length,
    });
  }
  return rows.sort((a, b) => b.hours - a.hours);
}

function waitsReport(mainWaits, subWaits, counts) {
  const all = mainWaits.concat(subWaits);
  const bad = counts.unreadable ? ', ' + counts.unreadable + ' unreadable' : '';
  if (!all.length) return 'covers nothing — no tool call was answered in ' + counts.main + ' transcripts' + bad;
  const day = (t) => new Date(t).toISOString().slice(0, 10);
  const from = all.reduce((m, w) => Math.min(m, w.at), Infinity);
  const to = all.reduce((m, w) => Math.max(m, w.at), -Infinity);
  const lines = ['covers ' + day(from) + ' .. ' + day(to) + ' — ' + counts.main + ' transcripts, ' + counts.sub + ' subagent transcripts' + bad];
  for (const [title, ws] of [['main session', mainWaits], ['subagents', subWaits]]) {
    lines.push('', title, 'kind | hours | count | median s | p90 s | capped');
    for (const r of summariseWaits(ws.filter((w) => w.kind !== 'ask-user'))) {
      lines.push([r.kind, r.hours.toFixed(2), r.count, Math.round(r.median), Math.round(r.p90), r.capped].join(' | '));
    }
    const people = summariseWaits(ws.filter((w) => w.kind === 'ask-user'))[0];
    if (people) {
      lines.push('waiting on a person: ' + people.hours.toFixed(2) + ' h capped, ' + people.rawHours.toFixed(2) + ' h uncapped, '
        + people.count + ' asks, median ' + Math.round(people.median) + ' s, p90 ' + Math.round(people.p90) + ' s');
    }
  }
  return lines.join('\n');
}

function parseArgs(argv) {
  const { values } = parseArgv({
    args: argv, strict: false, allowPositionals: true,
    options: {
      'config-dir': { type: 'string' }, project: { type: 'string' }, since: { type: 'string' }, breakdowns: { type: 'boolean' }, waits: { type: 'boolean' },
      intercepts: { type: 'boolean' }, until: { type: 'string' }, session: { type: 'string' }, task: { type: 'string' }, root: { type: 'string' },
    },
  });
  const configDir = values['config-dir'] || process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  const since = values.since ? Date.parse(values.since) : null;
  if (Number.isNaN(since)) throw new Error('--since takes a date, YYYY-MM-DD.');
  if (values.until && Number.isNaN(Date.parse(values.until))) throw new Error('--until takes a date, YYYY-MM-DD.');
  if (values.intercepts) {
    // Day files are named YYYY-MM-DD and compared as strings: a timestamp would match nothing.
    for (const k of ['since', 'until']) {
      if (values[k] != null && !/^\d{4}-\d{2}-\d{2}$/.test(values[k])) throw new Error('--' + k + ' takes a date, YYYY-MM-DD.');
    }
  }
  // strict:false turns a valueless string flag into true, which would filter out every row.
  if (values.session === true) throw new Error('--session takes a session id.');
  if (values.task === true) throw new Error('--task takes a task id; --task \'\' for rows with no task.');
  // `--task ''` stays '' (the rows with no task); no --task at all is null, no filter.
  return {
    configDir, project: values.project || null, since, breakdowns: Boolean(values.breakdowns), waits: Boolean(values.waits),
    intercepts: Boolean(values.intercepts), sinceDay: values.since || null, untilDay: values.until || null,
    session: values.session || null, task: values.task == null ? null : values.task, root: values.root || null,
  };
}

// docs/99-archive/2026-11-11-plan-handover-design.md §1: the intercept
// log by hook and rule, from lib/intercepts.js summary() — the one the station reads.
function interceptsReport(root, opts) {
  const { summary, DECISIONS } = require('../lib/intercepts.js');
  const o = opts || {};
  const s = summary(root, { since: o.since || null, until: o.until || null, session: o.session || null, task: o.task == null ? null : o.task });
  if (s.error) return '攔截日誌讀不到：' + s.error;
  // design 2026-11-13 gate-first-try §4: stage gates let out, and how many went out on the first try.
  const g = s.gates && s.gates.n > 0 ? s.gates : null;
  const rate = g ? 'stage gates ' + g.n + ', first try ' + g.firstTry + ' (' + Math.round(100 * g.firstTry / g.n) + '%)' : null;
  if (!s.total) return rate || '沒有攔截';
  // judgement 2026-11-18-ask-refusal-casing-normalize: the fields each rule's rows named, most first.
  const counts = (m) => Object.entries(m || {}).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([f, n]) => f + ' ' + n);
  const lines = [];
  for (const r of s.byRule) {
    lines.push(r.hook + '  ' + r.rule + '  ' + r.n + '  '
      + DECISIONS.filter((d) => r.decisions[d]).map((d) => d + '=' + r.decisions[d]).join(','));
    for (const f of counts(r.fields)) lines.push('    ' + f);
  }
  lines.push('total ' + s.total);
  if (rate) lines.push(rate);
  if (g) for (const f of counts(g.fixed)) lines.push('    mended: ' + f);
  return lines.join('\n');
}

function dirFor({ configDir, project }) {
  if (!configDir) throw new Error('No config directory: pass --config-dir or set CLAUDE_CONFIG_DIR.');
  if (!project) throw new Error('--project <slug> is required — the same slug .claude/projects uses.');
  return path.join(configDir, 'projects', project);
}

function contentText(content) {
  if (content == null) return '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((item) => (item && item.type === 'text' && typeof item.text === 'string' ? item.text : JSON.stringify(item))).join('');
  }
  return JSON.stringify(content);
}

function extractStageName(tail) {
  const tokens = tail.split(/\s+/).filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === '&&' || t === ';' || t === '|' || t === '||') break;
    if (t.startsWith('2>') || t.startsWith('1>') || t.startsWith('>')) break;
    if (t.startsWith('--')) { i++; continue; }
    return t.replace(/["'`]/g, '').toLowerCase();
  }
  return null;
}

function extractStagesFromCommand(cmd) {
  const out = [];
  for (const line of cmd.split('\n')) {
    const m = line.match(/task\.js\s+stage\s+(.*)/);
    if (!m) continue;
    const name = extractStageName(m[1]);
    if (name) out.push(name);
  }
  return out;
}

async function processFile(file) {
  const stat = fs.statSync(file);
  const rl = readline.createInterface({ input: fs.createReadStream(file, 'utf8'), crlfDelay: Infinity });

  let peakContext = 0;
  // 一個回合：相鄰兩次主 session 請求之間 context 漲了多少，取最大。compact-7 用它判「compact.at 加一個回合」。
  let lastTotal = null;
  let maxStep = 0;
  let agentCalls = 0;
  let subagentChars = 0;
  let allToolResultChars = 0;
  let bigToolResults = 0;
  let notifChars = 0;
  let hadStart = false;
  const rawStages = [];
  const idKind = new Map();
  const backToBuild = []; const stoodDown = []; const refused = []; const hookErrors = []; const stopNudges = [];
  let sawDown = null; let sawLand = false;

  for await (const line of rl) {
    if (!line) continue;
    let o;
    try { o = JSON.parse(line); } catch (e) { continue; }

    if (o.type === 'assistant' && o.message) {
      const u = o.message.usage;
      if (u) {
        const total = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
        if (total > peakContext) peakContext = total;
        if (lastTotal !== null && total - lastTotal > maxStep) maxStep = total - lastTotal;
        lastTotal = total;
      }
      const content = o.message.content;
      if (Array.isArray(content)) {
        for (const c of content) {
          if (c.type !== 'tool_use') continue;
          if (c.name === 'Agent' || c.name === 'Task') { agentCalls++; idKind.set(c.id, 'agent'); }
          else if (c.name === 'Bash') {
            const cmd = c.input && c.input.command;
            if (typeof cmd === 'string') {
              if (/task\.js\s+start(\s|$)/.test(cmd)) {
                hadStart = true;
                if (sawDown && !sawLand) stoodDown.push(sawDown);
                sawDown = null; sawLand = false;
              }
              for (const s of extractStagesFromCommand(cmd)) {
                rawStages.push(s);
                if (s === 'build' && rawStages[rawStages.length - 2] === 'verify') backToBuild.push({ at: o.timestamp || null });
                if (s === 'land') sawLand = true;
              }
              if (/task\.js\s+down(\s|$)/.test(cmd)) sawDown = { at: o.timestamp || null };
            }
          }
        }
      }
    } else if (o.type === 'user' && o.message) {
      const content = o.message.content;
      if (typeof content === 'string' && content.indexOf('<task-notification>') !== -1) {
        notifChars += content.length;
        const m = content.match(/<tool-use-id>([^<]*)<\/tool-use-id>/);
        const srcId = m ? m[1] : null;
        if (srcId && idKind.get(srcId) === 'agent') subagentChars += content.length;
      } else if (Array.isArray(content)) {
        for (const c of content) {
          if (c.type !== 'tool_result') continue;
          const txt = contentText(c.content);
          allToolResultChars += txt.length;
          if (REFUSED.test(txt)) refused.push({ at: o.timestamp || null });
          if (idKind.get(c.tool_use_id) === 'agent' && txt.indexOf('Async agent launched successfully') === -1) {
            subagentChars += txt.length;
          } else if (txt.length > BIG) {
            // 已拿掉的那個提醒 hook 盯的就是這一種：主 session 自己的一次工具輸出超過 20,000 字元。
            bigToolResults++;
          }
        }
      }
    } else if (o.type === 'system') {
      const txt = contentText(o.content !== undefined ? o.content : (o.message && o.message.content));
      const at = { at: o.timestamp || null };
      if (Array.isArray(o.hookErrors)) {
        for (const item of o.hookErrors) (STOP_NUDGE.test(hookErrorText(item)) ? stopNudges : hookErrors).push({ ...at });
      }
      if (HOOK_ERROR.test(txt)) (STOP_NUDGE.test(txt) ? stopNudges : hookErrors).push({ ...at });
    }
  }
  if (sawDown && !sawLand) stoodDown.push(sawDown);

  let backwardCount = 0;
  for (let i = 1; i < rawStages.length; i++) {
    const pi = routeIndex.has(rawStages[i - 1]) ? routeIndex.get(rawStages[i - 1]) : null;
    const ci = routeIndex.has(rawStages[i]) ? routeIndex.get(rawStages[i]) : null;
    if (pi !== null && ci !== null && ci < pi) backwardCount++;
  }

  return { size: stat.size, peakContext, maxStep, agentCalls, subagentChars, allToolResultChars, bigToolResults, notifChars, hadStart, backwardCount, backToBuild, stoodDown, refused, hookErrors, stopNudges };
}

function percentile(arr, p) {
  if (arr.length === 0) return 0;
  const sorted = arr.slice().sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

async function main(argv) {
  const opts = parseArgs(argv);
  if (opts.intercepts) {
    const root = opts.root || require('../lib/registry.js').findStateRoot(process.cwd()) || process.cwd();
    return interceptsReport(root, { since: opts.sinceDay, until: opts.untilDay, session: opts.session, task: opts.task });
  }
  const dir = dirFor(opts);
  const files = fs.readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith('.jsonl'))
    .map((d) => path.join(dir, d.name))
    // --since：只算那一天之後還寫過的 transcript，改後那一次量測靠它排掉改前的 session。
    .filter((f) => opts.since == null || fs.statSync(f).mtimeMs >= opts.since);

  if (opts.waits) {
    const subFiles = fs.readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .flatMap((d) => {
        const sub = path.join(dir, d.name, 'subagents');
        return fs.existsSync(sub) ? fs.readdirSync(sub).filter((n) => n.endsWith('.jsonl')).map((n) => path.join(sub, n)) : [];
      })
      .filter((f) => opts.since == null || fs.statSync(f).mtimeMs >= opts.since);
    let unreadable = 0;
    const read = (list) => list.flatMap((f) => {
      const entries = entriesOf(f);
      if (!entries) { unreadable += 1; return []; }
      return waitsOf(entries);
    });
    const mainWaits = read(files);
    const mainBad = unreadable;
    const subWaits = read(subFiles);
    return waitsReport(mainWaits, subWaits, { main: files.length - mainBad, sub: subFiles.length - (unreadable - mainBad), unreadable });
  }

  const results = [];
  for (const f of files) results.push(await processFile(f));
  if (opts.breakdowns) {
    const breakdowns = results.map((r, i) => ({ file: path.basename(files[i]), backToBuild: r.backToBuild, stoodDown: r.stoodDown, refused: r.refused, hookErrors: r.hookErrors, stopNudges: r.stopNudges }));
    const sum = (k) => breakdowns.reduce((a, b) => a + b[k].length, 0);
    const totals = { sessions: results.length, backToBuild: sum('backToBuild'), stoodDown: sum('stoodDown'), refused: sum('refused'), hookErrors: sum('hookErrors'), stopNudges: sum('stopNudges') };
    return JSON.stringify({ breakdowns, totals }, null, 2);
  }

  const out = {
    totalSessions: results.length,
    fankeelSessions: results.filter((r) => r.hadStart).length,
    medianPeak: percentile(results.map((r) => r.peakContext), 50),
    p90Peak: percentile(results.map((r) => r.peakContext), 90),
    maxPeak: results.reduce((m, r) => Math.max(m, r.peakContext), 0),
    maxStep: results.reduce((m, r) => Math.max(m, r.maxStep), 0),
    sumSubagentChars: results.reduce((a, r) => a + r.subagentChars, 0),
    sumAllToolResultChars: results.reduce((a, r) => a + r.allToolResultChars, 0),
    sumNotifChars: results.reduce((a, r) => a + r.notifChars, 0),
    sessionsWithBackward: results.filter((r) => r.backwardCount > 0).length,
    sumBigToolResults: results.reduce((a, r) => a + r.bigToolResults, 0),
  };
  // 改前改後比的是這一個：每個 session 平均有幾次超過 20,000 字元的主 session 工具輸出。
  out.bigPerSession = results.length ? out.sumBigToolResults / results.length : 0;
  out.adjustedDenominator = out.sumAllToolResultChars + out.sumNotifChars;
  out.share = out.adjustedDenominator ? out.sumSubagentChars / out.adjustedDenominator : null;

  return JSON.stringify({ out }, null, 2);
}

if (require.main === module) {
  main(process.argv.slice(2)).then((s) => process.stdout.write(s + '\n'));
}

module.exports = { parseArgs, dirFor, percentile, processFile, main, kindOf, waitsOf, summariseWaits, waitsReport, interceptsReport };
