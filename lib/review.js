'use strict';
// 回顧頁的資料（station 版面重新設計 spec §5 後兩點、§6 第二點）：以任務為單位
// 的彙總、發版日期、每個指標唯一的算法，以及畫面上要標「未收集」的指標。
//
// 一件任務可能跨好幾個 session（`task.js adopt` 接手），它們保留同一個
// `started` 與 `task`，在這裡合成一筆。花費逐 session 相加：每個 session 的
// `spend` 是從它自己的 transcript 分出來的。牆鐘（`clock`、`waited`、`moves`）
// 只看組內最新的那筆：`adopt` 已經把來源的距離換到新原點搬過來
// （docs/90-agent/reference/registry.md），相加會把同一段時間算兩次。
const cp = require('node:child_process');
const path = require('node:path');
const registry = require('./registry.js');
const prices = require('./prices.js');

// 外掛自己的 repo：原始 repo 與安裝版（fankeel-dist）都有同樣的發版 commit。
const PLUGIN_ROOT = path.join(__dirname, '..');

// 發版 commit 的主旨：`chore: 0.<minor>.0 - …`。patch 版不是版本段的分界。
const RELEASE = /^chore: (0\.\d+\.0) - /;

// 每個指標全頁只有一種算法，寫在 label 裡讓畫面直接顯示。`key` 是
// `ReviewTask` 上同名的數字欄位；件數是 `tasks.length`，不是指標。退回次數
// 用平均而不是中位數：多數任務是 0 次，中位數幾乎永遠是 0，看不出版本之間
// 的差別。彙總時跳過沒量到的值：`priced: false` 任務的 `usd`（那是 0，不是
// 花 0），以及是 `null` 的欄位（`gateWaitMs` 沒量到時）。
const METRICS = [
    { key: 'usd', label: '每件花費（中位數）', agg: 'median', unit: 'usd' },
    { key: 'ms', label: '每件耗時（中位數）', agg: 'median', unit: 'ms' },
    { key: 'gateWaitMs', label: '每件等你（中位數）', agg: 'median', unit: 'ms' },
    { key: 'backs', label: '每件退回（平均）', agg: 'mean', unit: 'n' },
];

// 還沒有任何紀錄收集的指標（spec §6 第二點），畫面直接顯示這幾個標籤並標
// 「未收集」。任務類別（`measure.tier`）、gate 退回理由（`gates[].reason`）、
// 改檔數（`measure.files`）已由「補派工量測」在 0.246.0 補上，不在這裡。
const MISSING = ['verify 失敗', '審查退回重做', '改了幾行'];

// 每個發版版號與它第一個 commit 的時間（ms），由舊到新。不是 git repo、
// git 不在或沒有任何發版 commit 時回 []。
function versionsFrom(repo) {
    let out;
    try {
        out = cp.execFileSync('git', ['log', '-E', '--grep=^chore: 0\\.[0-9]+\\.0 - ', '--format=%ct%x09%s'], {
            windowsHide: true,
            cwd: repo,
            encoding: 'utf8',
            maxBuffer: 8 * 1024 * 1024,
            stdio: ['ignore', 'pipe', 'ignore'],
        });
    } catch (e) {
        return [];
    }
    const first = new Map();
    for (const line of out.split('\n')) {
        const tab = line.indexOf('\t');
        if (tab < 0) continue;
        const m = RELEASE.exec(line.slice(tab + 1));
        const at = Number(line.slice(0, tab)) * 1000;
        if (!m || !Number.isFinite(at)) continue;
        const had = first.get(m[1]);
        if (had === undefined || at < had) first.set(m[1], at);
    }
    return [...first]
        .map(([version, date]) => ({ version, date }))
        .sort((a, b) => a.date - b.date || (a.version < b.version ? -1 : 1));
}

