'use strict';
// render-4: the same page twice, the second after its text was made worse —
// names to 60 characters, numbers to 9,999,999, longer text 2.5 times, root font
// 20px — and only what is new in the second is reported. Done in the page by
// rewriting text nodes (the 2026-11-04 ruling: no fixture asked of the project).
// stressText is spliced into the page as source, so it uses nothing outside itself.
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
function mutate(stressTextSrc) {
    const st = eval('(' + stressTextSrc + ')');
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
        const n = walker.currentNode;
        const tag = n.parentElement && n.parentElement.tagName;
        if (n.nodeValue.trim() && tag !== 'SCRIPT' && tag !== 'STYLE') nodes.push(n);
    }
    for (const n of nodes) n.nodeValue = st(n.nodeValue);
    document.documentElement.style.fontSize = '20px';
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
    for (const k of ['overflow', 'clipped', 'overlap', 'cutNoTitle']) out[k] = (stressed[k] || []).filter((x) => !(base[k] || []).includes(x));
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
    const mut = await cdp.send('Runtime.evaluate', { expression: '(' + mutate.toString() + ')(' + JSON.stringify(stressText.toString()) + ')', returnByValue: true });
    if (mut.exceptionDetails) throw new Error('stress: mutate failed: ' + ((mut.result && mut.result.description) || mut.exceptionDetails.text));
    const stressed = await measure(cdp, ctx.layout);
    const added = newOnly(base, stressed);
    const findings = Object.entries(added).flatMap(([k, list]) => list.map((x) => k + ' ' + x));
    return { added, count: findings.length, findings };
}

module.exports = { key: 'stress', flag: 'stress', order: 99, run, newOnly, stressText };
