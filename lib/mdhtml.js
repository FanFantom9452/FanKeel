'use strict';

// gate-report §2 (docs/99-archive/2026-11-28-gate-report-design.md): the one md→HTML renderer.
// `mdToHtml` is the judgement page's (moved from lib/judgepage.js unchanged, which still draws
// through it); `reportHtml` draws a gate report for the station's gate page. No dependency.
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
// A browser drops leading C0 controls and spaces, and tabs/newlines anywhere, before it reads the
// scheme, so `\x02javascript:` fails SCHEME yet runs: an href holding any of them is never linked.
const linkable = (href) => !/[\x00-\x20\x7f]/.test(href) && (!SCHEME.test(href) || /^https?:/i.test(href));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Escaped first, so every tag below is ours; a link keeps a relative path or
// an http(s) url and leaves any other scheme as text.
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const link = (all, t, href) => (linkable(href) ? '<a href="' + href + '">' + t + '</a>' : all);
// ask-4 A11 (judgement 108:175): an image filed beside the record is a bare
// file name, no slash and no scheme, and is drawn; any other ![..](..) falls
// to the link rule. Never a data URI: the page is a tracked file, so an
// inlined image would be in git. Code spans are left alone, so a record that
// quotes the syntax in backticks does not draw a broken image.
const IMG = /!\[([^\]]*)\]\(([^)\s/\\]+)\)/g;
// render-17: `[`, `]` and `*` inside an image's src or alt are written as character
// references, so neither the LINK pass nor the bold pass after it can start or end a
// match inside the img tag and put a quote into its attributes. A browser decodes
// them back, so the src still loads the same file.
const ATTR = (s) => s.replace(/[[\]*]/g, (c) => '&#' + c.charCodeAt(0) + ';');
const image = (all, alt, src) => (SCHEME.test(src) ? all : '<img src="' + ATTR(src) + '" alt="' + ATTR(alt) + '" loading="lazy">');
function inline(s) {
    return esc(s)
        .split(/(`[^`]+`)/)
        .map((part, i) => (i % 2 ? '<code>' + part.slice(1, -1) + '</code>' : part.replace(IMG, image)))
        .join('')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(LINK, link);
}

const TABLE = /^\s*\|.*\|\s*$/;
const RULE = /^\s*\|[\s:|-]+\|\s*$/;
const ITEM = /^\s*(?:[-*]|\d+\.)\s+(.*)$/;
const BREAK = /^(```|#{1,4}\s|\s*\||\s*(?:[-*]|\d+\.)\s)/;
const cells = (l) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

// The markdown a judgement holds: headings to h4, fenced code, pipe tables,
// flat lists and paragraphs. The n-th ```chartroom fence takes svgs[n].
function mdToHtml(md, svgs) {
    const lines = String(md).replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let drawn = 0;
    let i = 0;
    while (i < lines.length) {
        const line = lines[i];
        const fence = /^```(\S*)\s*$/.exec(line);
        if (fence) {
            const body = [];
            for (i++; i < lines.length && !/^```\s*$/.test(lines[i]); i++) body.push(lines[i]);
            i++;
            if (fence[1] === 'chartroom') out.push('<figure class="board">' + ((svgs || [])[drawn++] || '<pre>' + esc(body.join('\n')) + '</pre>') + '</figure>');
            else out.push('<pre><code>' + esc(body.join('\n')) + '</code></pre>');
            continue;
        }
        const h = /^(#{1,4})\s+(.*)$/.exec(line);
        if (h) {
            out.push('<h' + h[1].length + '>' + inline(h[2]) + '</h' + h[1].length + '>');
            i++;
            continue;
        }
        if (TABLE.test(line) && i + 1 < lines.length && RULE.test(lines[i + 1])) {
            const head = cells(line);
            const rows = [];
            for (i += 2; i < lines.length && TABLE.test(lines[i]); i++) rows.push(cells(lines[i]));
            out.push('<table><thead><tr>' + head.map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>'
                + rows.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>');
            continue;
        }
        if (ITEM.test(line)) {
            const tag = /^\s*\d+\./.test(line) ? 'ol' : 'ul';
            const items = [];
            for (; i < lines.length && ITEM.test(lines[i]); i++) items.push(ITEM.exec(lines[i])[1]);
            out.push('<' + tag + '>' + items.map((t) => '<li>' + inline(t) + '</li>').join('') + '</' + tag + '>');
            continue;
        }
        if (!line.trim()) {
            i++;
            continue;
        }
        const para = [line];
        for (i++; i < lines.length && lines[i].trim() && !BREAK.test(lines[i]); i++) para.push(lines[i]);
        out.push('<p>' + inline(para.join('\n')).replace(/\n/g, '<br>') + '</p>');
    }
    return out.join('\n');
}

// ---- reportHtml: a stage's gate report for the station's gate page (gate-report §2) ----
// The last ```json gate fence and everything after it is the question, not report text. `#`–`####`
// draw one level down (h2–h5) so the page keeps its own h1. Where any `##` exists each opens a
// <section id="r-<n>"> and the toc is those headings; with none, the report's own shapes are its
// sections: a list whose items mostly lead with path:line, a list where every item carries one key
// (`- modules: …`), a run of `key: value` lines, and a bare `key:` line heading what is under it.
// Nothing else carries an id, so the toc and the html's sections always count the same.
const REPORT_MAX = 102400;
const CUT = '<p class="md-cut">已截斷，全文見原稿</p>';
const FOLD_OVER = 20;
const GATE_FENCE = /^```json gate[ \t]*$/gm;
// path:line, a range, and more `、:n` of the same file. A slash is required, so a bare `Files.tsx:2`
// or a clock stays text; the lookbehind keeps a url's or a longer path's tail from matching.
const REF = /(?<![\w./:-])((?:[\w.-]+\/)+[\w.-]+\.[A-Za-z0-9]{1,6}):(\d+)((?:-\d+)?)((?:、:\d+(?:-\d+)?)*)/g;
const LEADS_REF = /^`?(?:[\w.-]+\/)+[\w.-]+\.[A-Za-z0-9]{1,6}:\d+/;
const R_ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
const KEY = '([a-z][a-z0-9 ,-]{0,28}[a-z0-9]|[\\u3400-\\u9fff][\\u3400-\\u9fff・]{0,11})';
const R_KV = new RegExp('^' + KEY + ': (\\S.*)$');
const R_BARE = new RegExp('^' + KEY + ':\\s*$');
const R_BREAK = /^(```|#{1,4}\s|>|\s*\||\s*(?:[-*]|\d+\.)\s)/;

const refA = (p, n, label) => '<a class="md-ref" href="#/files?path=' + encodeURIComponent(p) + '&mode=content&line=' + n + '">' + label + '</a>';
// `s` is escaped already: a path holds no character esc changes.
const refs = (s) => s.replace(REF, (all, p, n, range, more) => refA(p, n, p + ':' + n + range)
    + more.replace(/、:(\d+)((?:-\d+)?)/g, (m, k, r) => '、' + refA(p, k, ':' + k + r)));
const MDLINK = /\[([^\]]+)\]\(([^)\s\x00]+)\)/g;
// Code spans stand aside as \0<n>\0 while [text](href) and **bold** are found, so a code span can sit
// in a link label or in bold and its own text is never bolded. Paths link in prose and in code spans,
// but not in a link label (its spans become \0<n>\1), so a label never nests a second <a>.
function rInline(s) {
    const codes = [];
    const text = String(s).replace(/[\x00\x01]/g, '').replace(/`[^`]+`/g, (c) => '\x00' + (codes.push(c.slice(1, -1)) - 1) + '\x00');
    let out = '';
    let at = 0;
    text.replace(MDLINK, (all, t, href, idx) => {
        out += refs(esc(text.slice(at, idx)));
        out += linkable(href) ? '<a href="' + esc(href) + '">' + esc(t).replace(/\x00(\d+)\x00/g, '\x00$1\x01') + '</a>' : esc(all);
        at = idx + all.length;
        return all;
    });
    return (out + refs(esc(text.slice(at))))
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\x00(\d+)([\x00\x01])/g, (m, n, end) => '<code>' + (end === '\x00' ? refs(esc(codes[n])) : esc(codes[n])) + '</code>');
}

const indentOf = (m) => m[1].replace(/\t/g, '    ').length;
// One level of nesting: an item indented past the list's first item is a child of the item above
// it, and any deeper indent joins that same child list. A non-blank indented line continues the
// item above it. A blank line ends the list.
function readList(L, i) {
    const base = indentOf(R_ITEM.exec(L[i]));
    const items = [];
    for (; i < L.length; i++) {
        const m = R_ITEM.exec(L[i]);
        if (m && indentOf(m) > base && items.length) items[items.length - 1].kids.push(m[3]);
        else if (m) items.push({ text: m[3], ord: /\d/.test(m[2]), kids: [] });
        else if (L[i].trim() && /^\s+\S/.test(L[i]) && items.length) {
            const last = items[items.length - 1];
            if (last.kids.length) last.kids[last.kids.length - 1] += ' ' + L[i].trim();
            else last.text += ' ' + L[i].trim();
        } else break;
    }
    return { items, next: i };
}
function listHtml(items) {
    const tag = items[0].ord ? 'ol' : 'ul';
    return '<' + tag + '>' + items.map((it) => '<li>' + rInline(it.text)
        + (it.kids.length ? '<ul>' + it.kids.map((k) => '<li>' + rInline(k) + '</li>').join('') + '</ul>' : '')
        + '</li>').join('') + '</' + tag + '>';
}
// The one key every item of a flat list opens with (`- modules: …`), or null.
function keyOf(items) {
    let key = null;
    for (const it of items) {
        const m = R_KV.exec(it.text);
        if (!m || it.kids.length || (key !== null && m[1] !== key)) return null;
        key = m[1];
    }
    return key;
}
function keyedHtml(key, items) {
    const lis = items.map((it) => '<li>' + rInline(R_KV.exec(it.text)[2]) + '</li>').join('');
    if (items.length <= FOLD_OVER) return '<h4>' + esc(key) + '</h4><ul class="md-keyed">' + lis + '</ul>';
    return '<details class="md-fold"><summary>' + esc(key) + ' · ' + items.length + ' 項</summary><ul class="md-keyed">' + lis + '</ul></details>';
}

// The report as blocks: { html, head } where head is a `##` title, { html, title } where title is a
// shape's toc entry, or { html } alone.
function blocksOf(L) {
    const out = [];
    let i = 0;
    while (i < L.length) {
        const line = L[i];
        const fence = /^```(\S*)\s*$/.exec(line);
        if (fence) {
            const body = [];
            for (i++; i < L.length && !/^```\s*$/.test(L[i]); i++) body.push(L[i]);
            i++;
            out.push({ html: '<pre><code>' + esc(body.join('\n')) + '</code></pre>' });
            continue;
        }
        const h = /^(#{1,4})\s+(.*)$/.exec(line);
        if (h) {
            const n = h[1].length + 1;
            out.push({ html: '<h' + n + '>' + rInline(h[2]) + '</h' + n + '>', head: h[1].length === 2 ? h[2].replace(/`/g, '').trim() : null });
            i++;
            continue;
        }
        if (TABLE.test(line) && i + 1 < L.length && RULE.test(L[i + 1])) {
            const head = cells(line);
            const rows = [];
            for (i += 2; i < L.length && TABLE.test(L[i]); i++) rows.push(cells(L[i]));
            out.push({ html: '<div class="md-table" role="region" tabindex="0" aria-label="表格：' + esc(head.join('、').replace(/[`*]/g, '')) + '"><table><thead><tr>' + head.map((c) => '<th>' + rInline(c) + '</th>').join('')
                + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + rInline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' });
            continue;
        }
        if (/^>/.test(line)) {
            const q = [];
            for (; i < L.length && /^>/.test(L[i]); i++) q.push(L[i].replace(/^>\s?/, ''));
            out.push({ html: '<blockquote><p>' + rInline(q.join('\n')).replace(/\n/g, '<br>') + '</p></blockquote>' });
            continue;
        }
        if (R_ITEM.test(line)) {
            const got = readList(L, i);
            i = got.next;
            const key = keyOf(got.items);
            if (key) out.push({ html: keyedHtml(key, got.items), title: key });
            else {
                const led = got.items.filter((it) => LEADS_REF.test(it.text)).length;
                out.push({ html: listHtml(got.items), title: led >= got.items.length * 0.7 ? '檔案位置' : null });
            }
            continue;
        }
        const bare = R_BARE.exec(line);
        if (bare) {
            let body = '';
            i++;
            if (i < L.length && R_ITEM.test(L[i])) {
                const got = readList(L, i);
                i = got.next;
                body = listHtml(got.items);
            } else {
                const under = [];
                for (; i < L.length && L[i].trim() && !R_BREAK.test(L[i]) && !R_KV.test(L[i]) && !R_BARE.test(L[i]); i++) under.push(L[i].trim());
                if (under.length) body = '<ul>' + under.map((x) => '<li>' + rInline(x) + '</li>').join('') + '</ul>';
            }
            out.push({ html: '<h4>' + esc(bare[1]) + '</h4>' + body, title: bare[1] });
            continue;
        }
        if (R_KV.test(line)) {
            const kv = [];
            for (; i < L.length && R_KV.test(L[i]); i++) kv.push(R_KV.exec(L[i]));
            out.push({
                html: '<dl class="md-kv">' + kv.map((m) => '<div><dt>' + esc(m[1]) + '</dt><dd>' + rInline(m[2]) + '</dd></div>').join('') + '</dl>',
                title: kv.length > 1 ? kv[0][1] + ' 等 ' + kv.length + ' 項' : kv[0][1],
            });
            continue;
        }
        if (!line.trim()) {
            i++;
            continue;
        }
        const para = [line];
        for (i++; i < L.length && L[i].trim() && !R_BREAK.test(L[i]) && !R_KV.test(L[i]) && !R_BARE.test(L[i]); i++) para.push(L[i]);
        out.push({ html: '<p>' + rInline(para.join('\n')).replace(/\n/g, '<br>') + '</p>' });
    }
    return out;
}

