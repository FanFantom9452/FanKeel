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

module.exports = { versionsFrom };
