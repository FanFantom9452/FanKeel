'use strict';
// assets/station/gate-frame.js — the gate page, /f/<id>/gate (design
// 2026-11-08-gate-board-design §3): one column, a head with no tabs whose title opens the
// session in the full station, the gate while the hook holds it, then the stage report the
// focus page drew (`focusReportHtml`) under a bar back to the decision. Every question is
// drawn, marked n / N and answered or not; a pick (radio, or checkbox for multiSelect; 1 … 9
// unless a dialog is open or a field has focus) only marks. With an `answer` handed in (the
// station holds the gate) one gate-send sends a map of every question to its answer, and the
// free text answers every question left without a pick.
// Loaded by the focus page before focus-page.js, whose page() calls frame().
(function (w, doc) {
    var EN = {
        'gf.open': 'Open this session in the full station',
        'gf.talk': 'Talk',
        'gf.talkTitle': 'Back to this session\'s talk page',
        'gf.unnamed': '(unnamed)',
        'gf.titleMore': 'Show full title',
        'gf.titleLess': 'Collapse title',
        'gf.ask': 'Your call',
        'gf.noQ': 'No gate question could be read from the report',
        'gf.rec': 'Recommended',
        'gf.next': 'Next step the report names',
        'gf.where': 'Answer in Claude Desktop; this page only shows what you are approving and sends nothing.',
        'gf.free': 'Or write your own answer',
        'gf.send': 'Send answer',
        'gf.mic': 'Speak your answer',
        'gf.micStop': 'Stop listening',
        'gf.micHint': 'To speak: tap the mic, then edit the text before sending',
        'gf.micOn': 'Listening… tap again to stop',
        'gf.micDone': 'Heard: edit it if you like; only Send sends',
        'gf.micDenied': 'No microphone permission: allow it in the browser settings',
        'gf.micMissed': 'Did not catch that: tap the mic again',
        'gf.sending': 'Sending…',
        'gf.sentOk': 'Sent: {t}',
        'gf.sentBad': 'Could not send: {t}',
        'gf.marked': 'Marked: ',
        'gf.to': 'to',
        'gf.detail': 'Details',
        'gf.count': '{n} questions',
        'gf.many': 'Pick any number',
        'gf.done': 'Answered',
        'gf.todo': 'Not answered yet',
        'gf.miss': 'Not answered yet: pick an option, or write your own answer below',
        'gf.sendN': 'Send {n} answers',
        'gf.whyN': '{a} / {n} answered: question {m} still open',
        'gf.allN': 'All {n} answered',
        'gf.will': 'Sends "{a}"',
        'gf.pickFirst': 'Pick an option first, or write your own answer below',
        'gf.sep': ', ',
        'gf.whereSend1': 'Pick, then press Send; it goes as the answer',
        'gf.whereSendN': 'Pick for every question, then press Send; they all go as the answers',
        'gf.freeHint1': 'With no option picked this is the answer; with one picked it is added after it.',
        'gf.freeHintN': 'A question with no pick takes this text; with every question picked it is added to question 1.',
        'gf.back': 'Back to the decision',
    };
    var REC = /\s*\(Recommended\)\s*$/;
    function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    function fill(s, vars) {
        return vars ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return has(vars, k) ? String(vars[k]) : m; }) : s;
    }
    function loc(key, zh, vars) {
        var I = w && w.FK_I18N;
        return fill(I && I.lang === 'en' && has(EN, key) ? EN[key] : zh, vars);
    }
    function kit() { return (w && w.FK_KIT) || {}; }
    function esc(s) { return kit().esc(s); }
    // `This -> Next | project : task\uff0c<decision>\uff1f` -> its parts (design 2026-11-08 §1). The
    // session's task title marks where the task ends; without it the first \uff0c does. A stem with
    // no clause after the task has decision '', and the heading falls back to the task.
    var STEM = /^(\S+) -> (\S+) \| (.+?) : (.+)$/;
    function stemParts(question, task) {
        var q = String(question || ''), m = STEM.exec(q);
        if (!m) return { from: '', to: '', project: '', task: '', decision: q };
        var rest = m[4], tt = String(task || ''), decision = '', at = rest.indexOf('\uff0c');
        if (tt && rest.indexOf(tt) === 0 && /^(\s|[，,—-]|$)/.test(rest.slice(tt.length))) {
            decision = rest.slice(tt.length).replace(/^\s*[\uff0c,\u2014-]\s*/, '');
            rest = tt;
        } else if (at >= 0) {
            decision = rest.slice(at + 1);
            rest = rest.slice(0, at);
        }
        return { from: m[1], to: m[2], project: m[3], task: rest, decision: decision };
    }
    // A description's lead, up to the first \uff1b or \u3002, is what picking it does; the rest
    // folds behind 細節 past FOLD characters (design 2026-11-08 §2).
    var FOLD = 60;
    function descParts(d) {
        var s = String(d || ''), i = s.search(/[\uff1b\u3002]/);
        var rest = i < 0 ? '' : s.slice(i + 1).trim();
        return { lead: i < 0 ? s : s.slice(0, i), rest: rest, fold: Array.from(rest).length > FOLD };
    }
    function stemHtml(p, id, tag) {
        tag = tag || 'h2';
        var sep = '<span class="sep" aria-hidden="true">·</span>';
        var meta = p.from ? '<p class="gt-meta gs-meta"><span class="gt-st" style="--c:var(--st-' + esc(p.from.toLowerCase()) + ')">' + esc(p.from) + '</span>'
            + '<span class="gs-arw" aria-label="' + loc('gf.to', '到') + '">→</span><span class="gt-st" style="--c:var(--st-' + esc(p.to.toLowerCase()) + ')">' + esc(p.to) + '</span>'
            + sep + '<span>' + esc(p.project) + '</span>' + (p.decision ? sep + '<span class="gs-tt">' + esc(p.task) + '</span>' : '') + '</p>' : '';
        return '<div class="gs-stem" data-block="gate-stem">' + meta + '<' + tag + ' class="gt-q" id="' + id + '">' + esc(p.decision || p.task) + '</' + tag + '></div>';
    }
    function descHtml(d, id, open) {
        if (!d) return '';
        var p = descParts(d);
        return '<div class="gs-desc" data-block="gate-desc"><p class="gt-d gs-lead">' + esc(p.lead) + '</p>'
            + (p.rest ? '<p class="gs-rest" id="' + id + '"' + (p.fold && !open ? ' hidden' : '') + '>' + esc(p.rest) + '</p>' : '')
            + (p.fold ? '<button type="button" class="gs-dt" data-dt="' + id + '" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="' + id + '">' + loc('gf.detail', '細節') + kit().icon('chev') + '</button>' : '')
            + '</div>';
    }

    // Per gate: the options picked per question (option numbers), the descriptions opened, the free
    // text, how the last send went, the diagram marks, and whether a send was refused for open
    // questions. The focus page repaints every 5 s; this survives it. A gate is the session, its
    // stage and every question it asks. CUR is the gate the last frame drew.
    var STATE = {}, CUR = { key: null, qs: [] }, heard = false;
    function state(key) { return STATE[key] || (STATE[key] = { picks: {}, more: {}, free: '', said: null, marks: [], flag: false }); }
    // The page's answer for the gate the last frame drew: { questions, send(answers) }.
    var ANSWER = null;
    var CHECK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
    function questionsOf(g) {
        var qs = g && g.gate && Array.isArray(g.gate.questions) ? g.gate.questions : [];
        return qs.filter(function (q) { return q && typeof q.question === 'string'; });
    }
    // An answer fits this gate when it names every question the gate asks, in order; the
    // one-question form `{ question }` is still read.
    function answerFor(a, qs) {
        if (!a || !qs.length) return null;
        var names = Array.isArray(a.questions) ? a.questions : typeof a.question === 'string' ? [a.question] : null;
        if (!names || names.length !== qs.length) return null;
        for (var i = 0; i < qs.length; i++) if (names[i] !== qs[i].question) return null;
        return a;
    }
    // A question is answered by a pick, or by the free text, which answers every question left
    // without one ("Other"). With every question picked, text that is there is added to question
    // one's answer after a line break, so a 標記 line still reaches the session.
    function answered(st, qi) { return (st.picks[qi] || []).length > 0 || Boolean(String(st.free || '').trim()); }
    function answersOf(st) {
        var text = String(st.free || '').trim(), out = {}, missing = 0, picked = 0;
        CUR.qs.forEach(function (q) {
            var labels = (st.picks[q.i] || []).map(function (n) { return q.raw[n - 1]; }).filter(function (l) { return typeof l === 'string'; });
            if (labels.length) { out[q.question] = labels.join(', '); picked++; } else if (text) out[q.question] = text; else missing++;
        });
        if (missing || !CUR.qs.length) return null;
        if (text && picked === CUR.qs.length) out[CUR.qs[0].question] += '\n' + text;
        return out;
    }
    function lineText() {
        if (!ANSWER) return loc('gf.where', '回答在 Claude Desktop 那邊給；這頁只讓你看清楚要核准什麼，不收答案');
        return CUR.qs.length > 1 ? loc('gf.whereSendN', '每題選好再按送出，送出後全部一起當成答案') : loc('gf.whereSend1', '選好再按送出，送出後當成答案');
    }
    function sendLabel() { return CUR.qs.length > 1 ? loc('gf.sendN', '送出 {n} 個答案', { n: CUR.qs.length }) : loc('gf.send', '送出答案'); }
    function whyText(st) {
        var n = CUR.qs.length, miss = CUR.qs.filter(function (q) { return !answered(st, q.i); }).map(function (q) { return q.i + 1; });
        if (n > 1) return miss.length ? loc('gf.whyN', '已答 {a} / {n}：第 {m} 題還沒答', { a: n - miss.length, n: n, m: miss.join(loc('gf.sep', '、')) }) : loc('gf.allN', '{n} 題都答了', { n: n });
        var a = answersOf(st);
        return a ? loc('gf.will', '會送出「{a}」', { a: String(a[CUR.qs[0].question]).replace(REC, '') }) : loc('gf.pickFirst', '先選一個選項，或在下面寫自己的答案');
    }

    function glyph(s) {
        var k = kit(), route = s.route || [], at = route.indexOf(s.stage);
        var st = function (name) { var i = route.indexOf(name); return i < 0 ? null : i < at ? 'done' : i === at ? 'now' : 'todo'; };
        return k.keelGlyph({ cls: 'prog', seg: function (i) { return st(k.ROUTE[i]); }, edge: st('land'), c: at >= 0 ? 'var(--st-' + esc(s.stage) + ')' : '' });
    }
    function head(s, stage) {
        var route = s.route || [], at = route.indexOf(stage);
        var sep = '<span class="sep" aria-hidden="true">·</span>';
        return '<section class="dcard gt-head" data-block="gate-head">' + glyph(s) + '<div class="gt-id">'
            + '<h1 class="gt-task" data-block="gate-task"><a class="gh-link" href="/#/s/' + encodeURIComponent(s.id) + '" title="' + esc(s.task || '') + '&#10;' + loc('gf.open', '在完整 station 開這個 session') + '">'
            + esc(s.task || loc('gf.unnamed', '（未命名）')) + '</a>'
            + '<button type="button" class="gt-task-more" data-gt-more aria-expanded="false" hidden>' + loc('gf.titleMore', '看完整標題') + '</button></h1>'
            + '<p class="gt-meta"><span class="gt-st" style="--c:var(--st-' + esc(stage) + ')">' + esc(stage) + '</span>'
            + (at >= 0 ? '<span class="of">' + (at + 1) + '/' + route.length + '</span>' : '')
            + sep + '<span>' + esc(s.project || s.pkey || '') + '</span>' + sep + '<span title="session ' + esc(s.id) + '">' + esc(String(s.id).slice(0, 8)) + '</span></p>'
            + '</div><a class="gt-talk" data-block="gate-talk" href="/#/s/' + encodeURIComponent(s.id) + '/talk" title="' + loc('gf.talkTitle', '回到這個 session 的對話頁') + '">'
            + kit().icon('chev') + '<span>' + loc('gf.talk', '對話') + '</span></a></section>';
    }
    function busy(st) { return !!(st.said && (st.said.kind === 'wait' || st.said.kind === 'ok')); }
    function optionsHtml(q, st, labelledby) {
        var picked = st.picks[q.i] || [], miss = st.flag && !answered(st, q.i), off = Boolean(ANSWER && busy(st));
        var opts = (Array.isArray(q.src.options) ? q.src.options : []).slice(0, 9);
        return '<ol class="gt-opts gs-opts' + (q.multi ? ' gs-multi' : '') + '" data-block="gate-options" aria-labelledby="' + labelledby + '">' + opts.map(function (o, j) {
            var n = j + 1, raw = String((o && o.label) || ''), rec = REC.test(raw), id = 'gq-d-' + q.i + '-' + n;
            return '<li data-gq="' + q.i + '-' + n + '"' + (rec ? ' class="is-rec"' : '') + '><label class="gs-hit"><input class="gs-in" type="' + (q.multi ? 'checkbox' : 'radio') + '" name="gq' + q.i + '" value="' + n + '" data-gq-in="' + q.i + '"'
                + (picked.indexOf(n) >= 0 ? ' checked' : '') + (off ? ' disabled' : '') + (miss ? ' aria-invalid="true" aria-describedby="gq-err' + q.i + '"' : '') + '>'
                + '<span class="gs-rd" aria-hidden="true">' + (q.multi ? CHECK_SVG : '') + '</span>'
                + '<span class="gt-l">' + esc(raw.replace(REC, '')) + (rec ? '<span class="gt-rec">' + loc('gf.rec', '建議') + '</span>' : '') + '</span></label>'
                + descHtml(o && o.description, id, st.more[id] === true) + '</li>';
        }).join('') + '</ol>'
            + '<p class="gs-err" id="gq-err' + q.i + '" role="alert"' + (miss ? '' : ' hidden') + '>' + loc('gf.miss', '這題還沒答：選一個選項，或在下面寫自己的答案') + '</p>';
    }
    function stepsHtml(st) {
        var n = CUR.qs.length;
        return '<ol class="gs-steps" data-block="gate-steps">' + CUR.qs.map(function (q) {
            var done = answered(st, q.i), qid = q.i ? 'gq-q' + q.i : 'gq-q';
            return '<li class="gs-step' + (done ? ' is-done' : '') + (st.flag && !done ? ' is-missing' : '') + '" data-step="' + q.i + '"><div class="gs-sh"><span class="gs-no">' + (q.i + 1) + ' / ' + n + '</span>'
                + (q.src.header ? '<span class="chip">' + esc(q.src.header) + '</span>' : '') + (q.multi ? '<span class="gs-many">' + loc('gf.many', '可以選幾個') + '</span>' : '')
                + '<span class="gs-state" data-state-of="' + q.i + '">' + (done ? loc('gf.done', '已答') : loc('gf.todo', '還沒答')) + '</span></div>'
                + (q.i ? '<h3 class="gs-sq" id="' + qid + '">' + esc(q.question) + '</h3>' : '') + optionsHtml(q, st, qid) + '</li>';
        }).join('') + '</ol>';
    }
    function sendHtml(st) {
        var wait = busy(st), said = st.said, going = Boolean(said && said.kind === 'wait'), ok = Boolean(answersOf(st));
        return '<div class="gs-send" data-block="gate-send"><button type="button" class="gq-pick gt-send" data-gq-send'
            + (wait ? ' disabled' + (going ? ' aria-busy="true"' : '') : ok ? '' : ' aria-disabled="true" aria-describedby="gq-why"') + '>' + (going ? loc('gf.sending', '送出中…') : sendLabel()) + '</button>'
            + '<p class="gs-why" id="gq-why">' + esc(whyText(st)) + '</p>'
            + '<p id="gq-sent" class="gt-sent' + (said ? ' ' + said.kind : '') + '" role="status" aria-live="polite">' + esc(said ? sentLine(said.kind, said.text) : '') + '</p></div>';
    }
    function sentLine(kind, text) {
        return kind === 'wait' ? loc('gf.sending', '送出中…')
            : kind === 'ok' ? loc('gf.sentOk', '已送出：{t}', { t: text }) : loc('gf.sentBad', '送不出去：{t}', { t: text });
    }
    function micOk() { return Boolean(w && (w.SpeechRecognition || w.webkitSpeechRecognition)); }
    var MIC_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'
        + '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/></svg>';
    function freeHtml(st) {
        var on = Boolean(st.mic);
        var label = on ? loc('gf.micStop', '停止聆聽') : loc('gf.mic', '用講的寫答案');
        return '<form class="gt-free" data-block="gate-free" onsubmit="return false"><label class="gt-free-l" for="gq-free">' + loc('gf.free', '或寫自己的答案') + '</label>'
            + '<div class="gfrow"><textarea id="gq-free" class="gt-free-t" data-gq-free rows="3" aria-describedby="gq-free-h">' + esc(st.free) + '</textarea>'
            + (micOk() ? '<button type="button" class="gmic' + (on ? ' on' : '') + '" data-gq-mic aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + label + '" title="' + label + '">' + MIC_SVG + '</button>' : '') + '</div>'
            + '<p class="gt-free-h" id="gq-free-h">' + (CUR.qs.length > 1 ? loc('gf.freeHintN', '沒選的題用這段當答案；每題都選了，這段附在第 1 題後面。') : loc('gf.freeHint1', '沒選選項時這段就是答案；選了選項，這段附在它後面。')) + '</p>'
            + (micOk() ? '<p class="gsay' + (on ? ' on' : '') + '" id="gq-say" role="status">' + esc(st.micSay || loc('gf.micHint', '想用講的：按麥克風，講完可以改字再送出')) + '</p>' : '') + '</form>';
    }
    // Voice fills the field and never sends. The page repaints every 5 s and replaces the field, so the
    // box and the button are looked up afresh each time and the listening state lives in `state(key)`.
    var HEARD = null;
    function micPaint() {
        if (!doc || !doc.querySelector || CUR.key === null) return;
        var st = state(CUR.key), btn = doc.querySelector('[data-gq-mic]'), line = doc.getElementById ? doc.getElementById('gq-say') : null;
        if (btn) {
            btn.classList.toggle('on', Boolean(st.mic));
            btn.setAttribute('aria-pressed', st.mic ? 'true' : 'false');
        }
        if (line) {
            line.textContent = st.micSay || loc('gf.micHint', '想用講的：按麥克風，講完可以改字再送出');
            line.classList.toggle('on', Boolean(st.mic));
        }
    }
    function micToggle() {
        if (HEARD) { HEARD.stop(); return; }
        var SR = w && (w.SpeechRecognition || w.webkitSpeechRecognition), box = doc && doc.querySelector ? doc.querySelector('[data-gq-free]') : null;
        if (!SR || !box || CUR.key === null) return;
        var st = state(CUR.key), base = box.value ? box.value.replace(/\s*$/, ' ') : '', failed = false, rec = new SR();
        rec.lang = 'zh-TW';
        rec.interimResults = true;
        rec.continuous = true;
        st.mic = true;
        st.micSay = loc('gf.micOn', '聆聽中… 再按一次停止');
        micPaint();
        rec.onresult = function (e) {
            var fin = '', mid = '', f = doc.querySelector('[data-gq-free]');
            for (var i = 0; i < e.results.length; i++) {
                if (e.results[i].isFinal) fin += e.results[i][0].transcript; else mid += e.results[i][0].transcript;
            }
            if (!f) return;
            f.value = base + fin + mid;
            f.classList.toggle('interim', Boolean(mid));
            if (w.Event) f.dispatchEvent(new w.Event('input', { bubbles: true }));
        };
        rec.onerror = function (e) {
            failed = true;
            st.micSay = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? loc('gf.micDenied', '沒有麥克風權限：到瀏覽器設定允許') : loc('gf.micMissed', '沒聽清楚：再按一次麥克風');
        };
        rec.onend = function () {
            st.mic = false;
            HEARD = null;
            if (!failed) st.micSay = st.free.trim() ? loc('gf.micDone', '聽好了：可以改字，按送出才會送') : '';
            micPaint();
        };
        HEARD = rec;
        rec.start();
    }
    function ask(g, stage, st, s) {
        var k = kit(), n = CUR.qs.length, next = g && g.gate && g.gate.next, first = n ? CUR.qs[0].src : null;
        var chip = n > 1 ? '<span class="gt-hr chip">' + loc('gf.count', '{n} 題', { n: n }) + '</span>' : first && first.header ? '<span class="gt-hr chip">' + esc(first.header) + '</span>' : '';
        var stem = n ? stemHtml(stemParts(first.question, s.task), 'gq-q') : '<div class="gs-stem" data-block="gate-stem"><h2 class="gt-q" id="gq-q">' + loc('gf.noQ', '報告裡沒有讀得出的 gate 問題') + '</h2></div>';
        return '<section class="dcard gt-ask" id="gt-ask" data-block="gate-question"><div class="dcard-h">' + k.icon('gate') + '<b>' + loc('gf.ask', '等你決定') + '</b>'
            + '<span class="kn wait">' + esc(stage) + ' gate</span>' + chip + '</div>' + stem
            + (n === 1 ? optionsHtml(CUR.qs[0], st, 'gq-q') : n ? stepsHtml(st) : '')
            + '<p class="gq-cd" role="status" aria-live="polite"><i class="hatchsw" aria-hidden="true"></i><span id="gq-line">' + esc(lineText()) + '</span></p>'
            + (w && w.FK_BOARD ? w.FK_BOARD.changesHtml(s) : '') + (ANSWER ? freeHtml(st) + sendHtml(st) : '')
            + (next ? '<p class="gt-next"><span>' + loc('gf.next', '報告寫的下一步') + '</span>' + esc(next) + '</p>' : '') + '</section>';
    }

    // A repaint in place after a click, a change or a key, without waiting for the focus page's
    // next 5 s draw, which draws the same from STATE.
    function paint() {
        if (!doc || !doc.querySelectorAll || CUR.key === null) return;
        var st = state(CUR.key), byId = function (id) { return doc.getElementById ? doc.getElementById(id) : null; };
        [].forEach.call(doc.querySelectorAll('[data-gq-in]'), function (i) {
            var qi = Number(i.getAttribute('data-gq-in')), miss = st.flag && !answered(st, qi);
            i.checked = (st.picks[qi] || []).indexOf(Number(i.value)) >= 0;
            if (miss) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'gq-err' + qi); } else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }
        });
        [].forEach.call(doc.querySelectorAll('[data-step]'), function (li) {
            var qi = Number(li.getAttribute('data-step')), done = answered(st, qi), s = li.querySelector ? li.querySelector('.gs-state') : null;
            li.classList.toggle('is-done', done);
            li.classList.toggle('is-missing', st.flag && !done);
            if (s) s.textContent = done ? loc('gf.done', '已答') : loc('gf.todo', '還沒答');
        });
        CUR.qs.forEach(function (q) { var e = byId('gq-err' + q.i); if (e) e.hidden = !(st.flag && !answered(st, q.i)); });
        [].forEach.call(doc.querySelectorAll('[data-dt]'), function (b) {
            var id = b.getAttribute('data-dt'), open = st.more[id] === true, r = byId(id);
            b.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (r) r.hidden = !open;
        });
        var btn = doc.querySelector ? doc.querySelector('[data-gq-send]') : null, why = byId('gq-why'), line = byId('gq-line');
        if (btn && !busy(st)) {
            if (answersOf(st)) { btn.removeAttribute('aria-disabled'); btn.removeAttribute('aria-describedby'); } else { btn.setAttribute('aria-disabled', 'true'); btn.setAttribute('aria-describedby', 'gq-why'); }
        }
        if (why) why.textContent = whyText(st);
        if (line) line.textContent = lineText();
    }
    // A pick only marks; the gate's one send sends. A single-choice question holds one option, a
    // multiSelect one toggles.
    function pick(qi, n) {
        var q = CUR.key === null ? null : CUR.qs[qi];
        if (!q || !(n >= 1 && n <= q.raw.length)) return false;
        var st = state(CUR.key), cur = st.picks[qi] || [];
        if (ANSWER && busy(st)) return false;
        st.picks[qi] = q.multi ? (cur.indexOf(n) >= 0 ? cur.filter(function (x) { return x !== n; }) : cur.concat([n]).sort()) : [n];
        paint();
        return true;
    }
    function more(id) {
        if (CUR.key === null) return;
        var st = state(CUR.key);
        st.more[id] = st.more[id] !== true;
        paint();
    }
    function jump() {
        var card = doc && doc.getElementById ? doc.getElementById('gt-ask') : null;
        if (!card) return false;
        if (card.scrollIntoView) card.scrollIntoView({ block: 'start' });
        var first = card.querySelector ? card.querySelector('.gs-in') : null;
        if (first && first.focus) first.focus({ preventScroll: true });
        return true;
    }
    // The page tells the frame how the POST went; the line survives a repaint.
    function say(kind, text) {
        if (CUR.key === null) return;
        state(CUR.key).said = { kind: kind, text: String(text || '') };
        if (!doc || !doc.getElementById) return;
        var line = doc.getElementById('gq-sent'), btn = doc.querySelector ? doc.querySelector('[data-gq-send]') : null, off = kind === 'wait' || kind === 'ok';
        if (line) {
            line.className = 'gt-sent ' + kind;
            line.textContent = sentLine(kind, text);
        }
        if (btn) {
            btn.disabled = off;
            if (kind === 'wait') btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
            btn.textContent = kind === 'wait' ? loc('gf.sending', '送出中…') : sendLabel();
        }
        if (doc.querySelectorAll) [].forEach.call(doc.querySelectorAll('[data-gq-in]'), function (i) { i.disabled = off; });
    }
    // The one line the marks own in the free field, "標記：A「label」、B「label」"; the
    // reader's other lines are left as they are, and no marks removes the line.
    // Accepted limit: a reader's own line that starts with 標記： is taken for the marks line.
    var MARKED = /^(標記：|Marked: )/;
    function markLine(text, list) {
        var lines = String(text).split('\n'), at = -1, line = list.length
            ? loc('gf.marked', '標記：') + list.map(function (m) { return m.id + "「" + m.label + "」"; }).join("、") : null;
        lines.forEach(function (l, i) { if (at < 0 && MARKED.test(l)) at = i; });
        if (at >= 0 && line === null) lines.splice(at, 1);
        else if (at >= 0) lines[at] = line;
        else if (line !== null) return text + (text && !/\n$/.test(text) ? '\n' : '') + line;
        return lines.join('\n');
    }

    function mark(list, key) {
        key = key === undefined ? CUR.key : key;
        if (key === null) return;
        var st = state(key), box = doc && doc.querySelector ? doc.querySelector('[data-gq-free]') : null;
        st.marks = list;
        st.free = markLine(box ? String(box.value || '') : st.free, list);
        if (box) box.value = st.free;
    }
    // The button shows only where the three-line clamp cut the title; an opened title keeps its button.
    function titles(root) {
        if (!root || !root.querySelectorAll) return;
        [].forEach.call(root.querySelectorAll('.gt-task'), function (h) {
            if (h.classList.contains('is-full')) return;
            var a = h.querySelector('.gh-link'), b = h.querySelector('[data-gt-more]');
            if (a && b) b.hidden = a.scrollHeight <= a.clientHeight + 1;
        });
    }
    function titleToggle(btn) {
        var h = btn.closest('.gt-task');
        if (!h) return;
        var on = !h.classList.contains('is-full');
        h.classList.toggle('is-full', on);
        btn.setAttribute('aria-expanded', String(on));
        btn.textContent = on ? loc('gf.titleLess', '收回標題') : loc('gf.titleMore', '看完整標題');
    }
    // After the focus page wrote the report into `root`: draw its diagrams so a
    // node click marks, with the nodes this gate had marked put back.
    function diagrams(root) {
        titles(root);
        if (CUR.key === null || !w || !w.FK_DIAGRAM) return;
        var key = CUR.key;
        w.FK_DIAGRAM.draw(root, { mark: true, marked: state(key).marks.map(function (m) { return { fig: m.fig, id: m.id }; }), onMark: function (l) { mark(l, key); } });
    }
    // The gate's one send: every question needs an answer; a press before that marks the open
    // questions, says which on the line under the button, and focuses the first of them.
    function send() {
        if (CUR.key === null || !ANSWER || typeof ANSWER.send !== 'function') return false;
        var st = state(CUR.key), box = doc && doc.querySelector ? doc.querySelector('[data-gq-free]') : null;
        if (busy(st)) return false;
        if (box) st.free = String(box.value || '');
        var answers = answersOf(st);
        if (!answers) {
            st.flag = true;
            paint();
            var open = CUR.qs.filter(function (q) { return !answered(st, q.i); })[0], first = open && doc && doc.querySelector ? doc.querySelector('[data-gq-in="' + open.i + '"]') : null;
            if (first && first.focus) first.focus();
            return false;
        }
        st.flag = false;
        say('wait', '');
        ANSWER.send(answers);
        return true;
    }
    function pickable(e, d) {
        if (!e || e.ctrlKey || e.metaKey || e.altKey) return false;
        if (d && d.querySelector && d.querySelector('dialog[open]')) return false;
        var t = e.target;
        return !(t && t.closest && t.closest('input,textarea,select,[contenteditable]'));
    }
    function onKey(e, d) {
        var n = e && /^[1-9]$/.test(String(e.key)) ? Number(e.key) : 0;
        if (!n || CUR.key === null || !pickable(e, d)) return false;
        var st = state(CUR.key), q = CUR.qs.length === 1 ? CUR.qs[0] : CUR.qs.filter(function (x) { return !(st.picks[x.i] || []).length; })[0];
        if (!q || n > q.raw.length) return false;
        if (e.preventDefault) e.preventDefault();
        return pick(q.i, n);
    }
    // `d` is the document to listen on, the page's own when none is given;
    // paint() repaints in the one listened on.
    function listen(d) {
        d = d || doc;
        if (heard || !d || !d.addEventListener) return;
        heard = true;
        doc = d;
        doc.addEventListener('click', function (e) {
            var t = e && e.target && e.target.closest ? e.target : null;
            if (!t) return;
            var dt = t.closest('[data-dt]'), s = t.closest('[data-gq-send]'), mc = t.closest('[data-gq-mic]'), tm = t.closest('[data-gt-more]'), j = t.closest('[data-gt-jump]');
            if (dt) more(dt.getAttribute('data-dt'));
            else if (s) send();
            else if (mc) micToggle();
            else if (tm) titleToggle(tm);
            else if (j) jump();
        });
        doc.addEventListener('change', function (e) {
            var t = e && e.target, at = t && t.getAttribute ? t.getAttribute('data-gq-in') : null, q = at === null || CUR.key === null ? null : CUR.qs[Number(at)];
            if (!q) return;
            var st = state(CUR.key), n = Number(t.value), cur = (st.picks[q.i] || []).filter(function (x) { return x !== n; });
            st.picks[q.i] = q.multi ? (t.checked ? cur.concat([n]).sort() : cur) : t.checked ? [n] : st.picks[q.i] || [];
            paint();
        });
        doc.addEventListener('input', function (e) {
            var f = e && e.target && e.target.closest ? e.target.closest('[data-gq-free]') : null;
            if (!f || CUR.key === null) return;
            var st = state(CUR.key);
            st.free = String(f.value || '');
            // the reader deleted the 標記 line: a repaint must not draw those nodes marked again
            if (!st.free.split('\n').some(function (l) { return MARKED.test(l); })) {
                st.marks = [];
                if (w && w.FK_DIAGRAM && w.FK_DIAGRAM.clearMarks) w.FK_DIAGRAM.clearMarks(doc.querySelector('.gt-main') || doc);
            }
            paint();
        });
        doc.addEventListener('keydown', function (e) { onKey(e, doc); });
        if (w && w.addEventListener) w.addEventListener('resize', function () { titles(doc); });
    }

    // One column (design 2026-11-08 §3): the head, the gate while the hook holds it, then the
    // report at full width under a bar that stays at the top and leads back to the decision.
    function frame(o) {
        o = o || {};
        listen();
        var s = o.session || {}, g = o.gate || null, stage = g && g.stage ? g.stage : s.stage || '', qs = questionsOf(g);
        CUR = { key: [s.id, stage].concat(qs.map(function (q) { return q.question; })).join('\n'), qs: qs.map(function (q, i) {
            return { i: i, src: q, question: q.question, multi: q.multiSelect === true, raw: (Array.isArray(q.options) ? q.options : []).slice(0, 9).map(function (x) { return String((x && x.label) || ''); }) };
        }) };
        ANSWER = answerFor(o.answer, qs);
        var st = state(CUR.key), held = Boolean(s.gateAt || s.pending), p = stemParts(qs.length ? qs[0].question : '', s.task), said = p.decision || p.task || '';
        var bar = held ? '<nav class="gt-jump" data-block="gate-jump" aria-label="' + loc('gf.back', '回到決定') + '"><div class="gt-jump-in"><span class="gt-jump-k">' + loc('gf.ask', '等你決定') + '</span>'
            + '<p class="gt-jump-q" title="' + esc(said) + '">' + esc(said) + '</p><button type="button" class="gt-jump-a" data-gt-jump>' + kit().icon('chev') + '<span>' + loc('gf.back', '回到決定') + '</span></button></div></nav>' : '';
        return '<main class="fm gt-frame" data-block="gate-frame">' + head(s, stage) + (o.shellsHtml || '') + (held ? ask(g, stage, st, s) : '')
            + '<div class="gt-read" data-block="gate-reading">' + bar + '<div class="gt-main" data-block="gate-main">' + (w && w.FK_BOARD ? w.FK_BOARD.paneHtml(s) : '') + (o.reportHtml || '') + '</div></div></main>';
    }

    var api = { frame: frame, listen: listen, pickable: pickable, onKey: onKey, pick: pick, more: more, say: say, send: send, jump: jump, mark: mark, diagrams: diagrams, stemParts: stemParts, descParts: descParts, stemHtml: stemHtml, descHtml: descHtml, EN: EN };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (w) w.FK_GATE = api;
}(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null));
