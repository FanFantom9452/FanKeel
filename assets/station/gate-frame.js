'use strict';
// assets/station/gate-frame.js — the gate page, /f/<id>/gate (design
// 2026-10-21-station-redesign §5; mockup gate-plan-a.html): a head with no
// tabs whose title opens the session in the full station, the stage report
// the focus page drew (`focusReportHtml`) in the main column, and the question in
// a side column that stays in view. An option shows its label; its
// description starts open and closes on click; 1 … n pick, unless a dialog is open or a field
// has focus. Without an answer a pick only marks the option and says to answer in Claude
// Desktop, unless the station holds the gate (an `answer` is handed in): then
// a pick sends that option's label, as the hook asked it, as the answer.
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
        'gf.pick': 'Pick this',
        'gf.next': 'Next step the report names',
        'gf.where': 'Answer in Claude Desktop; this page only shows what you are approving and sends nothing.',
        'gf.whereSend': 'Pick an option or write your own answer; it is sent as the answer.',
        'gf.pickedSend': 'You picked "{l}"; it is sent as the answer.',
        'gf.picked': 'You picked "{l}". Answer it in Claude Desktop; this page sends nothing.',
        'gf.free': 'Or write your own answer',
        'gf.freeHint': 'Sent as the answer to this question, the same as choosing "Other".',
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

    // Per gate: the option picked (0 for none) and the options the reader closed. The
    // focus page repaints every 5 s; this survives it. A gate is the session,
    // its stage and its question, so a new gate in the same session starts
    // with no pick. CUR is the gate the last frame drew, with its option
    // labels, for the keys and clicks.
    var STATE = {}, CUR = { key: null, labels: [], raw: [] }, heard = false;
    function state(key) { return STATE[key] || (STATE[key] = { pick: 0, more: {}, free: '', said: null, marks: [] }); }
    // The page's answer for the gate the last frame drew: { question, send }.
    var ANSWER = null;
    function lineText(st) {
        var l = st.pick ? CUR.labels[st.pick - 1] : null, has = l !== null && l !== undefined;
        if (ANSWER) return has ? loc('gf.pickedSend', '你選了「{l}」，已當成答案送出', { l: l }) : loc('gf.whereSend', '選一個選項或寫自己的答案，會直接送出當成答案');
        return has
            ? loc('gf.picked', '你選了「{l}」，到 Claude Desktop 回答；這頁不送答案', { l: l })
            : loc('gf.where', '回答在 Claude Desktop 那邊給；這頁只讓你看清楚要核准什麼，不收答案');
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
    function option(o, i, st) {
        var k = kit(), n = i + 1, raw = String((o && o.label) || ''), rec = REC.test(raw), d = o && o.description, open = st.more[n] !== false;
        var cls = [rec ? 'is-rec' : '', st.pick === n ? 'on' : '', open ? 'is-open' : ''].filter(Boolean).join(' ');
        return '<li data-gq="' + n + '"' + (cls ? ' class="' + cls + '"' : '') + '><span class="gt-n">' + n + '</span><div class="gq-b">'
            + '<button type="button" class="gt-more" data-gq-more="' + n + '" aria-expanded="' + (open ? 'true' : 'false') + '"' + (d ? ' aria-controls="gq-d-' + n + '"' : '') + '>'
            + '<span class="gt-l">' + esc(raw.replace(REC, '')) + (rec ? '<span class="gt-rec">' + loc('gf.rec', '建議') + '</span>' : '') + '</span>' + (d ? k.icon('chev') : '') + '</button>'
            + (d ? '<p class="gt-d" id="gq-d-' + n + '"' + (open ? '' : ' hidden') + '>' + esc(d) + '</p>' : '') + '</div>'
            + '<button type="button" class="gq-pick" data-gq-pick="' + n + '" aria-pressed="' + (st.pick === n ? 'true' : 'false') + '"' + (ANSWER && busy(st) ? ' disabled' : '') + '>' + loc('gf.pick', '選這個') + '<kbd>' + n + '</kbd></button></li>';
    }
    function sentLine(kind, text) {
        return kind === 'wait' ? loc('gf.sending', '送出中…')
            : kind === 'ok' ? loc('gf.sentOk', '已送出：{t}', { t: text }) : loc('gf.sentBad', '送不出去：{t}', { t: text });
    }
    function micOk() { return Boolean(w && (w.SpeechRecognition || w.webkitSpeechRecognition)); }
    var MIC_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'
        + '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/></svg>';
    function freeHtml(st) {
        var said = st.said, wait = busy(st), on = Boolean(st.mic);
        var line = said ? sentLine(said.kind, said.text) : '';
        var label = on ? loc('gf.micStop', '停止聆聽') : loc('gf.mic', '用講的寫答案');
        return '<form class="gt-free" data-block="gate-free" onsubmit="return false"><label class="gt-free-l" for="gq-free">' + loc('gf.free', '或寫自己的答案') + '</label>'
            + '<div class="gfrow"><textarea id="gq-free" class="gt-free-t" data-gq-free rows="3" aria-describedby="gq-free-h">' + esc(st.free) + '</textarea>'
            + (micOk() ? '<button type="button" class="gmic' + (on ? ' on' : '') + '" data-gq-mic aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + label + '" title="' + label + '">' + MIC_SVG + '</button>' : '') + '</div>'
            + '<p class="gt-free-h" id="gq-free-h">' + loc('gf.freeHint', '會當成這題的答案送出，等同選「其他」。') + '</p>'
            + (micOk() ? '<p class="gsay' + (on ? ' on' : '') + '" id="gq-say" role="status">' + esc(st.micSay || loc('gf.micHint', '想用講的：按麥克風，講完可以改字再送出')) + '</p>' : '')
            + '<div class="gt-free-a"><button type="button" class="gq-pick gt-send" data-gq-send' + (wait ? ' disabled' : '') + '>' + loc('gf.send', '送出答案') + '</button>'
            + '<p id="gq-sent" class="gt-sent' + (said ? ' ' + said.kind : '') + '" role="status" aria-live="polite">' + esc(line) + '</p></div></form>';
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
        var k = kit(), q = g && g.gate && g.gate.questions && g.gate.questions[0] ? g.gate.questions[0] : null;
        var opts = q && Array.isArray(q.options) ? q.options : [], next = g && g.gate && g.gate.next;
        return '<section class="dcard gt-ask" data-block="gate-question"><div class="dcard-h">' + k.icon('gate') + '<b>' + loc('gf.ask', '等你決定') + '</b>'
            + '<span class="kn wait">' + esc(stage) + ' gate</span>' + (q && q.header ? '<span class="gt-hr chip">' + esc(q.header) + '</span>' : '') + '</div>'
            + '<h2 class="gt-q">' + (q ? esc(q.question) : loc('gf.noQ', '報告裡沒有讀得出的 gate 問題')) + '</h2>'
            + (opts.length ? '<ol class="gt-opts">' + opts.slice(0, 9).map(function (o, i) { return option(o, i, st); }).join('') + '</ol>' : '')
            + '<p class="gq-cd" role="status" aria-live="polite"><i class="hatchsw" aria-hidden="true"></i><span id="gq-line">' + esc(lineText(st)) + '</span></p>'
            + (w && w.FK_BOARD ? w.FK_BOARD.changesHtml(s) : '') + (ANSWER ? freeHtml(st) : '')
            + (next ? '<p class="gt-next"><span>' + loc('gf.next', '報告寫的下一步') + '</span>' + esc(next) + '</p>' : '') + '</section>';
    }

    // A repaint in place after a click or a key, without waiting for the
    // focus page's next 5 s draw, which draws the same from STATE.
    function paint() {
        if (!doc || !doc.querySelectorAll || CUR.key === null) return;
        var st = state(CUR.key);
        [].forEach.call(doc.querySelectorAll('[data-gq]'), function (li) {
            var n = Number(li.getAttribute('data-gq')), open = st.more[n] !== false;
            li.classList.toggle('on', st.pick === n);
            li.classList.toggle('is-open', open);
            var b = li.querySelector('[data-gq-more]'), d = li.querySelector('.gt-d'), p = li.querySelector('[data-gq-pick]');
            if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (d) d.hidden = !open;
            if (p) p.setAttribute('aria-pressed', st.pick === n ? 'true' : 'false');
        });
        var line = doc.getElementById ? doc.getElementById('gq-line') : null;
        if (line) line.textContent = lineText(st);
    }
    function pick(n) {
        if (CUR.key === null || !(n >= 1 && n <= CUR.labels.length)) return false;
        var st = state(CUR.key);
        if (ANSWER && typeof ANSWER.send === 'function') {
            if (busy(st)) return false;
            st.pick = n;
            paint();
            say('wait', '');
            ANSWER.send(CUR.raw[n - 1]);
            return true;
        }
        st.pick = n;
        paint();
        return true;
    }
    function more(n) {
        if (CUR.key === null) return;
        var st = state(CUR.key);
        st.more[n] = st.more[n] === false;
        paint();
    }
    // The page tells the frame how the POST went; the line survives a repaint.
    function say(kind, text) {
        if (CUR.key === null) return;
        state(CUR.key).said = { kind: kind, text: String(text || '') };
        if (!doc || !doc.getElementById) return;
        var line = doc.getElementById('gq-sent'), btn = doc.querySelector ? doc.querySelector('[data-gq-send]') : null;
        if (line) {
            line.className = 'gt-sent ' + kind;
            line.textContent = sentLine(kind, text);
        }
        if (btn) btn.disabled = kind === 'wait' || kind === 'ok';
        if (ANSWER && doc.querySelectorAll) [].forEach.call(doc.querySelectorAll('[data-gq-pick]'), function (p) { p.disabled = kind === 'wait' || kind === 'ok'; });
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
    function send() {
        if (CUR.key === null || !ANSWER || typeof ANSWER.send !== 'function' || !doc || !doc.querySelector) return false;
        var box = doc.querySelector('[data-gq-free]'), text = box ? String(box.value || '').trim() : '';
        if (!text) return false;
        say('wait', '');
        ANSWER.send(text);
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
        if (!n || n > CUR.labels.length || !pickable(e, d)) return false;
        if (e.preventDefault) e.preventDefault();
        return pick(n);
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
            var m = t.closest('[data-gq-more]'), p = t.closest('[data-gq-pick]'), s = t.closest('[data-gq-send]'), mc = t.closest('[data-gq-mic]'), tm = t.closest('[data-gt-more]');
            if (m) more(Number(m.getAttribute('data-gq-more')));
            else if (p) pick(Number(p.getAttribute('data-gq-pick')));
            else if (s) send();
            else if (mc) micToggle();
            else if (tm) titleToggle(tm);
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
        });
        doc.addEventListener('keydown', function (e) { onKey(e, doc); });
        if (w && w.addEventListener) w.addEventListener('resize', function () { titles(doc); });
    }

    function frame(o) {
        o = o || {};
        listen();
        var s = o.session || {}, g = o.gate || null, stage = g && g.stage ? g.stage : s.stage || '';
        var q = g && g.gate && g.gate.questions && g.gate.questions[0] ? g.gate.questions[0] : null;
        var raw = (q && Array.isArray(q.options) ? q.options : []).slice(0, 9).map(function (x) { return String((x && x.label) || ''); });
        CUR = { key: [s.id, stage, q ? q.question : ''].join('\n'), raw: raw, labels: raw.map(function (x) { return x.replace(REC, ''); }) };
        ANSWER = o.answer && o.answer.question === (q ? q.question : null) ? o.answer : null;
        var st = state(CUR.key);
        var held = Boolean(s.gateAt || s.pending);
        return '<main class="fm gt-frame" data-block="gate-frame">' + head(s, stage) + (o.shellsHtml || '')
            + '<div class="gt-grid' + (held ? '' : ' gt-one') + '" data-block="gate-columns"><div class="gt-main" data-block="gate-main">' + (w && w.FK_BOARD ? w.FK_BOARD.paneHtml(s) : '') + (o.reportHtml || '') + '</div>'
            + (held ? '<aside class="gt-side" data-block="gate-side"><div class="gt-pin">' + ask(g, stage, st, s) + '</div></aside>' : '') + '</div></main>';
    }

    var api = { frame: frame, listen: listen, pickable: pickable, onKey: onKey, pick: pick, more: more, say: say, send: send, mark: mark, diagrams: diagrams, stemParts: stemParts, descParts: descParts, stemHtml: stemHtml, descHtml: descHtml, EN: EN };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (w) w.FK_GATE = api;
}(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null));
