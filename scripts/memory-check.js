#!/usr/bin/env node
'use strict';

// Whether Claude Code's own memory for this project still points at
// something real.
//
//   node memory-check.js [--root <project>] [--config-dir <dir>]
//
// Claude Code writes here and never prunes it. Nothing else in this plugin
// ever reads it, so a path a memory entry cites can go dead — or move —
// with nothing noticing but the next person who trusts the entry. This
// reuses `docs-check.js`'s own machinery for the reference-checking half
// rather than writing a second regex for a claim this repository already
// knows how to check.
//
// Only a path whose first segment is a top-level entry this project actually
// tracks is a claim about this project. A survey pass that guessed at "dead"
// paths by pattern alone found six hits that were every one of them a path
// outside the repository — `~/.claude/...`, another project, a
// `.fankeel/build/` scratch fragment — and reporting those is how a checker
// earns being ignored.

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs: parseArgv } = require('node:util');

const cp = require('node:child_process');
const { createHash } = require('node:crypto');
const { readAudit, writeAudit } = require('./docs-audit.js');
const { liveConfigDir } = require('../lib/live.js');
const { resolveRoot } = require('../lib/registry.js');
const { trackedFiles } = require('../lib/tracked.js');
const docs = require('../lib/docs.js');
const { plural, section } = require('../lib/report.js');
const { LINK, CODE, PATHISH, resolveRef, external } = require('./docs-check.js');

const MAX_FINDINGS = 200;

// Two memory files on one subject are a merge the slimmer proposes. The
// measure is the Jaccard ratio of their word sets — name, description and
// body; each Han character one word, any other run of three or more letters
// or digits one word, so `the`, `run` and `中` count and `it`, `on` do not.
// 0.5, because on 2026-10-19 the six pairs of this project's four memory
// files ranged 0.067-0.165 (the top pair cross-links with [[...]]), and one
// fact said twice in different words measured 0.72. A pair is listed, never a
// failing finding, so a false one costs a line.
const SIMILAR = 0.5;
const FRONT = /^---\r?\n[\s\S]*?\r?\n---\r?(?:\n|$)/;
const WORD = /\p{Script=Han}|[\p{L}\p{N}]{3,}/gu;

