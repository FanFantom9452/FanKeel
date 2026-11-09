#!/usr/bin/env node
'use strict';
// design-lint: fails a mockup page on the excluded styles a stylesheet or
// markup can show. Only the page's own <style> and style="" are read, never a
// <link>ed project stylesheet. The rest of
// skills/fankeel-design/catalog/exclude.json is marked "review" and is the
// mockup agent's own self-review list.
const fs = require('node:fs');
const path = require('node:path');

const CATALOG = path.join(__dirname, '..', 'skills', 'fankeel-design', 'catalog', 'exclude.json');

// Top-level commas only: rgba(1,2,3,.5) stays one piece.
function splitTop(s) {
    const out = [];
    let depth = 0;
    let cur = '';
    for (const ch of s) {
        if (ch === '(') depth++;
        if (ch === ')') depth--;
        if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
}

function hue(hex) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    if (d === 0) return { h: 0, s: 0 };
    const s = d / (1 - Math.abs(max + min - 1));
    let x;
    if (max === r) x = ((g - b) / d) % 6;
    else if (max === g) x = (b - r) / d + 2;
    else x = (r - g) / d + 4;
    return { h: (x * 60 + 360) % 360, s };
}

// Every #hex, rgb()/rgba() and hsl()/hsla() colour in a value as { h, s }.
function colours(v) {
    const out = [];
    for (const c of v.match(/#[0-9a-f]{3,6}\b|(?:rgba?|hsla?)\([^)]*\)/gi) || []) {
        if (c[0] === '#') { out.push(hue(c)); continue; }
        const n = c.slice(c.indexOf('(') + 1, -1).split(/[\s,/]+/).filter(Boolean).map(parseFloat);
        if (n.length < 3 || n.slice(0, 3).some(Number.isNaN)) continue;
        if (/^hsl/i.test(c)) out.push({ h: ((n[0] % 360) + 360) % 360, s: Math.min(n[1], 100) / 100 });
        else out.push(hue('#' + n.slice(0, 3).map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')));
    }
    return out;
}

function px(t) {
    const m = /^(-?[\d.]+)(px)?$/.exec(t);
    return m ? Number(m[1]) : null;
}

// The leading number of a length, looking through calc( and one var(--x) hop.
// parseFloat gives NaN for both spellings, and NaN < 0 is false: a negative
// tracking written that way passed the rule unseen.
function leadingNumber(v, rs, depth = 0) {
    const t = String(v).trim();
    const ref = /^var\(\s*(--[\w-]+)\s*(?:,([^)]*))?\)$/.exec(t);
    if (ref && depth < 3) {
        const defs = rs.flatMap((r) => r.decls).filter(([p]) => p === ref[1]);
        return leadingNumber(defs.length ? defs[defs.length - 1][1] : (ref[2] || ''), rs, depth + 1);
    }
    const calc = /^calc\(\s*(-?[\d.]+)/.exec(t);
    return parseFloat(calc ? calc[1] : t);
}

// Each shadow as offsets and blur; colour words and functions dropped.
function shadows(value) {
    return splitTop(value).map((one) => {
        const nums = one.replace(/rgba?\([^)]*\)|hsla?\([^)]*\)|#[0-9a-f]+/gi, ' ').split(/\s+/).map(px).filter((n) => n !== null);
        return { inset: /\binset\b/.test(one), x: nums[0], y: nums[1], blur: nums[2] || 0, coloured: /rgba?\(|hsla?\(|#/.test(one) };
    }).filter((s) => s.x !== undefined && s.y !== undefined);
}

function decls(body) {
    return body.split(';').map((d) => d.split(':')).filter((p) => p.length > 1)
        .map(([p, ...v]) => [p.trim().toLowerCase(), v.join(':').trim()]);
}

// [{ sel, decls: [[prop, value]] }] from every <style> block and style="" attribute.
function rules(html) {
    const out = [];
    for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
        const css = m[1].replace(/\/\*[\s\S]*?\*\//g, '');
        for (const r of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) out.push({ sel: r[1].trim(), decls: decls(r[2]) });
    }
    for (const m of html.matchAll(/\sstyle\s*=\s*"([^"]*)"/gi)) out.push({ sel: '[style]', decls: decls(m[1]) });
    return out;
}

function text(html) {
    return html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ');
}

// a length in px, with rem as 16px; null when not plainly readable (calc, var, keywords)
function len(t) {
    const m = /^([\d.]+)(px|rem)$/.exec(t);
    return m ? Number(m[1]) * (m[2] === 'rem' ? 16 : 1) : null;
}

// ratio of line-height to font size; the last declaration that sets each wins, and a font
// shorthand without /line-height resets it to normal. null when unknown
function ratio(ds) {
    let size = null;
    let lh = null;
    for (const [p, raw] of ds) {
        const v = raw.replace(/\s*!important\s*$/i, '').trim();
        if (p === 'font-size') size = len(v);
        else if (p === 'line-height') lh = v;
        else if (p === 'font') {
            const sh = /(?:^|\s)([\d.]+(?:px|rem))(?:\s*\/\s*(\S+))?(?=\s|$)/.exec(v);
            size = sh ? len(sh[1]) : null;
            lh = sh && sh[2] || null;
        }
    }
    const m = lh && /^([\d.]+)(px|rem|%|em)?$/.exec(lh);
    if (!m) return null;
    const n = Number(m[1]);
    if (m[2] === '%') return n / 100;
    if (m[2] === 'px' || m[2] === 'rem') return size ? len(lh) / size : null;
    return n;
}

// One section runs from a data-job element's opening tag to its closing tag, so nothing after the block (a footer's data-recommended) counts;
// a job nested in another is not supported, and its marks count in both (rules/screen-jobs.md).
const jobSections = (html, job) => {
    const out = [];
    const open = /<(\w+)\b[^>]*?\sdata-job\s*=\s*(["'])(\w+)\2[^>]*>/g;
    for (let m; (m = open.exec(html));) {
        if (m[3] !== job) continue;
        const tag = new RegExp('<(/?)' + m[1] + '\\b[^>]*>', 'gi');
        tag.lastIndex = open.lastIndex;
        let depth = 1, end = html.length;
        for (let t; depth && (t = tag.exec(html));) {
            depth += t[1] ? -1 : (t[0].endsWith('/>') ? 0 : 1);
            if (!depth) end = t.index;
        }
        out.push(html.slice(m.index, end));
    }
    return out;
};

// Known approximations, kept rather than fixed (docs/90-agent/todo/entry-5.md):
// - a selector like `p-card` is read as `p` when only the leading name is tested;
// - `ratio()` honours a later override inside one rule only, so `h1{line-height:1.1}`
//   followed by another `h1{line-height:1.6}` rule or an @media override can still flag;
// - `pseudoText` looks at the first token of `content`, so `"(" attr(x) ")"`,
//   `"" counter(x)` and `var(--t)` stay exempt and an icon-font escape like `"101"`
//   is read as text;
// - the station CSS font-size floor is exempt when `content` and the size sit in two rules.
// Only the letter-spacing spellings (calc, var) are resolved.
const RULES = {
    'gradient-text': (rs) => rs.flatMap((r) => r.decls.filter(([p, v]) => /background-clip$/.test(p) && /\btext\b/.test(v)).map(() => r.sel)),
    'purple-gradient': (rs) => rs.flatMap((r) => r.decls.filter(([p, v]) => /^background/.test(p) && /gradient\(/.test(v)
        && colours(v).some(({ h, s }) => h >= 240 && h <= 300 && s > 0.4)).map(() => r.sel)),
    glow: (rs) => rs.flatMap((r) => r.decls.filter(([p, v]) => /^(box|text)-shadow$/.test(p)
        && shadows(v).some((s) => !s.inset && s.x === 0 && s.y === 0 && s.blur >= 8 && s.coloured)).map(() => r.sel)),
    'hard-shadow': (rs) => rs.flatMap((r) => r.decls.filter(([p, v]) => p === 'box-shadow'
        && shadows(v).some((s) => (s.x !== 0 || s.y !== 0) && s.blur === 0)).map(() => r.sel)),
    'side-stripe': (rs) => rs.flatMap((r) => r.decls.filter(([p, v]) => /^border-(left|right|inline-start|inline-end)(-width)?$/.test(p)
        && (px(v.split(/\s+/)[0]) || 0) > 1).map(() => r.sel)),
    'caps-label': (rs) => rs.filter((r) => r.decls.some(([p, v]) => p === 'text-transform' && v === 'uppercase')
        && r.decls.some(([p, v]) => p === 'letter-spacing' && !/^(0|normal)/.test(v))).map((r) => r.sel),
    glass: (rs) => rs.filter((r) => r.decls.some(([p]) => /backdrop-filter$/.test(p))
        && !r.decls.some(([p, v]) => p === 'position' && v === 'fixed')).map((r) => r.sel),
    'small-text': (rs) => rs.flatMap((r) => r.decls.filter(([p, v]) => p === 'font-size' && /px$/.test(v) && px(v) < 12).map(([, v]) => r.sel + ' ' + v)),
    'pure-bw': (rs) => rs.flatMap((r) => r.decls.filter(([, v]) => /#(fff|ffffff|000|000000)\b/i.test(v)).map(([p, v]) => r.sel + ' ' + p + ':' + v)),
    'transition-all': (rs) => rs.flatMap((r) => r.decls.filter(([p, v]) => p === 'transition' && /^all\b/.test(v)).map(() => r.sel)),
    'font-families': (rs) => {
        const fams = new Set(rs.flatMap((r) => r.decls.filter(([p]) => p === 'font-family')
            .map(([, v]) => v.split(',')[0].replace(/["']/g, '').trim().toLowerCase())));
        return fams.size > 3 ? [[...fams].join(', ')] : [];
    },
    'accent-overuse': (rs) => {
        const users = rs.filter((r) => r.decls.some(([p, v]) => !p.startsWith('--') && /var\(--accent/.test(v))).map((r) => r.sel);
        // :hover, ::before and :not(...) restate the same element, so they are not a second use
        const bases = new Set(users.flatMap((sel) => splitTop(sel).map((x) => x.replace(/::?[\w-]+(\([^)]*\))?/g, '').trim())));
        return bases.size > 1 ? [...bases] : [];
    },
    'cjk-heading-leading': (rs, html) => {
        if (!/\p{Script=Han}/u.test(text(html))) return [];
        const tight = (ds) => { const x = ratio(ds); return x !== null && x < 1.3; };
        const lastIsHeading = (sel) => /^h[1-6](?![\w-])/i.test(sel.trim().split(/\s*[>+~]\s*|\s+/).pop());
        const inline = [...html.matchAll(/<h[1-6]\b[^>]*?\sstyle\s*=\s*"([^"]*)"/gi)].filter((m) => tight(decls(m[1]))).map(() => '[style]');
        return rs.filter((r) => r.sel !== '[style]' && splitTop(r.sel).some(lastIsHeading) && tight(r.decls)).map((r) => r.sel).concat(inline);
    },
    'cjk-body-leading': (rs, html) => {
        if (!/\p{Script=Han}/u.test(text(html))) return [];
        const loose = (ds) => { const x = ratio(ds); return x !== null && x < 1.7; };
        const lastIsBody = (sel) => /^(body|p|li)(?![\w-])/i.test(sel.trim().split(/\s*[>+~]\s*|\s+/).pop());
        const inline = [...html.matchAll(/<(?:body|p|li)\b[^>]*?\sstyle\s*=\s*"([^"]*)"/gi)].filter((m) => loose(decls(m[1]))).map(() => '[style]');
        return rs.filter((r) => r.sel !== '[style]' && splitTop(r.sel).some(lastIsBody) && loose(r.decls)).map((r) => r.sel).concat(inline);
    },
    'cjk-negative-tracking': (rs, html) => {
        if (!/\p{Script=Han}/u.test(text(html))) return [];
        return rs.filter((r) => r.decls.some(([p, v]) => p === 'letter-spacing' && leadingNumber(v, rs) < 0)).map((r) => r.sel);
    },
    emoji: (_rs, html) => text(html).match(/\p{Extended_Pictographic}/gu) || [],
    filler: (_rs, html) => text(html).match(/\blorem ipsum\b|\bacme\b|\bjohn doe\b/gi) || [],
    'job-compare-order': (_rs, html) => jobSections(html, 'compare').filter((s) => {
        const sw = s.search(/\sdata-switch\b/);
        const item = s.search(/\sdata-compared\b/);
        return sw >= 0 && item >= 0 && sw > item;
    }).map(() => 'data-switch after data-compared'),
    'job-decide-one': (_rs, html) => jobSections(html, 'decide').map((s) => (s.match(/\sdata-recommended\b/g) || []).length).filter((n) => n !== 1).map((n) => n + ' data-recommended'),
};

function lint(html, catalog) {
    const rs = rules(html);
    const byRule = {};
    for (const e of (catalog && catalog.items) || []) if (e.check !== 'review') (byRule[e.check] = byRule[e.check] || []).push(e.id);
    const hits = [];
    for (const [id, fn] of Object.entries(RULES)) {
        for (const where of fn(rs, html)) hits.push({ rule: id, catalog: (byRule[id] || ['-']).join(','), where });
    }
    return hits;
}

module.exports = { lint, RULES };

if (require.main === module) {
    const file = process.argv[2];
    if (!file) { console.error('usage: design-lint.js <page.html>'); process.exit(2); }
    const catalog = fs.existsSync(CATALOG) ? JSON.parse(fs.readFileSync(CATALOG, 'utf8')) : null;
    const hits = lint(fs.readFileSync(file, 'utf8'), catalog);
    for (const h of hits) console.log(h.rule + '  ' + h.catalog + '  ' + h.where);
    console.log(hits.length ? 'design-lint: ' + hits.length + ' hit(s)' : 'design-lint: clean');
    process.exit(hits.length ? 1 : 0);
}