// 一個 registry 五欄 `models` 表（`spend[stage].models`、`subagents.models`）的
// 美元數，與是否至少有一個 model 計得到價。`prices.costOf` 直接讀五個 token
// 欄位，缺一個就成了 NaN，所以先把每欄補成數字；沒有價目的 model 照 `costOf`
// 的規則不計。A 組 `types[t].models` 的合併 `cacheWrite` 不交給這裡。
const TOKEN_KINDS = ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];
function usdOf(models) {
    const clean = {};
    const table = models && typeof models === 'object' && !Array.isArray(models) ? models : {};
    for (const [id, t] of Object.entries(table)) {
        const row = {};
        for (const k of TOKEN_KINDS) row[k] = t && Number.isFinite(t[k]) ? t[k] : 0;
        clean[id] = row;
    }
    const cost = prices.costOf(clean);
    return { usd: cost.usd, priced: cost.priced.length > 0 };
}

const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// 一個 session 在一站的花費：主 session 與 agent 分開，agent 再依類型分。
// `types` 是 A 組寫進 `spend[stage].subagents.types` 的；那之前的紀錄沒有，給 {}。
// 只取 `types[t].usd`：它的 `models` 把快取寫入合成一欄 `cacheWrite`，`costOf`
// 讀不懂。`dispatches` 不讀。
function sessionStage(data, stage) {
    const seen = registry.spendOf(data, stage);
    if (!seen) return null;
    const sub = isRecord(seen.subagents) ? seen.subagents : null;
    const types = {};
    if (sub && isRecord(sub.types)) {
        for (const [type, v] of Object.entries(sub.types)) {
            if (isRecord(v) && Number.isFinite(v.usd)) types[type] = v.usd;
        }
    }
    const main = usdOf(seen.models);
    const agent = sub ? usdOf(sub.models) : { usd: 0, priced: false };
    return { mainUsd: main.usd, agentUsd: agent.usd, priced: main.priced || agent.priced, types };
}

// 往回走的次數：`moves` 相鄰兩筆在 route 上的位置往前退，就算一次。
function backsOf(data) {
    const route = Array.isArray(data.route) ? data.route : [];
    const moves = Array.isArray(data.moves) ? data.moves : [];
    const at = (m) => route.indexOf(Array.isArray(m) ? m[0] : null);
    let n = 0;
    for (let i = 1; i < moves.length; i++) {
        const a = at(moves[i - 1]);
        const b = at(moves[i]);
        if (a >= 0 && b >= 0 && b < a) n += 1;
    }
    return n;
}

const timeOf = (iso) => {
    const t = Date.parse(typeof iso === 'string' ? iso : '');
    return Number.isFinite(t) ? t : null;
};

// 等 gate 的總時間：最新那筆有 `waited` 就加總（全是 0 時是 0，等過但沒量到
// 可測的時間）；沒有 `waited`（舊紀錄、或 gate.js 沒載入的 process）是 null，
// 不進中位數。
function gateWaitOf(newest) {
    if (!isRecord(newest.waited)) return null;
    return Object.keys(newest.waited).reduce((n, stage) => n + (registry.waitedOf(newest, stage) || 0), 0);
}

