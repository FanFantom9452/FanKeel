'use strict';
// assets/station/session-page.js — the session page, #/s/<id> (design
// 2026-10-21-station-redesign §4; mockup route-session.html, blocks
// session-head, session-tabs, session-run, session-landed): the head's task,
// project chip and three bars, the tabs 經過 / 派工 / 對話 with 關卡 only
// while a gate waits, 經過 as one row a stage on two shared scales, and the
// landed card when the session's plan has tasks. 派工 is session-dispatch.js
// and 對話 session-talk.js. Every figure sits in a tooltip (tip.js) on the
// one segment it belongs to. Loaded before station.js, whose router calls page().
(function (w, doc) {
    var EN = {
        'spage.work': 'Working',
        'spage.wait': 'Waiting on you',
        'spage.share': '{p} of it',
        'spage.time': 'Time',
        'spage.cost': 'Cost',
        'spage.disp': 'Dispatch',
        'spage.main': 'Main session',
        'spage.agents': 'Agents',
        'spage.nAgents': '{n} agents',
        'spage.unnamed': '(unnamed)',
        'spage.live': 'Running',
        'spage.stale': 'May have stopped',
        'spage.down': 'Done',
        'spage.tabs': 'Tabs',
        'spage.tabRun': 'Timeline',
        'spage.tabDisp': 'Dispatch',
        'spage.tabTalk': 'Talk',
        'spage.tabCard': 'Task card',
        'spage.cd': 'Task card',
        'spage.cdMin': '{m} min',
        'spage.cdHour': '{h} h',
        'spage.cdHourMin': '{h} h {m} min',
        'spage.cdSpan': '{a} to {b}',
        'spage.cdStops': '{n} stages',
        'spage.cdTotal': '{d} in all',
        'spage.cdIc': '{n} intercepts on the way',
        'spage.cdNoIc': 'No intercepts on the way',
        'spage.cdSplit': ' tasks split out',
        'spage.cdNoSplit': ' tasks: known after plan',
        'spage.cdCommits': ' commits',
        'spage.cdFiles': ' files changed',
        'spage.cdOff': 'Opens once serve is running',
        'spage.cdNoRep': 'This stage has not written its report yet',
        'spage.cdReport': 'Report',
        'spage.cdRepAria': 'Report: reopen the {st} report',
        'spage.cdAnsFile': 'Answer file',
        'spage.cdAnsAria': 'Answer file: reopen the {st} gate answer',
        'spage.cdFull': 'Show all',
        'spage.cdLess': 'Collapse',
        'spage.cdMore': '{n} more answers',
        'spage.cdNoGate': 'No gate yet',
        'spage.cdRun': 'Running',
        'spage.cdNoCm': 'No commit yet',
        'spage.cdNoCmWhy': 'Once build starts committing, they are listed here newest first.',
        'spage.cdMoreCm': 'Show the other {n} commits',
        'spage.cdNoFiles': 'No file changed yet',
        'spage.cdNoFilesWhy': 'Once commits come in, the changed files are listed by directory.',
        'spage.cdRoot': '(root)',
        'spage.cdNFiles': '{n} files',
        'spage.cdLoading': 'Reading the task card',
        'spage.cdErr': 'The task\'s records could not be read.',
        'spage.cdRetry': 'Read again',
        'spage.cdRetryOff': 'serve has stopped; reconnect to read the records again',
        'spage.cdUsdPart': 'Leaves out {n} stages whose cost is unknown',
        'spage.cdMinPart': 'Leaves out {n} stages whose time is unknown',
        'spage.cdStage': 'Stage',
        'spage.cdDurCol': 'Time',
        'spage.cdAnsCol': 'Gate answer',
        'spage.cdSum': 'Total',
        'spage.cdAsk': 'Asked',
        'spage.cdDecide': 'Decided',
        'spage.cdNoDecide': 'Nothing yet: written here once the design gate is answered.',
        'spage.cdEach': 'Each stage',
        'spage.cdFilesH': 'Files changed',
        'spage.gate': 'Gate',
        'spage.run': 'Timeline',
        'spage.axis': 'Each stage on one scale',
        'spage.stageCost': 'Cost',
        'spage.rest': 'Other',
        'spage.restWhy': 'Spent outside any timed stage',
        'spage.evOut': 'Dispatched',
        'spage.evGate': 'Question',
        'spage.evCommit': 'commit {sha}',
        'spage.evPass': 'Tests passed',
        'spage.evFail': 'Tests failed',
        'spage.evYou': 'You said',
        'spage.noEvents': 'No events recorded in this stage',
        'spage.loading': 'Reading the detail…',
        'spage.noDetail': 'This machine has no transcript for this session',
        'spage.noStages': 'No stage was timed',
        'spage.landed': 'Landed',
        'spage.allTasks': 'All tasks',
        'spage.done': 'Done',
        'spage.notDone': 'Not done',
        'spage.close': 'Close',
        'spage.tc': 'Cost per turn',
        'spage.tcUsd': 'USD per turn',
        'spage.tcMed': 'median of 15 turns',
        'spage.tcMark': 'compaction: tokens before → after',
        'spage.tcAria': 'Context and USD per turn on one time axis',
        'spage.tcLead': 'The longer the context, the more each turn costs; it drops the moment a compaction lands.',
        'spage.tcLeadAB': ' Median turn before a compaction {b}, after it {a}.',
        'spage.tcOne': 'One turn: context {ctx}, this turn {usd}. Too few turns to show how cost follows context.',
        'spage.tcNoAfter': 'No turn came after the compaction to compare.',
        'spage.tcNone': 'This session never compacted.',
        'spage.tcGrow': ' Context grew from {a} to {b}; the median turn went from {f} over the first 10 turns to {l} over the last 10.',
        'spage.tcN1': '{n} compaction',
        'spage.tcN': '{n} compactions',
        'spage.tcLastOnly': ' (no turn after the last one)',
        'spage.tcNoCompact': 'No compaction',
        'spage.tcDrop': 'Turn cost after a compaction down {p} on average',
        'spage.tcTop': 'Costliest turn {usd} (turn {n})',
        'spage.tcTopRebuild': 'Costliest turn {usd} (turn {n}, rebuilding the cache after a compaction)',
        'spage.tcThis': 'This turn {usd}',
        'spage.tcTurns': '{n} turns',
        'spage.tcDown': ', over 240 points, downsampled keeping the peaks',
        'spage.tcGaps': '; {n} stretches over 30 minutes with no turn, where the line breaks',
        'spage.tcTable': 'Each compaction',
        'spage.tcHow': 'Drop = the median turn cost of the 10 turns before against turns 2-11 after; the first turn after rebuilds the cache and is left out',
        'spage.tcWhen': 'Time',
        'spage.tcBefore': '10 before',
        'spage.tcAfter': '10 after',
        'spage.tcDropCol': 'Drop',
        'spage.tcTrigger': 'Trigger',
        'spage.tcManual': 'manual',
        'spage.tcAuto': 'auto',
        'spage.tcMarkTip': 'Compaction {j} · {at}',
        'spage.tcMarkLast': 'Compaction {j} · last line · {at}',
        'spage.tcNoTurnAfter': 'no turn after it',
        'spage.tcCmp': 'Turn {b} → {a}, down {p}',
        'spage.tcNoCmp': 'No turn after it to compare',
        'spage.tcOver': 'Turn {n} is off the scale',
        'spage.tcTurnAt': 'Turn {n} · {at}',
        'spage.tcThisTurn': 'This turn {usd}, median of 15 {med}',
        'spage.tcHit': 'Pointer or left/right keys walk the turns',
        'spage.tcSpan': '{span} in all',
        'spage.ic': 'Intercepts',
        'spage.icUnit': 'times',
        'spage.icRules': '{n} rules',
        'spage.icSpan': ' · {a} to {b}',
        'spage.icN': 'Count',
        'spage.icDist': 'Outcomes',
        'spage.icRecent': 'Latest {n}',
        'spage.icNewest': 'newest first',
        'spage.icOf': '{n} in all, newest first',
        'spage.icNone': 'No intercepts',
        'spage.icNoneWhy': 'This lists the count by hook and rule, and the last 10 commands a hook stopped. A hook writes one line each time it stops a tool call; this session has none so far.',
        'spage.icErr': 'The intercept log could not be read.',
        'spage.icErrWhy': 'Intercepts in it are not counted; the rest of the timeline is as usual.',
        'spage.icRetry': 'Read the log again',
        'spage.icRetrying': 'Reading again…',
        'spage.icOff': 'serve has stopped; reconnect to read again',
        'spage.icLoading': 'Reading the intercept log…',
        'spage.pane': 'Pane',
        'spage.pnStatic': 'The Pane is read only on a served station: it writes a file on each update, and a static page does not read it again.',
        'spage.pnLoading': 'Reading the Pane…',
        'spage.pnNone': 'No Pane file yet',
        'spage.pnNoneWhy': 'It is written each time the Pane redraws while this session has a task.',
        'spage.pnAway': 'Away · since {at}',
        'spage.pnPassed': 'Gates passed on a pre-answer',
        'spage.pnStopped': 'Commands stopped for you',
        'spage.pnAt': 'Updated {at}',
    };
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
    function num(v) { return typeof v === 'number' && isFinite(v); }
    // A segment's tooltip: one label, at most two values (tip.js). Without
    // tip.js the segment still takes focus and says the same in its title.
    function tip(label, vals) {
        var v = (vals || []).filter(function (x) { return x !== null && x !== undefined && x !== ''; }).map(String).slice(0, 2);
        var T = w && w.FK_TIP;
        return T ? T.attr(String(label), v) : ' tabindex="0" title="' + esc([label].concat(v).join(' · ')) + '"';
    }
    function pct(n, d) { return d > 0 ? Math.round(n / d * 100) + '%' : '0%'; }
    function hm(ms) {
        var d = new Date(ms);
        return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }
    function clip(t, n) { var s = String(t || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
    // One flex segment of a bar, `v` in `unit` ('ms' or 'usd'), its tooltip
    // the amount and its share of `all`; nothing when `v` is 0.
    function seg(cls, unit, v, all, label) {
        var k = kit();
        return v ? '<i class="' + cls + '" style="flex:' + v + '" data-' + unit + '="' + v + '"'
            + tip(label, [unit === 'ms' ? k.mins(v) : k.usd(v, true), loc('spage.share', '佔 {p}', { p: pct(v, all) })]) + '></i>' : '';
    }

    var LETTER = { fable: 'F', opus: 'O', sonnet: 'S', haiku: 'H', other: '?' };
    function fam(model) { var f = kit().family(model); return has(LETTER, f) ? f : 'other'; }

    // The stages the registry timed, in the order entered: the window, the
    // gate waits inside it (`waited`, never more than the window), the rest of
    // it as 做事, and what the stage cost (main and agents together). `paid` is
    // that cost as the registry has it, null when no model of the stage was
    // priced: the bars read an unknown as 0, the 任務卡 says it is unknown.
    function stagesOf(s) {
        return ((s && s.stages) || []).filter(function (g) { return num(g.from) && num(g.to) && g.to >= g.from; }).map(function (g) {
            var span = g.to - g.from, wait = Math.min(span, num(g.waited) && g.waited > 0 ? g.waited : 0);
            return { stage: g.stage, from: g.from, to: g.to, span: span, wait: wait, work: span - wait, usd: num(g.usd) && g.usd > 0 ? g.usd : 0,
                paid: num(g.usd) ? g.usd : null };
        });
    }
    // The registry keeps a stage's first and last touch only, so a backtrack
    // (build, verify, build, verify) leaves windows that overlap: of those
    // holding `t`, the stage entered most recently is the one running then. A
    // re-entered earlier stage therefore reads as the later one, because
    // registry.clock keeps only first and last touch (the registry's own
    // convention, lib/registry.js:469 and windowsFrom at :593).
    function stageOf(stages, t) {
        if (!num(t)) return null;
        var at = null;
        for (var i = 0; i < stages.length; i++) {
            var g = stages[i];
            if (t >= g.from && t <= g.to && (!at || g.from > at.from)) at = g;
        }
        return at ? at.stage : null;
    }
    // When an agent began: its first request, else when its dispatch went out.
    function agentAt(x, r) {
        if (num(r.from)) return r.from;
        var d = x && x.dispatches && num(r.disp) ? x.dispatches[r.disp] : null;
        return d && num(d.out) ? d.out : NaN;
    }
    // A skeleton is block markup, so it replaces the <p> rather than sitting inside it.
    function detailBlock(s, cls) {
        if (s.hasDetail && window.FK_STALK && window.FK_STALK.skel) return window.FK_STALK.skel(loc('spage.loading', '讀取細節…'), 'detail');
        return '<p class="' + cls + '">' + detailNote(s) + '</p>';
    }
    function detailNote(s) {
        return s.hasDetail ? loc('spage.loading', '讀取細節…') : loc('spage.noDetail', '這台機器上沒有這個 session 的 transcript');
    }

    // ---- the head ----
    function glyph(s) {
        var k = kit(), route = s.route || [], at = route.indexOf(s.stage);
        var state = function (st) { var i = route.indexOf(st); return i < 0 ? null : i < at ? 'done' : i === at ? 'now' : 'todo'; };
        return k.keelGlyph({ cls: 'prog' + (s.state === 'live' && !s.gateAt ? ' live' : ''), seg: function (i) { return state(k.ROUTE[i]); },
            edge: state('land'), c: at >= 0 ? 'var(--st-' + esc(s.stage) + ')' : '' });
    }
    function timeBar(st) {
        var work = 0, wait = 0;
        st.forEach(function (g) { work += g.work; wait += g.wait; });
        var all = work + wait;
        if (!all) return '<span class="sv-bar sv-time none"></span>';
        return '<span class="sv-bar sv-time">' + seg('wk', 'ms', work, all, loc('spage.work', '做事'))
            + seg('wt', 'ms', wait, all, loc('spage.wait', '等你回答')) + '</span>';
    }
    function costBar(s) {
        var main = s.usd || 0, ag = s.agentUsd || 0, all = main + ag;
        if (!(all > 0)) return '<span class="sv-bar sv-cost none"></span>';
        return '<span class="sv-bar sv-cost">' + seg('m', 'usd', main, all, loc('spage.main', '主 session'))
            + seg('a', 'usd', ag, all, loc('spage.agents', '派工')) + '</span>';
    }
    // Every agent the session brought back, one segment a model family sized by
    // how many (tune r-0076: 67 pips in one row ran past the card); each agent is
    // still one click away on 派工.
    var FAMS = ['fable', 'opus', 'sonnet', 'haiku', 'other'];
    function dispBar(x) {
        var n = {}, total = 0;
        ((x && x.rows) || []).forEach(function (r) { var f = fam(r.model); n[f] = (n[f] || 0) + 1; total++; });
        if (!total) return { n: 0, html: '<span class="sv-bar sv-disp none"></span>' };
        return { n: total, html: '<span class="sv-bar sv-disp">' + FAMS.filter(function (f) { return n[f]; }).map(function (f) {
            return '<i style="flex:' + n[f] + ';background:var(--dx-' + f + ')"'
                + tip(f, [loc('spage.nAgents', '{n} 個 agent', { n: n[f] }), loc('spage.share', '佔 {p}', { p: pct(n[f], total) })]) + '></i>';
        }).join('') + '</span>' };
    }
    function stateChip(s) {
        var t = s.state === 'live' ? loc('spage.live', '執行中') : s.state === 'stale' ? loc('spage.stale', '可能停了') : loc('spage.down', '收工');
        return '<span class="ss-st ' + esc(s.state || 'down') + '">' + t + '</span>';
    }
    function head(s, x, o) {
        var k = kit(), names = o.names || {};
        return '<section class="dcard gt-head" data-block="session-head">' + glyph(s)
            + '<div class="gt-id"><div class="sh-tl"><h1 class="gt-task">' + esc(s.task || loc('spage.unnamed', '（未命名）')) + '</h1>'
            + '<a class="sh-proj" href="' + k.projectHash(s.pkey) + '">' + esc(names[s.pkey] || s.project || s.pkey) + '</a>' + stateChip(s) + '</div></div>'
            + '<div class="sh-viz">'
            + '<div class="sv" data-block="session-head-time"><span class="sv-l">' + loc('spage.time', '時間') + '</span>' + timeBar(stagesOf(s)) + '</div>'
            + '<div class="sv" data-block="session-head-cost"><span class="sv-l">' + loc('spage.cost', '花費') + '</span>' + costBar(s) + '</div>'
            + (function (d) {
                return '<div class="sv" data-block="session-head-dispatch"><a class="sv-l" href="' + k.sessionHash(s.id, 'dispatch') + '">' + loc('spage.disp', '派工')
                    + (d.n ? ' <b class="sv-n">' + d.n + '</b>' : '') + '</a>' + d.html + '</div>';
            }(dispBar(x)))
            + '</div></section>';
    }
    function tabs(s, tab, serve) {
        var k = kit();
        var list = [['timeline', loc('spage.tabRun', '經過')], ['dispatch', loc('spage.tabDisp', '派工')], ['talk', loc('spage.tabTalk', '對話')], ['card', loc('spage.tabCard', '任務卡')]];
        var gate = s.gateAt ? '<a class="out" data-block="session-gate-link" href="' + (serve ? '/f/' + encodeURIComponent(s.id) + '/gate' : k.sessionHash(s.id, 'gate')) + '">'
            + k.icon('gate') + loc('spage.gate', '關卡') + '</a>' : '';
        return '<nav class="ss-tabs" data-block="session-tabs" aria-label="' + loc('spage.tabs', '分頁') + '"><div class="subtabs" role="tablist">'
            + list.map(function (t) {
                return '<a href="' + k.sessionHash(s.id, t[0]) + '" role="tab" aria-selected="' + (t[0] === tab ? 'true' : 'false') + '">' + t[1] + '</a>';
            }).join('') + gate + '</div></nav>';
    }

    // ---- 經過 ----
    // What happened inside one stage's window, in order, one mark a thing.
    function chain(g, x) {
        var k = kit();
        var items = (x.events || []).filter(function (e) { return num(e.t) && e.t >= g.from && e.t <= g.to; }).map(function (e) {
            if (e.kind === 'out') return '<li class="ch bot"' + tip(loc('spage.evOut', '派工') + ' · ' + hm(e.t), [e.text, e.agentType || e.alias]) + '>' + k.icon('bot') + '</li>';
            if (e.kind === 'gate') {
                var q = (e.qs || [])[0] || {};
                return '<li class="ch ask"' + tip(loc('spage.evGate', '提問') + ' · ' + hm(e.t), [q.q, q.a]) + '>' + k.icon('gate') + '</li>';
            }
            if (e.kind === 'commit') return '<li class="ch cm"' + tip(loc('spage.evCommit', 'commit {sha}', { sha: e.sha }) + ' · ' + hm(e.t), [e.text]) + '>' + k.icon('commit') + '</li>';
            if (e.kind === 'test') {
                var bad = /fail ([1-9]\d*)/.test(e.text || '');
                return '<li class="ch ' + (bad ? 'bad' : 'ok') + '"' + tip((bad ? loc('spage.evFail', '測試紅') : loc('spage.evPass', '測試綠')) + ' · ' + hm(e.t), [e.text]) + '>' + k.icon(bad ? 'close' : 'check') + '</li>';
            }
            if (e.kind === 'prompt') return '<li class="ch you"' + tip(loc('spage.evYou', '你說') + ' · ' + hm(e.t), [clip(e.text, 120)]) + '><i class="you-dot" aria-hidden="true"></i></li>';
            return '';
        }).join('');
        return items ? '<ol class="rd-ch">' + items + '</ol>' : '<p class="rd-none">' + loc('spage.noEvents', '這站沒有記下的事件') + '</p>';
    }
    // One row a stage: its time on a scale every stage shares, split 做事 /
    // 等你回答, and its cost on a scale every stage shares, split main /
    // agents by where each agent began. What no stage holds is one more row,
    // 其他, so the cost segments add up to the head's total.
    function runCard(s, x) {
        var k = kit(), st = stagesOf(s);
        var top = '<section class="dcard ss-run" data-block="session-run"><div class="dcard-h">' + k.icon('timer') + '<b>' + loc('spage.run', '經過') + '</b>';
        if (!st.length) return top + '</div><p class="tally">' + loc('spage.noStages', '沒有一站有計時') + '</p></section>';
        var by = {};
        if (x) (x.rows || []).forEach(function (r) {
            var at = stageOf(st, agentAt(x, r));
            if (at) by[at] = (by[at] || 0) + (r.usd || 0);
        });
        var staged = st.reduce(function (n, g) { return n + g.usd; }, 0);
        var rest = k.cost(s) - staged;
        var maxT = Math.max.apply(null, st.map(function (g) { return g.span; })) || 1;
        var maxU = Math.max.apply(null, st.map(function (g) { return g.usd; }).concat(rest > 0.005 ? [rest] : [])) || 1;
        var row = function (g) {
            var ag = Math.min(g.usd, by[g.stage] || 0), main = g.usd - ag, name = esc(g.stage);
            var time = '<span class="rd-bar"><span class="rd-seg" style="--w:' + (g.span / maxT * 100).toFixed(3) + '%">'
                + seg('wk', 'ms', g.work, g.span, g.stage + ' · ' + loc('spage.work', '做事'))
                + seg('wt', 'ms', g.wait, g.span, g.stage + ' · ' + loc('spage.wait', '等你回答')) + '</span></span>';
            var cost = g.usd ? '<span class="rd-cost"><span style="--w:' + (g.usd / maxU * 100).toFixed(3) + '%">'
                + seg('m', 'usd', main, g.usd, g.stage + ' · ' + loc('spage.main', '主 session'))
                + seg('a', 'usd', ag, g.usd, g.stage + ' · ' + loc('spage.agents', '派工')) + '</span></span>' : '<span class="rd-cost none"></span>';
            return '<li><details class="rd-stop" data-key="rd-' + name + '" style="--c:var(--st-' + name + ')"><summary class="rd-h"><span class="rd-dot" aria-hidden="true"></span>'
                + '<b class="rd-nm">' + name + '</b>' + time + cost + k.icon('chev') + '</summary>'
                + '<div class="rd-b">' + (x ? chain(g, x) : detailBlock(s, 'rd-none')) + '</div></details></li>';
        };
        var other = rest > 0.005 ? '<li class="rd-mark"><span class="rd-dot" aria-hidden="true"></span><span class="rd-nm">' + loc('spage.rest', '其他') + '</span><span class="rd-bar"></span>'
            + '<span class="rd-cost"><span style="--w:' + (rest / maxU * 100).toFixed(3) + '%"><i class="o" style="flex:1" data-usd="' + rest + '"'
            + tip(loc('spage.rest', '其他'), [k.usd(rest, true), loc('spage.restWhy', '花在沒計時的時段')]) + '></i></span></span><span></span></li>' : '';
        return top + '<span class="gt-hr rd-key"><span><i class="wksw" aria-hidden="true"></i>' + loc('spage.work', '做事') + '</span>'
            + '<span><i class="hatchsw" aria-hidden="true"></i>' + loc('spage.wait', '等你回答') + '</span>'
            + '<span><i class="ksw m" aria-hidden="true"></i>' + loc('spage.main', '主 session') + '</span>'
            + '<span><i class="ksw a" aria-hidden="true"></i>' + loc('spage.agents', '派工') + '</span></span></div>'
            + '<div class="rd-axis" aria-hidden="true"><span class="ax">' + loc('spage.axis', '每站時間 · 同一把尺') + '</span><span class="cx">' + loc('spage.stageCost', '花費') + '</span></div>'
            + '<ol class="rd">' + st.map(row).join('') + other + '</ol></section>';
    }

    // ---- 每輪成本 (token-composition design §2) ----
    // Each request's context and USD (lib/detail.js points[].usd) on one time axis,
    // a mark at every compaction (compacts[]). The drop is the median turn of the 10
    // before against turns 2-11 after: the first turn after rebuilds the cache.
    var GAP_MS = 30 * 60e3;
    function median(a) {
        if (!a.length) return NaN;
        var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1;
        return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
    }
    function niceTop(v) {
        if (!(v > 0)) return 1;
        var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p;
        return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
    }
    // Buckets of the series, each keeping its highest point, as the context curve
    // does past 240 points (assets/station/detail-html.js ctxSection).
    function downsample(pts, max, key) {
        if (pts.length <= max) return pts;
        var out = [], size = pts.length / max;
        for (var b = 0; b < max; b++) {
            var lo = Math.floor(b * size), hi = Math.min(Math.floor((b + 1) * size), pts.length), best = pts[lo];
            for (var i = lo + 1; i < hi; i++) if (pts[i][key] > best[key]) best = pts[i];
            out.push(best);
        }
        return out;
    }
    function money(v) { return '$' + (v >= 0.1 ? v.toFixed(2) : v.toFixed(3)); }
    function tok(v) { return v >= 1e6 ? (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)); }
    function md(ms) { var d = new Date(ms); return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function usdOf(p) { return p.usd; }
    function turnCost(x) {
        var T = ((x && x.points) || []).filter(function (p) { return num(p.t) && num(p.usd); })
            .map(function (p) { return { n: p.n, t: p.t, ctx: p.y, usd: p.usd }; });
        if (!T.length) return null;
        T.forEach(function (p, i) { p.med = median(T.slice(Math.max(0, i - 7), Math.min(T.length, i + 8)).map(usdOf)); });
        var C = ((x && x.compacts) || []).map(function (c, j) {
            var i = 0;
            if (num(c.n)) { while (i < T.length && T[i].n < c.n) i++; } else i = T.length;
            var last = i >= T.length;
            var b = median(T.slice(Math.max(0, i - 10), i).map(usdOf)), after = T.slice(i + 1, i + 11).map(usdOf);
            var a = after.length >= 3 ? median(after) : NaN;
            return { j: j + 1, t: last ? T[T.length - 1].t : num(c.t) ? c.t : T[i].t, at: num(c.t) ? c.t : null,
                pre: num(c.pre) ? c.pre : null, post: num(c.post) ? c.post : last ? null : T[i].ctx, trigger: c.trigger || null,
                idx: i, b: b, a: a, drop: num(a) && b > 0 ? 1 - a / b : NaN, last: last };
        });
        var gaps = 0;
        for (var g = 1; g < T.length; g++) if (T[g].t - T[g - 1].t > GAP_MS) gaps++;
        var top = T.reduce(function (m, p) { return p.usd > m.usd ? p : m; }, T[0]);
        return { T: T, C: C, top: top, rebuild: C.some(function (c) { return !c.last && T[c.idx] === top; }), gaps: gaps };
    }
    function tcLead(M) {
        var T = M.T, ok = M.C.filter(function (c) { return num(c.drop); });
        if (T.length === 1) return loc('spage.tcOne', '只有一輪：context {ctx}，這一輪 {usd}。輪數不夠，看不出每輪成本怎麼隨 context 走。', { ctx: tok(T[0].ctx), usd: money(T[0].usd) });
        if (!ok.length) {
            return (M.C.length ? loc('spage.tcNoAfter', '壓縮之後沒有回合可比。') : loc('spage.tcNone', '這個 session 沒有壓縮。'))
                + loc('spage.tcGrow', 'context 從 {a} 長到 {b}，單輪成本中位數從頭 10 輪的 {f} 到末 10 輪的 {l}。', { a: tok(T[0].ctx),
                    b: tok(Math.max.apply(null, T.map(function (p) { return p.ctx; }))),
                    f: '<b>' + money(median(T.slice(0, 10).map(usdOf))) + '</b>', l: '<b>' + money(median(T.slice(-10).map(usdOf))) + '</b>' });
        }
        return '<b>' + loc('spage.tcLead', 'context 越長，每一輪越貴；壓縮那一刻單輪成本掉下來。') + '</b>'
            + loc('spage.tcLeadAB', '壓縮前 10 輪的單輪中位數 {b}，壓縮後 {a}。', { b: money(median(ok.map(function (c) { return c.b; }))), a: money(median(ok.map(function (c) { return c.a; }))) });
    }
    function tcTally(M) {
        var ok = M.C.filter(function (c) { return num(c.drop); }), s = '<span class="sep">·</span>';
        var avg = ok.length ? ok.reduce(function (n, c) { return n + c.drop; }, 0) / ok.length : NaN;
        var lastOnly = M.C.length && M.C[M.C.length - 1].last, top = '<b>' + money(M.top.usd) + '</b>';
        return (M.C.length ? (M.C.length === 1 ? loc('spage.tcN1', '壓縮 {n} 次', { n: '<b>' + M.C.length + '</b>' }) : loc('spage.tcN', '壓縮 {n} 次', { n: '<b>' + M.C.length + '</b>' })) + (lastOnly ? loc('spage.tcLastOnly', '（最後一次之後沒有回合）') : '')
                : '<b>' + loc('spage.tcNoCompact', '沒有壓縮') + '</b>')
            + (ok.length ? s + loc('spage.tcDrop', '壓縮後單輪成本平均降 {p}', { p: '<b>' + Math.round(avg * 100) + '%</b>' }) : '')
            + s + (M.T.length === 1 ? loc('spage.tcThis', '這一輪 {usd}', { usd: top })
                : M.rebuild ? loc('spage.tcTopRebuild', '最貴一輪 {usd}（回合 {n}，壓縮後重建 cache）', { usd: top, n: M.top.n })
                : loc('spage.tcTop', '最貴一輪 {usd}（回合 {n}）', { usd: top, n: M.top.n }))
            + s + loc('spage.tcTurns', '{n} 輪', { n: M.T.length }) + (M.T.length > 240 ? loc('spage.tcDown', '，超過 240 點，降取樣並保留峰值') : '')
            + (M.gaps ? loc('spage.tcGaps', '；{n} 段超過 30 分鐘沒有回合，線在那裡斷開', { n: M.gaps }) : '');
    }
    function tcTable(M) {
        if (!M.C.length) return '';
        return '<details class="csmore" data-block="turn-cost-table"><summary>' + loc('spage.tcTable', '每次壓縮') + ' <small>'
            + loc('spage.tcHow', '降幅＝壓縮前 10 輪與壓縮後第 2–11 輪的單輪成本中位數相比；壓縮後第一輪要重建 cache，不算') + '</small></summary>'
            + '<div class="tbl-wrap"><table class="t"><thead><tr><th>#</th><th class="wide">' + loc('spage.tcWhen', '時間') + '</th><th class="r">context</th><th class="r">'
            + loc('spage.tcBefore', '前 10 輪') + '</th><th class="r">' + loc('spage.tcAfter', '後 10 輪') + '</th><th class="r">' + loc('spage.tcDropCol', '降幅') + '</th><th class="wide">'
            + loc('spage.tcTrigger', '觸發') + '</th></tr></thead><tbody>'
            + M.C.map(function (c) {
                var at = c.at === null ? c.t : c.at;
                return '<tr><td>' + c.j + '</td><td class="wide">' + md(at) + ' ' + hm(at) + '</td><td class="r">' + (c.pre === null ? '—' : tok(c.pre)) + '→' + (c.post === null ? '—' : tok(c.post)) + '</td>'
                    + '<td class="r">' + (num(c.b) ? money(c.b) : '—') + '</td><td class="r">' + (num(c.a) ? money(c.a) : '—') + '</td><td class="r">' + (num(c.drop) ? Math.round(c.drop * 100) + '%' : '—') + '</td>'
                    + '<td class="wide">' + (c.trigger === 'manual' ? loc('spage.tcManual', '手動') : loc('spage.tcAuto', '自動')) + '</td></tr>';
            }).join('') + '</tbody></table></div></details>';
    }
    // The latest model, the turn under the pointer, whether the pointer is in, whether
    // the zone holds focus, and the one tooltip box: a redraw draws the chart again from TC and puts the
    // hover back where the pointer still is.
    var TC = null, tcCur = -1, tcHot = false, tcFocus = false, tcBox = null, tcKey = null;
    function turnCard(x) {
        var M = turnCost(x), k = kit();
        TC = M;
        if (!M) return '';
        return '<section class="dcard tc" data-block="turn-cost"><div class="dcard-h">' + k.icon('days') + '<b>' + loc('spage.tc', '每輪成本') + '</b>'
            + '<span class="gt-hr tc-key"><span><i style="--c:var(--ctx)"></i>context</span><span><i style="--c:var(--faint)"></i>' + loc('spage.tcUsd', '每輪 USD') + '</span>'
            + '<span><i style="--c:var(--keel)"></i>' + loc('spage.tcMed', '近 15 輪中位數') + '</span><span><i class="mk"></i>' + loc('spage.tcMark', '壓縮：前→後 token') + '</span></span></div>'
            + '<p class="tc-lead">' + tcLead(M) + '</p>'
            + '<div class="tc-chart" data-block="turn-cost-chart"><svg role="img" aria-label="' + loc('spage.tcAria', '每輪 context 與每輪 USD，共用時間軸') + '"></svg></div>'
            + '<p class="tally" data-block="turn-cost-tally">' + tcTally(M) + '</p>' + tcTable(M) + '</section>';
    }
    function tcDrawAll() {
        if (!TC || !doc || !doc.querySelectorAll) return;
        [].forEach.call(doc.querySelectorAll('[data-block="turn-cost"]'), function (el) { tcDraw(el, TC); });
    }
    function tcDraw(el, M) {
        var svg = el.querySelector('.tc-chart svg');
        if (!svg) return;
        var W = Math.max(svg.getBoundingClientRect().width, 200), narrow = W < 520;
        var L = narrow ? 46 : 56, R = 12, TOP = 38, CH = narrow ? 110 : 140, GAP = 22, UH = narrow ? 96 : 120;
        var c0 = TOP, c1 = TOP + CH, u0 = c1 + GAP, u1 = u0 + UH, H = u1 + 26;
        var T = M.T, t0 = T[0].t, t1 = Math.max(T[T.length - 1].t, t0 + 1), single = T.length === 1;
        var X = function (t) { return single ? (L + W - R) / 2 : L + (Math.min(Math.max(t, t0), t1) - t0) / (t1 - t0) * (W - L - R); };
        var cTop = niceTop(Math.max.apply(null, T.map(function (p) { return p.ctx; })) * 1.05);
        var sorted = T.map(usdOf).sort(function (a, b) { return a - b; });
        var p99 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))];
        var uTop = niceTop(Math.max(p99, Math.max.apply(null, T.map(function (p) { return p.med; }))) * 1.05);
        var Yc = function (v) { return c1 - Math.min(v, cTop) / cTop * CH; };
        var Yu = function (v) { return u1 - Math.min(v, uTop) / uTop * UH; };
        var f = function (n) { return n.toFixed(1); };
        var out = '', overs = '';
        var ticks = function (top, y, fmt) {
            var s = '';
            for (var i = 0; i <= 2; i++) {
                var v = top * i / 2;
                s += '<line class="' + (i ? 'grid' : 'base') + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + f(y(v)) + '" y2="' + f(y(v)) + '"/>'
                    + '<text class="axis" x="' + (L - 6) + '" y="' + f(y(v) + 4) + '" text-anchor="end">' + fmt(v) + '</text>';
            }
            return s;
        };
        out += ticks(cTop, Yc, tok) + ticks(uTop, Yu, function (v) { return v ? money(v) : '$0'; });
        // compaction marks; a label takes one of two rows, else leaves its figure to the tooltip and the table
        var rows = [[], []];
        M.C.forEach(function (c) {
            var x = X(c.t), text = (c.pre === null ? '—' : tok(c.pre)) + '→' + (c.post === null ? '—' : tok(c.post));
            out += '<line class="cmk" x1="' + f(x) + '" x2="' + f(x) + '" y1="' + (c0 - 4) + '" y2="' + u1 + '"/>';
            var wd = text.length * 7.4, a = x - wd / 2, anchor = 'middle', tx = x;
            if (a < L) { a = x - 2; anchor = 'start'; tx = x - 2; }
            if (a + wd > W - R) { a = x - wd + 2; anchor = 'end'; tx = x + 2; }
            for (var r = 0; r < 2; r++) {
                if (rows[r].every(function (b) { return a + wd + 8 < b[0] || a > b[1] + 8; })) {
                    rows[r].push([a, a + wd]);
                    out += '<text class="clab" x="' + f(tx) + '" y="' + (r ? 30 : 14) + '" text-anchor="' + anchor + '">' + text + '</text>';
                    break;
                }
            }
            var at = c.at === null ? c.t : c.at, when = md(at) + ' ' + hm(at);
            out += '<circle class="cdot" r="4" cx="' + f(x) + '" cy="' + (c0 - 4) + '"'
                + tip(c.last ? loc('spage.tcMarkLast', '壓縮 {j} · 最後一行 · {at}', { j: c.j, at: when }) : loc('spage.tcMarkTip', '壓縮 {j} · {at}', { j: c.j, at: when }),
                    ['context ' + (c.pre === null ? '—' : tok(c.pre)) + ' → ' + (c.post === null ? loc('spage.tcNoTurnAfter', '之後沒有回合') : tok(c.post)),
                        num(c.drop) ? loc('spage.tcCmp', '單輪 {b} → {a}，降 {p}', { b: money(c.b), a: money(c.a), p: Math.round(c.drop * 100) + '%' }) : loc('spage.tcNoCmp', '沒有壓縮後的回合可比')]) + '/>';
        });
        if (single) {
            out += '<circle class="one" r="5" cx="' + f(X(t0)) + '" cy="' + f(Yc(T[0].ctx)) + '"/><circle class="one u" r="5" cx="' + f(X(t0)) + '" cy="' + f(Yu(T[0].usd)) + '"/>';
        } else {
            var dc = downsample(T, 240, 'ctx'), du = downsample(T, 240, 'usd');
            // a stretch with no request for over 30 minutes is a break in the line, not a slope across it
            var line = function (pts, y, key) { return pts.map(function (p, j) { return (j && p.t - pts[j - 1].t <= GAP_MS ? 'L' : 'M') + f(X(p.t)) + ' ' + f(y(p[key])); }).join(''); };
            var runs = [[]];
            dc.forEach(function (p, j) { if (j && p.t - dc[j - 1].t > GAP_MS) runs.push([]); runs[runs.length - 1].push(p); });
            runs.forEach(function (r) { out += '<path class="ctxw" d="' + line(r, Yc, 'ctx') + 'L' + f(X(r[r.length - 1].t)) + ' ' + c1 + 'L' + f(X(r[0].t)) + ' ' + c1 + 'Z"/>'; });
            out += '<path class="ctx" d="' + line(dc, Yc, 'ctx') + '"/><path class="raw" d="' + line(du, Yu, 'usd') + '"/>';
            var step = Math.max(1, Math.round(T.length / 240));
            out += '<path class="med" d="' + line(T.filter(function (p, j) { return j % step === 0 || j === T.length - 1; }), Yu, 'med') + '"/>';
            du.forEach(function (p) {
                if (p.usd <= uTop) return;
                var x = X(p.t);
                overs += '<path class="over" d="M' + f(x - 4) + ' ' + (u0 + 1) + 'L' + f(x + 4) + ' ' + (u0 + 1) + 'L' + f(x) + ' ' + (u0 - 5) + 'Z"'
                    + tip(loc('spage.tcOver', '回合 {n} 超出刻度', { n: p.n }), [money(p.usd), 'context ' + tok(p.ctx)]) + '/>';
            });
        }
        var days = md(t0) !== md(t1), stamp = function (t) { return (days ? md(t) + ' ' : '') + hm(t); };
        if (single) out += '<text class="axis" x="' + f(X(t0)) + '" y="' + (H - 6) + '" text-anchor="middle">' + md(t0) + ' ' + hm(t0) + '</text>';
        else {
            var mins = Math.round((t1 - t0) / 60000), span = mins >= 60 ? Math.floor(mins / 60) + 'h' + (mins % 60) + 'm' : mins + 'm';
            out += '<text class="axis" x="' + L + '" y="' + (H - 6) + '">' + stamp(t0) + '</text>'
                + '<text class="axis" x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end">' + stamp(t1) + '</text>'
                + (W > 360 ? '<text class="axis" x="' + f((L + W - R) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + loc('spage.tcSpan', '共 {span}', { span: span }) + '</text>' : '');
        }
        out += '<g class="hov" hidden><line class="cross" y1="' + c0 + '" y2="' + u1 + '"/><circle class="hdot" r="4" style="fill:var(--ctx)"/><circle class="hdot" r="4" style="fill:var(--keel)"/></g>'
            + '<rect class="hitzone" x="' + L + '" y="' + c0 + '" width="' + (W - L - R) + '" height="' + (u1 - c0) + '" tabindex="0" aria-label="' + loc('spage.tcHit', '游標或左右鍵逐輪看 context 與 USD') + '"/>'
            // over the hit zone, so the pointer reaches an off-scale turn's own tooltip
            + overs;
        svg.setAttribute('viewBox', '0 0 ' + f(W) + ' ' + H);
        svg.style.height = H + 'px';
        svg.innerHTML = out;
        tcHover(svg, M, X, Yc, Yu);
        // the 3 s redraw removes the focused zone without a blur; the keyboard reader keeps the new one
        if (tcFocus && (!doc.activeElement || doc.activeElement === doc.body)) svg.querySelector('.hitzone').focus({ preventScroll: true });
    }
    // The tooltip is centred on `left` (tip.css translate -50%); keep its box inside the view, 8 from either edge.
    function tcClamp(left, width, view, scroll) {
        var half = width / 2, pad = 8;
        if (!(width > 0) || !(view > 0)) return left;
        return Math.min(Math.max(left, scroll + half + pad), scroll + view - half - pad);
    }
    function tcHover(svg, M, X, Yc, Yu) {
        var zone = svg.querySelector('.hitzone'), g = svg.querySelector('.hov'), T = M.T, k = kit();
        if (!tcBox || !tcBox.isConnected) {
            tcBox = doc.createElement('div');
            tcBox.className = 'fk-tip';
            tcBox.setAttribute('role', 'tooltip');
            tcBox.hidden = true;
            doc.body.appendChild(tcBox);
        }
        var show = function (i) {
            tcCur = Math.max(0, Math.min(T.length - 1, i));
            var p = T[tcCur], x = X(p.t), d = g.querySelectorAll('circle'), ln = g.querySelector('line');
            g.hidden = false;
            ln.setAttribute('x1', x); ln.setAttribute('x2', x);
            d[0].setAttribute('cx', x); d[0].setAttribute('cy', Yc(p.ctx));
            d[1].setAttribute('cx', x); d[1].setAttribute('cy', Yu(p.usd));
            var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
            tcBox.innerHTML = '<b>' + esc(loc('spage.tcTurnAt', '回合 {n} · {at}', { n: p.n, at: md(p.t) + ' ' + hm(p.t) })) + '</b><span>context ' + k.comma(p.ctx) + '</span><span>'
                + esc(loc('spage.tcThisTurn', '這一輪 {usd}，近 15 輪中位數 {med}', { usd: money(p.usd), med: money(p.med) })) + '</span>';
            tcBox.style.left = Math.round(r.left + x / vb.width * r.width + w.scrollX) + 'px';
            tcBox.style.top = Math.round(r.top + Yc(p.ctx) / vb.height * r.height + w.scrollY) + 'px';
            tcBox.hidden = false;
            tcBox.style.left = Math.round(tcClamp(parseFloat(tcBox.style.left), tcBox.offsetWidth, doc.documentElement ? doc.documentElement.clientWidth : 0, w.scrollX || 0)) + 'px';
        };
        var hide = function () { tcHot = false; tcCur = -1; g.hidden = true; tcBox.hidden = true; };
        var nearest = function (clientX) {
            var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, x = (clientX - r.left) / r.width * vb.width, lo = 0, hi = T.length - 1;
            while (hi - lo > 1) { var m = (lo + hi) >> 1; if (X(T[m].t) < x) lo = m; else hi = m; }
            return Math.abs(X(T[lo].t) - x) <= Math.abs(X(T[hi].t) - x) ? lo : hi;
        };
        zone.onmousemove = function (e) { tcHot = true; show(nearest(e.clientX)); };
        zone.onmouseleave = hide;
        zone.onfocus = function () { tcFocus = true; };
        zone.onblur = function () { if (zone.isConnected) { tcFocus = false; hide(); } };
        zone.onkeydown = function (e) {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); tcHot = true; show((tcCur < 0 ? 0 : tcCur) + (e.key === 'ArrowRight' ? 1 : -1)); }
            if (e.key === 'Escape') hide();
        };
        if (tcHot && tcCur >= 0) show(tcCur); else tcBox.hidden = true;
    }
    // ---- Pane (pane-20) ----
    // hooks/pane.ts writes `.fankeel/build/pane/<session>.json` (paneRecord) each time what the Pane
    // draws moves. Served, the card reads it from /station/pane/<id>.json at most every PANE_MS and
    // redraws when it lands; a static page cannot read again and says so. Beside the intercept card,
    // so what the Pane lists and what the hooks stopped are read together.
    var PANE = {}, PANE_MS = 3000;
    var PN_ICON = '<svg class="ico g24" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'
        + '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg>';
    function paneFeed(id, got, at) {
        PANE[id] = { got: got, at: num(at) ? at : Date.now(), busy: false };
    }
    function paneLoad(id, o) {
        var held = PANE[id];
        if (held && (held.busy || Date.now() - held.at < PANE_MS)) return;
        var f = w && typeof w.fetch === 'function' ? w.fetch : null;
        if (!f) return;
        PANE[id] = { got: held ? held.got : null, at: held ? held.at : 0, busy: true };
        var p = f.call(w, 'station/pane/' + encodeURIComponent(id) + '.json', { cache: 'no-store' });
        if (!p || typeof p.then !== 'function') { PANE[id].busy = false; return; }
        p.then(function (r) {
            return r.json().then(function (b) { return r.status === 200 ? { ok: true, pane: b } : { ok: false, reason: String((b && b.error) || r.status) }; });
        }).then(function (got) { paneFeed(id, got); }, function (e) { paneFeed(id, { ok: false, reason: String((e && e.message) || e) }); })
            .then(function () { if (typeof o.redraw === 'function') o.redraw(); });
    }
    function paneHead(right) {
        return '<div class="dcard-h">' + PN_ICON + '<b>' + loc('spage.pane', 'Pane') + '</b>' + (right ? '<span class="gt-hr ic-meta">' + right + '</span>' : '') + '</div>';
    }
    function paneList(items, one) {
        return '<ul class="pn-list">' + (items.length ? items.map(function (x) { return '<li>' + one(x) + '</li>'; }).join('') : '<li>—</li>') + '</ul>';
    }
    function paneCard(s, o) {
        o = o || {};
        var top = '<section class="dcard pn" data-block="pane"';
        if (!o.serve) return top + ' data-state="static">' + paneHead() + '<p class="ic-none">' + loc('spage.pnStatic', 'Pane 只在 serve 的監控站讀得到：它每次更新寫一個檔，靜態頁不會再讀。') + '</p></section>';
        paneLoad(s.id, o);
        var held = PANE[s.id], got = held && held.got;
        if (!got) return top + ' data-state="loading">' + paneHead(loc('spage.pnLoading', '讀取 Pane…')) + '</section>';
        if (!got.ok) {
            return top + ' data-state="none">' + paneHead() + '<p class="ic-none"><b>' + loc('spage.pnNone', '還沒有 Pane 檔') + '</b>'
                + loc('spage.pnNoneWhy', '這個 session 有任務時，Pane 每次重畫就寫一次。') + ' <code>' + esc(got.reason) + '</code></p></section>';
        }
        var pn = got.pane, a = pn.away;
        var away = a ? '<div class="pn-away" data-block="pane-away"><h3 class="ic-sub">' + esc(loc('spage.pnAway', '離開中 · 自 {at}', { at: hm(a.since) })) + '</h3>'
            + '<p>' + loc('spage.pnPassed', '代答過的關卡') + '</p>' + paneList(a.passed, function (m) { return esc(m); })
            + '<p>' + loc('spage.pnStopped', '停下等你的指令') + '</p>' + paneList(a.stopped, function (x) { return '<b>' + esc(x.kind) + '</b> <code>' + esc(x.command) + '</code>'; })
            + '</div>' : '';
        var rows = pn.rows.map(function (r) { return '<span class="pn-r" data-pane-block="' + esc(r.block) + '">' + esc(r.text) + '</span>'; }).join('\n');
        return top + ' data-state="list">' + paneHead(esc(loc('spage.pnAt', '更新於 {at}', { at: hm(pn.at) }))) + away + '<pre class="pn-rows">' + rows + '</pre></section>';
    }

    // ---- 攔截 (plan-handover design §1; mockup .fankeel/build/2026-11-11-plan-handover/mockup.html) ----
    // `s.intercepts` is lib/intercepts.js summary() for this session (lib/station.js
    // interceptsOf): absent before the data carries it, `error` when the ledger could
    // not be read, which is kept apart from a session with none. A decision is a hook's
    // normal outcome, not a fault, so deny and block are neutral chips.
    var IC_ORDER = ['deny', 'block', 'ask', 'queued', 'answered'];
    var IC_ICON = '<svg class="ico g24" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'
        + '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/></svg>';
    function icNum(n) { return Number(n || 0).toLocaleString('en-US'); }
    function icCls(d) { return IC_ORDER.indexOf(d) >= 0 ? ' ' + d : ''; }
    function icDist(d) {
        d = d || {};
        return '<span class="ic-ds">' + IC_ORDER.filter(function (k) { return d[k]; }).map(function (k) {
            return '<span class="chip ic-d ' + k + '">' + k + ' <b>' + icNum(d[k]) + '</b></span>';
        }).join('') + '</span>';
    }
    // `total` null is a figure not known (a failed read): a dash and no unit.
    function icHead(total, right) {
        return '<div class="dcard-h">' + IC_ICON + '<b>' + loc('spage.ic', '攔截') + '</b><span class="ic-total' + (total ? '' : ' z') + '">' + (total === null ? '–' : icNum(total)) + '</span>'
            + (total === null ? '' : '<span class="ic-unit">' + loc('spage.icUnit', '次') + '</span>')
            + (right ? '<span class="gt-hr ic-meta">' + right + '</span>' : '') + '</div>';
    }
    function icSkel() {
        var row = function (w2) { return '<div class="ic-skr"><i class="w1"></i><i class="' + w2 + '"></i><i class="w5"></i><i class="w6"></i></div>'; };
        var rec = '<div class="ic-skr rec"><i class="w1"></i><i class="w3"></i><i class="w7"></i><i class="w6"></i></div>';
        var wait = loc('spage.icLoading', '讀取攔截日誌…');
        return '<div class="dcard-h">' + IC_ICON + '<b>' + loc('spage.ic', '攔截') + '</b><span class="ic-skn" aria-hidden="true"></span><span class="gt-hr ic-meta">' + wait + '</span></div>'
            + '<div class="ic-skel" role="status" aria-label="' + esc(wait) + '">' + row('w2') + row('w3') + row('w4') + '<div class="ic-skh"><i class="w3"></i></div>' + rec + rec + rec + '</div>';
    }
    // Served, the 3 s poll reads the ledger again, so the button only says it is waiting
    // for it (icRetrying); a static page cannot read again, and says why beside it.
    function retryBtn(o, label, off, why) {
        if (o.serve) return '<button type="button" class="btn ic-retry" data-ic-retry="1">' + label + '</button>';
        return '<button type="button" class="btn ic-retry" data-ic-retry="1" disabled aria-describedby="' + why + '">' + label + '</button>'
            + '<span class="ic-off" id="' + why + '">' + off + '</span>';
    }
    function icRetry(o) { return retryBtn(o, loc('spage.icRetry', '重新讀取日誌'), loc('spage.icOff', 'serve 已停，連上後才能重新讀取'), 'ic-off-why'); }
    function icWhen(at, multi) {
        var t = Date.parse(at);
        return isFinite(t) ? (multi ? md(t) + ' ' : '') + hm(t) : '—';
    }
    function icCard(s, o) {
        o = o || {};
        var m = s && s.intercepts, top = '<section class="dcard ic" data-block="intercepts"';
        if (!m || typeof m !== 'object') return top + ' data-state="loading">' + icSkel() + '</section>';
        if (m.error) {
            return top + ' data-state="error">' + icHead(null) + '<div class="ic-err" role="alert"><p><b>' + loc('spage.icErr', '攔截日誌讀不到。') + '</b><code>' + esc(m.error) + '</code> '
                + loc('spage.icErrWhy', '這段時間的攔截沒有算進來；經過的其他內容照常。') + '</p><span class="ic-act">' + icRetry(o) + '</span></div></section>';
        }
        if (!m.total) {
            return top + ' data-state="empty">' + icHead(0) + '<p class="ic-none"><b>' + loc('spage.icNone', '沒有攔截') + '</b>'
                + loc('spage.icNoneWhy', '這裡會列出依 hook 與 rule 的次數，與最近 10 條被攔的指令。hook 每攔下一次 tool call 就記一行；這個 session 到現在一行也沒有。') + '</p></section>';
        }
        var byRule = Array.isArray(m.byRule) ? m.byRule : [], recent = (Array.isArray(m.recent) ? m.recent : []).slice(0, 10);
        var days = {};
        recent.forEach(function (r) { var t = Date.parse(r.at); if (isFinite(t)) days[md(t)] = 1; });
        var span = Object.keys(days).sort(), multi = span.length > 1;
        var right = loc('spage.icRules', '{n} 種規則', { n: icNum(byRule.length) }) + (multi ? loc('spage.icSpan', ' · {a} 至 {b}', { a: span[0], b: span[span.length - 1] }) : '');
        var rows = byRule.map(function (r) {
            return '<tr><td class="ic-hook">' + esc(r.hook) + '</td><td class="ic-rule">' + esc(r.rule) + '</td><td class="r ic-n"><span class="ic-lab">' + loc('spage.icN', '次數') + ' </span>' + icNum(r.n) + '</td>'
                + '<td class="ic-dist"><span class="ic-lab">' + loc('spage.icDist', '結果分布') + '</span>' + icDist(r.decisions) + '</td></tr>';
        }).join('');
        var list = recent.map(function (r) {
            var full = String(r.digest || '') + '\n' + [r.hook, r.rule, r.decision, r.agent, r.mode].filter(Boolean).join(' · ');
            return '<li tabindex="0" title="' + esc(full) + '"><time class="ic-t" datetime="' + esc(r.at) + '">' + icWhen(r.at, multi) + '</time>'
                + '<span class="ic-hr">' + esc(r.hook) + ' · ' + esc(r.rule) + '</span><span class="ic-dg">' + esc(r.digest) + '</span>'
                + '<span class="chip ic-d' + icCls(r.decision) + '">' + esc(r.decision) + '</span></li>';
        }).join('');
        return top + ' data-state="list">' + icHead(m.total, right)
            + '<table class="t ic-sum"><thead><tr><th>hook</th><th>rule</th><th class="r">' + loc('spage.icN', '次數') + '</th><th>' + loc('spage.icDist', '結果分布') + '</th></tr></thead><tbody>' + rows + '</tbody></table>'
            + '<h3 class="ic-sub">' + loc('spage.icRecent', '最近 {n} 條', { n: recent.length })
            + '<small>' + (m.total > recent.length ? loc('spage.icOf', '共 {n} 條，新的在上', { n: icNum(m.total) }) : loc('spage.icNewest', '新的在上')) + '</small></h3>'
            + '<ol class="ic-rec">' + list + '</ol></section>';
    }
    // 重新讀取日誌 pressed: disabled and busy until the poll's redraw replaces the block;
    // a button still on the page after 4 s (no redraw came) is given back.
    function icRetrying(b) {
        if (!b || b.disabled) return;
        var was = b.textContent;
        b.disabled = true;
        b.setAttribute('aria-busy', 'true');
        b.textContent = loc('spage.icRetrying', '重新讀取中…');
        if (w && w.setTimeout) w.setTimeout(function () {
            if (!b.isConnected) return;
            b.disabled = false;
            b.removeAttribute('aria-busy');
            b.textContent = was;
        }, 4000);
    }
    // ---- 任務卡 (todo-batch design §4; mockup .fankeel/build/2026-11-12-todo-batch/mockup.html, block task-card-tab) ----
    // `s.taskRecord` is lib/gatepage.js taskRecordOf: absent before the data carries it
    // (a skeleton), `error` when the records directory could not be read, null when
    // nothing is filed yet. With a card.md the rows are its 各站; without one they are
    // the stages the registry timed, so a task mid-route has the tab too. Times are
    // dates and minutes only, never a clock time (design §4 第三個 bullet).
    var CD_OPEN = {}, CD_SHOW_C = 10;
    function ymd(ms) { return new Date(ms).getFullYear() + '-' + md(ms); }
    function cdDur(m) {
        if (m < 60) return loc('spage.cdMin', '{m} 分', { m: m });
        var h = Math.floor(m / 60), r = m % 60;
        return r ? loc('spage.cdHourMin', '{h} 小時 {m} 分', { h: h, m: r }) : loc('spage.cdHour', '{h} 小時', { h: h });
    }
    function cdStops(s, rec) {
        var c = rec && rec.card, files = (rec && rec.files) || [];
        if (c && c.stops && c.stops.length) return c.stops.map(function (x) {
            return { stage: x.stage, date: x.date, mins: num(x.mins) ? x.mins : null, usd: num(x.usd) ? x.usd : null,
                report: x.report && files.indexOf(x.report) >= 0 ? x.report : null, run: false };
        });
        return stagesOf(s).map(function (g) {
            var run = s.state === 'live' && g.stage === s.stage;
            return { stage: g.stage, date: ymd(g.from), mins: run ? null : Math.round(g.span / 60000), usd: g.paid,
                report: files.indexOf(g.stage + '.md') >= 0 ? g.stage + '.md' : null, run: run };
        });
    }
    function cdMins(st) { return st.reduce(function (n, x) { return n + (x.mins || 0); }, 0); }
    // A cost or a time the records do not carry stays unknown: the totals add the
    // known ones and say how many they leave out, rather than read as the whole.
    function cdUsd(st) { return st.reduce(function (n, x) { return n + (x.usd === null ? 0 : x.usd); }, 0); }
    function cdUnknown(st, f) { return st.filter(function (x) { return x[f] === null && !x.run; }).length; }
    function cdUsdPart(st) {
        var n = cdUnknown(st, 'usd');
        return n ? ' title="' + esc(loc('spage.cdUsdPart', '不含 {n} 站不明的花費', { n: n })) + '"' : '';
    }
    function cdMinPart(st) {
        var n = cdUnknown(st, 'mins');
        return n ? ' title="' + esc(loc('spage.cdMinPart', '不含 {n} 站不明的時間', { n: n })) + '"' : '';
    }
    function cdHref(s, rec, file, serve) {
        return serve && rec && rec.dir && file ? '/station/page/' + encodeURIComponent(s.id) + '/' + rec.dir + '/' + encodeURIComponent(file) : null;
    }
    function cdHead(st) {
        var when = '';
        if (st) {
            var part = cdMinPart(st), total = loc('spage.cdTotal', '共 {d}', { d: cdDur(cdMins(st)) });
            var days = st.map(function (x) { return x.date; }).filter(Boolean).sort();
            when = '<span class="tcd-when">' + (days.length ? esc(days[0] === days[days.length - 1] ? days[0]
                : loc('spage.cdSpan', '{a} 至 {b}', { a: days[0], b: days[days.length - 1] })) + ' · ' : '')
                + loc('spage.cdStops', '{n} 站', { n: st.length }) + ' · ' + (part ? '<span' + part + '>' + total + '</span>' : total) + '</span>';
        }
        return '<div class="dcard-h">' + kit().icon('list') + '<b>' + loc('spage.cd', '任務卡') + '</b>' + when + '</div>';
    }
    function cdCounts(s, c, st) {
        var ic = c && num(c.intercepts) ? c.intercepts : s.intercepts && num(s.intercepts.total) ? s.intercepts.total : 0;
        var li = function (v, lab, na) { return '<li' + (na ? ' class="na"' : '') + '><b>' + v + '</b>' + lab + '</li>'; };
        return '<ul class="pv-counts"><li class="key"' + cdUsdPart(st) + '><b>' + kit().usd(cdUsd(st), true) + '</b><span>' + loc('spage.cost', '花費') + '</span><small>'
            + (ic ? loc('spage.cdIc', '途中攔截 {n} 次', { n: ic }) : loc('spage.cdNoIc', '途中沒有攔截')) + '</small></li>'
            + (c && num(c.split) ? li(c.split, loc('spage.cdSplit', '個拆出的任務')) : li('–', loc('spage.cdNoSplit', '個任務：plan 後才知道'), true))
            + li(c ? c.commits.length : 0, loc('spage.cdCommits', '個 commit')) + li(c ? c.files.length : 0, loc('spage.cdFiles', '個改了的檔')) + '</ul>';
    }
    // A report or answer file: a link once served, else named and disabled with why.
    function cdLink(s, rec, file, serve, label, aria, why) {
        var h = cdHref(s, rec, file, serve);
        if (h) return '<a class="tcd-rep" href="' + esc(h) + '" aria-label="' + esc(aria) + '">' + label + '</a>';
        return '<a class="tcd-rep" role="link" aria-disabled="true" title="' + esc(file ? loc('spage.cdOff', 'serve 啟動後才能開') : why) + '">' + label + '</a>';
    }
    function cdRow(s, rec, x, i, serve) {
        var a = rec && rec.answers ? rec.answers[x.stage] : null, id = 'cd-' + s.id + '-a' + i, open = Boolean(CD_OPEN[id]);
        var ansFile = rec && (rec.files || []).indexOf(x.stage + '-answer.md') >= 0 ? x.stage + '-answer.md' : null;
        var full = loc('spage.cdFull', '展開全文');
        var ans = a ? '<div class="tcd-aw" id="' + esc(id) + '"><b>' + esc(a.head) + '</b>' + esc(a.answer) + '</div><div class="tcd-am">'
                + (a.answer.length > 40 ? '<button type="button" class="tcd-more" data-tcd-more="ans" data-label="' + esc(full) + '" aria-controls="' + esc(id) + '" aria-expanded="' + open + '">'
                    + (open ? loc('spage.cdLess', '收合') : full) + '</button>' : '')
                + (a.more ? '<small>' + loc('spage.cdMore', '另 {n} 次回答', { n: a.more }) + '</small>' : '')
                + (ansFile ? cdLink(s, rec, ansFile, serve, loc('spage.cdAnsFile', '回答原檔'), loc('spage.cdAnsAria', '回答原檔：重開 {st} 的關卡回答', { st: x.stage }), '') : '') + '</div>'
            : '<span class="tcd-dash">' + loc('spage.cdNoGate', '還沒到關卡') + '</span>';
        return '<tr style="--c:var(--st-' + esc(x.stage) + ')"><td class="nm"><span class="tcd-nm"><span class="tcd-dot" aria-hidden="true"></span>' + esc(x.stage) + '</span></td>'
            + '<td class="r dur' + (x.run ? ' run' : '') + '">' + (x.run ? loc('spage.cdRun', '進行中') : x.mins === null ? '—' : cdDur(x.mins)) + '</td>'
            + '<td class="ans' + (open ? ' open' : '') + '">' + ans + '</td>'
            + '<td class="r cost">' + (x.usd === null ? '—' : kit().usd(x.usd, true)) + '</td>'
            + '<td class="rep">' + cdLink(s, rec, x.report, serve, loc('spage.cdReport', '報告'), loc('spage.cdRepAria', '報告：重開 {st} 的報告', { st: x.stage }),
                loc('spage.cdNoRep', '這站還沒寫出報告')) + '</td></tr>';
    }
    function cdTable(s, rec, st, serve) {
        if (!st.length) return '<p class="tcd-none">' + loc('spage.noStages', '沒有一站有計時') + '</p>';
        return '<table class="t tcd-st"><thead><tr><th scope="col">' + loc('spage.cdStage', '站') + '</th><th scope="col" class="r">' + loc('spage.cdDurCol', '耗時') + '</th><th scope="col">'
            + loc('spage.cdAnsCol', '關卡回答') + '</th><th scope="col" class="r">' + loc('spage.cost', '花費') + '</th><th scope="col">' + loc('spage.cdReport', '報告') + '</th></tr></thead><tbody>'
            + st.map(function (x, i) { return cdRow(s, rec, x, i, serve); }).join('') + '</tbody>'
            + (st.length > 1 ? '<tfoot><tr><td class="nm">' + loc('spage.cdSum', '合計') + '</td><td class="r dur"' + cdMinPart(st) + '>' + cdDur(cdMins(st)) + '</td><td class="ans"></td><td class="r cost"' + cdUsdPart(st) + '>'
                + kit().usd(cdUsd(st), true) + '</td><td class="rep"></td></tr></tfoot>' : '') + '</table>';
    }
    function cdCommits(s, c) {
        var list = c ? c.commits : [], id = 'cd-' + s.id + '-cm';
        if (!list.length) return '<p class="tcd-none"><b>' + loc('spage.cdNoCm', '還沒有 commit') + '</b>' + loc('spage.cdNoCmWhy', 'build 站開始提交後，這裡由新到舊逐個列出。') + '</p>';
        var open = Boolean(CD_OPEN[id]), rest = loc('spage.cdMoreCm', '展開其餘 {n} 個 commit', { n: list.length - CD_SHOW_C });
        return '<ol class="tcd-cm' + (open ? ' open' : '') + '" id="' + esc(id) + '">' + list.map(function (x, i) {
            return '<li tabindex="0"' + (i >= CD_SHOW_C ? ' class="rest"' : '') + '><code>' + esc(x.sha) + '</code><span title="' + esc(x.subject) + '">' + esc(x.subject) + '</span></li>';
        }).join('') + '</ol>' + (list.length > CD_SHOW_C ? '<p><button type="button" class="tcd-more" data-tcd-more="cm" data-label="' + esc(rest) + '" aria-controls="' + esc(id) + '" aria-expanded="' + open + '">'
            + (open ? loc('spage.cdLess', '收合') : rest) + '</button></p>' : '');
    }
    function cdGroups(files) {
        var g = {};
        files.forEach(function (f) {
            var p = String(f).split('/'), key = p.length > 1 ? p[0] + '/' : '';
            (g[key] = g[key] || []).push(p.length > 1 ? p.slice(1).join('/') : String(f));
        });
        return Object.keys(g).map(function (key) { return [key, g[key]]; }).sort(function (a, b) { return b[1].length - a[1].length || a[0].localeCompare(b[0]); });
    }
    function cdTree(c) {
        var files = c ? c.files : [], k = kit();
        if (!files.length) return '<p class="tcd-none"><b>' + loc('spage.cdNoFiles', '還沒改檔') + '</b>' + loc('spage.cdNoFilesWhy', 'commit 進來後，依目錄列出改了哪些檔。') + '</p>';
        return '<div class="tcd-tree">' + cdGroups(files).map(function (g) {
            return '<details data-key="cd-' + esc(g[0]) + '"' + (g[1].length <= 8 ? ' open' : '') + '><summary>' + k.icon('chev') + esc(g[0] || loc('spage.cdRoot', '（根目錄）'))
                + '<small>' + loc('spage.cdNFiles', '{n} 檔', { n: g[1].length }) + '</small></summary><ul>'
                + g[1].map(function (f) { var i = f.lastIndexOf('/'); return '<li>' + (i > 0 ? '<i>' + esc(f.slice(0, i + 1)) + '</i>' : '') + esc(f.slice(i + 1)) + '</li>'; }).join('') + '</ul></details>';
        }).join('') + '</div>';
    }
    function cdSkel() {
        var row = '<div class="row"><i class="w80"></i><i></i><i class="w60"></i><i></i><i></i></div>';
        return cdHead(null) + '<div class="tcd-skel" aria-hidden="true"><div class="tcd-top"><div class="blk"><i class="w30"></i><i class="w80"></i><i class="w30"></i><i class="w60"></i></div>'
            + '<div class="blk"><i class="num"></i><i class="num"></i></div></div><div class="blk tcd-skr">' + row + row + row + row + '</div></div>'
            + '<p class="hm-sr" role="status">' + loc('spage.cdLoading', '讀取任務卡') + '</p>';
    }
    function cardTab(s, o) {
        o = o || {};
        var rec = s.taskRecord, top = '<section class="dcard tcd" data-block="session-card" aria-label="' + loc('spage.cd', '任務卡') + '"';
        if (rec === undefined) return top + ' data-state="loading" aria-busy="true">' + cdSkel() + '</section>';
        if (rec && rec.error) {
            return top + ' data-state="error">' + cdHead(null) + '<div class="ic-err" role="alert"><p><b>' + loc('spage.cdErr', '讀不到這個任務的紀錄。') + '</b><code>' + esc(rec.dir) + '</code> '
                + esc(rec.error) + '</p><span class="ic-act">' + retryBtn(o, loc('spage.cdRetry', '重新讀取'), loc('spage.cdRetryOff', 'serve 已停，連上後才能重新讀取紀錄'), 'cd-off-why') + '</span></div></section>';
        }
        var c = rec && rec.card, st = cdStops(s, rec);
        return top + ' data-state="' + (c ? 'card' : 'live') + '">' + cdHead(st)
            + '<div class="tcd-top"><dl class="tcd-ask"><div><dt>' + loc('spage.cdAsk', '要求') + '</dt><dd>' + esc((c && c.ask) || s.task || loc('spage.unnamed', '（未命名）')) + '</dd></div>'
            + '<div><dt>' + loc('spage.cdDecide', '決定') + '</dt><dd' + (c && c.decide ? '>' + esc(c.decide) : ' class="none">' + loc('spage.cdNoDecide', '還沒有：design 關卡回答後寫在這裡。')) + '</dd></div></dl>'
            + cdCounts(s, c, st) + '</div>'
            + '<div><h3 class="tcd-sub">' + loc('spage.cdEach', '每一站') + ' <small>' + st.length + '</small></h3>' + cdTable(s, rec, st, o.serve) + '</div>'
            + '<div class="tcd-cols"><section><h3 class="tcd-sub">commit <small>' + (c ? c.commits.length : 0) + '</small></h3>' + cdCommits(s, c) + '</section>'
            + '<section><h3 class="tcd-sub">' + loc('spage.cdFilesH', '改了的檔') + ' <small>' + (c ? c.files.length : 0) + '</small></h3>' + cdTree(c) + '</section></div></section>';
    }
    // 展開全文 / 展開其餘: the open state is kept in CD_OPEN by the list or answer it
    // controls, so the 3 s redraw draws it open again.
    function cdToggle(b) {
        var id = b.getAttribute('aria-controls'), open = b.getAttribute('aria-expanded') !== 'true';
        CD_OPEN[id] = open;
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        b.textContent = open ? loc('spage.cdLess', '收合') : b.getAttribute('data-label');
        var el = doc && doc.getElementById ? doc.getElementById(id) : null;
        if (!el) return;
        if (b.getAttribute('data-tcd-more') === 'cm') { if (el.classList) el.classList.toggle('open', open); }
        else if (el.parentNode && el.parentNode.classList) el.parentNode.classList.toggle('open', open);
    }
    // ---- what landed ----
    // The newest plan the session claimed that has tasks (`detail.tasksOf`).
    function planOf(x) {
        var ps = ((x && x.tasks) || []).filter(function (p) { return p && !p.error && p.tasks && p.tasks.length; });
        return ps.length ? ps[ps.length - 1] : null;
    }
    function landed(x) {
        var p = planOf(x);
        if (!p) return '';
        var k = kit();
        var done = p.tasks.filter(function (t) { return t.status === 'complete'; });
        var left = p.tasks.filter(function (t) { return t.status !== 'complete'; });
        var chip = function (cls) { return function (t) { return '<span class="sl-t' + cls + '"' + tip('T' + t.n, [t.title]) + '>T' + t.n + '</span>'; }; };
        var list = function (ts) { return '<ol class="sl-l">' + ts.map(function (t) { return '<li><b>T' + t.n + '</b><span>' + esc(t.title) + '</span></li>'; }).join('') + '</ol>'; };
        return '<section class="dcard ss-landed" data-block="session-landed"><div class="dcard-h">' + k.icon('files') + '<b>' + loc('spage.landed', '落地') + '</b>'
            + '<button type="button" class="gt-hr sl-open" data-sl-open="1" aria-haspopup="dialog">' + loc('spage.allTasks', '看全部任務') + '</button></div>'
            + '<div class="sl-chips">' + done.map(chip('')).join('') + left.map(chip(' no')).join('') + '</div>'
            + '<dialog class="tdlg sl-dlg" id="sl-dlg" data-block="session-landed-detail" aria-labelledby="sl-dlg-h"><div class="tdlg-in">'
            + '<div class="tdlg-hd">' + k.icon('files') + '<b id="sl-dlg-h">' + loc('spage.landed', '落地') + '</b><span class="tdlg-sub">' + esc(p.plan) + '</span>'
            + '<button type="button" class="tdlg-x" data-sl-close="1" aria-label="' + loc('spage.close', '關閉') + '">' + k.icon('close') + '</button></div>'
            + '<div class="tdlg-p sl-p"><h3 class="sl-sh ok">' + loc('spage.done', '已完成') + '<span>' + done.length + '</span></h3>' + list(done)
            + '<h3 class="sl-sh no">' + loc('spage.notDone', '未完成') + '<span>' + left.length + '</span></h3>' + list(left) + '</div></div></dialog></section>';
    }
    // The dialog the reader opened stays open through the 3 s redraw, which
    // replaces it: `OPEN` says so and the redraw shows the new one.
    var OPEN = false, heard = false;
    function show() {
        var d = doc && doc.getElementById ? doc.getElementById('sl-dlg') : null;
        if (!d || d.open || typeof d.showModal !== 'function') return;
        d.onclose = function () { OPEN = false; };
        d.showModal();
    }
    function listen() {
        if (heard || !doc || !doc.addEventListener) return;
        heard = true;
        if (w && w.addEventListener) w.addEventListener('resize', function () { if (w.requestAnimationFrame) w.requestAnimationFrame(tcDrawAll); });
        doc.addEventListener('click', function (e) {
            var t = e && e.target && e.target.closest ? e.target : null;
            if (!t) return;
            var rb = t.closest('[data-ic-retry]');
            if (rb) { icRetrying(rb); return; }
            var more = t.closest('[data-tcd-more]');
            if (more) { cdToggle(more); return; }
            if (t.closest('[data-sl-open]')) { OPEN = true; show(); return; }
            if (t.closest('[data-sl-close]')) {
                var d = doc.getElementById('sl-dlg');
                if (d && typeof d.close === 'function') d.close();
            }
        });
    }

    function page(s, x, o) {
        o = o || {};
        listen();
        var tab = o.tab === 'dispatch' || o.tab === 'talk' || o.tab === 'card' ? o.tab : 'timeline';
        var body;
        // A rewrite to another session or tab drops the zone with no blur: what it held
        // would steal the focus on the next chart and leave the tooltip up on the body.
        if (tcKey !== s.id + ' ' + tab) {
            tcKey = s.id + ' ' + tab;
            tcFocus = tcHot = false;
            tcCur = -1;
            if (tcBox) tcBox.hidden = true;
        }
        if (tab === 'dispatch') body = x && w.FK_SDISP ? w.FK_SDISP.html(s, x) : detailBlock(s, 'tally');
        else if (tab === 'talk') body = w.FK_STALK ? w.FK_STALK.html(s.id, o.talk, { stages: s.stages, task: s.task }) : '';
        else if (tab === 'card') body = cardTab(s, o);
        else body = (o.card || '') + '<div class="ss-grid' + (planOf(x) ? ' with-landed' : '') + '">' + runCard(s, x) + landed(x) + '</div>' + paneCard(s, o) + icCard(s, o) + turnCard(x);
        if (OPEN && tab === 'timeline' && w.setTimeout) w.setTimeout(show, 0);
        // the chart needs its width, which it has once station.js has put the page in
        if (tab === 'timeline' && TC && w && w.requestAnimationFrame) w.requestAnimationFrame(tcDrawAll);
        return '<div class="ssp" data-block="session-page">' + head(s, x, o) + tabs(s, tab, o.serve) + body + '</div>';
    }

    var api = { page: page, stagesOf: stagesOf, stageOf: stageOf, agentAt: agentAt, fam: fam, LETTER: LETTER, turnCost: turnCost, downsample: downsample, tcClamp: tcClamp, icCard: icCard, paneCard: paneCard, paneFeed: paneFeed, cardTab: cardTab, EN: EN };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (w) w.FK_SESSION = api;
}(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null));
