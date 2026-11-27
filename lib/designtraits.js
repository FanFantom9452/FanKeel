'use strict';
// Which rule modules under skills/fankeel-design/rules/ a mockup loads,
// read from the project: a user map, the surface and whether the approach
// changes motion — and mobile-web only when the session passes `phone`, its
// record of the user's answer to 關卡 A 題 2 (design-entry-gate §6). `nature:`
// and `--nature` are read without case, and a word outside NATURES throws
// (design-22); `--saas` forces the saas module.
const fs = require('node:fs');
const path = require('node:path');

const ALWAYS = ['universal', 'a11y', 'data-extremes'];
// What a project is, declared once in users.md as `nature: saas, landing`.
const NATURES = ['tool', 'saas', 'app', 'landing'];

// The closed scene list (design-31, skills/fankeel-design/scenes/README.md):
// the flow table's `scenes` column, `--scene` and the lints all read it here.
const SCENES = ['first-run', 'auth', 'form-entry', 'search-filter', 'browse-data', 'edit-save', 'destructive', 'wait-feedback', 'checkout-billing', 'settings', 'upload', 'ai-stream', 'collab', 'overlay', 'none'];
// The word a screen `kind:` implies; pricing and phone-home imply none, screen-jobs owns them.
const KIND_SCENE = { onboarding: 'first-run', 'sign-in': 'auth', 'sign-up': 'auth', integrations: 'search-filter', dashboard: 'browse-data' };
// Step wording that calls for a word.
const SCENE_WORDS = [
    [/刪除|delete|remove/i, 'destructive'],
    [/付款|結帳|pay|checkout/i, 'checkout-billing'],
    [/搜尋|篩選|search|filter/i, 'search-filter'],
    [/上傳|upload/i, 'upload'],
];
const SCENE_DIR = path.join(__dirname, '..', 'skills', 'fankeel-design', 'scenes');

// An unknown word is an error, not a silent drop (design-22): `nature: sass`
// used to load no saas rules and nobody knew. Both paths reach here — the
// users.md line and --nature — so the script exits 1 on either.
function natures(line) {
    const words = String(line || '').toLowerCase().split(/[,\s]+/).filter(Boolean);
    const bad = words.filter((n) => !NATURES.includes(n));
    if (bad.length) {
        const e = new Error('unknown nature: ' + bad.join(', ') + ' (known: ' + NATURES.join(', ') + ')');
        e.code = 'FANKEEL_NATURE';
        throw e;
    }
    return words;
}

function userMap(dir) {
    const stack = [path.join(dir, 'docs')];
    while (stack.length) {
        const d = stack.pop();
        let entries;
        try {
            entries = fs.readdirSync(d, { withFileTypes: true });
        } catch {
            continue;
        }
        for (const e of entries) {
            if (e.isDirectory()) {
                if (e.name !== 'node_modules' && !e.name.startsWith('.')) stack.push(path.join(d, e.name));
            } else if (e.name === 'users.md') {
                return path.join(d, e.name);
            }
        }
    }
    return null;
}

function traits(dir, opts = {}) {
    const out = [];
    const map = userMap(dir);
    const text = map ? fs.readFileSync(map, 'utf8') : '';
    const declared = text.match(/^nature:\s*(.+)$/m);
    const given = opts.nature !== undefined;
    const nature = natures(given ? opts.nature : declared && declared[1]);
    const said = given ? '--nature' : 'nature: ' + nature.join(', ');
    let surface = opts.surface;
    let why = 'surface: ' + surface;
    if (!surface && nature.length) {
        surface = nature.every((n) => n === 'landing') ? 'persuade' : 'operate';
        why = said;
    } else if (!surface && map) {
        surface = 'operate';
        why = 'users.md under docs/';
    }
    if (surface === 'operate') out.push({ name: 'operate', why });
    if (surface === 'persuade') out.push({ name: 'landing', why });
    if (/^.*\bkind:\s*\S/m.test(text)) {
        out.push({ name: 'screen-jobs', why: 'users.md declares kind:' });
    }
    // Not a narrow page in the project's screenshot list, not the profile
    // key: those answered for the user (design-entry-gate §6). A task that is
    // itself a phone screen gets here the same way — its `mockup:` line says
    // `phone <width>` and the session passes it.
    if (opts.phone) out.push({ name: 'mobile-web', why: '--phone' });
    if (opts.saas) out.push({ name: 'saas', why: '--saas' });
    else if (surface === 'operate' && nature.includes('saas')) out.push({ name: 'saas', why: said });
    if (nature.includes('app') && surface !== 'persuade') out.push({ name: 'app', why: said });
    if (opts.motion) out.push({ name: 'motion', why: '--motion' });
    for (const name of ALWAYS) out.push({ name, why: 'always' });
    // A word with no card yet loads nothing; the script has already refused unknown words.
    for (const name of opts.scene || []) {
        if (fs.existsSync(path.join(SCENE_DIR, name + '.md'))) out.push({ name, file: path.join(SCENE_DIR, name + '.md'), why: '--scene' });
    }
    return out;
}

module.exports = { traits, userMap, SCENES, KIND_SCENE, SCENE_WORDS };
