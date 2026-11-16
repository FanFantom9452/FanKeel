'use strict';
// assets/station/live-page.js — 進行中, the page `#/` and `#/live` draw
// (docs/99-archive/2026-10-21-station-redesign-design.md §1; mockup
// route-live-a.html, blocks live-head, live-wait, live-run, live-stop; the
// row is _lp/r56-row.js). One head with the 進行中 | 全部 switch, then three
// cards: 等你回答 (a gate open, the session not ended), 正在跑 (live) and
// 可能停了 (stale). A row is one link to the session: the glyph (colour the
// state, lit segments the route walked, only the running stage pulses), the
// project chip over the task, the route as n/len and its stations, cost
// (main + agents) and the last move as an age; hover or focus shows the peek,
// which holds only fields the row already has. Two or more unnamed sessions
// in one card fold into one row. Reads `w.FK_KIT` (station.js) when it draws.
(function (w, doc) {
    var EN = {
        'lv.live': 'Live',
        'lv.all': 'All',
        'lv.wait': 'Waiting on you',
        'lv.run': 'Running',
        'lv.stop': 'May have stopped',
        'lv.noGate': 'No gate is waiting on you',
        'lv.noRun': 'No session is running',
        'lv.noStop': 'Nothing looks stopped',
        'lv.unnamed': '{n} unnamed',
        'lv.untitled': 'Unnamed · started {t}',
        'lv.init': 'Starting up, no route yet',
        'lv.glyph': '{state}, {stage}, stop {n} of {len}',
        'lv.route': 'Route, {len} stops: {r}',
        'lv.stage': 'Stage',
        'lv.model': 'Model',
        'lv.cost': 'Cost',
        'lv.costSplit': 'main {m} · agents {a}',
        'lv.started': 'Started',
        'lv.last': 'Last move',
        'lv.justNow': 'just now',
        'lv.min': '{n}m ago',
        'lv.hour': '{n}h ago',
        'lv.day': '{n}d ago',
        'lv.rc': 'Remote Control attached',
        'lv.unreg': 'Unregistered',
        'lv.unregNote': 'Open, not tracked by fankeel',
        'lv.unregWhy': 'Never ran /fankeel, or ended in fankeel with Remote Control still attached',
        'lv.busy': 'Busy',
        'lv.idle': 'Idle',
        'lv.since': 'started {t}',
        'lv.runningNow': 'Running now',
        'lv.oneStage': '1 stage agent',
        'lv.nSubs': '{n} subagent(s)',
        'lv.sentAt': 'sent {t}, not back yet',
        'lv.notBack': 'not back yet',
        'lv.acct': 'Account',
        'lv.acctAll': 'All',
        'lv.acctSr': ', account',
        'lv.acctTitle': 'Account: {name} ({id})',
        'lv.acctUnnamed': 'Account: unnamed ({id}); name it with station.accounts in the profile',
        'lv.acctUnknown': 'Unknown',
        'lv.acctUnknownWhy': 'This session\'s account could not be read: its config dir has no .claude.json, or no oauthAccount in it',
        'lv.acctIdle': 'No open session now',
        'lv.acctNone': '“{name}” has no open session now; open one with this account in Desktop or the CLI and it is listed here.',
        'lv.acctNoneUnknown': 'No open session has an unreadable account now.',
        'lv.acctBack': 'Show every account',
        'lv.unregNone': 'No unregistered session on this account',
        'lv.icToday': 'Intercepted today',
        'lv.icNone': 'No intercepts today',
        'lv.icLoading': 'Reading today\'s intercepts',
        'lv.icErr': 'Today\'s intercept log could not be read.',
        'lv.icErrWhy': 'The figure is held back until it reads again.',
        'lv.icRetry': 'Read the log again',
        'lv.icRetrying': 'Reading again…',
        'lv.icOff': 'serve has stopped; reconnect to read again',
        'lv.waitOn': 'Waiting on',
        'lv.waitWhyAt': '({why}, since {t})',
        'lv.waitWhy': '({why})',
        'lv.waitAt': '(since {t})',
        'lv.waitedBy': '{n} session(s) waiting on you',
        'lv.waitMore': '{n} more waiting',
        'lv.waitJump': 'Go to {task}',
    };
    function loc(key, zh, vars) {
        var I = w && w.FK_I18N;
        return kit().fillVars(I && I.lang === 'en' && Object.prototype.hasOwnProperty.call(EN, key) ? EN[key] : zh, vars);
    }
    function kit() { return (w && w.FK_KIT) || {}; }
    function esc(s) { return kit().esc(s); }
    function ms(t) { return typeof t === 'number' ? t : Date.parse(t); }
    function lastOf(s) {
        var a = ms(s.updated), b = ms(s.started);
        return Math.max(isFinite(a) ? a : 0, isFinite(b) ? b : 0);
    }
    function byLast(a, b) { return lastOf(b) - lastOf(a); }
    function two(n) { return ('0' + n).slice(-2); }
    function when(t) {
        if (!t || !isFinite(t)) return '—';
        var d = new Date(t);
        return two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes());
    }
    function since(t, now) {
        if (!t) return '—';
        var m = Math.max(0, Math.round((now - t) / 60000));
        if (m < 2) return loc('lv.justNow', '剛剛');
        if (m < 60) return loc('lv.min', '{n}m 前', { n: m });
        if (m < 1440) return loc('lv.hour', '{n}h 前', { n: Math.floor(m / 60) });
        return loc('lv.day', '{n}d 前', { n: Math.floor(m / 1440) });
    }
    var CHEV = '<svg class="ico chev" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor"'
        + ' stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.2 8 9.8l3.5-3.6"/></svg>';
    // station-accounts (mockup .fankeel/build/2026-11-06-station-accounts/mockup.html, blocks
    // live-account-badge and live-account-filter): a session's account is its uuid's first eight
    // characters (`accountId`, lib/station.js serialize), named by the machine profile's
    // `station.accounts` `<id8>=名稱` pairs, else the id itself in mono. One whose account could
    // not be read is 'unknown', the filter's error state. A page whose rows carry no account at
    // all (a file written before this) draws neither the badge nor the filter.
    var USER = '<svg class="ico acct-i" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"'
        + ' stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>';
    var ALERT = '<svg class="ico acct-i" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"'
        + ' stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>';
    var acct = '', redraw = null;
    function idOf(x) { return x && x.accountId === undefined ? 'none' : x && x.accountId ? String(x.accountId).slice(0, 8).toLowerCase() : 'unknown'; }
    function acctNames(S) {
        var mp = S && S.profiles && S.profiles.machine && S.profiles.machine.values;
        var out = {};
        String((mp && mp['station.accounts']) || '').split(';').forEach(function (p) {
            var i = p.indexOf('='), k = i > 0 ? p.slice(0, i).trim().toLowerCase() : '';
            if (/^[0-9a-f]{8}$/.test(k)) out[k] = p.slice(i + 1).trim();
        });
        return out;
    }
    // A long name is cut in the middle, so two names that differ only at the end still read apart.
    function midCut(s, n) {
        var c = Array.from(String(s || ''));
        return c.length <= n ? c.join('') : c.slice(0, n - 4).join('') + '…' + c.slice(-3).join('');
    }
    function unknownWhy() { return loc('lv.acctUnknownWhy', '讀不到這個 session 的帳號：它的設定目錄沒有 .claude.json，或裡面沒有 oauthAccount'); }
    function badge(x, o) {
        var id = idOf(x), sr = '<span class="hm-sr">' + esc(loc('lv.acctSr', '，帳號')) + '</span>';
        if (id === 'none') return '';
        if (id === 'unknown') {
            return '<span class="lv-acct err" data-block="live-account-badge" title="' + esc(unknownWhy()) + '">' + ALERT
                + '<span class="lv-acct-n">' + esc(loc('lv.acctUnknown', '帳號不明')) + '</span>' + sr + '</span>';
        }
        var name = o.acctNames[id] || '';
        var tip = name ? loc('lv.acctTitle', '帳號：{name}（{id}）', { name: name, id: id }) : loc('lv.acctUnnamed', '帳號：未命名（{id}），可用 profile 的 station.accounts 取名', { id: id });
        return '<span class="lv-acct' + (name ? '' : ' un') + '" data-block="live-account-badge" title="' + esc(tip) + '">' + USER
            + '<span class="lv-acct-n"' + (name ? ' dir="auto"' : '') + '>' + esc(name ? midCut(name, 14) : id) + '</span>' + sr + '</span>';
    }
    // The accounts the open rows carry, most rows first and 'unknown' last, then each account
    // station.accounts names that has no open session, at 0 (drawn disabled).
    function accounts(rows, names) {
        var n = {}, order = [];
        rows.forEach(function (x) {
            var id = idOf(x);
            if (id === 'none') return;
            if (!Object.prototype.hasOwnProperty.call(n, id)) { n[id] = 0; order.push(id); }
            n[id] += 1;
        });
        var list = order.map(function (id) { return { id: id, n: n[id] }; }).sort(function (a, b) {
            return (a.id === 'unknown') - (b.id === 'unknown') || b.n - a.n || (a.id < b.id ? -1 : 1);
        });
        Object.keys(names).sort().forEach(function (id) { if (!Object.prototype.hasOwnProperty.call(n, id)) list.push({ id: id, n: 0 }); });
        return list;
    }
    // The 帳號 seg in the head (live-account-filter), drawn only with two accounts or more open:
    // 全部, then one button an account with its count. The pressed one's focus ring sits outside
    // its fill (live-page.css). A picked account whose sessions have all gone says so, with a way back.
    function filterHtml(list, pick, o) {
        var total = 0;
        list.forEach(function (a) { total += a.n; });
        var btn = function (a) {
            var unknown = a.id === 'unknown', name = unknown ? '' : o.acctNames[a.id] || '';
            var tip = !a.n ? loc('lv.acctIdle', '現在沒有開著的 session') : unknown ? unknownWhy() : name;
            var label = unknown ? ALERT + '<span class="lv-acf-n">' + esc(loc('lv.acctUnknown', '帳號不明')) + '</span>'
                : USER + '<span class="lv-acf-n' + (name ? '' : ' mono') + '"' + (name ? ' dir="auto"' : '') + '>' + esc(name || a.id) + '</span>';
            return '<button type="button" data-lv-acct="' + esc(a.id) + '" data-key="lv-acct-' + esc(a.id) + '" aria-pressed="' + (pick === a.id) + '"'
                + (unknown ? ' class="err"' : '') + (tip ? ' title="' + esc(tip) + '"' : '') + (a.n ? '' : ' disabled') + '>' + label + '<b class="n">' + a.n + '</b></button>';
        };
        var gone = pick && !list.some(function (a) { return a.id === pick && a.n; });
        var named = '<b dir="auto">' + esc(o.acctNames[pick] || pick) + '</b>';
        var none = !gone ? '' : '<p class="lv-acf-none" role="status"><span class="t">'
            + (pick === 'unknown' ? esc(loc('lv.acctNoneUnknown', '現在沒有帳號不明的 session。'))
                : loc('lv.acctNone', '「{name}」現在沒有開著的 session；用這個帳號在 Desktop 或 CLI 開一個，就會列在這裡。', { name: named }))
            + '</span><button type="button" class="lnk" data-lv-acct="" data-key="lv-acct-back">' + esc(loc('lv.acctBack', '看全部帳號')) + '</button></p>';
        return '<div class="lv-acf" data-block="live-account-filter"><span class="lv-acf-l" id="lv-acf-l">' + esc(loc('lv.acct', '帳號')) + '</span>'
            + '<div class="seg" role="group" aria-labelledby="lv-acf-l"><button type="button" data-lv-acct="" data-key="lv-acct-all" aria-pressed="' + !pick + '"><span class="lv-acf-n">'
            + esc(loc('lv.acctAll', '全部')) + '</span><b class="n">' + total + '</b></button>' + list.map(btn).join('') + '</div>' + none + '</div>';
    }

    // A session is in one group: an open gate first, then live, then stale.
    function groups(sessions) {
        var g = { wait: [], run: [], stop: [] };
        (sessions || []).forEach(function (s) {
            if (s.gateAt && s.state !== 'down') g.wait.push(s);
            else if (s.state === 'live') g.run.push(s);
            else if (s.state === 'stale') g.stop.push(s);
        });
        return g;
    }
    function title(kind) {
        if (kind === 'wait') return loc('lv.wait', '等你回答');
        if (kind === 'run') return loc('lv.run', '正在跑');
        return loc('lv.stop', '可能停了');
    }
    function placeOf(route, stage) {
        var at = route.indexOf(stage);
        return function (name) { var i = route.indexOf(name); return i < 0 ? null : i < at ? 'done' : i === at ? 'now' : 'todo'; };
    }
    function glyph(s, kind) {
        var k = kit(), route = s.route || [], at = route.indexOf(s.stage), place = placeOf(route, s.stage);
        var label = route.length && at >= 0
            ? loc('lv.glyph', '{state}，{stage}，第 {n} 站，共 {len} 站', { state: title(kind), stage: s.stage, n: at + 1, len: route.length })
            : title(kind) + ' · ' + loc('lv.init', '初始化中，還沒有路線');
        return k.keelGlyph({ cls: 'sx-g ' + kind + (route.length ? '' : ' bare'), seg: function (i) { return place(k.ROUTE[i]); },
            edge: route.length ? place('land') || 'todo' : 'todo' }) + '<span class="hm-sr">' + esc(label) + '</span>';
    }
    // n/len, then every station the task's route has: walked solid, here lit, ahead faint.
    function roadmap(s) {
        var route = s.route || [], at = route.indexOf(s.stage);
        if (!route.length || at < 0) {
            return '<span class="sx-rm"><span class="sx-n" aria-hidden="true">–</span><span class="sx-init">' + loc('lv.init', '初始化中，還沒有路線') + '</span></span>';
        }
        var li = route.map(function (name, i) {
            var c = i < at ? 'done' : i === at ? 'now' : 'todo';
            return '<li class="' + c + '" style="--c:var(--st-' + esc(name) + ')"' + (c === 'now' ? ' aria-current="step"' : '') + '><i aria-hidden="true"></i>'
                + (c === 'now' ? '<span class="hm-stw">' + esc(name) + '</span>' : esc(name)) + '</li>';
        }).join('');
        return '<span class="sx-rm"><span class="sx-n"><b>' + (at + 1) + '</b>/' + route.length + '</span>'
            + '<ol class="sx-rt" aria-label="' + esc(loc('lv.route', '路線 {len} 站：{r}', { len: route.length, r: route.join(' → ') })) + '">' + li + '</ol></span>';
    }
    function chip(s, o) {
        return '<span class="chip">' + esc(kit().shortLabel(o.names[s.pkey] || s.pkey || '')) + '</span>';
    }
    function taskText(s, now) {
        if (s.task) return esc(s.task);
        var t = ms(s.started);
        return esc(loc('lv.untitled', '未命名 · {t} 開始', { t: now - t < 864e5 ? when(t).slice(6) : when(t) }));
    }
    function peek(s) {
        var k = kit(), L = [];
        if (s.stage) L.push([loc('lv.stage', '這站'), esc(s.stage)]);
        if (s.model) L.push([loc('lv.model', '模型'), esc(k.modelLabel(k.modelKey(s.model)))]);
        L.push([loc('lv.cost', '花費'), esc(loc('lv.costSplit', '主 {m} · 派工 {a}', { m: k.usd(s.usd || 0, true), a: k.usd(s.agentUsd || 0, true) }))]);
        L.push([loc('lv.started', '開始'), when(ms(s.started))]);
        L.push([loc('lv.last', '最後動靜'), when(lastOf(s))]);
        L.push(['session', esc(String(s.id).slice(0, 8))]);
        return '<dl>' + L.map(function (l) { return '<dt>' + l[0] + '</dt><dd>' + l[1] + '</dd>'; }).join('') + '</dl>';
    }
    // What runs under a confirmed-live session now: the stage agent in flight
    // (`inflight`, while it names the current stage) and every subagent
    // `runningAgents` in lib/usage.js reads as mid-turn. The stage agent has a
    // meta.json too, so its id is left out of the subagent rows. Nothing
    // running draws nothing: a row is one line, and "the main session is
    // doing it" on every row would double the page.
    function saShort(d) { return String(d || '').replace(/^[^·:]*·[^:]*:\s*/, ''); }
    function saFamily(a, s) {
        var k = kit(), r = k.family(a.ranModel);
        if (r !== 'other') return r;
        var m = /^(fable|opus|sonnet|haiku)$/.exec(String(a.model || ''));
        if (m) return m[1];
        var d = /^(fable|opus|sonnet|haiku)\b/i.exec(String(a.description || ''));
        return d ? d[1].toLowerCase() : k.family(s.model);
    }
    function subs(s, now) {
        if (s.state !== 'live' || s.unknown) return '';
        var k = kit(), mark = s.inflight && s.inflight.stage === s.stage ? s.inflight : null;
        var list = (s.subagents || []).filter(function (a) { return !mark || a.id !== mark.agentId; });
        if (!mark && !list.length) return '';
        var head = [];
        if (mark) head.push(loc('lv.oneStage', 'stage agent 1 個'));
        if (list.length) head.push(loc('lv.nSubs', 'subagent {n} 個', { n: list.length }));
        var sent = mark && isFinite(mark.at);
        return '<div class="lane-subs sx-subs" data-block="live-subagents"><div class="sa-h"><b>' + loc('lv.runningNow', '現在在跑') + '</b><span>' + head.join(' · ') + '</span></div>'
            + (mark ? '<div class="sa inflight"><span class="sa-type">stage agent</span><span class="chip"><i class="sw" style="background:var(--st-'
                + esc(mark.stage) + ')"></i>' + esc(mark.stage) + '</span><span class="sa-desc">'
                + (sent ? loc('lv.sentAt', '{t} 送出，還沒交回', { t: when(mark.at).slice(6) }) : loc('lv.notBack', '還沒交回'))
                + '</span><span class="sa-for">' + (sent ? k.mins(now - mark.at) : '') + '</span></div>' : '')
            + list.map(function (a) {
                var fam = saFamily(a, s), type = a.agentType || 'agent', key = a.ranModel ? k.modelKey(a.ranModel) : 'other';
                return '<div class="sa"><span class="sa-type" title="' + esc(type) + '">' + esc(type) + '</span>'
                    + '<span class="chip"><i class="sw" style="background:var(--m-' + fam + ')"></i>'
                    + (key !== 'other' ? esc(k.modelLabel(key)) : fam) + (a.effort ? ' · ' + esc(a.effort) : '') + '</span>'
                    + '<span class="sa-desc" title="' + esc(a.description || '') + '">' + esc(saShort(a.description)) + '</span>'
                    + '<span class="sa-for">' + k.mins(now - a.startedAt) + '</span></div>';
            }).join('') + '</div>';
    }
    // station-102 (neighbour-notify design §D; mockup blocks wait-mark and
    // waited-mark): one line under a running row, beside live-subagents. The
    // waiter says whom it waits on, why and since when; the one waited on says
    // how many, and names the first two from the same sessions. A broken wait
    // never reaches here: lib/station.js reads it through registry.waitersOn,
    // which drops a wait.js that has gone.
    var HOURGLASS = '<svg class="ico sx-wl-i" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"'
        + ' stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/>'
        + '<path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>';
    var WUSER = '<svg class="ico sx-wl-i" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"'
        + ' stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>';
    function id8(id) { return String(id || '').slice(0, 8); }
    function jumpLink(id, label) {
        return '<a class="sx-wl-to" href="#row-' + esc(id8(id)) + '" data-action="jump-waited" title="' + esc(label) + '"'
            + ' aria-label="' + esc(loc('lv.waitJump', '跳到 {task}', { task: label })) + '">' + esc(label) + '</a>';
    }
    function waitMark(s) {
        var w = s.waiting;
        if (!w || !w.session) return '';
        var to = w.task || id8(w.session), at = ms(w.since), t = isFinite(at) ? when(at).slice(6) : '';
        var why = w.why ? (t ? loc('lv.waitWhyAt', '（{why}，{t} 起）', { why: w.why, t: t }) : loc('lv.waitWhy', '（{why}）', { why: w.why }))
            : t ? loc('lv.waitAt', '（{t} 起）', { t: t }) : '';
        return '<div class="lane-subs sx-subs sx-wl" data-block="wait-mark"><div class="sa-h">' + HOURGLASS + '<b>' + esc(loc('lv.waitOn', '等')) + '</b>'
            + jumpLink(w.session, to) + (why ? '<span class="sx-wl-why" title="' + esc(why) + '">' + esc(why) + '</span>' : '') + '</div></div>';
    }
    function waitedMark(s, o) {
        var n = s.waitedBy || 0;
        if (!n) return '';
        var id = String(s.id), list = (o.all || []).filter(function (x) { return x.waiting && x.waiting.session === id; });
        var shown = list.slice(0, 2), rest = list.length - shown.length;
        return '<div class="lane-subs sx-subs sx-wl" data-block="waited-mark"><div class="sa-h">' + WUSER
            + '<b>' + esc(loc('lv.waitedBy', '有 {n} 個 session 在等你', { n: n })) + '</b>'
            + (shown.length ? '<span class="sx-wl-list">' + shown.map(function (x) { return jumpLink(x.id, x.task || id8(x.id)); }).join('')
                + (rest > 0 ? '<span class="more" title="' + esc(loc('lv.waitMore', '另 {n} 個在等', { n: rest })) + '">+' + rest + '</span>' : '') + '</span>' : '')
            + '</div></div>';
    }
    // A mark's link: scroll to the other row and focus it without touching
    // location.hash — #row-… is no route, and the router would redraw. A row
    // not on the page (the one waited on may sit under 可能停了) moves nothing.
    function jump(a, e) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        var id = String(a.getAttribute('href') || '').replace(/^#/, '');
        var box = id && typeof doc.getElementById === 'function' ? doc.getElementById(id) : null;
        if (!box) return;
        var link = typeof box.querySelector === 'function' ? box.querySelector('a.sxr') : null;
        if (typeof box.scrollIntoView === 'function') box.scrollIntoView({ block: 'center' });
        if (link && typeof link.focus === 'function') link.focus({ preventScroll: true });
        if (box.classList) { box.classList.remove('sx-land'); void box.offsetWidth; box.classList.add('sx-land'); }
    }
    function row(s, kind, o) {
        var k = kit(), id8 = esc(String(s.id).slice(0, 8)), c = k.cost(s);
        var a = '<a class="hm-lv sxr' + (kind === 'stop' ? ' gone' : '') + '" href="' + esc(k.sessionHash(s.id)) + '" aria-describedby="pk-' + id8 + '">'
            + glyph(s, kind)
            + '<span class="hm-lv-p">' + chip(s, o) + (o.badges ? badge(s, o) : '') + rc(s.bridge) + '</span>'
            + '<span class="hm-lv-t' + (s.task ? '' : ' un') + '">' + taskText(s, o.now) + '</span>'
            + roadmap(s)
            + '<span class="sx-usd' + (c ? '' : ' z') + '">' + k.usd(c, true) + '</span>'
            + '<span class="hm-lv-r">' + since(lastOf(s), o.now) + '</span>'
            + '<div class="sx-pk" id="pk-' + id8 + '" role="tooltip">' + peek(s) + '</div></a>';
        // The clear control sits beside the link, never inside it: a form in an <a> is invalid and a click would follow the link.
        if (kind === 'stop') return o.clear ? '<div class="lv-row">' + a + '<div class="lv-row-clear">' + o.clear(s) + '</div></div>' : a;
        var marks = waitMark(s) + waitedMark(s, o), sub = subs(s, o.now) + marks;
        // Only a row with a mark carries an id: it is what a mark on the other row jumps to.
        return sub ? '<div class="sx-wsubs"' + (marks ? ' id="row-' + id8 + '"' : '') + '>' + a + sub + '</div>' : a;
    }
    // Which fold is open, by group, so the poll's redraw keeps it open.
    var openUn = {}, bound = false;
    function bind() {
        if (bound || !doc || typeof doc.addEventListener !== 'function') return;
        bound = true;
        doc.addEventListener('click', function (e) {
            var t = e.target, sm = t && typeof t.closest === 'function' ? t.closest('summary[data-lv-sum]') : null;
            if (sm && sm.parentNode) openUn[sm.getAttribute('data-lv-sum')] = !sm.parentNode.open;
            var jw = t && typeof t.closest === 'function' ? t.closest('[data-action="jump-waited"]') : null;
            if (jw) { jump(jw, e); return; }
            var rb = t && typeof t.closest === 'function' ? t.closest('[data-ic-retry]') : null;
            if (rb) { retrying(rb); return; }
            // The 帳號 seg and 看全部帳號: pick, redraw, and keep the focus on what is picked.
            var b = t && typeof t.closest === 'function' ? t.closest('[data-lv-acct]') : null;
            if (!b || b.disabled) return;
            acct = b.getAttribute('data-lv-acct') || '';
            if (!redraw) return;
            redraw();
            var again = typeof doc.querySelector === 'function' ? doc.querySelector('[data-key="lv-acct-' + (acct || 'all') + '"]') : null;
            if (again && typeof again.focus === 'function') again.focus();
        });
        // Keyboard focus shows the peek (live-page.css); Esc hides it by giving the focus up.
        doc.addEventListener('keydown', function (e) {
            var a = doc.activeElement;
            if (e.key === 'Escape' && a && typeof a.matches === 'function' && a.matches('a.sxr')) a.blur();
        });
    }
    // Named rows by last move, then the unnamed: one is a row, more fold into "N 個未命名".
    function rowsOf(list, kind, o) {
        var k = kit();
        var named = list.filter(function (s) { return s.task; }).sort(byLast);
        var un = list.filter(function (s) { return !s.task; }).sort(byLast);
        var out = named.map(function (s) { return row(s, kind, o); }).join('');
        if (un.length === 1) return out + row(un[0], kind, o);
        if (!un.length) return out;
        var head = un[0], sum = un.reduce(function (n, s) { return n + k.cost(s); }, 0);
        var one = un.every(function (s) { return s.pkey === head.pkey; });
        return out + '<details class="sx-un" data-lv-un="' + kind + '"' + (openUn[kind] ? ' open' : '') + '>'
            + '<summary class="hm-lv sxr' + (kind === 'stop' ? ' gone' : '') + '" data-lv-sum="' + kind + '">' + glyph(head, kind)
            + '<span class="hm-lv-p">' + (one ? chip(head, o) : '') + '</span>'
            + '<span class="hm-lv-t un">' + loc('lv.unnamed', '{n} 個未命名', { n: un.length }) + CHEV + '</span>'
            + '<span class="sx-rm"><span class="sx-n" aria-hidden="true">–</span></span>'
            + '<span class="sx-usd' + (sum ? '' : ' z') + '">' + k.usd(sum, true) + '</span>'
            + '<span class="hm-lv-r">' + since(lastOf(head), o.now) + '</span></summary>'
            + '<div class="sx-sub">' + un.map(function (s) { return row(s, kind, o); }).join('') + '</div></details>';
    }
    // plan-handover design §1: 今日攔截, the last row of 等你回答 — today's count from
    // lib/station.js gateSummary (`gates.todayIntercepts`, `gates.interceptsError`).
    // No link: no session list shows intercepts, so a click would find nothing there.
    function todayRow(o) {
        var g = o.gates || {}, n = g.todayIntercepts, label = loc('lv.icToday', '今日攔截');
        if (g.interceptsError) {
            var again = loc('lv.icRetry', '重新讀取日誌');
            return '<div class="sx-icpt err" data-block="today-intercepts" data-state="error" role="alert"><span class="l">' + label + '</span>'
                + '<span class="sx-icpt-why"><b>' + loc('lv.icErr', '今天的攔截日誌讀不到。') + '</b>' + esc(g.interceptsError) + ' ' + loc('lv.icErrWhy', '數字先不顯示；修好後再重新讀取。') + '</span>'
                + (o.serve ? '<button type="button" class="btn ic-retry" data-ic-retry="1">' + again + '</button>'
                    : '<button type="button" class="btn ic-retry" data-ic-retry="1" disabled title="' + esc(loc('lv.icOff', 'serve 已停，連上後才能重新讀取')) + '">' + again + '</button>') + '</div>';
        }
        if (typeof n !== 'number' || !isFinite(n)) {
            return '<div class="sx-icpt" data-block="today-intercepts" data-state="loading" role="status" aria-label="' + esc(loc('lv.icLoading', '讀取今日攔截')) + '"><span class="l">' + label + '</span><i class="ic-skn" aria-hidden="true"></i></div>';
        }
        if (!n) return '<div class="sx-icpt" data-block="today-intercepts" data-state="empty"><span class="l">' + loc('lv.icNone', '今日沒有攔截') + '</span></div>';
        return '<div class="sx-icpt" data-block="today-intercepts" data-state="count"><span class="l">' + label + '</span><b class="ic-today-n">' + Number(n).toLocaleString('en-US') + '</b></div>';
    }
    // 重新讀取日誌 pressed: disabled and busy until the poll's redraw replaces the row;
    // a button still on the page after 4 s (no redraw came) is given back.
    function retrying(b) {
        if (!b || b.disabled) return;
        var was = b.textContent;
        b.disabled = true;
        b.setAttribute('aria-busy', 'true');
        b.textContent = loc('lv.icRetrying', '重新讀取中…');
        if (w && w.setTimeout) w.setTimeout(function () {
            if (!b.isConnected) return;
            b.disabled = false;
            b.removeAttribute('aria-busy');
            b.textContent = was;
        }, 4000);
    }
    function card(kind, list, o) {
        var k = kit(), n = list.length;
        var ico = kind === 'wait' ? 'gate' : kind === 'run' ? 'bot' : 'timer';
        var none = kind === 'wait' ? loc('lv.noGate', '沒有 gate 在等你') : kind === 'run' ? loc('lv.noRun', '沒有 session 在跑') : loc('lv.noStop', '沒有看起來停了的');
        return '<section class="dcard sx-' + kind + (n ? '' : ' sx-none') + '" data-block="live-' + kind + '" aria-label="' + esc(title(kind)) + '">'
            + '<div class="dcard-h">' + k.icon(ico) + '<b>' + title(kind) + '</b>'
            + '<span class="kn' + (!n ? ' z' : kind === 'wait' ? ' wait' : '') + '">' + n + '</span>'
            + (n ? '' : '<span class="sp"></span><span class="sx-hnote' + (kind === 'wait' ? ' ok' : '') + '" role="status">' + (kind === 'wait' ? k.icon('check') : '') + none + '</span>')
            + '</div>' + (n ? '<div class="dlist">' + rowsOf(list, kind, o) + '</div>' : '') + (kind === 'wait' ? todayRow(o) : '') + '</section>';
    }
    // station-57: running sessions no registry lists (lib/station.js
    // `unregisteredOf`), newest first. The label is the session's own name, or
    // the last folder of its cwd; `via` says how it was started. Only a row with
    // no name is drawn dimmed (station-58).
    function lastFolder(p) { return String(p || '').split(/[\\/]/).filter(Boolean).pop() || ''; }
    function unreg(S) {
        var VIA = { 'claude-desktop': 'Desktop', cli: 'CLI' };
        return ((S && S.unregistered) || []).slice().sort(function (a, b) { return (b.started || 0) - (a.started || 0); }).map(function (u) {
            var tail = lastFolder(u.cwd) || u.id;
            return { id: u.id, name: u.name || '', label: u.name || tail, via: VIA[u.entrypoint] || u.entrypoint || '', cwd: u.cwd, status: u.status, bridge: Boolean(u.bridge), started: u.started, accountId: u.accountId || null };
        });
    }
    // RC: Remote Control attached to the session; nothing when it is not.
    function rc(on) {
        if (!on) return '';
        var t = loc('lv.rc', 'Remote Control 連著');
        return '<span class="lv-rc" data-block="live-rc" title="' + esc(t) + '"><i class="dot live" aria-hidden="true"></i>RC'
            + '<span class="hm-sr">, ' + esc(t) + '</span></span>';
    }
    // An unregistered row is not a link: no registry, so no session page to open.
    function unregRow(u, o) {
        var busy = u.status === 'busy';
        return '<div class="hm-lv sxu">'
            + '<span class="lv-mk ' + (busy ? 'busy' : 'idle') + '" aria-hidden="true"></span>'
            + '<span class="hm-lv-p"><span class="lv-ent">' + esc(u.via) + '</span>' + (o.badges ? badge(u, o) : '') + rc(u.bridge) + '</span>'
            + '<span class="hm-lv-t' + (u.name ? '' : ' un') + '">' + esc(u.label) + '</span>'
            + '<span class="lv-cwd" title="' + esc(u.cwd || '') + '">' + esc(u.cwd || '') + '</span>'
            + '<span class="lv-st' + (busy ? ' busy' : '') + '">' + (busy ? loc('lv.busy', '忙碌') : loc('lv.idle', '閒置')) + '</span>'
            + '<span class="hm-lv-r">' + loc('lv.since', '開始 {t}', { t: since(u.started, o.now) }) + '</span>'
            + '</div>';
    }
    // Not drawn when no unregistered session is open; kept with its header, a 0 and one line
    // when the account filter leaves it empty, so the group does not vanish under a pick.
    function unregCard(list, o, total) {
        if (!total) return '';
        var t = loc('lv.unreg', '未登記');
        return '<section class="dcard sx-unreg" data-block="live-unreg" aria-label="' + esc(t) + '">'
            + '<div class="dcard-h">' + kit().icon('sessions') + '<b>' + t + '</b><span class="kn' + (list.length ? '' : ' z') + '">' + list.length + '</span>'
            + '<span class="sp"></span><span class="sx-hnote" title="' + esc(loc('lv.unregWhy', '沒跑過 /fankeel 的，或 fankeel 裡已結束、仍掛著 Remote Control 的')) + '">' + loc('lv.unregNote', '還開著、fankeel 沒在追的 session') + '</span></div>'
            + (list.length ? '<div class="dlist">' + list.map(function (u) { return unregRow(u, o); }).join('') + '</div>'
                : '<p class="lv-unreg-none" role="status">' + esc(loc('lv.unregNone', '這個帳號沒有未登記的 session')) + '</p>') + '</section>';
    }
    function page(S, o) {
        o = o || {};
        bind();
        redraw = typeof o.redraw === 'function' ? o.redraw : null;
        var names = acctNames(S);
        var all = (S && S.sessions) || [], g = groups(all), n = g.wait.length + g.run.length + g.stop.length;
        var un = unreg(S), open = g.wait.concat(g.run, g.stop, un);
        var known = open.some(function (x) { return x.accountId; });
        var list = known ? accounts(open, names) : [];
        var shown = list.filter(function (a) { return a.n > 0; }).length >= 2;
        var pick = shown && list.some(function (a) { return a.id === acct; }) ? acct : '';
        // A pick the page cannot show is dropped, or it comes back unasked when its account reopens.
        acct = pick;
        var keep = function (x) { return !pick || idOf(x) === pick; };
        var opt = { names: o.names || {}, now: isFinite(o.now) ? o.now : Date.now(), clear: o.clear, acctNames: names, badges: known,
            gates: (S && S.gates) || {}, serve: Boolean(o.serve), all: all };
        return '<div class="sxp" data-block="live-page">'
            + '<div class="phead khead sxh" data-block="live-head"><nav class="subtabs" aria-label="Sessions">'
            + '<a href="#/live" aria-current="page">' + loc('lv.live', '進行中') + '<b class="kn">' + n + '</b></a>'
            + '<a href="#/sessions">' + loc('lv.all', '全部') + '<b class="kn">' + all.length + '</b></a></nav>' + (shown ? filterHtml(list, pick, opt) : '') + '</div>'
            + card('wait', g.wait.filter(keep), opt) + card('run', g.run.filter(keep), opt) + card('stop', g.stop.filter(keep), opt)
            + unregCard(un.filter(keep), opt, un.length) + '</div>';
    }

    var api = { idOf: idOf, page: page, groups: groups, unreg: unreg, todayRow: todayRow, EN: EN };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (w) w.FK_LIVE = api;
}(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null));
