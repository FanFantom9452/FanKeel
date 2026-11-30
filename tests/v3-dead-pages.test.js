'use strict';
// tests/v3-dead-pages.test.js — station-ui-31：PM 外框（route.ts pmOf）接下 #/ 與 #/gate/<id> 後，v3 舊首頁、舊側欄與舊關卡頁刪掉。
// 證明三件事：五個檔不在磁碟上；station-ui/src 裡沒有 import、動態 import 或 vi.mock 還指著它們；#/list 的 TaskList 與它靠的 bits 還在。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SRC = path.join(__dirname, '..', 'station-ui', 'src');
const DEAD = ['v3/home/Home.tsx', 'v3/home/Home.test.tsx', 'v3/home/Rail.tsx', 'v3/home/Rail.test.tsx', 'v3/task/GatePage.tsx'];
const KEPT = ['v3/home/bits.tsx', 'v3/home/TaskList.tsx'];
const CODE = /\.(tsx?|jsx?)$/;
const noExt = (p) => p.replace(CODE, '');
const deadKeys = new Set(DEAD.map((f) => noExt(path.join(SRC, f))));

test('the five dead v3 page files are not on disk', () => {
  for (const f of DEAD) assert.equal(fs.existsSync(path.join(SRC, f)), false, f);
});

test('TaskList.tsx and the bits.tsx it uses are still there', () => {
  for (const f of KEPT) assert.equal(fs.existsSync(path.join(SRC, f)), true, f);
});

test('nothing under station-ui/src imports or mocks a deleted page', () => {
  const hits = [];
  for (const rel of fs.readdirSync(SRC, { recursive: true })) {
    if (!CODE.test(rel)) continue;
    const file = path.join(SRC, rel);
    const src = fs.readFileSync(file, 'utf8');
    for (const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\bvi\.mock\(\s*)['"]([^'"]+)['"]/g)) {
      const spec = m[1];
      const abs = spec.startsWith('@/') ? path.join(SRC, spec.slice(2))
        : spec.startsWith('.') ? path.resolve(path.dirname(file), spec)
          : null;
      if (abs && deadKeys.has(noExt(abs))) hits.push(`${rel.split(path.sep).join('/')}: ${spec}`);
    }
  }
  assert.deepEqual(hits, []);
});
