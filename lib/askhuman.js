'use strict';

// The `ask human:` block a judgement carries (agents/fankeel-judge.md): what
// the controller asks the person through AskUserQuestion, the answers it files
// back under `## 人類的回答`, and the judgement still waiting on a person.
const fs = require('node:fs');
const path = require('node:path');
const docs = require('./docs.js');
const { optionCodes, bareCodes } = require('./plain.js');

const ANSWER = /^## Answer[ \t]*$/m;
const SECTION = /^## 人類的回答[ \t]*$/m;
const HEAD = /^([ \t]*)ask human:(.*)$/m;
const KEY = /^(?:-\s*)?(q|reason|option|pro|con):(.*)$/;
const ASSUMED = /\s*\(assumed\)\s*$/;
const ARROW = '→';
const PICK = '照 pick:';
const OUTSIDE = '分支外';
const OUTSIDE_DECISION = '分支外 — 照 questions: 追問';
const FOLLOWUP = /^## 追問[ \t]*$/m;
const REASK = '帶我的回答重問判官 (Recommended)';
const KEEP = '照原 pick 做';
const DROP = '先不做';
const NOTHING = '沒有要補充 (Recommended)';
const MORE = '我要補充（寫在 Other）';
const MAX_QUESTIONS = 4;

// The block runs from the head line to the first non-blank line at the head's
// indent or less. Only the part after `## Answer` counts when that heading exists.
function blockOf(text) {
    const src = String(text || '').replace(/\r\n/g, '\n');
    const from = ANSWER.exec(src);
    const body = from ? src.slice(from.index + from[0].length) : src;
    const head = HEAD.exec(body);
    if (!head) return null;
    const indent = head[1].length;
    const lines = [];
    for (const line of body.slice(head.index + head[0].length).split('\n')) {
        if (line.trim() !== '' && line.length - line.trimStart().length <= indent) break;
        lines.push(line);
    }
    return { lines };
}

function optionOf(value) {
    const assumed = ASSUMED.test(value);
    const body = value.replace(ASSUMED, '');
    const at = body.indexOf(ARROW);
    return {
        label: (at < 0 ? body : body.slice(0, at)).trim(),
        branch: at < 0 ? null : body.slice(at + 1).trim(),
        assumed,
        pro: null,
        con: null,
    };
}

function parse(text) {
    const block = blockOf(text);
    if (!block) return { present: false, none: true, questions: [] };
    const questions = [];
    let question = null;
    let option = null;
    for (const raw of block.lines) {
        const m = KEY.exec(raw.trim());
        if (!m) continue;
        const value = m[2].trim();
        if (m[1] === 'q') {
            question = { q: value, reason: null, options: [] };
            questions.push(question);
            option = null;
            continue;
        }
        if (!question) {
            question = { q: '', reason: null, options: [] };
            questions.push(question);
        }
        if (m[1] === 'option') {
            option = optionOf(value);
            question.options.push(option);
        } else if (m[1] === 'reason') {
            question.reason = value;
        } else if (option) {
            option[m[1]] = value;
        }
    }
    return { present: true, none: questions.length === 0, questions };
}

// A letter code or a bare id in any field a person reads is sent back, naming the field.
function codeProblem(field, text) {
    const hit = optionCodes(text)[0] || bareCodes(text, [])[0];
    return hit ? field + ' 的 "' + hit.code + '"' : null;
}

function questionProblem(q) {
    if (!q.q) return '缺 q:';
    if (!q.reason) return '缺 reason:';
    const n = q.options.length;
    if (n < 2 || n > 4) return '選項 ' + n + ' 個，需 2–4 個';
    const assumed = q.options.filter((o) => o.assumed).length;
    if (assumed !== 1) return '(assumed) 選項 ' + assumed + ' 個，需恰好 1 個';
    const labels = new Set();
    for (const o of q.options) {
        const name = '選項「' + o.label + '」';
        if (!o.label) return 'option: 缺 label';
        if (labels.has(o.label)) return name + '重複';
        labels.add(o.label);
        if (o.assumed && o.branch !== null) return '(assumed) ' + name + '不得帶 →';
        if (!o.assumed && !o.branch) return name + '缺 → <分支>';
        if (!o.pro) return name + '缺 pro:';
        if (!o.con) return name + '缺 con:';
    }
    const fields = [['q', q.q], ['reason', q.reason]];
    for (const o of q.options) fields.push(['label', o.label], ['pro', o.pro], ['con', o.con], ['→', o.branch]);
    for (const [f, t] of fields) {
        const bad = codeProblem(f, t);
        if (bad) return bad;
    }
    return null;
}