// 同一任務的一組 session（`{ sessionId, data }`）合成一筆 ReviewTask。
function taskOf(root, list) {
    const byUpdated = list.slice().sort((x, y) =>
        (registry.updatedAt(x.data) || 0) - (registry.updatedAt(y.data) || 0)
        || (x.sessionId < y.sessionId ? -1 : 1));
    const newest = byUpdated[byUpdated.length - 1].data;

    // 站的順序照最新那筆的 clock 進站時間；只在 spend 裡出現的站接在後面。
    const order = registry.seriesOf(newest).map((s) => s.stage);
    const cost = new Map();
    let priced = false;
    for (const { data } of list) {
        for (const stage of Object.keys(isRecord(data.spend) ? data.spend : {})) {
            const one = sessionStage(data, stage);
            if (!one) continue;
            if (one.priced) priced = true;
            const into = cost.get(stage) || { mainUsd: 0, agentUsd: 0, types: {} };
            into.mainUsd += one.mainUsd;
            into.agentUsd += one.agentUsd;
            for (const [type, usd] of Object.entries(one.types)) into.types[type] = (into.types[type] || 0) + usd;
            cost.set(stage, into);
            if (!order.includes(stage)) order.push(stage);
        }
    }
    const stages = order.map((stage) => {
        const c = cost.get(stage) || { mainUsd: 0, agentUsd: 0, types: {} };
        return {
            stage,
            ms: registry.clockOf(newest, stage) || 0,
            usd: c.mainUsd + c.agentUsd,
            mainUsd: c.mainUsd,
            agentUsd: c.agentUsd,
            types: c.types,
        };
    });

    const open = newest.active === true && !isRecord(newest.ended);
    const ended = open ? null
        : (timeOf(isRecord(newest.ended) ? newest.ended.at : null) ?? registry.updatedAt(newest));
    const started = timeOf(list[0].data.started);

    return {
        task: newest.task.trim(),
        project: registry.projectOf(newest) || path.basename(root),
        tier: isRecord(newest.measure) && typeof newest.measure.tier === 'string' ? newest.measure.tier : null,
        route: Array.isArray(newest.route) ? newest.route.filter((s) => typeof s === 'string') : [],
        // 接手的 session 各記自己的外掛版號（`adopt` 不複製 `version`）；把任務帶到
        // 最後的那個版號是這件任務算在哪一版的答案。
        version: typeof newest.version === 'string' && newest.version ? newest.version : null,
        started,
        ended,
        // 首頁「今日落地」的同一條規則（lib/station-v3.js landedOf：停在 land 且已結束）；
        // 中途停掉、只跑到 build 的評測任務也有 ended，不算落地。
        landed: newest.active !== true && newest.stage === 'land',
        // 沒量到（`priced: false`）時是 0，消費端不把它當「花 0」放進中位數。
        usd: priced ? stages.reduce((n, s) => n + s.usd, 0) : 0,
        priced,
        ms: stages.reduce((n, s) => n + s.ms, 0),
        gateWaitMs: gateWaitOf(newest),
        backs: backsOf(newest),
        sessions: list.map((e) => e.sessionId).sort(),
        stages,
    };
}

// 回顧頁的全部資料。`roots` 是各個 registry 根目錄（站台 `discover()` 給的那份）；
// `opts.now` 是「讀到這一刻為止」，之後才開始的任務與之後的發版都不算。
function reviewData(roots, opts) {
    const now = opts && Number.isFinite(opts.now) ? opts.now : Date.now();
    const groups = new Map();
    for (const root of roots || []) {
        const { entries } = registry.readAll(root, { shelf: true });
        for (const e of entries) {
            const d = e.data;
            if (!d || typeof d.task !== 'string' || !d.task.trim() || timeOf(d.started) === null) continue;
            const key = [root, d.started, d.task.trim()].join('\0');
            if (!groups.has(key)) groups.set(key, { root, list: [] });
            groups.get(key).list.push(e);
        }
    }
    const tasks = [...groups.values()]
        .map(({ root, list }) => taskOf(root, list))
        .filter((t) => t.started <= now)
        .sort((a, b) => a.started - b.started || (a.task < b.task ? -1 : a.task > b.task ? 1 : 0));
    return {
        // 讀到哪一刻：畫面的期間由它往回算，和首頁 now.json 的 `at` 同一個時鐘，
        // 不用瀏覽器的（render 把瀏覽器的 Date 凍在 2026-01-01）。
        at: now,
        tasks,
        versions: versionsFrom(PLUGIN_ROOT).filter((v) => v.date <= now),
        metrics: METRICS.map((m) => Object.assign({}, m)),
        missing: MISSING.slice(),
    };
}

module.exports = { reviewData, versionsFrom };
