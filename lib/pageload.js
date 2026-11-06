'use strict';
// render-gate §4: what a cell has to get through before its shot counts.
const crypto = require('node:crypto');

const okStatus = (s) => (s >= 200 && s < 400) || (s >= 400 && s <= 403);

// Poll `url` until it answers with an ok status or `timeoutMs` (60 s) passes.
async function pollUp(url, o) {
    const { fetchFn = fetch, sleep, now = Date.now, timeoutMs = 60000, intervalMs = 1000 } = o;
    if (!URL.canParse(url)) return { ok: false, reason: 'not a URL: ' + url };
    const until = now() + timeoutMs;
    let last = 'no answer';
    for (;;) {
        try {
            const r = await fetchFn(url, { redirect: 'manual' });
            if (okStatus(r.status)) return { ok: true, status: r.status };
            last = 'HTTP ' + r.status;
        } catch (e) {
            last = (e.cause && e.cause.code) || e.message;
        }
        if (now() >= until) return { ok: false, reason: 'not up after ' + timeoutMs / 1000 + ' s: ' + last };
        await sleep(intervalMs);
    }
}

// Console errors, page errors, HTTP >= 400 and a crash, kept as the cell's evidence.
function collector() {
    const ev = { console: [], pageerror: [], http: [], crash: false };
    const text = (a) => (a.value !== undefined ? String(a.value) : a.description || '');
    return {
        ev,
        attach(cdp) {
            cdp.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') ev.console.push((p.args || []).map(text).join(' ')); });
            cdp.on('Runtime.exceptionThrown', (p) => { const d = p.exceptionDetails || {}; ev.pageerror.push((d.exception && d.exception.description) || d.text || 'exception'); });
            cdp.on('Network.responseReceived', (p) => { if (p.response && p.response.status >= 400) ev.http.push(p.response.status + ' ' + p.response.url); });
            cdp.on('Inspector.targetCrashed', () => { ev.crash = true; });
        },
    };
}

// Runs in the page.
const PAGE_EXPRESSION = '(() => ({ text: ((document.body && document.body.innerText) || "").trim().length,'
    + ' media: document.querySelectorAll("img,canvas,svg,video,iframe").length, href: location.href }))()';

const LOGIN = /(^|\/)(log-?in|sign-?in|auth|sso|oauth)(\/|$|\.)/i;
function failure(requested, page) {
    if (page.text === 0 && page.media === 0) return 'blank page: no text and no image, canvas, svg or frame';
    const at = (u) => { try { return new URL(u).pathname; } catch (e) { return ''; } };
    if (LOGIN.test(at(page.href)) && !LOGIN.test(at(requested))) return 'redirected to a login page: ' + page.href;
    return null;
}

// Fonts loaded, then two screenshots in a row that are the same bytes; no networkidle.
// With a `ready` selector, wait for that instead and throw, naming it, if it is
// not there after timeoutMs (15 s). The fonts/screenshot path never throws: it returns { settled: false }.
async function waitReady(cdp, selector, o) {
    const { sleep, timeoutMs = 15000 } = o;
    if (selector) {
        const until = Date.now() + timeoutMs;
        for (;;) {
            const r = await cdp.send('Runtime.evaluate', { expression: '!!document.querySelector(' + JSON.stringify(selector) + ')', returnByValue: true });
            if (r.result && r.result.value === true) return { settled: true };
            if (Date.now() > until) throw new Error('ready selector ' + selector + ' did not appear within ' + timeoutMs / 1000 + ' s');
            await sleep(100);
        }
    }
    await cdp.send('Runtime.evaluate', { expression: 'document.fonts ? document.fonts.ready.then(() => true) : true', awaitPromise: true, returnByValue: true });
    let prev = '';
    for (let i = 0; i < 20; i++) {
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
        const sum = crypto.createHash('sha1').update(shot.data).digest('hex');
        if (sum === prev) return { settled: true };
        prev = sum;
        await sleep(100);
    }
    return { settled: false };
}

module.exports = { okStatus, pollUp, collector, failure, waitReady, PAGE_EXPRESSION };
