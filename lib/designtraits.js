'use strict';
// Which rule modules under skills/fankeel-design/rules/ a mockup loads,
// read from the project: a declared phone, a user map, the surface and
// whether the approach changes motion. `nature:` and `--nature` are read
// without case; `--saas` forces the saas module.
const fs = require('node:fs');
const path = require('node:path');
const { mobileDeclared } = require('./shots.js');
const profile = require('./profile.js');

const ALWAYS = ['universal', 'a11y', 'data-extremes'];
// What a project is, declared once in users.md as `nature: saas, landing`.
const NATURES = ['tool', 'saas', 'app', 'landing'];

function natures(line) {
    return String(line || '').toLowerCase().split(/[,\s]+/).filter((n) => NATURES.includes(n));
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
    const render = path.join(dir, '.fankeel', 'render.json');
    if (fs.existsSync(render) && mobileDeclared(fs.readFileSync(render, 'utf8'))) {
        out.push({ name: 'mobile-web', why: '.fankeel/render.json declares a phone' });
    } else if (profile.read(dir, null).values['design.phone'] === true) {
        out.push({ name: 'mobile-web', why: 'design.phone: true' });
    }
    if (opts.saas) out.push({ name: 'saas', why: '--saas' });
    else if (surface === 'operate' && nature.includes('saas')) out.push({ name: 'saas', why: said });
    if (nature.includes('app') && surface !== 'persuade') out.push({ name: 'app', why: said });
    if (opts.motion) out.push({ name: 'motion', why: '--motion' });
    for (const name of ALWAYS) out.push({ name, why: 'always' });
    return out;
}

module.exports = { traits };
