'use strict';
// design-8: a block that shows data (it carries data-rows or data-long, the
// mockup's own marker) is drawn in the three states the guide asks for
// ("Each state is drawn: loading, empty and error"). A variant is a second
// element with the same data-block and a data-state; the probe lists what is
// missing and shoots each variant it finds. act steps cannot reach loading or
// error, which is why the real page is covered by render.json `states` urls.
const fs = require('node:fs');
const path = require('node:path');

const STATES = ['empty', 'loading', 'error'];

// Runs in the page.
function collect() {
    const data = Array.from(new Set(Array.from(document.querySelectorAll('[data-block][data-rows],[data-block][data-long]'))
        .filter((e) => !e.hasAttribute('data-state')).map((e) => e.getAttribute('data-block'))));
    const variants = Array.from(document.querySelectorAll('[data-block][data-state]')).map((e) => {
        const r = e.getBoundingClientRect();
        return { block: e.getAttribute('data-block'), state: e.getAttribute('data-state'), rect: [r.left + scrollX, r.top + scrollY, r.width, r.height] };
    });
    return { data, variants };
}

// A variant with an empty rect (display:none) is not drawn: it counts as missing.
function classify(raw) {
    const missing = [];
    const shown = raw.variants.filter((v) => !v.rect || (v.rect[2] > 0 && v.rect[3] > 0));
    for (const block of raw.data) {
        for (const s of STATES) if (!shown.some((v) => v.block === block && v.state === s)) missing.push(block + ':' + s);
    }
    return { missing, present: shown.filter((v) => raw.data.includes(v.block)) };
}

async function run(cdp, ctx) {
    const got = await cdp.send('Runtime.evaluate', { expression: '(' + collect.toString() + ')()', returnByValue: true });
    if (got.exceptionDetails) throw new Error('states: ' + ((got.result && got.result.description) || got.exceptionDetails.text));
    const { missing, present } = classify(got.result.value);
    const shots = [];
    for (const v of present) {
        const [x, y, width, height] = v.rect;
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x, y, width, height, scale: 1 } });
        const file = path.join(ctx.outDir, ctx.stem + '.state-' + v.block.replace(/[^A-Za-z0-9_-]/g, '_') + '-' + v.state + '.png');
        fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
        shots.push(file);
    }
    return { missing, shots, findings: missing.map((m) => 'state not drawn ' + m) };
}

module.exports = { key: 'states', flag: 'states', run, classify };
