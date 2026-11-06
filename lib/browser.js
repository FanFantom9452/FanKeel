'use strict';
// render-gate §3: where a Chromium-family browser might be. raw CDP stays the
// driver, so nothing here installs anything; it only looks, and says what to
// run when it finds nothing.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const NONE_FOUND = 'render: no Chromium-family browser found (FANKEEL_BROWSER, CHROME_PATH, PUPPETEER_EXECUTABLE_PATH, Edge, Chrome, or a ms-playwright / puppeteer cache)\n'
    + 'render: to get one, run `npx playwright install chromium` — ask the user once before running it; the next run finds it and nothing is asked again\n';

const versionKey = (name) => (name.match(/\d+/g) || []).map(Number);
function newerFirst(a, b) {
    const x = versionKey(a);
    const y = versionKey(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
        const d = (y[i] || 0) - (x[i] || 0);
        if (d) return d;
    }
    return 0;
}

// `dir`'s sub-directories matching `re`, newest first, each joined with every tail.
function builds(dir, re, tails) {
    let names;
    try {
        names = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && re.test(d.name)).map((d) => d.name);
    } catch (e) {
        return [];
    }
    return names.sort(newerFirst).flatMap((n) => tails.map((t) => path.join(dir, n, ...t)));
}

function candidates({ env, platform, home }) {
    const out = [];
    if (env.FANKEEL_BROWSER) out.push(env.FANKEEL_BROWSER);
    if (env.FANKEEL_NO_FALLBACK === '1') return out;
    for (const k of ['CHROME_PATH', 'PUPPETEER_EXECUTABLE_PATH']) if (env[k]) out.push(env[k]);
    const puppeteer = path.join(home, '.cache', 'puppeteer', 'chrome');
    if (platform === 'win32') {
        const local = env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
        // Program Files comes from env, not a literal, so a caller's env decides what is looked at
        if (env['ProgramFiles(x86)']) out.push(path.join(env['ProgramFiles(x86)'], 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
        if (env.ProgramFiles) out.push(path.join(env.ProgramFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'));
        out.push(path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'));
        out.push(...builds(path.join(local, 'ms-playwright'), /^chromium-\d+$/, [['chrome-win', 'chrome.exe'], ['chrome-win64', 'chrome.exe']]));
        out.push(...builds(puppeteer, /^win(32|64)-/, [['chrome-win64', 'chrome.exe'], ['chrome-win32', 'chrome.exe']]));
    } else if (platform === 'darwin') {
        out.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium');
        out.push(...builds(path.join(home, 'Library', 'Caches', 'ms-playwright'), /^chromium-\d+$/, [['chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium']]));
        out.push(...builds(puppeteer, /^mac(_arm)?-/, [['chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'], ['chrome-mac-x64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing']]));
    } else {
        for (const name of ['chromium', 'google-chrome']) {
            const found = spawnSync('which', [name], { encoding: 'utf8', env });
            if (found.status === 0 && found.stdout.trim()) out.push(found.stdout.trim());
        }
        out.push(...builds(path.join(home, '.cache', 'ms-playwright'), /^chromium-\d+$/, [['chrome-linux', 'chrome']]));
        out.push(...builds(puppeteer, /^linux-/, [['chrome-linux64', 'chrome']]));
    }
    return out;
}

function findBrowser(opts) {
    const o = Object.assign({ env: process.env, platform: process.platform, home: os.homedir() }, opts);
    for (const c of candidates(o)) if (fs.existsSync(c)) return c;
    return null;
}

module.exports = { findBrowser, NONE_FOUND };
