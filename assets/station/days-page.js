// 近 30 天 (FK_DAYS): the days chart page and the hover, legend and 篩選
// state that outlives one draw. station.js routes to it, runs the listeners
// and hands it ctx — its helpers in ctx.H — on every call.
(function (w, doc) {
    'use strict';
    var EN = {
        'dash.barHeight': 'Bar height',
        'dash.cost': 'Cost',
        'dash.time': 'Time',
        'dash.splitBy': 'Split by',
        'dash.byModel': 'by model',
        'dash.byProject': 'by project',
        'dash.byStage': 'by stage',
        'dash.mainVsAgent': 'main session vs agent',
        'dash.byVersion': 'by version',
        'dash.byKind': 'by kind',
        'dash.noTimeByModel': 'time has no model to split by',
        'dash.noTimeByKind': 'time has no kind to split by',
        'dash.byTask': 'by task',
        'dash.noTask': 'no task',
        'dash.noTimeByTask': 'time has no task to split by: spans record only the stage and who ran, not the task',
        'q.tabs': 'Spend tabs',
        'q.tabOverview': 'Overview',
        'q.tab7': '7d quota',
        'q.tab5': '5h quota',
        'q.tabDetail': 'Detail',
        'q.cost30': '30-day spend',
        'q.allAcc': 'all accounts',
        'q.all': 'All',
        'q.unknownAcc': 'unknown',
        'q.ovAria': 'Daily spend by account',
        'q.today': 'today',
        'q.top5': 'The 5 costliest tasks',
        'q.top5Hint': 'click a row for 7d quota with it selected',
        'q.colProject': 'Project',
        'q.colCost': 'Spend',
        'q.top5None': 'No task spent anything in this range.',
        'q.noLink': 'a task with no known account is not on the quota chart',
        'q.frozenAt': 'frozen at {t}',
        'q.clickToPutBack': 'Click to put it back on the chart',
        'q.clickToRemoveFirst': 'Click to take it off the chart first',
        'q.weekdays': 'Sun,Mon,Tue,Wed,Thu,Fri,Sat',
        'q.accReset': '{wd} {hm} reset',
        'q.accShort': '{hm} account',
        'q.account': 'Account',
        'q.noReading': 'No 5h/7d reading yet: the pane writes them while a session runs.',
        'q.noData': 'Not enough data',
        'q.rise': 'This stretch +{n}%',
        'q.share': 'this task about {n}%',
        'q.use7': '7d usage',
        'q.use5': '5h usage',
        'q.readAt': 'Read at {at}',
        'q.outAt': 'Out at {at} at the last 24 hours\' pace',
        'q.notOut': 'Will not run out before the reset',
        'q.resetIn': 'Resets {hm}, {h} h {m} min left',
        'q.resetDone': 'Reset at {hm}',
        'q.perPoint': 'Per 1% of quota',
        'q.perPointOf': 'from the {from}–{to} window',
        'q.prevWin': 'Previous 5h window',
        'q.nextWin': 'Next 5h window',
        'q.aria': '{acc} {mode} usage, {from} to {to}; {n} task bars below, click one for its share',
        'q.join': ', ',
        'q.reset7': '7d reset {at}',
        'q.reset5': '{hm} reset',
        'q.keyRead': 'Reading',
        'q.keyHeld': 'No reading, the last one held',
        'q.keyGate': 'Waiting on a gate',
        'q.note5': 'The axis is one 5h window, the newest with readings by default; ‹ › moves between them, and only this window counts.',
        'q.note7': 'Range {from} to {to}; this account\'s first reading in it is at {at}, where the axis starts — nothing is drawn before it.',
        'q.noteClick': 'Click a task bar for its share of that stretch; click it again or the blank to clear.',
        'q.unknown': 'Sessions with no account are not drawn: {n} bars.',
        'q.renameAcc': 'Rename {name}',
        'q.uidTip': 'The first eight characters of the account uuid',
        'q.renameKeys': 'Enter saves · Esc cancels · empty goes back to {name}',
        'q.renameIn': 'Account name ({reset}); Enter saves, Esc cancels, empty goes back to {name}',
        'q.renamed': 'Saved: {name} is the account that resets {reset}; the page uses it from now on.',
        'q.renamedBack': 'Back to the default name {name}.',
        'q.renameFailed': 'The name was not saved; the page still shows the old one.',
        'q.undo': 'Undo',
        'q.tipDay': '{md} ({wd})',
        'q.noSpendDay': 'Nothing spent this day',
        'q.total': 'Total',
        'q.tvuTitle': 'By tokens vs by USD',
        'q.tvuSub': 'one usage, measured two ways · {from} — {to}',
        'q.tvuMain': 'Main session',
        'q.tvuAgent': 'Agents',
        'q.tvuAll': 'Total',
        'q.tvuNoAgent': 'No agent usage',
        'q.tvuEmpty': 'No usage in this range',
        'q.tvuEmptyHint': 'Pick a range a session ran in, with the range control above.',
        'q.tvuLead': 'By cost the largest part is {kind}: {share} ({usd}).',
        'q.tvuLead2': ' Cache read is {crT} of the tokens and only {crU} of the cost; output goes from {outT} to {outU}. The difference is the unit price: an output token costs {x} times a cache-read one.',
        'q.tvuRowAria': '{row}: its kinds by tokens and by USD',
        'q.tvuKeyAria': 'Kinds, the total\'s token share → USD share',
        'q.tvuNote': 'The upper bar counts tokens, the lower one USD, each kind joined by a band; the key is the total\'s token share → USD share. Unit prices are the newest Opus row\'s, cache read 1×.',
        'q.tvuRest': '{usd} more has no split by kind (a session kept from an older cache).',
        'q.tvuTable': 'Figures',
        'q.tvuTableSub': 'each kind\'s tokens and USD',
        'q.tvuKind': 'Kind',
        'q.tvuPrice': 'Unit price',
        'q.tvuByTok': 'by tokens',
        'q.tvuByUsd': 'by USD',
        'q.tvuShare': '{share}, unit price {x}×'
    };
    function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    // `vars` fill `{name}` in either language, as i18n.js's loc does.
    function loc(key, zh, vars) {
        var I = w && w.FK_I18N;
        var s = I && I.lang === 'en' && has(EN, key) ? EN[key] : zh;
        return vars ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return has(vars, k) ? String(vars[k]) : m; }) : s;
    }
    // What daysPage last drew, so the hover card reads the same bars the chart
    // did. `chartOff` holds, per dim, the legend entries clicked out of the
    // chart — in memory only, so the 3 s redraw keeps them and a reload clears
    // them. `chartPin` is never set now that a click hides instead of pins;
    // `chartPanel` is whether the 篩選 panel is open, kept across redraws too.
    var chartBars = null, chartOpts = null, chartPin = null, chartHover = false, chartOff = {}, chartPanel = false;
    // What the pointer is on — a column `{day, key, cx}` or a legend entry
    // `{legend}` — so a redraw under a still pointer can put the hover back.
    var chartAt = null;
    var C = null;
    function chartTipEl() {
        var t = doc.getElementById('charttip');
        if (!t) {
            t = doc.createElement('div');
            t.id = 'charttip';
            t.setAttribute('role', 'tooltip');
            doc.body.appendChild(t);
        }
        return t;
    }
    // Light one series everywhere — its segments and its legend entry. null clears.
    function chartFocus(key) {
        var svg = doc.querySelector('.chart svg');
        if (!svg) return;
        if (key) svg.setAttribute('data-focus', key); else svg.removeAttribute('data-focus');
        [].forEach.call(doc.querySelectorAll('.chart .hseg, .legend [data-key]'), function (el) {
            if (key && el.getAttribute('data-key') === key) el.setAttribute('data-hot', ''); else el.removeAttribute('data-hot');
        });
    }
    function chartGuide(cx) {
        var g = doc.querySelector('.chart .hguide');
        if (!g) return;
        if (cx === null) { g.removeAttribute('data-on'); return; }
        g.setAttribute('x1', cx);
        g.setAttribute('x2', cx);
        g.setAttribute('data-on', '');
    }
    function chartHide() {
        chartTipEl().removeAttribute('data-on');
        chartGuide(null);
        chartFocus(chartPin);
        chartHover = false;
        chartAt = null;
    }
    // Beside the pointer, flipped to its other side at the window's right or
    // bottom edge — measured against the card as it is now.
    function chartPlace(px, py) {
        var t = chartTipEl(), pad = 14, r = t.getBoundingClientRect(), x = px + pad, y = py + pad;
        if (x + r.width > w.innerWidth - 8) x = px - pad - r.width;
        if (y + r.height > w.innerHeight - 8) y = py - pad - r.height;
        t.style.left = Math.max(8, x) + 'px';
        t.style.top = Math.max(8, y) + 'px';
    }
    // The 3 s re-read redraws the chart under a pointer that has not moved:
    // redraw the card from the new bars and light the same things again.
    function chartRestore() {
        if (!chartAt) { chartHide(); return; }
        if (chartAt.legend) { chartFocus(chartAt.legend); return; }
        var html = C.H.segTip(chartBars, chartOpts, chartAt.day, chartAt.key);
        if (!html) { chartHide(); return; }
        chartTipEl().innerHTML = html;
        chartPlace(chartAt.px, chartAt.py);
        chartGuide(chartAt.cx);
        chartFocus(chartAt.key || chartPin);
    }
    function move(e) {
        if (C.route.view !== 'days' || !chartBars || !e.target.closest) return;
        var lk = e.target.closest('.legend [data-key]:not([data-off])');
        if (lk) {
            chartHide();
            chartFocus(lk.getAttribute('data-key'));
            chartHover = true;
            chartAt = { legend: lk.getAttribute('data-key') };
            return;
        }
        var seg = e.target.closest('.chart .hseg'), cell = seg || e.target.closest('.chart .hit');
        if (!cell) { if (chartHover) chartHide(); return; }
        var t = chartTipEl();
        t.innerHTML = C.H.segTip(chartBars, chartOpts, cell.getAttribute('data-day'), seg ? seg.getAttribute('data-key') : null);
        t.setAttribute('data-on', '');
        chartPlace(e.clientX, e.clientY);
        chartGuide(cell.getAttribute('data-cx'));
        chartFocus(seg ? seg.getAttribute('data-key') : chartPin);
        chartHover = true;
        chartAt = { day: cell.getAttribute('data-day'), key: seg ? seg.getAttribute('data-key') : null, cx: cell.getAttribute('data-cx'),
            px: e.clientX, py: e.clientY };
    }
    // ---- 7d / 5h 額度 (spend-quota design §3, §4) ----
    // One account at a time (`view.qacc`, the 帳號 seg both tabs share): its step line
    // over 0-100%, one bar per task segment under it on the same time axis, and the share
    // of the rise a clicked bar earns (`view.qsel`). The 5h tab walks `view.qwin`, an
    // index into the account's windows, null for the newest. Times are epoch ms, local.
    var STAGES = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
    // The mockup's measures (G7W, G7N, G5W, G5N): the wide drawing, then the phone's,
    // which days-page.css swaps in under 720px.
    var GEO = {
        '7d': [{ W: 1200, L: 52, R: 1150, top: 12, bot: 150, laneTop: 174, pitch: 32, barH: 13, fs: 14 },
            { W: 360, L: 36, R: 330, top: 10, bot: 130, laneTop: 152, pitch: 26, barH: 13, fs: 13, narrow: true }],
        '5h': [{ W: 1200, L: 52, R: 1150, top: 12, bot: 150, laneTop: 174, pitch: 32, barH: 14, fs: 14 },
            { W: 360, L: 36, R: 330, top: 10, bot: 120, laneTop: 146, pitch: 28, barH: 14, fs: 13, narrow: true }]
    };
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function hm(t) { var d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
    function md(t) { var d = new Date(t); return pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function dayKey(t) { return new Date(t).getFullYear() + '-' + md(t); }
    // The range on screen (FK_RANGE, spend-range.js): 近 30 天 unless the reader picked
    // another; without the module, the page's own 30 days.
    function rangeNow() {
        var RG = w.FK_RANGE || null, view = C.view;
        return RG ? RG.rangeOf(view.range, C.NOW, view.rangeFrom, view.rangeTo) : { kind: '30d', days: C.DAYS, prev: C.PREV, from: C.DAYS[0], to: C.TODAY };
    }
    // The range as times: local midnight of its first day to the end of its last, never past now.
    function rangeMs(rng) {
        var at = function (day, k) { return new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)) + k).getTime(); };
        return { a: at(rng.from, 0), b: Math.min(C.NOW, at(rng.to, 1)) };
    }
    // An account is named by its 7d reset (design §0), never by its uuid: the key is
    // lib/quota.js resetKey's '<weekday> HH:MM'. A name the reader gave it
    // (token-composition design §7) is `station.accounts` in the machine profile.
    function accNames(S) {
        var mp = S && S.profiles && S.profiles.machine && S.profiles.machine.values;
        var out = {};
        String((mp && mp['station.accounts']) || '').split(';').forEach(function (p) {
            var i = p.indexOf('=');
            if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim();
        });
        return out;
    }
    // An account as the page carries it (lib/quota.js quotaOf), and the first eight of
    // each uuid it was read with: the key 進行中 and the phone name an account by.
    function accOf(key) {
        var all = (C && C.S && C.S.quota && C.S.quota.accounts) || [];
        return all.filter(function (x) { return x.key === key; })[0] || null;
    }
    function uid8s(key) {
        var a = accOf(key);
        return (a && Array.isArray(a.uuids) ? a.uuids : []).map(function (u) { return String(u).slice(0, 8).toLowerCase(); })
            .filter(function (u, i, all) { return /^[0-9a-f]{8}$/.test(u) && all.indexOf(u) === i; });
    }
    // Real limits rows can be mislabelled, so one uuid may sit under two reset keys: 花費 names
    // an account by its reset key alone, and a uuid8 key is written only for a uuid no other account lists.
    function customName(key) {
        var m = accNames(C && C.S);
        return has(m, key) ? m[key] : '';
    }
    function ownUid8s(key) {
        var all = (C && C.S && C.S.quota && C.S.quota.accounts) || [];
        return uid8s(key).filter(function (u) {
            return !all.some(function (x) { return x.key !== key && Array.isArray(x.uuids) && x.uuids.some(function (v) { return String(v).slice(0, 8).toLowerCase() === u; }); });
        });
    }
    function resetName(a) {
        var wd = loc('q.weekdays', '日,一,二,三,四,五,六').split(',');
        return loc('q.accReset', '週{wd} {hm} 重置', { wd: wd[a.wd] || a.wd, hm: a.hm });
    }
    function accName(a) { return customName(a.key) || resetName(a); }
    function defaultShort(key) { return loc('q.accShort', '{hm} 帳號', { hm: String(key).split(' ')[1] || key }); }
    function accShort(key) { return customName(key) || defaultShort(key); }
    function resetOf(key) {
        var a = ((C.S.quota && C.S.quota.accounts) || []).filter(function (x) { return x.key === key; })[0];
        return a ? resetName(a) : key;
    }
    // Every task segment the page carries, as a quota bar: the id is the session's and
    // the segment's index, the bins its session's. `key` left out is every account;
    // null is the sessions no account was found for.
    function allSegs(S, key) {
        var out = [];
        (S.sessions || []).forEach(function (s) {
            if (key !== undefined && (s.account || null) !== key) return;
            (s.segments || []).forEach(function (g, i) {
                out.push({ id: s.id + ':' + i, name: g.task || s.task || s.id, project: s.project || '', account: s.account || null,
                    start: g.start, end: g.end, stages: g.stages || [], gates: g.gates || [], bins: s.bins || [] });
            });
        });
        return out;
    }
    // The step line's value at `t`: the last step begun by then, 0 before the first.
    function valueAt(steps, t) {
        var v = 0;
        steps.forEach(function (s) { if (s.from <= t) v = s.v; });
        return v;
    }
    // The time axis' marks: each local midnight for 7d, each hour for 5h, thinned to
    // at most `max`; today's date is the one drawn bold.
    function ticksOf(t0, t1, mode, max) {
        var list = [], d = new Date(t0);
        if (mode === '5h') d.setMinutes(0, 0, 0); else d.setHours(0, 0, 0, 0);
        while (d.getTime() <= t1) {
            if (d.getTime() >= t0) list.push(d.getTime());
            if (mode === '5h') d.setHours(d.getHours() + 1); else d.setDate(d.getDate() + 1);
        }
        var every = Math.max(1, Math.ceil(list.length / max));
        return list.filter(function (t, i) { return i % every === 0; }).map(function (t) {
            return { t: t, text: mode === '5h' ? hm(t) : md(t), today: mode !== '5h' && dayKey(t) === dayKey(C.NOW) };
        });
    }
    // Where the line falls back to 0 (a 7d reset inside the axis), or the 5h window's end.
    function resetsOf(steps, t0, t1, mode) {
        if (mode === '5h') return [{ t: t1, text: loc('q.reset5', '{hm} 重置', { hm: hm(t1) }) }];
        var out = [];
        steps.forEach(function (s, i) {
            if (i && s.v === 0 && steps[i - 1].v > 0 && s.from >= t0 && s.from <= t1) {
                out.push({ t: s.from, text: loc('q.reset7', '7d 重置 {at}', { at: md(s.from) + ' ' + hm(s.from) }) });
            }
        });
        return out;
    }
    // One quota tab, '7d' or '5h' (design §3): the 帳號 seg, the readouts (7d and its
    // forecast, 5h and its reset, the price of 1%), ‹ › on 5h, the chart wide and
    // narrow, its key and its notes. The chart is `.qplot`, never `.chart`: the 明細
    // hover reads the first `.chart svg` on the page.
    function quotaPanel(mode, rng) {
        var H = C.H, S = C.S, view = C.view, Q = w.FK_QSHARE;
        var accounts = (S.quota && S.quota.accounts) || [];
        if (!accounts.length || !Q) return '<p class="qnote">' + loc('q.noReading', '還沒有 5h／7d 讀數：session 跑的時候 pane 才會寫。') + '</p>';
        var acc = accounts.filter(function (a) { return a.key === view.qacc; })[0] || accounts[0];
        var R = rangeMs(rng), noData = loc('q.noData', '資料不足');
        var wins = acc.windows || [], wi = -1, win = null, steps, t0, t1;
        if (mode === '5h') {
            wi = typeof view.qwin === 'number' ? Math.max(0, Math.min(wins.length - 1, view.qwin)) : wins.length - 1;
            win = wins[wi] || null;
            steps = win ? win.steps : [];
            t0 = win ? win.start : R.a;
            t1 = win ? win.end : R.b;
        } else {
            // From the account's first reading inside the range to the range's end.
            steps = acc.steps7 || [];
            var first = steps.filter(function (s) { return s.from >= R.a && s.from < R.b; })[0];
            t0 = first ? first.from : R.a;
            t1 = R.b;
        }
        var inAxis = function (g) { return g.end > t0 && g.start < t1; };
        var segs = allSegs(S, acc.key).filter(inAxis);
        var unknown = allSegs(S, null).filter(inAxis).length;
        var ln = Q.lanesOf(segs);
        segs.forEach(function (g, i) {
            g.n = i;
            g.lane = ln.lane[i];
            g.title = g.name + ' · ' + g.project + ' · ' + md(g.start) + ' ' + hm(g.start) + ' – ' + md(g.end) + ' ' + hm(g.end);
        });
        var sel = segs.filter(function (g) { return g.id === view.qsel; })[0] || null;
        var call = null;
        if (sel) {
            // The 5h tab counts only the part inside its window (design §4); 7d, inside the axis.
            var a = Math.max(sel.start, t0), b = Math.min(sel.end, t1), got = Q.shareOf(steps, segs, sel, a, b);
            var f1 = function (v) { return String(Math.round(v * 10) / 10); };
            call = { a0: a, a1: b, v0: valueAt(steps, a), v1: valueAt(steps, b),
                text: [loc('q.rise', '這段額度 +{n}%', { n: f1(got.rise) }), loc('q.share', '這個 task 約佔 {n}%', { n: f1(got.share) })] };
        }
        var ro = function (l, v, d, warn) {
            return '<div class="ro"><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="d' + (warn ? ' qwarn' : '') + '">' + d + '</div></div>';
        };
        var pct = function (v) { return v === null || v === undefined ? '—' : v + '<span class="u">%</span>'; };
        var f = acc.forecast, last5 = wins[wins.length - 1] || null;
        var stale = Boolean(f) && C.NOW - f.at > 6 * 3600e3;
        var d7 = !f ? noData : stale ? loc('q.readAt', '讀數時間 {at}', { at: md(f.at) + ' ' + hm(f.at) })
            : f.out ? loc('q.outAt', '照近 24 小時速度 {at} 用完', { at: md(f.out) + ' ' + hm(f.out) }) : loc('q.notOut', '重置前用不完');
        var v5 = last5 && last5.steps.length ? last5.steps[last5.steps.length - 1].v : null, left = last5 ? last5.end - C.NOW : 0;
        var d5 = !last5 ? noData : left > 0
            ? loc('q.resetIn', '{hm} 重置，還有 {h} 小時 {m} 分', { hm: hm(last5.end), h: Math.floor(left / 3600e3), m: Math.floor(left % 3600e3 / 60e3) })
            : loc('q.resetDone', '{hm} 已重置', { hm: hm(last5.end) });
        // The account's dollars per 1% of its week, worked out once on the server
        // (lib/station.js accountQuota) so every page that shows it reads one figure.
        var pp = typeof acc.pp7 === 'number' ? acc.pp7 : null;
        var r7 = ro(loc('q.use7', '7d 用量'), pct(f && f.pct), d7, f && f.out && !stale);
        var r5 = ro(loc('q.use5', '5h 用量'), pct(v5), d5);
        var r1 = ro(loc('q.perPoint', '每 1% 額度'), pp === null ? noData : '≈ ' + H.usd(pp, true),
            pp === null ? '' : loc('q.perPointOf', '依 {from}–{to} 窗口', { from: md(acc.span.from), to: md(acc.span.to) }));
        var nav = mode !== '5h' ? '' : '<div class="qwin">'
            + '<button type="button" class="qnav" data-qwin="' + (wi - 1) + '" aria-label="' + loc('q.prevWin', '上一個 5h 窗口') + '"' + (wi > 0 ? '' : ' disabled') + '>‹</button>'
            + '<span>' + (win ? md(t0) + ' ' + hm(t0) + '–' + hm(t1) : '—') + '</span>'
            + '<button type="button" class="qnav" data-qwin="' + (wi + 1) + '" aria-label="' + loc('q.nextWin', '下一個 5h 窗口') + '"' + (wi < wins.length - 1 ? '' : ' disabled') + '>›</button></div>';
        var q = { steps: steps, t0: t0, t1: t1, now: C.NOW, segs: segs, lanes: ln.count, sel: sel ? sel.id : null, call: call,
            resets: resetsOf(steps, t0, t1, mode),
            L: { aria: loc('q.aria', '{acc} {mode} 用量，{from} 到 {to}；下方 {n} 個 task 條，點一條看它佔多少',
                { acc: accShort(acc.key), mode: mode, from: md(t0) + ' ' + hm(t0), to: md(t1) + ' ' + hm(t1), n: segs.length }),
                join: loc('q.join', '，') } };
        var plot = GEO[mode].map(function (g) {
            return H.quotaSvg(Object.assign({}, q, { ticks: ticksOf(t0, t1, mode, g.narrow ? 4 : 15) }), Object.assign({ id: 'q' + mode + (g.narrow ? 'n' : 'w') }, g));
        }).join('');
        var key = '<ul class="qkey"><li><i class="qsw" aria-hidden="true"></i>' + loc('q.keyRead', '有讀數') + '</li>'
            + '<li><i class="qsw faded" aria-hidden="true"></i>' + loc('q.keyHeld', '沒有讀數，沿用上一筆') + '</li>'
            + STAGES.map(function (st) { return '<li><i class="sw" style="background:var(--st-' + st + ')"></i>' + st + '</li>'; }).join('')
            + '<li><i class="hatchsw"></i>' + loc('q.keyGate', '等關卡') + '</li></ul>';
        var notes = [
            mode === '5h' ? loc('q.note5', '時間軸是一個 5h 窗口，預設最近一個有讀數的；‹ › 換窗口，只算這個窗口內的部分。')
                : t0 > R.a ? loc('q.note7', '區間 {from} 到 {to}；這個帳號第一筆讀數在 {at}，時間軸從那裡開始，之前沒有讀數不畫。', { from: rng.from.slice(5), to: rng.to.slice(5), at: md(t0) + ' ' + hm(t0) }) : '',
            loc('q.noteClick', '點一條 task 看它佔了這段額度多少；再點一次或點空白處取消。'),
            unknown ? loc('q.unknown', '未知帳號的 session 不畫：{n} 條。', { n: unknown }) : ''
        ].filter(Boolean);
        return '<div class="qv" data-mode="' + mode + '"><div class="qtools controls"><div class="ctlgrp"><label>' + loc('q.account', '帳號') + '</label>'
            + H.segHtml('qacc', accounts.map(function (a) { return [a.key, accName(a)]; }), acc.key) + '</div></div>'
            + '<div class="qacc" data-acc="' + H.esc(acc.key) + '"><div class="qrow"><div class="readouts qfc">' + (mode === '5h' ? r5 + r7 : r7 + r5) + r1 + '</div>' + nav + '</div>'
            + '<div class="qplot">' + plot + '</div>' + key + '<p class="qnote">' + notes.join(' ') + '</p></div></div>';
    }
    // The account and task a 最貴的 5 個 task row opens (fmt.js parseHash `acc`, `task`):
    // applied once each time the hash changes, so the 3 s redraw does not undo a click.
    var hashSeen = '';
    function applyHash(r) {
        var k = (r.acc || '') + '|' + (r.task || '');
        if (k === hashSeen) return;
        hashSeen = k;
        if (r.acc) C.view.qacc = r.acc;
        if (r.task) C.view.qsel = r.task;
    }
    // A click station.js's document listener hands over from `.qplot` or `.qnav`: ‹ ›
    // moves the 5h window, a bar is selected or, clicked again, cleared, and the blank
    // clears. true when the click was this page's.
    function pick(target) {
        var view = C.view, nav = target.closest('.qnav');
        if (nav) {
            if (!nav.disabled) {
                view.qwin = Number(nav.getAttribute('data-qwin'));
                view.qsel = null;
                C.draw();
            }
            return true;
        }
        var bar = target.closest('.qbar');
        if (bar) {
            var id = bar.getAttribute('data-task');
            view.qsel = view.qsel === id ? null : id;
            C.draw();
            return true;
        }
        if (!target.closest('.qplot')) return false;
        if (view.qsel) {
            view.qsel = null;
            C.draw();
        }
        return true;
    }
    // 花費 (spend-quota design §2): one frame — the four tabs with 近 30 天｜依專案 at
    // the strip's end, then the range title and the range seg all four share — over the
    // four panels. All four are drawn on every draw and the three not chosen carry
    // `hidden`, so a tab is a hash change and the page keeps its scroll. A day in the
    // hash opens 明細 and is marked on its chart.
    function daysPage(r) {
        var H = C.H, view = C.view, S = C.S, RG = w.FK_RANGE || null;
        var R = H.homeRows(), rng = rangeNow();
        var picked = RG && view.range === 'custom' ? 'custom' : rng.kind;
        var tab = r.tab || (r.day ? 'detail' : 'overview');
        applyHash(r);
        var held = null;
        if (RG) {
            RG.listen(doc, function (a, b) { view.range = 'custom'; view.rangeFrom = a; view.rangeTo = b; C.draw(); });
            held = S.serve ? RG.load(rng, function () { if (C.route.view === 'days') C.draw(); }) : RG.held(rng);
        }
        var tabs = [['overview', '#/days', loc('q.tabOverview', '總覽')], ['quota7', '#/days/quota7', loc('q.tab7', '7d 額度')],
            ['quota5h', '#/days/quota5h', loc('q.tab5', '5h 額度')], ['detail', '#/days/detail', loc('q.tabDetail', '明細')]];
        var shown = function (k) { return k === tab ? '' : ' hidden'; };
        var panel = function (k, html) { return '<section class="panel dpanel" data-block="tab-' + k + '" data-panel="' + k + '"' + shown(k) + '>' + html + '</section>'; };
        return '<div class="dtabs" data-block="days"><header class="dframe" data-block="days-head"><div class="dstrip">'
            + '<nav class="dtablist" data-block="days-tabs" aria-label="' + loc('q.tabs', '花費分頁') + '">'
            + tabs.map(function (t) { return '<a href="' + t[1] + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[2] + '</a>'; }).join('')
            + '</nav>' + H.subtabsHtml('days') + '</div>'
            + '<div class="dbar hero-top"><div class="dat"><div class="eyebrow">' + H.icon('days') + (C.frozenAt ? loc('q.frozenAt', '凍結於 {t}', { t: C.frozenAt }) : '') + '</div>'
            + '<h1><b>' + rng.from.slice(5) + '</b> — <b>' + rng.to.slice(5) + '</b></h1></div>'
            + '<div class="vbar controls">' + (RG ? RG.controlsHtml(picked, rng, view.rangeFrom, view.rangeTo) : '') + '</div></div></header>'
            + panel('overview', overviewHtml(R, rng, picked))
            + panel('quota7', quotaPanel('7d', rng)) + panel('quota5h', quotaPanel('5h', rng))
            + '<div class="dpanel" data-block="tab-detail" data-panel="detail"' + shown('detail') + '>' + detailHtml(R, rng, held, r) + '</div></div>';
    }
    function kit() { return (w && w.FK_KIT) || {}; }
    // ---- 按 token 數 vs 按 USD (token-composition design §1) ----
    // Every `days` row of the sessions the header counts, inside the range, as the
    // main session or its agents (a workflow's agents are agents). USD is the row's
    // own `cost`, so the total is the header's `r.usd` sum; a kept row with `usd`
    // and no `cost` (lib/station.js keptDays) cannot be split and is `rest`.
    function tokenUsd(sessions, days, only) {
        var KK = kit().KIND_KEYS || [], inRange = {}, rest = 0;
        days.forEach(function (d) { inRange[d] = true; });
        var zero = function () { var o = {}; KK.forEach(function (k) { o[k] = 0; }); return o; };
        var part = function (k, name) { return { k: k, name: name, tokens: zero(), usd: zero(), T: 0, U: 0 }; };
        var main = part('main', loc('q.tvuMain', '主 session')), agent = part('agent', loc('q.tvuAgent', '子 agent')), all = part('all', loc('q.tvuAll', '合計'));
        (sessions || []).forEach(function (s) {
            if (only && (s.account || null) !== only) return;
            (s.days || []).forEach(function (r) {
                if (!inRange[r.day]) return;
                if (!r.cost && r.usd) rest += r.usd;
                var to = r.who === 'main' ? main : agent;
                KK.forEach(function (k) {
                    var t = (r.tokens && r.tokens[k]) || 0, u = (r.cost && r.cost[k]) || 0;
                    to.tokens[k] += t; to.usd[k] += u; all.tokens[k] += t; all.usd[k] += u;
                });
            });
        });
        [main, agent, all].forEach(function (p) { KK.forEach(function (k) { p.T += p.tokens[k]; p.U += p.usd[k]; }); });
        return { rows: [main, agent, all], all: all, rest: rest, total: all.U + rest };
    }
    function pctOf(v) { return !(v > 0) ? '0%' : v < 0.0001 ? '<0.01%' : (v * 100).toFixed(v < 0.01 ? 2 : 1) + '%'; }
    // A kind's unit price over cache read's, from the newest Opus row of the price
    // table the data file carries (FK_KINDS.rates); '—' with no table.
    function mult(k) {
        var o = w.FK_KINDS && C.S.prices ? w.FK_KINDS.rates(C.S.prices).opus : null;
        return o && o.cacheRead ? String(Math.round(o[k] / o.cacheRead)) : '—';
    }
    var GROUP = { input: 'input', output: 'output', cacheRead: 'cache read', cacheWrite1h: 'cache write', cacheWrite5m: 'cache write' };
    function tvuLead(all) {
        var g = {}, gt = {};
        kit().KIND_KEYS.forEach(function (k) { g[GROUP[k]] = (g[GROUP[k]] || 0) + all.usd[k]; gt[GROUP[k]] = (gt[GROUP[k]] || 0) + all.tokens[k]; });
        var top = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; })[0];
        var su = function (n) { return pctOf(all.U ? g[n] / all.U : 0); }, st = function (n) { return pctOf(all.T ? gt[n] / all.T : 0); };
        return '<b>' + loc('q.tvuLead', '按錢算，最大的一塊是 {kind}：{share}（{usd}）。', { kind: top, share: su(top), usd: C.H.usd(g[top]) }) + '</b>'
            + loc('q.tvuLead2', 'cache read 佔 token 的 {crT}，只佔錢的 {crU}；output 從 {outT} 變 {outU}。差的是單價倍數：output 一個 token 是 cache read 的 {x} 倍。',
                { crT: st('cache read'), crU: su('cache read'), outT: st('output'), outU: su('output'), x: mult('output') });
    }
    function tvuRowHtml(r) {
        var H = C.H, K = kit();
        var head = '<div class="tvu-row' + (r.k === 'all' ? ' all' : '') + '" data-row="' + r.k + '" data-usd="' + r.U + '"><div class="tvu-name">' + H.esc(r.name) + '</div>';
        if (!r.T) return head + '<p class="tvu-none">' + loc('q.tvuNoAgent', '沒有子 agent 用量') + '</p></div>';
        return head + '<span class="tvu-u t">token</span><span class="tvu-v t">' + K.comma(r.T) + '</span>'
            + '<span class="tvu-u d">USD</span><span class="tvu-v d">' + H.usd(r.U) + '</span>'
            + '<div class="tvu-plot"><svg role="img" aria-label="' + H.esc(loc('q.tvuRowAria', '{row}：按 token 數與按 USD 的成分', { row: r.name })) + '"></svg></div></div>';
    }
    function tvuTableHtml(M) {
        var H = C.H, K = kit(), m = M.rows[0], a = M.rows[1], all = M.all;
        return '<details class="csmore" data-block="tvu-table"><summary>' + loc('q.tvuTable', '數字表') + ' <small>' + loc('q.tvuTableSub', '每種成分的 token 與 USD') + '</small></summary>'
            + '<div class="tbl-wrap"><table class="t"><thead><tr><th>' + loc('q.tvuKind', '成分') + '</th><th class="r">' + loc('q.tvuPrice', '單價') + '</th>'
            + '<th class="r wide">' + H.esc(m.name) + ' token</th><th class="r wide">' + H.esc(m.name) + ' USD</th><th class="r wide">' + H.esc(a.name) + ' token</th><th class="r wide">' + H.esc(a.name) + ' USD</th>'
            + '<th class="r">' + H.esc(all.name) + ' token</th><th class="r">' + H.esc(all.name) + ' USD</th></tr></thead><tbody>'
            + K.KIND_KEYS.map(function (k) {
                return '<tr><td>' + H.esc(K.KIND_LABEL[k]) + '</td><td class="r">' + mult(k) + '×</td>'
                    + '<td class="r wide">' + K.comma(m.tokens[k]) + '</td><td class="r wide">' + H.usd(m.usd[k]) + '</td>'
                    + '<td class="r wide">' + K.comma(a.tokens[k]) + '</td><td class="r wide">' + H.usd(a.usd[k]) + '</td>'
                    + '<td class="r">' + pctOf(all.T ? all.tokens[k] / all.T : 0) + '</td><td class="r">' + pctOf(all.U ? all.usd[k] / all.U : 0) + '</td></tr>';
            }).join('') + '</tbody></table></div></details>';
    }
    var tvuModel = null;
    function tvuHtml(R, rng, only) {
        var H = C.H, K = kit(), M = tokenUsd(R, rng.days, only), all = M.all;
        tvuModel = M;
        var head = '<section class="tvu" data-block="token-vs-usd" data-usd="' + M.total + '"><div class="h2">' + loc('q.tvuTitle', '按 token 數 vs 按 USD')
            + ' <small>' + loc('q.tvuSub', '同一份用量，兩種量法 · {from} — {to}', { from: rng.from.slice(5), to: rng.to.slice(5) }) + '</small></div>';
        var rest = M.rest > 0.005 ? '<p class="xc-note">' + loc('q.tvuRest', '另有 {usd} 沒有成分明細（舊快取留下的 session）。', { usd: H.usd(M.rest) }) + '</p>' : '';
        if (!all.T) {
            return head + '<p class="tvu-empty"><b>' + loc('q.tvuEmpty', '這段期間沒有用量') + '</b>' + loc('q.tvuEmptyHint', '換一段有 session 跑過的區間，上面的「區間」可以選。') + '</p>' + rest + '</section>';
        }
        return head + (all.U ? '<p class="tvu-lead" data-block="tvu-headline">' + tvuLead(all) + '</p>' : '')
            + '<div class="tvu-rows" data-block="tvu-rows">' + M.rows.map(tvuRowHtml).join('') + '</div>'
            + '<ul class="xc-key" data-block="tvu-key" aria-label="' + H.esc(loc('q.tvuKeyAria', '成分，合計的 token 佔比 → USD 佔比')) + '">' + K.KIND_KEYS.map(function (k) {
                return '<li style="--c:var(' + K.KIND_COLOR[k] + ')">' + H.esc(K.KIND_LABEL[k]) + ' <span class="m">' + mult(k) + '×</span> <b>'
                    + pctOf(all.tokens[k] / all.T) + ' → ' + pctOf(all.U ? all.usd[k] / all.U : 0) + '</b></li>';
            }).join('') + '</ul>'
            + '<p class="xc-note">' + loc('q.tvuNote', '上條按 token 數、下條按 USD，同一種成分用色帶連起來；圖例是合計的 token 佔比 → USD 佔比。單價倍數以最新的 Opus 計，cache read 為 1×。') + '</p>'
            + rest + tvuTableHtml(M) + '</section>';
    }
    // A label inside a coloured fill is near-white or near-black by the fill's luminance.
    function onFill(name) {
        var h = w.getComputedStyle ? w.getComputedStyle(doc.documentElement).getPropertyValue(name).trim().replace('#', '') : '';
        if (h.length !== 6) return 'var(--ink)';
        var c = [0, 2, 4].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 0.3 ? '#18202c' : '#f3f5f8';
    }
    function tipAttr(label, vals) {
        return w.FK_TIP ? w.FK_TIP.attr(label, vals) : ' tabindex="0" title="' + C.H.esc([label].concat(vals).join(' · ')) + '"';
    }
    // The two bars a row draws once the block is in the page and has a width: tokens
    // above, USD below, each kind's two segments joined by a faint band.
    function drawTvu() {
        var M = tvuModel, K = kit();
        if (!M || !C || !doc || !doc.querySelectorAll) return;
        [].forEach.call(doc.querySelectorAll('[data-block="token-vs-usd"] .tvu-row'), function (rowEl) {
            var r = M.rows.filter(function (x) { return x.k === rowEl.getAttribute('data-row'); })[0], svg = rowEl.querySelector('svg');
            if (!r || !svg || !r.T) return;
            var W = Math.max(svg.getBoundingClientRect().width, 60), BH = 18, Y2 = 44, G = 2, f = function (v) { return v.toFixed(1); };
            var segs = function (part, total) {
                var live = K.KIND_KEYS.filter(function (k) { return total > 0 && part[k] / total * W >= 0.5; });
                var room = W - G * Math.max(live.length - 1, 0), x = 0, out = {};
                live.forEach(function (k) { var wd = part[k] / total * room; out[k] = { x: x, w: wd }; x += wd + G; });
                return out;
            };
            var st = segs(r.tokens, r.T), su = segs(r.usd, r.U), id = 'tvu-' + r.k;
            var out = '<defs><clipPath id="' + id + 'a"><rect x="0" y="0" width="' + f(W) + '" height="' + BH + '" rx="3"/></clipPath>'
                + '<clipPath id="' + id + 'b"><rect x="0" y="' + Y2 + '" width="' + f(W) + '" height="' + BH + '" rx="3"/></clipPath></defs>';
            K.KIND_KEYS.forEach(function (k) {
                var a = st[k], b = su[k];
                if (!a || !b) return;
                out += '<path d="M' + f(a.x) + ' ' + BH + 'L' + f(a.x + a.w) + ' ' + BH + 'L' + f(b.x + b.w) + ' ' + Y2 + 'L' + f(b.x) + ' ' + Y2
                    + 'Z" style="fill:var(' + K.KIND_COLOR[k] + ');opacity:.2"/>';
            });
            var bar = function (s, y, clip, part, total, unit) {
                var g = '<g clip-path="url(#' + clip + ')">';
                K.KIND_KEYS.forEach(function (k) {
                    var p = s[k];
                    if (!p) return;
                    var v = unit === 'usd' ? C.H.usd(part[k]) : K.comma(part[k]) + ' token';
                    var by = unit === 'usd' ? loc('q.tvuByUsd', '按 USD') : loc('q.tvuByTok', '按 token 數');
                    g += '<rect x="' + f(p.x) + '" y="' + y + '" width="' + f(Math.max(p.w, 0.5)) + '" height="' + BH + '" style="fill:var(' + K.KIND_COLOR[k] + ')"'
                        + tipAttr(K.KIND_LABEL[k] + ' · ' + r.name + ' · ' + by, [v, loc('q.tvuShare', '{share}，單價 {x}×', { share: pctOf(part[k] / total), x: mult(k) })]) + '/>';
                });
                g += '</g>';
                K.KIND_KEYS.forEach(function (k) {
                    var p = s[k];
                    if (!p) return;
                    // the kind's short name rides with its share where both fit
                    var share = pctOf(part[k] / total), full = SHORT[k] + ' ' + share;
                    var text = full.length * 7.4 + 14 <= p.w ? full : share.length * 7.4 + 12 <= p.w ? share : '';
                    if (text) g += '<text class="lab" x="' + f(p.x + p.w / 2) + '" y="' + (y + 13) + '" text-anchor="middle" style="fill:' + onFill(K.KIND_COLOR[k]) + '">' + text + '</text>';
                });
                return g;
            };
            out += bar(st, 0, id + 'a', r.tokens, r.T, 'token') + bar(su, Y2, id + 'b', r.usd, r.U, 'usd');
            // the 3 s redraw keeps a block whose markup did not change, and rewriting
            // its bars would take the focus off a focused segment
            if (svg.fkTvu === out) return;
            svg.fkTvu = out;
            svg.setAttribute('viewBox', '0 0 ' + f(W) + ' 62');
            svg.innerHTML = out;
        });
    }
    var SHORT = { input: 'input', output: 'output', cacheRead: 'read', cacheWrite1h: 'write 1h', cacheWrite5m: 'write 5m' };

    // ---- a day column's tooltip (tune r-0076): every account's figure that day ----
    var ovBars = null, ovNames = null, tipEl = null, dayAt = null;
    function dayTipHtml(i) {
        var H = C.H, b = ovBars && ovBars.days ? ovBars.days[i] : null;
        if (!b) return '';
        var wd = loc('q.weekdays', '日,一,二,三,四,五,六').split(','), dt = new Date(Number(b.day.slice(0, 4)), Number(b.day.slice(5, 7)) - 1, Number(b.day.slice(8, 10)));
        var rows = (ovBars.keys || []).filter(function (k) { return b.parts[k]; }).map(function (k) {
            return '<div class="ot-r"><i style="background:' + H.colorOf('account', k, ovBars.keys) + '"></i><span class="nm">' + H.esc(ovNames[k] || k) + '</span><em>'
                + H.usd(b.parts[k]) + '</em><em>' + Math.round(b.parts[k] / b.total * 100) + '%</em></div>';
        }).join('');
        return '<b>' + loc('q.tipDay', '{md}（週{wd}）', { md: b.day.slice(5), wd: wd[dt.getDay()] }) + '</b>'
            + (rows ? rows + '<div class="ot-r ot-t"><i></i><span class="nm">' + loc('q.total', '合計') + '</span><em>' + H.usd(b.total) + '</em><em></em></div>'
                : '<div class="ot-0">' + loc('q.noSpendDay', '這天沒有花費') + '</div>');
    }
    function dayTip(hit, cls, i) {
        if (!tipEl || !tipEl.isConnected) {
            tipEl = doc.createElement('div');
            tipEl.className = 'fk-tip ovtip';
            tipEl.setAttribute('role', 'tooltip');
            doc.body.appendChild(tipEl);
        }
        [].forEach.call(doc.querySelectorAll('.ovsvg .hit.on'), function (x) { x.classList.remove('on'); });
        hit.classList.add('on');
        dayAt = { cls: cls, i: i };
        tipEl.innerHTML = dayTipHtml(i);
        tipEl.hidden = false;
        var r = hit.getBoundingClientRect(), tw = tipEl.offsetWidth, cx = r.left + r.width / 2;
        cx = Math.max(tw / 2 + 8, Math.min(doc.documentElement.clientWidth - tw / 2 - 8, cx));
        tipEl.style.left = Math.round(cx + w.scrollX) + 'px';
        tipEl.style.top = Math.round(Math.max(r.top + 8, tipEl.offsetHeight + 16) + w.scrollY) + 'px';
    }
    function dayTipHide() {
        dayAt = null;
        if (tipEl) tipEl.hidden = true;
        [].forEach.call(doc.querySelectorAll('.ovsvg .hit.on'), function (x) { x.classList.remove('on'); });
    }

    // ---- account names (tune r-0076, design §7): saved to the machine profile ----
    // `renaming` is the key whose name is being typed, `renameVal` what is typed:
    // both outlive the 3 s redraw, which draws the input again from them.
    var renaming = null, renameVal = '', said = null;
    // A Lucide (ISC) pencil, the one mobile.js ships as #i-pencil.
    var PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/></svg>';
    function renameBtn(k) {
        if (!C.S.serve || k === 'unknown') return '';
        var label = C.H.esc(loc('q.renameAcc', '重新命名 {name}', { name: accShort(k) }));
        return '<button type="button" class="ova-ren" data-ren="' + C.H.esc(k) + '" data-action="rename-account" aria-label="' + label + '" title="' + label + '">' + PENCIL + '</button>';
    }
    // The small line under an account's name (account-record design §3): its 7d reset,
    // then the first eight of every uuid it was read with; the reset alone when none.
    function idLine(k) {
        var H = C.H, a = accOf(k);
        if (!a) return '';
        var tip = H.esc(loc('q.uidTip', '帳號 uuid 的前 8 碼'));
        var ids = uid8s(k).map(function (u) { return '<span class="ova-uid" title="' + tip + '">' + u + '</span>'; }).join(' / ');
        return H.esc(resetName(a)) + (ids ? '<span class="ova-sep" aria-hidden="true"> · </span>' + ids : '');
    }
    function accHtml(k, color, name, usd) {
        var id = idLine(k);
        return '<span class="ova-acc"><span class="ova-l1"><span class="ova-nm"><i class="sw" style="background:' + color + '"></i><span class="ova-name" dir="auto">'
            + C.H.esc(name) + '</span><span class="ova-usd">' + usd + '</span></span>' + renameBtn(k) + '</span>'
            + (id ? '<small class="ova-id">' + id + '</small>' : '') + '</span>';
    }
    // The rename box keeps its reset · uuid line as a visible label above it (mockup review).
    function renameHtml(k, color) {
        var H = C.H, id = idLine(k), inId = 'ova-in-' + String(k).replace(/[^0-9A-Za-z]/g, '');
        return '<span class="ova-acc ova-editing">' + (id ? '<label class="ova-id" for="' + inId + '">' + id + '</label>' : '')
            + '<span class="ova-l1 ova-edit"><i class="sw" style="background:' + color + '"></i><input class="ova-in" data-ren-in="' + H.esc(k) + '" maxlength="24" value="' + H.esc(renameVal)
            + '" id="' + inId + '" enterkeyhint="done" autocomplete="off" aria-describedby="' + inId + '-k" aria-label="'
            + H.esc(loc('q.renameIn', '帳號名稱（{reset}）；Enter 存，Esc 取消，清空改回 {name}', { reset: resetOf(k), name: defaultShort(k) })) + '"></span>'
            + '<small class="ova-keys" id="' + inId + '-k">' + H.esc(loc('q.renameKeys', 'Enter 存 · Esc 取消 · 清空改回 {name}', { name: defaultShort(k) })) + '</small></span>';
    }
    function saidHtml() {
        if (!said) return '';
        var H = C.H;
        var text = said.ok === false ? loc('q.renameFailed', '名稱沒有存成功，頁面仍是舊的名字。')
            : said.name ? loc('q.renamed', '已記住：{name} 是{reset}的帳號，之後都用這個名字。', { name: '<b>' + H.esc(said.name) + '</b>', reset: H.esc(resetOf(said.key)) })
            : loc('q.renamedBack', '已改回預設名稱 {name}。', { name: '<b>' + H.esc(defaultShort(said.key)) + '</b>' });
        var undo = said.ok === false ? '' : '<button type="button" data-ren-undo>' + loc('q.undo', '復原') + '</button>';
        return '<p class="ova-said" role="status">' + text + undo + '</p>';
    }
    // Writes the whole map back as one `station.accounts` value with scope=machine;
    // an empty map clears the key (POST /profile unsets on ''). The page shows the
    // name at once and puts the old value back if the write is refused.
    function saveName(k, raw) {
        var S = C.S, m = accNames(S), before = customName(k);
        var name = String(raw || '').replace(/[=;\r\n]/g, ' ').trim().slice(0, 24);
        if (name === defaultShort(k)) name = '';
        // A name carried by a uuid8 key alone still has to reach the reset key, so compare each key's own value.
        var keys = [k].concat(ownUid8s(k));
        if (keys.every(function (x) { return (has(m, x) ? m[x] : '') === name; })) { C.draw(); return null; }
        // Both kinds of key at once (account-record design §3): the reset key for this page,
        // each uuid's first eight for 進行中 and the phone, so one name reads the same everywhere.
        keys.forEach(function (x) { if (name) m[x] = name; else delete m[x]; });
        var value = Object.keys(m).map(function (x) { return x + '=' + m[x]; }).join(';');
        var mv = S.profiles && S.profiles.machine ? (S.profiles.machine.values || (S.profiles.machine.values = {})) : null;
        var prev = mv ? mv['station.accounts'] : undefined;
        if (mv) mv['station.accounts'] = value;
        said = { key: k, name: name, before: before, ok: null };
        C.draw();
        var form = new URLSearchParams();
        form.set('nonce', S.nonce || '');
        form.set('scope', 'machine');
        form.set('key', 'station.accounts');
        form.set('value', value);
        var failed = function () {
            if (mv) { if (prev === undefined) delete mv['station.accounts']; else mv['station.accounts'] = prev; }
            said.ok = false;
            C.draw();
        };
        return fetch('profile', { method: 'POST', body: form }).then(function (res) {
            if (!res || !res.ok) return failed();
            said.ok = true;
            C.draw();
        }, failed);
    }
    function renameEnd(keep) {
        var k = renaming;
        if (k === null) return;
        renaming = null;
        if (keep) saveName(k, renameVal); else C.draw();
        var b = doc.querySelector('[data-ren="' + k + '"]');
        if (b) b.focus();
    }
    // After every draw on 花費 (station.js draw → FK_DAYS.arm): the rename controls,
    // the day columns' tooltip and the token-vs-usd bars, all on this draw's elements.
    var resized = false;
    function ovArm() {
        if (!doc || !doc.querySelector) return;
        var root = doc.querySelector('[data-block="tab-overview"]');
        if (!root || !root.querySelectorAll) return;
        [].forEach.call(root.querySelectorAll('[data-ren]'), function (b) {
            b.onclick = function () { renaming = b.getAttribute('data-ren'); renameVal = accShort(renaming); C.draw(); };
        });
        var inp = root.querySelector('[data-ren-in]');
        if (inp) {
            inp.focus();
            inp.setSelectionRange(inp.value.length, inp.value.length);
            inp.oninput = function () { renameVal = inp.value; };
            inp.onkeydown = function (e) {
                if (e.key === 'Enter' && !(e.isComposing || e.keyCode === 229)) { e.preventDefault(); renameEnd(true); }
                if (e.key === 'Escape') { e.preventDefault(); renameEnd(false); }
            };
            // a blur from an input the redraw already took away is not the reader leaving it
            inp.onblur = function () { if (inp.isConnected) renameEnd(true); };
        }
        var undo = root.querySelector('[data-ren-undo]');
        if (undo) undo.onclick = function () { if (said) saveName(said.key, said.before); };
        [].forEach.call(root.querySelectorAll('.ovsvg'), function (svg) {
            var cls = svg.classList.contains('qnar') ? 'qnar' : 'qwid';
            var hits = [].slice.call(svg.querySelectorAll('.hit'));
            hits.forEach(function (h, i) {
                // the tooltip says what <title> said, and more; the native one would sit on top of it
                var t = h.querySelector('title');
                if (t) { h.setAttribute('aria-label', t.textContent); t.remove(); }
                h.setAttribute('tabindex', '0');
                h.onmouseenter = function () { dayTip(h, cls, i); };
                h.onfocus = function () { dayTip(h, cls, i); };
                h.onblur = dayTipHide;
                h.onkeydown = function (e) {
                    var n = e.key === 'ArrowRight' ? hits[i + 1] : e.key === 'ArrowLeft' ? hits[i - 1] : null;
                    if (n) { e.preventDefault(); n.focus(); }
                    if (e.key === 'Escape') dayTipHide();
                };
            });
            svg.onmouseleave = dayTipHide;
            if (dayAt && dayAt.cls === cls && hits[dayAt.i]) dayTip(hits[dayAt.i], cls, dayAt.i);
        });
        drawTvu();
        if (!resized && w.addEventListener) {
            resized = true;
            w.addEventListener('resize', function () { if (C && C.route.view === 'days') drawTvu(); });
        }
    }
    // 總覽 (design §2): how much the range cost and where — the total with no (x%), its
    // sub-line each account's part and the sessions with none, the daily spend stacked
    // by account, and the five task segments that spent most in the range, each a link
    // to 7d 額度 with its account and itself chosen. The 帳號 seg (`view.ovacc`) puts
    // one account's figure up, fades the others' bars and keeps its own tasks.
    function overviewHtml(R, rng, picked) {
        var H = C.H, view = C.view, S = C.S, Q = w.FK_QSHARE, RG = w.FK_RANGE || null;
        var accounts = (S.quota && S.quota.accounts) || [];
        var only = accounts.some(function (a) { return a.key === view.ovacc; }) ? view.ovacc : null;
        var bars = H.dayBars(R, 'usd', 'account', rng.days) || {}, keys = bars.keys || [], sums = {}, total = 0, est = {}, estAll = false;
        (bars.days || []).forEach(function (b) {
            keys.forEach(function (k) {
                var v = (b.parts || {})[k] || 0;
                sums[k] = (sums[k] || 0) + v;
                total += v;
                if (v && b.est && b.est[k]) est[k] = estAll = true;
            });
        });
        var mark = function (k) { return H.estMark({ estimated: Boolean(est[k]) }); };
        var names = { unknown: loc('q.unknownAcc', '未知') };
        keys.forEach(function (k) { if (k !== 'unknown') names[k] = accShort(k); });
        ovBars = bars;
        ovNames = names;
        // The pencil sits after the account's span, so the span still reads
        // `name $amount` to the end, as the split always has.
        var split = keys.filter(function (k) { return sums[k]; })
            .map(function (k) {
                var color = H.colorOf('account', k, keys);
                if (renaming === k) return renameHtml(k, color);
                return accHtml(k, color, names[k], H.usd(sums[k], true) + mark(k));
            })
            .join('<span class="dot" aria-hidden="true">·</span>');
        var label = (picked === '30d' || !RG ? loc('q.cost30', '30 天花費') : RG.costLabel()) + ' · ' + (only ? H.esc(accShort(only)) : loc('q.allAcc', '全部帳號'));
        var oo = { dim: 'account', names: names, today: rng.to, only: only, L: { aria: loc('q.ovAria', '每日花費，依帳號分色'), today: loc('q.today', '今天') } };
        var Rm = rangeMs(rng);
        var top = !Q ? [] : allSegs(S).filter(function (g) { return !only || g.account === only; })
            .map(function (g) { return { g: g, usd: Q.spendIn(g.bins, Math.max(g.start, Rm.a), Math.min(g.end, Rm.b)) }; })
            .filter(function (x) { return x.usd > 0; })
            .sort(function (a, b) { return b.usd - a.usd; }).slice(0, 5);
        var rows = top.map(function (x) {
            // 未知帳號的 task 不畫在額度圖上，所以這列不給連結
            var cell = !x.g.account ? '<span title="' + H.esc(loc('q.noLink', '帳號未知的 task 不在額度圖上')) + '">' + H.esc(x.g.name) + '</span>'
                : '<a href="#/days/quota7?acc=' + encodeURIComponent(x.g.account) + '&amp;task=' + encodeURIComponent(x.g.id) + '">' + H.esc(x.g.name) + '</a>';
            return '<tr><td class="task">' + cell + '</td><td>' + H.esc(x.g.project) + '</td><td class="r">' + H.usd(x.usd, true) + '</td></tr>';
        }).join('');
        return '<div class="ov"><div class="ovhead"><div class="ovtotal"><div class="l">' + label + '</div>'
            + '<div class="ovnum">' + H.usd(only ? sums[only] || 0 : total, true) + (only ? mark(only) : H.estMark({ estimated: estAll })) + '</div><p class="ovsplit">' + split + '</p>' + saidHtml() + '</div>'
            + '<div class="qtools controls"><div class="ctlgrp"><label>' + loc('q.account', '帳號') + '</label>'
            + H.segHtml('ovacc', [['all', loc('q.all', '全部')]].concat(accounts.map(function (a) { return [a.key, accName(a)]; })), only || 'all') + '</div></div></div>'
            + '<div class="ovgrid"><div class="ovchart">' + H.ovBarsSvg(bars, oo) + H.ovBarsSvg(bars, Object.assign({ narrow: true }, oo)) + '</div>'
            + '<div class="ovtop"><div class="h2">' + loc('q.top5', '最貴的 5 個 task') + ' <small>' + loc('q.top5Hint', '點一列，切到 7d 額度並選中它') + '</small></div>'
            + (rows ? '<div class="tbl-wrap"><table class="t ovt"><thead><tr><th>task</th><th>' + loc('q.colProject', '專案') + '</th><th class="r">' + loc('q.colCost', '花費') + '</th></tr></thead>'
                + '<tbody>' + rows + '</tbody></table></div>' : '<p class="note">' + loc('q.top5None', '這個區間沒有花到錢的 task。') + '</p>')
            + '</div></div>' + tvuHtml(R, rng, only) + '</div>';
    }
    // 明細 (design §2a): the page as it was, under the frame — 長條高度 and every split,
    // plus 依 task, which time disables (a span records no task); the legend strip, the
    // stacked bars, the readouts less spend (總覽 has it), 全機花費, the cost panel, the
    // three cards and the component table. The one `.chart` on the page.
    function detailHtml(R, rng, held, r) {
        var H = C.H, view = C.view, S = C.S, RG = w.FK_RANGE || null;
        var sel = r.day && rng.days.indexOf(r.day) >= 0 ? r.day : null;
        var o = H.homeOpts(sel);
        o.days = rng.days;
        o.today = rng.to;
        o.off = chartOff[view.dim] || {};
        o.panel = chartPanel;
        var noTask = loc('dash.noTimeByTask', '時間沒有 task 可分：spans 只記 stage 與誰在跑，不記 task');
        if (view.dim === 'task') {
            o.dimLabel = loc('dash.byTask', '依 task');
            o.names = { none: loc('dash.noTask', '沒有 task') };
        }
        var all = H.dayBars(R, view.metric, view.dim, rng.days, { task: noTask }), bars = H.visibleBars(all, o);
        chartBars = bars;
        chartOpts = o;
        return '<section class="panel dmain"><div class="qtools controls">'
            + '<div class="ctlgrp"><label>' + loc('dash.barHeight', '長條高度') + '</label>'
            + H.segHtml('metric', [['tokens', 'token'], ['usd', loc('dash.cost', '花費')], ['time', loc('dash.time', '時間')]], view.metric) + '</div>'
            + '<div class="ctlgrp"><label>' + loc('dash.splitBy', '分段') + '</label>'
            + H.segHtml('dim', [['model', loc('dash.byModel', '依 model')], ['project', loc('dash.byProject', '依專案')], ['stage', loc('dash.byStage', '依 stage')], ['who', loc('dash.mainVsAgent', '主 session 對 agent')],
                ['type', H.DIM_LABEL.type], ['version', loc('dash.byVersion', '依版本')], ['kind', loc('dash.byKind', '依成分')], ['task', loc('dash.byTask', '依 task')]],
                view.dim, view.metric === 'time' ? { model: loc('dash.noTimeByModel', '時間沒有 model 可分'), kind: loc('dash.noTimeByKind', '時間沒有成分可分'), type: H.NO_TIME_TYPE, task: noTask } : null) + '</div></div>'
            // The legend has a strip of its own, one line high: however many series a
            // dim has, the switches above and the chart below stay where they are.
            + '<div class="lstrip"><div class="legend">' + H.legendHtml(all, o) + '</div>' + H.filterHtml(all, o) + '</div>'
            + '<div class="chart">' + H.histSvg(bars, o) + '</div>'
            + H.kpiHtml(H.windowTotals(R, rng.days), H.windowTotals(R, rng.prev),
                RG ? RG.kpiHtml(held, Boolean(S.serve)).replace(/^<div class="readouts"[^>]*>|<\/div>$/g, '') : '') + '</section>'
            + (w.FK_PANEL ? w.FK_PANEL.html(held, S.prices, Boolean(S.serve)) : '')
            + '<div class="dash kdash pcards" data-block="spend-cards"><div class="dcol" data-col="main">' + H.dashByProj(R) + H.dashTokens7(R)
            + '</div><div class="dcol" data-col="side">' + H.dashModels(R) + '</div></div>'
            + (w.FK_KINDS ? w.FK_KINDS.table(S.prices, S.pricesVerified) : '');
    }
    // Every legend entry is a toggle: armed here rather than in legendHtml so
    // the entry markup the tests read stays what it was.
    function legendArm() {
        [].forEach.call(doc.querySelectorAll('.legend [data-key], .legend [data-rest]'), function (el) {
            var off = el.hasAttribute('data-off');
            el.setAttribute('role', 'button');
            el.setAttribute('tabindex', '0');
            el.setAttribute('aria-pressed', off ? 'false' : 'true');
            if (!el.title) el.title = off ? loc('q.clickToPutBack', '按一下放回圖表') : loc('q.clickToRemoveFirst', '按一下先從圖表拿掉');
        });
    }
    // Set some keys off (`on` false) or back on, redraw, and put focus back on
    // whatever `sel` finds in the new DOM — the redraw lost the old element.
    function chartSet(keys, on, sel) {
        var off = chartOff[C.view.dim] || (chartOff[C.view.dim] = {});
        keys.forEach(function (k) { if (on) delete off[k]; else off[k] = true; });
        chartHover = false;
        chartAt = null;
        chartTipEl().removeAttribute('data-on');
        C.draw();
        var back = sel && doc.querySelector(sel);
        if (back) back.focus();
    }
    function cssKey(k) { return String(k).replace(/["\\]/g, '\\$&'); }
    // A legend entry takes its key out or puts it back; 其他 N 個 does all its
    // members at once — the shown ones out, or, dimmed, its hidden ones back.
    function legendToggle(el) {
        if (el.hasAttribute('data-rest')) {
            var back = el.hasAttribute('data-off'), off = chartOpts.off || {};
            chartSet(back ? C.H.legendRest(chartBars, { dim: chartOpts.dim, pkeys: chartOpts.pkeys }).filter(function (k) { return off[k]; })
                : C.H.legendRest(chartBars, chartOpts), back, '.legend [data-rest]');
            return;
        }
        var k = el.getAttribute('data-key');
        chartSet([k], el.hasAttribute('data-off'), '.legend [data-key="' + cssKey(k) + '"]');
    }
    function panelShut(focusBtn) {
        chartPanel = false;
        C.draw();
        if (focusBtn) { var b = doc.querySelector('[data-fbtn]'); if (b) b.focus(); }
    }
    var api = {
        page: function (r, ctx) { C = ctx; return daysPage(r); },
        restore: function () { chartRestore(); },
        hide: function () { chartHide(); },
        focusPin: function () { chartFocus(chartPin); },
        arm: function () { legendArm(); ovArm(); },
        toggle: function (el) { legendToggle(el); },
        panelShut: function (focusBtn) { panelShut(focusBtn); },
        set: function (keys, on, sel) { chartSet(keys, on, sel); },
        setAll: function (on, sel) { chartSet(chartBars ? chartBars.keys : [], on, sel); },
        setPanel: function (open) { chartPanel = Boolean(open); },
        panelOpen: function () { return chartPanel; },
        hovering: function () { return chartHover; },
        onMove: function (e, ctx) { C = ctx; move(e); },
        // One quota tab on its own, and the click station.js hands over for `.qplot`
        // and `.qnav` (true when it was this page's).
        quota: function (mode, r, ctx) { C = ctx; applyHash(r || {}); return quotaPanel(mode, rangeNow()); },
        pick: function (target, ctx) { C = ctx; return pick(target); },
        tokenUsd: tokenUsd,
        dayTipHtml: dayTipHtml,
        rename: function (key, name, ctx) { C = ctx; return saveName(key, name); },
        EN: EN
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (w) w.FK_DAYS = api;
}(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null));