function problem(p) {
    if (!p || !p.present || p.none) return null;
    if (p.questions.length > MAX_QUESTIONS) return 'ask human: ' + p.questions.length + ' 題，上限 ' + MAX_QUESTIONS + ' 題';
    for (let i = 0; i < p.questions.length; i++) {
        const dup = p.questions.findIndex((x, j) => j < i && x.q === p.questions[i].q);
        if (dup >= 0) return '第' + (i + 1) + '題：與第' + (dup + 1) + '題的問句重複';
        const bad = questionProblem(p.questions[i]);
        if (bad) return '第' + (i + 1) + '題：' + bad;
    }
    return null;
}

function questionsOf(p) {
    const n = p.questions.length;
    return p.questions.map((q, i) => ({
        header: '判官 ' + (i + 1) + '/' + n,
        question: q.q + '（無路徑可答：' + q.reason + '）',
        options: q.options.map((o) => ({ label: o.label, description: o.assumed ? '判決假設這個 — 照 pick:' : '→ ' + o.branch })),
        multiSelect: false,
    }));
}

function decisionOf(rows) {
    if (rows.some((r) => r.outside)) return OUTSIDE_DECISION;
    const off = rows.filter((r) => r.off);
    if (!off.length) return PICK;
    return off.map((r) => '照 ' + r.answer + ' → ' + r.branch).join('；');
}

// `answers` is AskUserQuestion's map keyed by the question text questionsOf
// produced, or an object holding that map under `answers`.
function answersOf(p, answers) {
    const map = answers && answers.answers && typeof answers.answers === 'object' ? answers.answers : answers || {};
    const asked = questionsOf(p);
    const rows = [];
    const missing = [];
    p.questions.forEach((q, i) => {
        const answer = map[asked[i].question];
        if (answer === undefined || answer === null || answer === '') {
            missing.push(q.q);
            return;
        }
        const assumed = q.options.find((o) => o.assumed);
        const picked = q.options.find((o) => o.label === answer);
        // One line, trimmed: the table cell round-trips it, so the text
        // printed now and the text parsed back later are the same.
        const said = String(answer).trim().replace(/\s+/g, ' ');
        rows.push({
            q: q.q,
            assumed: assumed.label,
            answer: said,
            branch: picked && !picked.assumed ? picked.branch : null,
            off: !picked || picked.label !== assumed.label,
            outside: !picked,
        });
    });
    return { rows, decision: decisionOf(rows), missing };
}

const cell = (s) => String(s).replace(/\|/g, '\\|');
const cells = (line) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

function sectionOf(rows, decision, iso) {
    const lines = ['## 人類的回答', '', 'answered: ' + iso, '', '| 題目 | 判官假設 | 回答 | 分支 |', '|---|---|---|---|'];
    for (const r of rows) {
        const branch = r.outside ? OUTSIDE : r.branch || PICK;
        lines.push('| ' + [r.q, r.assumed, r.answer, branch].map(cell).join(' | ') + ' |');
    }
    lines.push('decision: ' + decision);
    return lines.join('\n') + '\n';
}

function parseAnswered(text) {
    const src = String(text || '').replace(/\r\n/g, '\n');
    const m = SECTION.exec(src);
    if (!m) return null;
    const rest = src.slice(m.index + m[0].length);
    const next = /^## /m.exec(rest);
    const section = next ? rest.slice(0, next.index) : rest;
    const lines = section.split('\n');
    const sep = lines.findIndex((l) => /^\|[\s:|-]+\|\s*$/.test(l));
    const rows = [];
    for (const line of sep < 0 ? [] : lines.slice(sep + 1)) {
        if (!/^\s*\|/.test(line)) break;
        const [q, assumed, answer, branch] = cells(line);
        rows.push({ q, assumed, answer, branch: branch === PICK || branch === OUTSIDE ? null : branch, off: branch !== PICK, outside: branch === OUTSIDE });
    }
    const at = /^answered: (.*)$/m.exec(section);
    const decision = /^decision: (.*)$/m.exec(section);
    return { at: at ? at[1].trim() : null, rows, decision: decision ? decision[1].trim() : null };
}

