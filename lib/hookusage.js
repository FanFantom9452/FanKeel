'use strict';

// What one hook payload says a turn spent, for a session that has no
// transcript to read it from (station-77: CLI 2.1.319 writes none where
// `lib/detail.js` looks). `hooks/stop.js` calls `fromPayload` each turn and
// folds the result into the entry's `usage` with `addTo`; a session with a
// transcript never comes here, `hooks/leave.js` reads that whole.
//
// The entry's `usage.models` has the shape `lib/usage.js` builds and
// `lib/prices.js` `costOf` reads, so the station prices it without knowing
// where it came from. `source: 'hook'` says it did not come from a
// transcript, which is also what lets `addTo` refuse to add to one that did.
const crypto = require('node:crypto');

const MAX_IDS = 50;
const TOKEN_KEYS = ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'];

const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasTokens = (u) => isObj(u) && TOKEN_KEYS.some((k) => num(u[k]) > 0);

// `model` is a string in a hook payload and `{ id, display_name }` in a status
// line's; both are read.
function modelOf(v) {
    if (typeof v === 'string' && v) return v;
    if (isObj(v) && typeof v.id === 'string' && v.id) return v.id;
    return null;
}

// The usage of one turn, from the first of three shapes that has tokens and a
// model. `id` is the request's own when the payload names one, else a hash of
// what the turn said, so the same Stop firing twice counts once.
function fromPayload(payload) {
    if (!isObj(payload)) return null;
    const message = isObj(payload.message) ? payload.message : null;
    const window = isObj(payload.context_window) ? payload.context_window : null;
    const shapes = [
        { usage: payload.usage, model: payload.model, id: payload.request_id },
        { usage: message && message.usage, model: message && message.model, id: message && message.id },
        { usage: window && window.current_usage, model: payload.model, id: null },
    ];
    for (const s of shapes) {
        const model = modelOf(s.model);
        if (!model || !hasTokens(s.usage)) continue;
        const id = typeof s.id === 'string' && s.id ? s.id
            : crypto.createHash('sha1').update(JSON.stringify([model, s.usage, payload.last_assistant_message || ''])).digest('hex');
        return { id, model, usage: s.usage };
    }
    return null;
}

const blank = () => ({ input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 });

// `prev` plus one turn, as a new object; `null` when nothing should be written
// — `prev` is a transcript total (no `source: 'hook'`), or this turn is
// already in `prev.ids`.
function addTo(prev, got) {
    if (isObj(prev) && prev.source !== 'hook') return null;
    const base = isObj(prev) ? prev : { requests: 0, models: {}, ids: [] };
    const ids = Array.isArray(base.ids) ? base.ids : [];
    if (ids.includes(got.id)) return null;
    const models = {};
    for (const [id, m] of Object.entries(base.models || {})) models[id] = Object.assign(blank(), m);
    const m = models[got.model] || (models[got.model] = blank());
    const u = got.usage;
    m.input += num(u.input_tokens);
    m.output += num(u.output_tokens);
    m.cacheRead += num(u.cache_read_input_tokens);
    if (isObj(u.cache_creation)) {
        m.cacheWrite5m += num(u.cache_creation.ephemeral_5m_input_tokens);
        m.cacheWrite1h += num(u.cache_creation.ephemeral_1h_input_tokens);
    } else {
        m.cacheWrite5m += num(u.cache_creation_input_tokens);
    }
    return { requests: num(base.requests) + 1, models, wakes: 0, source: 'hook', ids: ids.concat(got.id).slice(-MAX_IDS) };
}

module.exports = { fromPayload, addTo };