// Blocks into sections, numbered r-1, r-2, … in order, one toc entry each.
function assemble(blocks) {
    const toc = [];
    const parts = [];
    const byHead = blocks.some((b) => b.head);
    let open = false;
    const start = (title) => {
        if (open) parts.push('</section>');
        const id = 'r-' + (toc.length + 1);
        toc.push({ id, title });
        parts.push('<section id="' + id + '">');
        open = true;
    };
    for (const b of blocks) {
        if (byHead) {
            if (b.head) start(b.head);
            parts.push(b.html);
        } else if (b.title) {
            start(b.title);
            parts.push(b.html, '</section>');
            open = false;
        } else parts.push(b.html);
    }
    if (open) parts.push('</section>');
    return { html: parts.join('\n'), toc };
}

function bodyLines(md) {
    const text = String(md == null ? '' : md).replace(/\r\n?/g, '\n');
    let cut = -1;
    for (const m of text.matchAll(GATE_FENCE)) cut = m.index;
    const body = (cut >= 0 ? text.slice(0, cut) : text).replace(/\s+$/, '');
    return body ? body.split('\n') : [];
}

function reportHtml(md) {
    const L = bodyLines(md);
    const whole = assemble(blocksOf(L));
    if (Buffer.byteLength(whole.html) <= REPORT_MAX) return { html: whole.html, toc: whole.toc, truncated: false };
    // Too long: the longest run of whole source lines whose drawing still fits beside the cut line.
    const room = REPORT_MAX - Buffer.byteLength('\n' + CUT);
    let best = { html: '', toc: [] };
    let lo = 0;
    let hi = L.length - 1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const got = assemble(blocksOf(L.slice(0, mid)));
        if (Buffer.byteLength(got.html) <= room) {
            best = got;
            lo = mid + 1;
        } else hi = mid - 1;
    }
    return { html: (best.html ? best.html + '\n' : '') + CUT, toc: best.toc, truncated: true };
}

module.exports = { esc, inline, mdToHtml, reportHtml, REPORT_MAX };
