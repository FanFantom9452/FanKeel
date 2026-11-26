'use strict';
// render-3: seven checks, run in the page by --a11y. The thresholds are fankeel's
// own (guide: 44x44 targets, 8px between them), not Open Design's 24px.
// Measured: reflow at width 320, focus indicator, contrast in the default and
// focused states (every element that directly holds text, the focused state only
// on focusables), target size and spacing, reduced-motion, and (render-13) an
// accessible name on every control. A hover state needs
// CSS.forcePseudoState and is not measured. What a check could not measure for
// one element or sheet (a colour that is not rgb(), a background image or
// gradient, an inline link, a cross-origin stylesheet, an aria-labelledby naming
// an id the page lacks, a control box over 40% of the viewport) is listed in
// `unmeasured`, never counted as passing.
// A control under aria-hidden="true" or inert, inside a closed <details> (outside its summary), or one that is :disabled, is not a focus or tap target (render-11).
// The name check's approach — a control with no name is one finding, a box over
// 40% of the screen is skipped as a container — is borrowed from
// pierridotite/mobile-agent-testers scripts/a11y.py:71-74, MIT licence, copyright its authors.
const TAP = 44;
const GAP = 8;
const SLACK = 1;

const lum = (c) => {
    const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
const ratio = (a, b) => { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

function classify(raw) {
    const errors = [];
    if (raw.reflow.sw > raw.reflow.cw + SLACK) errors.push({ check: 'reflow', sel: 'page', detail: 'scrolls sideways at width ' + raw.reflow.cw + ' (' + raw.reflow.sw + ' wide)' });
    for (const f of raw.focus) if (!f.indicator) errors.push({ check: 'focus-visible', sel: f.sel, detail: 'no outline, shadow or colour change when focused' });
    for (const c of raw.contrast) {
        const need = c.large ? 3 : 4.5;
        const got = ratio(c.fg, c.bg);
        if (got < need) errors.push({ check: 'contrast', sel: c.sel, detail: got.toFixed(2) + ':1 in the ' + c.state + ' state, needs ' + need + ':1' });
    }
    for (const t of raw.targets) if (t.w < TAP || t.h < TAP) errors.push({ check: 'tap-target', sel: t.sel, detail: Math.round(t.w) + 'x' + Math.round(t.h) + ', needs ' + TAP + 'x' + TAP });
    for (let i = 0; i < raw.targets.length; i++) {
        for (let j = i + 1; j < raw.targets.length; j++) {
            const a = raw.targets[i];
            const b = raw.targets[j];
            const dx = Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w));
            const dy = Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h));
            if (Math.max(dx, dy) >= 0 && Math.max(dx, dy) < GAP && a.w >= TAP && a.h >= TAP && b.w >= TAP && b.h >= TAP) {
                errors.push({ check: 'tap-spacing', sel: a.sel + '|' + b.sel, detail: Math.round(Math.max(dx, dy)) + 'px apart, needs ' + GAP });
            }
        }
    }
    if (raw.motion.declared > 0 && !raw.motion.media) errors.push({ check: 'reduced-motion', sel: 'page', detail: raw.motion.declared + ' animation or transition rules over 200ms and no prefers-reduced-motion rule' });
    for (const n of raw.names || []) errors.push({ check: 'name', sel: n.sel, detail: 'no accessible name (no text, aria-label, aria-labelledby, label, title or img alt)' });
    return {
        errors,
        unmeasured: (raw.unmeasured || []).map((u) => u.check + ' ' + u.sel + ': ' + u.why),
        measured: ['reflow', 'focus-visible', 'contrast', 'tap-target', 'tap-spacing', 'reduced-motion', 'name'],
        findings: errors.map((e) => e.check + ' ' + e.sel + ': ' + e.detail),
    };
}