// The two questions an answer outside every option leads to: what to do with
// it, and what the person wants a second judge told. `name` is the record's
// file name, not its path, so judge.js answered and pendingFor build the same
// text and hooks/gate.js can hold the controller to it word for word.
function followupOf(rows, name) {
    const said = rows.filter((r) => r.outside).map((r) => r.answer);
    return [
        {
            header: '判官 追問',
            question: '你的回答「' + said.join('」「') + '」不在判官給的選項裡，要怎麼辦？',
            options: [
                { label: REASK, description: '主控寫第二份 brief（record: ' + name + '），自己呼叫 fankeel-ask，再派一位判官' },
                { label: KEEP, description: '把你的回答當成判官假設的選項，stage 照 pick: 繼續' },
                { label: DROP, description: '判決留在檔裡，stage 不照它改' },
            ],
            multiSelect: false,
        },
        {
            header: '判官 補充',
            question: '若重問，還要補充什麼給判官？',
            options: [
                { label: NOTHING, description: '第二份 brief 只帶你剛才的回答' },
                { label: MORE, description: '你寫的字原樣進第二份 brief 的 Question 段' },
            ],
            multiSelect: false,
        },
    ];
}

function followupSectionOf(asked, answers, iso) {
    const map = answers && answers.answers && typeof answers.answers === 'object' ? answers.answers : answers || {};
    const choice = map[asked[0].question];
    if (choice === undefined || choice === null || choice === '') return { missing: asked[0].question };
    const extra = map[asked[1].question];
    const supplement = !extra || extra === NOTHING || extra === MORE ? '' : String(extra).trim();
    const decision = choice === REASK ? '重問 — 寫第二份 brief' : choice === KEEP ? PICK : choice === DROP ? DROP : '追問也在分支外 — 照回答處理';
    const section = ['## 追問', '', 'followup: ' + iso, 'choice: ' + choice, 'supplement: ' + (supplement || '無'), 'decision: ' + decision].join('\n') + '\n';
    return { section, decision, supplement };
}

const hasFollowup = (text) => FOLLOWUP.test(String(text || ''));

// The newest judgement of this session still waiting on a person: `human: yes`
// in its frontmatter and no `## 人類的回答` section yet.
function pendingFor(projectRoot, session) {
    const dir = path.join(projectRoot, ...docs.bucketFor(projectRoot, 'judgements').rel.split('/'));
    let names;
    try {
        names = fs.readdirSync(dir);
    } catch (e) {
        if (e.code === 'ENOENT') return null;
        throw e;
    }
    let best = null;
    for (const name of names) {
        if (!name.endsWith('.md')) continue;
        const file = path.join(dir, name);
        const text = fs.readFileSync(file, 'utf8');
        const fm = docs.frontmatter(text) || {};
        if (fm.session !== session || fm.human !== 'yes') continue;
        let questions;
        if (!SECTION.test(text)) {
            questions = questionsOf(parse(text));
        } else {
            // Answered outside every option and not yet followed up: the
            // follow-up is what waits on the person. Only the current wording —
            // a record answered under the old one is not held open by this.
            const done = parseAnswered(text);
            if (!done || done.decision !== OUTSIDE_DECISION || hasFollowup(text)) continue;
            questions = followupOf(done.rows, name);
        }
        const judged = Date.parse(fm.judged) || 0;
        if (!best || judged > best.judged) best = { file, judged, questions };
    }
    return best && { file: best.file, questions: best.questions };
}

module.exports = { parse, problem, questionsOf, answersOf, sectionOf, parseAnswered, pendingFor, followupOf, followupSectionOf, hasFollowup, OUTSIDE_DECISION };
