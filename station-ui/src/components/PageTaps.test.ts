// station-ui/src/components/PageTaps.test.ts — TODO 面板的點擊區不看指標也是 44px，相鄰的隔 8px（todo station-ui-8；門檻 lib/probes/a11y.js:11-12 的 TAP、GAP）。
// 專案頁與 Sessions 頁已拿掉（todo station-ui-19），Projects.css、Sessions.css 跟著刪；面板的規則搬到 TodoPanel.css。render 用細指標拍，所以只看 @media 以外的規則。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// vitest blanks every .css import, so the stylesheet is read from disk; comments and @media blocks go, leaving the rules every pointer gets.
const read = (file: string) => readFileSync(resolve(__dirname, file), 'utf8');
const base = (file: string) => read(file)
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
const split = (sels: string) => sels.split(/,(?![^()]*\))/).map((x) => x.trim());
const blockOf = (css: string) => {
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: split(m[1]), body: m[2] }));
  return (sel: string) => {
    const body = rules.filter((r) => r.sel.includes(sel)).map((r) => r.body).join(';');
    expect(body, sel).not.toBe('');
    return body;
  };
};
// `block-size` must not match inside `min-block-size`, nor `44px` inside `144px`.
const has = (prop: string, v: string) => new RegExp(`(?<![-\\w])${prop}:\\s*${v}(?![\\w%])`);

describe('TodoPanel.css — 44px for every pointer', () => {
  const block = blockOf(base('TodoPanel.css'));
  it('the panel link and the panel buttons (上一條、下一條、關閉面板) are 44px', () => {
    expect(block('.pp-link')).toMatch(has('min-block-size', '44px'));
    const btn = block('.pp-panel-nav [data-slot="button"]');
    expect(btn).toMatch(has('min-block-size', '44px'));
    expect(btn).toMatch(has('min-inline-size', '44px'));
  });
  it('controls side by side in the panel bar are 8px apart', () => {
    expect(block('.pp-panel-nav')).toMatch(has('gap', '8px'));
    expect(block('.pp-panel-bar')).toMatch(/(?<![-\w])gap:\s*8px/);
  });
});

describe('TodoPanel.css is the panel sheet', () => {
  const tsx = read('TodoPanel.tsx');
  const css = read('TodoPanel.css');
  it('TodoPanel.tsx imports it', () => {
    expect(tsx).toContain("import './TodoPanel.css';");
  });
  it('carries a rule for every .pp- class TodoPanel.tsx draws', () => {
    const drawn = [...new Set(tsx.match(/\bpp-[a-z-]+/g) ?? [])];
    expect(drawn.length).toBeGreaterThan(20);
    for (const c of drawn) expect(css, c).toMatch(new RegExp('\\.' + c + '(?![\\w-])'));
  });
});