// `[[name]]`, `[[name|label]]`, `[[name#part]]` — how memory files cite one
// another. docs-check.js's LINK wants `](` and never sees these.
const WIKI = /\[\[([^\]\n|#]+)(?:[|#][^\]\n]*)?\]\]/g;

function wikiLinks(text) {
    const out = [];
    WIKI.lastIndex = 0;
    let m;
    while ((m = WIKI.exec(String(text))) !== null) out.push(m[1].trim());
    return out;
}

// The word split every similarity here shares: memory files whole, and the
// rule paragraphs below.
function words(text) {
    return new Set(String(text).toLowerCase().match(WORD) || []);
}

function wordSet(text) {
    const fm = docs.frontmatter(text) || {};
    const body = String(text).replace(FRONT, '');
    return words([fm.name || '', fm.description || '', body].join(' '));
}

function jaccard(a, b) {
    if (!a.size && !b.size) return 0;
    let both = 0;
    for (const w of a) if (b.has(w)) both++;
    return both / (a.size + b.size - both);
}

function similarPairs(files, threshold) {
    const out = [];
    for (let i = 0; i < files.length; i++) {
        for (let j = i + 1; j < files.length; j++) {
            const ratio = jaccard(files[i].words, files[j].words);
            if (ratio < threshold) continue;
            out.push({
                tag: 'similar', name: files[i].name, other: files[j].name, ratio,
                what: files[i].name + ' and ' + files[j].name + ' share ' + Math.round(ratio * 100) + '% of their words',
            });
        }
    }
    return out;
}

// TODO dedup-1 (semantic-dedup-rules.md:75, :229-237): the same words and the
// same jaccard over paragraphs of the plugin's own rule text — every
// skills/*/SKILL.md, agents/*.md and the string literals of hooks/* —
// compared across files, never within one. A paragraph is 80 characters or
// more, as the judge's measurement counted them. Listed, never failing, at
// most RULE_CAP a run as docs-audit.js lists its pairs. A pair the audit's
// reader judged deliberate or only related is kept in .fankeel/audit.json
// `judged` under a key of both paragraphs' text, so it is not listed again
// until one side changes.
// RULE_SIMILAR: the judge's 0.6 was TF-IDF cosine and Jaccard was never
// measured on its own (dedup-1.md:30); the value below is the one measured at
// build over this repository, with the counts it saw written here.
// 2026-11-25, 991 paragraphs in 66 files: 0.3 164 pairs, 0.4 80 pairs, 0.5 39 pairs, 0.6 20 pairs at or above it.
const RULE_CAP = 12;
const RULE_SIMILAR = 0.6;
const PARA_MIN = 80;
const LITERAL = /(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g;
const COMMENT = /^\s*(?:\/\/|\/?\*)/;
// A module specifier is a path, not a sentence: on 2026-11-26 five of the 19
// pairs at 0.6 were two hooks' require or import blocks.
const MODULE = /^\s*(?:import\s|export\s[^'"`]*\sfrom\s|(?:const|let|var)\s[^=]*=\s*require\()/;

function paragraphs(rel, text) {
    const out = [];
    let start = -1;
    let buf = [];
    const flush = () => {
        const joined = buf.join(' ').trim();
        if (joined.length >= PARA_MIN) out.push({ file: rel, line: start + 1, text: joined });
        start = -1;
        buf = [];
    };
    const add = (i, s) => {
        if (start < 0) start = i;
        buf.push(s);
    };
    const lines = String(text).split(/\r?\n/);
    if (/\.(?:[cm]?js|ts)$/.test(rel)) {
        lines.forEach((l, i) => {
            if (COMMENT.test(l) || MODULE.test(l)) return flush();
            const lits = [];
            LITERAL.lastIndex = 0;
            let m;
            while ((m = LITERAL.exec(l)) !== null) lits.push(m[2]);
            if (lits.length) add(i, lits.join(''));
            else flush();
        });
        flush();
        return out;
    }
    let front = lines[0] === '---';
    let fence = false;
    lines.forEach((l, i) => {
        if (front) {
            if (i > 0 && l === '---') front = false;
            return;
        }
        if (/^\s*(?:```|~~~)/.test(l)) {
            flush();
            fence = !fence;
            return;
        }
        if (fence) return;
        if (l.trim()) add(i, l.trim());
        else flush();
    });
    flush();
    return out;
}

function ruleFiles(root) {
    const entries = (dir) => {
        try {
            return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
        } catch {
            return [];
        }
    };
    const out = [];
    for (const d of entries('skills')) if (d.isDirectory() && fs.existsSync(path.join(root, 'skills', d.name, 'SKILL.md'))) out.push('skills/' + d.name + '/SKILL.md');
    for (const f of entries('agents')) if (f.isFile() && f.name.endsWith('.md')) out.push('agents/' + f.name);
    for (const f of entries('hooks')) if (f.isFile() && /\.(?:[cm]?js|ts)$/.test(f.name)) out.push('hooks/' + f.name);
    return out;
}

function pairKey(a, b) {
    const sides = [a.file + '\n' + a.text, b.file + '\n' + b.text].sort();
    return createHash('sha1').update(sides.join('\u0000')).digest('hex').slice(0, 10);
}

function rulePairs(paras, threshold) {
    const sets = paras.map((p) => words(p.text));
    const out = [];
    for (let i = 0; i < paras.length; i++) {
        for (let j = i + 1; j < paras.length; j++) {
            if (paras[i].file === paras[j].file) continue;
            const ratio = jaccard(sets[i], sets[j]);
            if (ratio < threshold) continue;
            out.push({ key: pairKey(paras[i], paras[j]), ratio, a: paras[i], b: paras[j] });
        }
    }
    return out.sort((x, y) => y.ratio - x.ratio || x.key.localeCompare(y.key));
}

function scanRules(root, threshold = RULE_SIMILAR) {
    const files = ruleFiles(root);
    const paras = [];
    for (const rel of files) {
        const text = readFile(path.join(root, rel));
        if (text !== null) paras.push(...paragraphs(rel, text));
    }
    const all = rulePairs(paras, threshold);
    const judged = readAudit(root).judged;
    const done = new Set((Array.isArray(judged) ? judged : []).map((e) => e && e.key).filter(Boolean));
    const open = all.filter((p) => !done.has(p.key));
    return {
        files: files.length, paragraphs: paras.length, threshold, all, over: all.length,
        judgedEarlier: all.length - open.length, pairs: open.slice(0, RULE_CAP), more: Math.max(0, open.length - RULE_CAP),
    };
}

const where = (p) => p.file + ':' + p.line;

function rulesReport(r) {
    const lines = ['fankeel memory-check --rules — ' + r.paragraphs + ' paragraphs in ' + r.files + ' files, threshold ' + r.threshold];
    lines.push(r.over + (r.over === 1 ? ' pair' : ' pairs') + ' at or above it, ' + r.judgedEarlier + ' judged earlier'
        + (r.more ? ', ' + r.more + ' more not listed' : '') + ':');
    for (const p of r.pairs) lines.push('  ' + p.key + ' ' + p.ratio.toFixed(2) + ' ' + where(p.a) + ' × ' + where(p.b));
    if (!r.pairs.length) lines.push('  none');
    return lines.join('\n');
}

function judgeRule(root, key, why, at, threshold = RULE_SIMILAR) {
    const pair = scanRules(root, threshold).all.find((p) => p.key === key);
    if (!pair) return { ok: false };
    const data = readAudit(root);
    const judged = Array.isArray(data.judged) ? data.judged : [];
    if (judged.some((e) => e && e.key === key)) return { ok: true, added: false };
    judged.push({ key, a: where(pair.a), b: where(pair.b), why: why || '', date: new Date(at).toISOString().slice(0, 10) });
    data.judged = judged;
    writeAudit(root, data);
    return { ok: true, added: true };
}

const { projectSlug } = require('../lib/slug.js');

function memoryDir(configDir, root) {
    return path.join(configDir, 'projects', projectSlug(root), 'memory');
}

const { readText: readFile } = require('../lib/json.js');

function lineCount(file) {
    const text = readFile(file);
    if (text === null) return null;
    const l = text.split('\n');
    if (l.length && l[l.length - 1] === '') l.pop();
    return l.length;
}

// The last time a real commit touched this path, or null for "never, or this
// is not a repository". `%cI` is the committer date in strict ISO 8601,
// which `Date.parse` reads with no translation step.
function lastCommit(root, rel) {
    try {
        const out = cp.execFileSync('git', ['log', '-1', '--format=%cI', '--', rel], { windowsHide: true,
            cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        return out ? Date.parse(out) : null;
    } catch (e) {
        return null;
    }
}

// Every `[title](file.md)` bullet MEMORY.md carries. A bare same-directory
// `.md` name only — a link elsewhere on the page pointing anywhere else is
// not one of the memory files this index is keeping in step with the
// directory.
function indexEntries(text) {
    const out = [];
    LINK.lastIndex = 0;
    let m;
    while ((m = LINK.exec(text)) !== null) {
        const ref = m[1];
        if (external(ref)) continue;
        if (/^[\w.-]+\.md$/.test(ref)) out.push(ref);
    }
    return out;
}

// One memory file's own citations of this project's code, in the same shape
// `docs-check.js` checks a reference document in: a code span shaped like
// `path` or `path:N`, its first segment a root this project actually tracks.
// The state directory is excluded the same way and for the same reason
// `docs-check.js` excludes it — this project's own `.fankeel/docs.json` is
// tracked, and `.fankeel/build/` is not the runtime's promise to keep
// existing.
function citations(text, roots) {
    const out = [];
    CODE.lastIndex = 0;
    let m;
    while ((m = CODE.exec(text)) !== null) {
        const span = m[1].trim();
        if (span.endsWith('/')) continue;
        const hit = PATHISH.exec(span);
        if (!hit) continue;
        const ref = hit[1];
        if (ref === docs.STATE_DIR || ref.startsWith(docs.STATE_DIR + '/')) continue;
        if (!roots.has(ref.split('/')[0])) continue;
        out.push({ ref, wanted: hit[2] ? parseInt(hit[2], 10) : null });
    }
    return out;
}

function scan(root, configDir) {
    const dir = memoryDir(configDir, root);
    const indexFile = path.join(dir, 'MEMORY.md');
    const indexText = readFile(indexFile);
    if (indexText === null) return { dir, present: false, findings: [], stale: [], similar: [], indexed: 0, onDisk: 0 };

    let names;
    try {
        names = fs.readdirSync(dir).filter((n) => n.endsWith('.md') && n !== 'MEMORY.md');
    } catch (e) {
        names = [];
    }
    const onDisk = new Set(names);
    const indexed = indexEntries(indexText);
    const indexedSet = new Set(indexed);

    const findings = [];
    for (const ref of indexed) {
        if (!onDisk.has(ref)) findings.push({ tag: 'index', what: 'MEMORY.md links ' + ref + ', which is not on disk' });
    }
    for (const name of onDisk) {
        if (!indexedSet.has(name)) findings.push({ tag: 'index', what: name + ' is on disk and not linked from MEMORY.md' });
    }

    const tracked = trackedFiles(root);
    const roots = new Set((tracked ? tracked.files : []).map((f) => f.split('/')[0]));

    const texts = new Map();
    for (const name of onDisk) {
        const text = readFile(path.join(dir, name));
        if (text !== null) texts.set(name, text);
    }
    // A [[name]] resolves to a file of that name or to one whose frontmatter
    // `name:` is it.
    const known = new Set();
    for (const [name, text] of texts) {
        known.add(name.replace(/\.md$/, ''));
        const fm = docs.frontmatter(text);
        if (fm && fm.name) known.add(fm.name);
    }

    const stale = [];
    for (const [name, text] of texts) {
        for (const target of wikiLinks(text)) {
            if (!known.has(target)) findings.push({ tag: 'dead', what: name + ' links [[' + target + ']], which is no memory file here' });
        }
        const fm = docs.frontmatter(text) || {};
        const modified = fm['metadata.modified'] ? Date.parse(fm['metadata.modified']) : NaN;

        for (const { ref, wanted } of citations(text, roots)) {
            const found = resolveRef(root, '', ref);
            if (found === null) {
                findings.push({ tag: 'dead', what: name + ' cites ' + ref + ', which no longer exists' });
                continue;
            }
            if (wanted !== null) {
                const n = lineCount(path.join(root, found));
                if (n !== null && wanted > n) {
                    findings.push({ tag: 'past-end', what: name + ' cites ' + ref + ':' + wanted + ' but the file ends at ' + n });
                    continue;
                }
            }
            if (Number.isNaN(modified)) continue;
            const commit = lastCommit(root, found);
            // A correct memory entry can still cite a file that changed after
            // it was written — this is listed, never a failing finding.
            if (commit !== null && modified < commit) {
                stale.push({ tag: 'stale', name, what: name + ' cites ' + ref + ', changed since this entry was last touched' });
            }
        }
    }

    const similar = similarPairs([...texts].map(([name, text]) => ({ name, words: wordSet(text) })), SIMILAR);
    return { dir, present: true, findings, stale, similar, indexed: indexed.length, onDisk: onDisk.size };
}

function report(result) {
    if (!result.present) {
        return 'fankeel memory-check: no native memory yet at ' + result.dir + ' — nothing to check.';
    }
    const lines = [];
    lines.push('fankeel memory-check — ' + result.dir);
    lines.push('  ' + result.indexed + ' indexed, ' + result.onDisk + ' on disk');
    lines.push(...section(result.findings.length + (result.findings.length === 1 ? ' finding:' : ' findings:'),
        result.findings.map((f) => f.tag + ': ' + f.what), MAX_FINDINGS));
    if (!result.findings.length) {
        lines.push('');
        lines.push('Every entry is indexed both ways, and every cited repository path still');
        lines.push('exists where it says it does.');
    }
    const staleEntries = new Set(result.stale.map((f) => f.name)).size;
    lines.push(...section(plural(staleEntries, 'entry cites a file changed since it was written', 'entries cite a file changed since they were written')
        + (result.stale.length === staleEntries ? ':' : ', ' + result.stale.length + ' citations:'),
        result.stale.map((f) => f.what), MAX_FINDINGS));
    const similar = result.similar || [];
    lines.push(...section(plural(similar.length, 'pair of memory files reads as one subject', 'pairs of memory files read as one subject')
        + ' — a merge for the slimmer to propose:', similar.map((f) => f.what), MAX_FINDINGS));
    return lines.join('\n');
}

function parseArgs(argv) {
    const { values } = parseArgv({
        args: argv,
        strict: false,
        allowPositionals: true,
        options: {
            root: { type: 'string' }, 'config-dir': { type: 'string' }, quiet: { type: 'boolean' },
            rules: { type: 'boolean' }, threshold: { type: 'string' }, judged: { type: 'string' }, why: { type: 'string' },
        },
    });
    return {
        root: resolveRoot(values.root),
        configDir: typeof values['config-dir'] === 'string' && values['config-dir'] ? path.resolve(values['config-dir']) : liveConfigDir(),
        quiet: Boolean(values.quiet),
        rules: Boolean(values.rules),
        // An unusable --threshold comes back NaN; main() refuses it instead of scanning at another one.
        threshold: values.threshold === undefined ? RULE_SIMILAR
            : (/^\d*\.?\d+$/.test(String(values.threshold).trim()) && Number(values.threshold) > 0 && Number(values.threshold) <= 1 ? Number(values.threshold) : NaN),
        // `--judged` given with no value comes back `true`; '' is refused in main().
        judged: values.judged === undefined ? null : (typeof values.judged === 'string' ? values.judged.trim() : ''),
        why: typeof values.why === 'string' ? values.why : '',
    };
}

function main(argv, now) {
    const { root, configDir, quiet, rules, threshold, judged, why } = parseArgs(argv);
    if (Number.isNaN(threshold)) return { text: 'memory-check: --threshold <number above 0, up to 1>', code: 2 };
    if (judged !== null) {
        if (!judged) return { text: 'memory-check: --judged <key> --why <text>', code: 2 };
        const done = judgeRule(root, judged, why, typeof now === 'number' ? now : Date.now(), threshold);
        if (!done.ok) return { text: 'memory-check: no pair ' + judged + ' at or above ' + threshold, code: 2 };
        return { text: (done.added ? 'judged: ' : 'already judged: ') + judged, code: 0 };
    }
    if (rules) return { text: rulesReport(scanRules(root, threshold)), code: 0 };
    const result = scan(root, configDir);
    const text = report(result);
    const bad = result.present && result.findings.length > 0;
    return { text: quiet && !bad ? '' : text, code: bad ? 1 : 0 };
}

if (require.main === module) {
    const { text, code } = main(process.argv.slice(2));
    if (text) process.stdout.write(text + '\n');
    process.exit(code);
}

module.exports = { scan, report, parseArgs, main, projectSlug, memoryDir, indexEntries, citations, lastCommit, wikiLinks, words, wordSet, jaccard, similarPairs, SIMILAR, paragraphs, scanRules, rulesReport, RULE_CAP };
