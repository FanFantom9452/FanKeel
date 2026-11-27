'use strict';
// Station v3 回顧・花費 (docs/90-agent/plans/2026-11-27-station-v3-design.md §1, mockup-F4.html):
// the server sums every session's `days[]` rows so the page gets one split at a
// time and never the 12.9 MB station-data.js. The rows are lib/detail.js
// `daysOf`'s, priced there by `costSplit`; an older cache with no `days` is
// spent whole on its start day, as lib/station.js `keptDays` (:1001) reads it.
// Labels are station-ui/src/lib/spend.ts `factsOf`'s, so v2 and v3 agree.
const station = require('./station.js');
const detail = require('./detail.js');

const KINDS = ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];
const NO_TASK = '未命名的任務';
const NO_MODEL = '不明 model';
const NO_STAGE = '沒有 stage';
const NO_TYPE = '沒有類型';
const MAIN = '主 session';

const sum5 = (x) => KINDS.reduce((n, k) => n + (Number(x[k]) || 0), 0);

// The range's local days, oldest first, the last one today. Noon of each, so
// a daylight-saving day neither repeats nor drops (lib/station.js seriesOf).
function rangeDays(n, nowMs) {
    const at = new Date(nowMs);
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
        out.push(detail.dayOf(new Date(at.getFullYear(), at.getMonth(), at.getDate() - i, 12).getTime()));
    }
    return out;
}

// lib/station.js keptDays, which it does not export.
function keptDays(s) {
    const started = Date.parse(s.started);
    return [{
        day: Number.isFinite(started) ? detail.dayOf(started) : null,
        stage: null, model: s.detail.model, who: 'main', type: null, tokens: null, cost: null,
        usd: typeof s.detail.usd === 'number' ? s.detail.usd : null,
    }];
}

// The session's quota account key the way serialize writes `account:`
// (lib/station.js:1324, `accountKeyOf` :1142), read only when an account is
// asked for: accountQuota opens every root's limits files.
function accountKeys(model) {
    let q = { accounts: [], bySession: {} };
    try {
        q = station.accountQuota(model) || q;
    } catch {
        // No readable quota: the raw uuid match below still answers.
    }
    return (s) => {
        const uuid = typeof s.account === 'string' ? s.account : '';
        const has = (a) => Array.isArray(a.uuids) && a.uuids.includes(uuid);
        const hit = uuid ? ((q.accounts || []).find((a) => has(a) && a.uuids[0] === uuid) || (q.accounts || []).find(has)) : null;
        return hit ? hit.key : (q.bySession || {})[s.sessionId] || null;
    };
}

function accountHit(keyOf, s, account) {
    const uuid = typeof s.account === 'string' ? s.account : '';
    return keyOf(s) === account || (uuid && (uuid === account || uuid.slice(0, 8) === account));
}

// Every visible session's priced day rows as flat facts. A row with no spend
// (unpriced model, or zero) or no day is left out, as v2 factsOf leaves it.
function factsOf(model, account) {
    const hidden = station.hiddenPkeys(model);
    const keyOf = account ? accountKeys(model) : null;
    const out = [];
    for (const r of model.registries || []) {
        for (const s of r.sessions || []) {
            if (!s || !s.detail || hidden.has(station.pkeyOf(r, s))) continue;
            if (account && !accountHit(keyOf, s, account)) continue;
            const rows = Array.isArray(s.detail.days) ? s.detail.days : keptDays(s);
            for (const d of rows) {
                if (!d || !d.day) continue;
                const cost = d.cost && typeof d.cost === 'object' ? d.cost : null;
                const usd = cost ? sum5(cost) : typeof d.usd === 'number' ? d.usd : 0;
                if (!(usd > 0)) continue;
                const main = d.who === 'main';
                out.push({
                    day: d.day, sid: s.sessionId, task: d.task || s.task || NO_TASK, sessTask: s.task || NO_TASK,
                    model: d.model || NO_MODEL, stage: d.stage || NO_STAGE, who: main ? 'main' : 'agent',
                    agent: main ? MAIN : d.type || NO_TYPE, cost, usd,
                });
            }
        }
    }
    return out;
}

module.exports = { KINDS, rangeDays, factsOf };