// Runs in the page; `reflow` is measured by the caller at width 320.
function collect() {
    const FOCUSABLE = 'a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])';
    const visible = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const sel = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : '');
    const unmeasured = [];
    const rgb = (v) => { const m = /^rgba?\(([^)]+)\)$/.exec(v); if (!m) return null; const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); if (p.length < 3 || p.some(isNaN)) return null; return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
    const bgOf = (e) => {
        const layers = [];
        for (let n = e; n; n = n.parentElement) {
            const ns = getComputedStyle(n);
            if (ns.backgroundImage !== 'none') return null;
            const c = rgb(ns.backgroundColor);
            if (!c) return null;
            if (c[3] > 0) layers.push(c);
            if (c[3] === 1) break;
        }
        let out = [255, 255, 255];
        for (const c of layers.reverse()) out = [0, 1, 2].map((i) => Math.round(c[i] * c[3] + out[i] * (1 - c[3])));
        return out;
    };
    // render-11: a modal sets aria-hidden or inert on everything behind it, and a disabled
    // control takes no focus or tap; the focus list and the tap targets both read els.
    // A closed <details> keeps its content's rect non-zero, yet that content takes no focus(); its own summary does.
    const inClosedDetails = (e) => {
        for (let d = e.closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) {
            const s = d.querySelector(':scope > summary');
            if (!(s && s.contains(e))) return true;
        }
        return false;
    };
    const outOfReach = (e) => e.matches(':disabled') || e.closest('[aria-hidden="true"],[inert]') !== null || inClosedDetails(e);
    const els = Array.from(document.querySelectorAll(FOCUSABLE)).filter((e) => visible(e) && !outOfReach(e));
    const look = (e) => { const s = getComputedStyle(e); return [s.outlineStyle, s.outlineWidth, s.boxShadow, s.borderColor, s.backgroundColor].join('|'); };
    const focus = [];
    const contrast = [];
    const paint = (e, state) => {
        const s = getComputedStyle(e);
        if (!(e.textContent || '').trim()) return;
        const px = parseFloat(s.fontSize);
        const bold = parseInt(s.fontWeight, 10) >= 700;
        const fg = rgb(s.color);
        const bg = bgOf(e);
        if (!fg || !bg) { unmeasured.push({ check: 'contrast', sel: sel(e), why: 'colour is not rgb() or sits on an image or gradient' }); return; }
        contrast.push({ sel: sel(e), state, fg: fg.slice(0, 3), bg, large: px >= 24 || (px >= 18.66 && bold) });
    };
    const holdsText = (e) => Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.nodeValue.trim()) && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName);
    for (const e of Array.from(document.body.querySelectorAll('*')).filter((x) => holdsText(x) && visible(x) && !els.includes(x))) paint(e, 'default');
    for (const e of els) {
        const before = look(e);
        paint(e, 'default');
        // focus() would scroll a clipping container to reveal the control and undo the clipped() reading below.
        e.focus({ preventScroll: true });
        const s = getComputedStyle(e);
        const ring = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
        focus.push({ sel: sel(e), indicator: ring || s.boxShadow !== 'none' || look(e) !== before });
        paint(e, 'focus');
        e.blur();
    }
    for (const e of els) if (getComputedStyle(e).display === 'inline') unmeasured.push({ check: 'tap-target', sel: sel(e), why: 'inline element, left out of size and spacing' });
    // A scrolled or overflow-clipped ancestor keeps the control's rect non-zero while it cannot be seen or tapped; its centre outside an ancestor's box means it is clipped away.
    const clipped = (e) => {
        const r = e.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        for (let p = e.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
            const s = getComputedStyle(p);
            if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
            const b = p.getBoundingClientRect();
            if (cx < b.left || cx > b.right || cy < b.top || cy > b.bottom) return true;
        }
        return false;
    };
    const targets = els.filter((e) => getComputedStyle(e).display !== 'inline' && !clipped(e)).map((e) => { const r = e.getBoundingClientRect(); return { sel: sel(e), x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; });
    // render-13: a control's accessible name, approximated in the page in accname order —
    // aria-labelledby's text, aria-label, a <label> for a form control, a button-type input's
    // value or an image input's alt, its own rendered text, an img alt or svg <title> inside it,
    // title, placeholder. A plain [tabindex] element has no role that needs a name, so it is not asked.
    const NAMED = 'a[href],button,input,select,textarea,[role="button"],[role="link"],[role="menuitem"],[role="tab"],[role="checkbox"],[role="radio"],[role="switch"],[role="option"]';
    const names = [];
    const textOf = (e) => (e.innerText || e.textContent || '').trim();
    const nameOf = (e) => {
        const by = (e.getAttribute('aria-labelledby') || '').trim();
        if (by) {
            const parts = by.split(/\s+/).map((id) => document.getElementById(id));
            if (parts.some((p) => !p)) return null;
            const t = parts.map(textOf).join(' ').trim();
            if (t) return t;
        }
        const aria = (e.getAttribute('aria-label') || '').trim();
        if (aria) return aria;
        if (e.labels && e.labels.length) {
            const t = Array.from(e.labels).map(textOf).join(' ').trim();
            if (t) return t;
        }
        if (e.tagName === 'INPUT' && /^(submit|reset)$/.test(e.type)) return (e.value || '').trim() || e.type;
        if (e.tagName === 'INPUT' && e.type === 'button') return (e.value || '').trim();
        if (e.tagName === 'INPUT' && e.type === 'image') return (e.getAttribute('alt') || '').trim();
        const own = textOf(e);
        if (own) return own;
        for (const img of Array.from(e.querySelectorAll('img[alt]'))) if (img.getAttribute('alt').trim()) return img.getAttribute('alt').trim();
        for (const t of Array.from(e.querySelectorAll('svg title'))) if (t.textContent.trim()) return t.textContent.trim();
        const title = (e.getAttribute('title') || '').trim();
        if (title) return title;
        return (e.getAttribute('placeholder') || '').trim();
    };
    const screen = innerWidth * innerHeight;
    for (const e of Array.from(document.querySelectorAll(NAMED)).filter((x) => visible(x) && !outOfReach(x))) {
        const r = e.getBoundingClientRect();
        if (r.width * r.height > 0.4 * screen) { unmeasured.push({ check: 'name', sel: sel(e), why: 'box covers over 40% of the viewport, read as a container' }); continue; }
        const n = nameOf(e);
        if (n === null) { unmeasured.push({ check: 'name', sel: sel(e), why: 'aria-labelledby names an id the page does not have' }); continue; }
        if (!n) names.push({ sel: sel(e) });
    }
    let declared = 0;
    let media = false;
    const secs = (v) => Math.max.apply(null, String(v).split(',').map((x) => (x.trim().endsWith('ms') ? parseFloat(x) / 1000 : parseFloat(x)) || 0));
    const walk = (rules) => {
        for (const r of Array.from(rules)) {
            if (r.media && /prefers-reduced-motion/.test(r.media.mediaText)) media = true;
            if (r.cssRules) walk(r.cssRules);
            if (r.style && ((r.style.animationName && r.style.animationName !== 'none' && secs(r.style.animationDuration) > 0.2) || secs(r.style.transitionDuration) > 0.2)) declared += 1;
        }
    };
    for (const sheet of Array.from(document.styleSheets)) { try { walk(sheet.cssRules); } catch (e) { unmeasured.push({ check: 'reduced-motion', sel: sheet.href || 'inline sheet', why: 'stylesheet rules unreadable (cross-origin)' }); } }
    return { focus, contrast, targets, unmeasured, names, motion: { declared, media } };
}

const EXPRESSION = '(' + collect.toString() + ')()';

async function run(cdp, ctx) {
    const [w, h] = ctx.size;
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: h, deviceScaleFactor: 1, mobile: false });
    const wide = await cdp.send('Runtime.evaluate', { expression: '({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })', returnByValue: true });
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    // Headless has no focused page, so :focus-visible never matches a scripted focus() and every control reads as having no indicator.
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    // A click earlier in --act leaves Chrome in pointer modality, where a scripted focus() never matches :focus-visible; a key event puts it back in keyboard modality.
    await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 });
    const got = await cdp.send('Runtime.evaluate', { expression: EXPRESSION, returnByValue: true });
    if (got.exceptionDetails) throw new Error('a11y: ' + ((got.result && got.result.description) || got.exceptionDetails.text));
    return classify(Object.assign({ reflow: wide.result.value }, got.result.value));
}

module.exports = { key: 'a11y', flag: 'a11y', run, classify, ratio };
