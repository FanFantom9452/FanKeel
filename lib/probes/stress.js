'use strict';
// render-4: the same page twice, the second after its text was made worse —
// names to 60 characters, numbers to 9,999,999, longer text 2.5 times, root font
// 20px — and only what is new in the second is reported. Done in the page by
// rewriting text nodes (the 2026-11-04 ruling: no fixture asked of the project).
// render-14: then root font 32px, 200% (WCAG 1.4.4), measured again; each level lists only
// what neither the base nor a lower level had. The 200% level is borrowed from
// pierridotite/mobile-agent-testers personas.json (font scale 2.0), MIT licence, copyright its authors.
// stressText is spliced into the page as source, so it uses nothing outside itself.
const LEVELS = [{ level: '125%', root: '20px' }, { level: '200%', root: '32px' }];
const KINDS = ['overflow', 'clipped', 'overlap', 'cutNoTitle'];
function stressText(s) {
    const t = String(s).trim();
    if (/^[\d,.\s%+-]+$/.test(t) && /\d/.test(t)) return '9,999,999';
    if (t.length <= 40) {
        let out = t;
        while (out.length < 60) out += ' ' + t;
        return out.slice(0, 60);
    }
    return (t + ' ').repeat(3).slice(0, Math.round(t.length * 2.5));
}

// Runs in the page.
function mutate(stressTextSrc, root) {
    const st = eval('(' + stressTextSrc + ')');
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
        const n = walker.currentNode;
        const tag = n.parentElement && n.parentElement.tagName;
        if (n.nodeValue.trim() && tag !== 'SCRIPT' && tag !== 'STYLE') nodes.push(n);
    }
    for (const n of nodes) n.nodeValue = st(n.nodeValue);
    document.documentElement.style.fontSize = root;
}

// Runs in the page: elements whose text is cut with an ellipsis and has no title to read it from.
function cutNoTitle() {
    return Array.from(document.querySelectorAll('[data-block],[data-block] *')).filter((e) => {
        const s = getComputedStyle(e);
        return s.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1 && !e.closest('[title]');
    }).map((e) => (e.getAttribute('data-block') || e.tagName.toLowerCase() + (e.id ? '#' + e.id : '')));
}

function newOnly(base, stressed) {
    const out = {};
    for (const k of KINDS) out[k] = (stressed[k] || []).filter((x) => !(base[k] || []).includes(x));
    return out;
}

function union(a, b) {
    const out = {};
    for (const k of KINDS) out[k] = [...new Set([...(a[k] || []), ...(b[k] || [])])];
    return out;
}

async function measure(cdp, layout) {
    const lay = await cdp.send('Runtime.evaluate', { expression: layout.EXPRESSION, returnByValue: true });
    if (lay.exceptionDetails) throw new Error('stress: ' + ((lay.result && lay.result.description) || lay.exceptionDetails.text));
    const cut = await cdp.send('Runtime.evaluate', { expression: '(' + cutNoTitle.toString() + ')()', returnByValue: true });
    if (cut.exceptionDetails) throw new Error('stress: cutNoTitle failed: ' + ((cut.result && cut.result.description) || cut.exceptionDetails.text));
    return Object.assign(layout.classify(lay.result.value), { cutNoTitle: cut.result.value });
}

async function run(cdp, ctx) {
    const base = await measure(cdp, ctx.layout);
    const mut = await cdp.send('Runtime.evaluate', { expression: '(' + mutate.toString() + ')(' + JSON.stringify(stressText.toString()) + ', ' + JSON.stringify(LEVELS[0].root) + ')', returnByValue: true });
    if (mut.exceptionDetails) throw new Error('stress: mutate failed: ' + ((mut.result && mut.result.description) || mut.exceptionDetails.text));
    let seen = base;
    const levels = [];
    for (const [i, l] of LEVELS.entries()) {
        if (i > 0) {
            const set = await cdp.send('Runtime.evaluate', { expression: 'document.documentElement.style.fontSize = ' + JSON.stringify(l.root), returnByValue: true });
            if (set.exceptionDetails) throw new Error('stress: root font ' + l.root + ' failed: ' + ((set.result && set.result.description) || set.exceptionDetails.text));
        }
        const stressed = await measure(cdp, ctx.layout);
        levels.push({ level: l.level, root: l.root, added: newOnly(seen, stressed) });
        seen = union(seen, stressed);
    }
    const findings = levels.flatMap((l, i) => Object.entries(l.added).flatMap(([k, list]) => list.map((x) => (i === 0 ? '' : 'at ' + l.level + ' ') + k + ' ' + x)));
    return { added: levels[0].added, levels, count: findings.length, findings };
}

module.exports = { key: 'stress', flag: 'stress', order: 99, run, newOnly, union, stressText, LEVELS };
