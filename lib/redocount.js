'use strict';
// 設計重來次數（docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §3 R12）。
// 來源依序：
// 1. registry entry 的 `gates`：hooks/leave.js:161-163 在 SessionEnd 用
//    `gates.gatesFrom` 從對話紀錄寫入，每題一列；數 `stage: 'design'` 且
//    `outcome: 'stay'`（選了 `Stay in Design`，lib/gates.js:47）的列。
// 2. entry 還沒有 `gates`（session 還活著）時，讀 `data.transcript` 用同一個
//    `gatesFrom` 現算。
// 3. 上面兩者都沒有 design 列時，數 `moves` 裡重新進入 design 的次數——
//    和 lib/registry.js `returnsTo` 一樣比相鄰兩格，只是前一格可以是任何站。
// 答案檔不當來源：gates、對話紀錄、moves 三者已夠。
// 2026-11-29 試數 task-20261129T022603：`gates` 有 7 列 design、0 次 stay，數得出。

const path = require('node:path');
const gates = require('./gates.js');
const replay = require('./replay.js');
const usage = require('./usage.js');

const STAGE = 'design';

const stageOf = (m) => (Array.isArray(m) && typeof m[0] === 'string' ? m[0] : null);
const movesOf = (data) => (Array.isArray(data.moves) ? data.moves : []);

function hasDesign(data) {
    const route = Array.isArray(data.route) ? data.route : [];
    return route.includes(STAGE) || movesOf(data).some((m) => stageOf(m) === STAGE);
}

// The per-question rows: the stored ones, else the live transcript's; null
// when neither can be had.
function gateRows(root, data) {
    if (Array.isArray(data.gates)) return data.gates;
    if (typeof data.transcript !== 'string' || !data.transcript) return null;
    const file = path.isAbsolute(data.transcript) ? data.transcript : path.join(String(root || ''), data.transcript);
    const entries = usage.entriesOf(file);
    return entries ? gates.gatesFrom(entries, movesOf(data), replay.answerOf) : null;
}

// Entries into design after the first one.
function movesBack(data) {
    const moves = movesOf(data);
    let entered = 0;
    for (let i = 0; i < moves.length; i++) {
        if (stageOf(moves[i]) === STAGE && (i === 0 || stageOf(moves[i - 1]) !== STAGE)) entered++;
    }
    return Math.max(0, entered - 1);
}

function redoCount(root, data) {
    if (!data || typeof data !== 'object' || !hasDesign(data)) return null;
    const rows = gateRows(root, data);
    const design = Array.isArray(rows) ? rows.filter((g) => g && g.stage === STAGE) : [];
    if (design.length) return { n: design.filter((g) => g.outcome === 'stay').length, by: 'stays' };
    return { n: movesBack(data), by: 'moves' };
}

module.exports = { redoCount };
