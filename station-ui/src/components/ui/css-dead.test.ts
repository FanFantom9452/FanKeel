// station-ui/src/components/ui/css-dead.test.ts — Settings.css、Weekly.css、index.css 沒有死 class（todo css-1）。
// 用 audit 跑的同一支 scripts/css-dead.js 的 scan()，範圍與 `node scripts/css-dead.js station-ui/src` 相同。
// Docs.css 那份由 Docs.test.tsx 斷言；全部 0 dead 是整組的完成條件，由 build 收尾時跑 CLI。
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

type Dead = { file: string; line: number; name: string };
const { scan } = createRequire(import.meta.url)('../../../../scripts/css-dead.js') as { scan: (dirs: string[]) => { dead: Dead[] } };
const SRC = resolve(__dirname, '../..');

describe('css-dead', () => {
  it.each(['Settings.css', 'Weekly.css', 'index.css'])('%s has no class that nothing names', (sheet) => {
    const dead = scan([SRC]).dead.filter((d) => d.file.replace(/\\/g, '/').endsWith('/' + sheet));
    expect(dead.map((d) => `${d.name}:${d.line}`)).toEqual([]);
  });
});
