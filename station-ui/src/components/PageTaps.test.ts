// station-ui/src/components/PageTaps.test.ts — 專案頁與 Sessions 頁的點擊區不看指標也是 44px，相鄰的隔 8px（todo station-ui-8；門檻 lib/probes/a11y.js:11-12 的 TAP、GAP）。
// render 用細指標拍，所以只看 @media 以外的規則；@media (pointer: coarse) 那幾條由 Projects.test.tsx 與 Sessions.test.tsx 斷言。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// vitest blanks every .css import, so the stylesheet is read from disk; comments and @media blocks go, leaving the rules every pointer gets.
const base = (file: string) => readFileSync(resolve(__dirname, file), 'utf8')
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

describe('Projects.css — 44px for every pointer', () => {
  const block = blockOf(base('Projects.css'));
  it('the period buttons, project links, TODO links, tabs, panel links and buttons are 44px tall', () => {
    for (const sel of ['.pj-period button', '.pj-open', 'a.pj-t', '.pp-tab', '.pp-link', '.pj-page [data-slot="button"]']) expect(block(sel), sel).toMatch(has('min-block-size', '44px'));
    for (const sel of ['.pj-period button', '.pp-tab', '.pj-page [data-slot="button"]']) expect(block(sel), sel).toMatch(has('min-inline-size', '44px'));
  });
  it('controls side by side or stacked are 8px apart', () => {
    for (const sel of ['.pj-period', '.pp-tablist', '.pp-panel-nav', '.pp-todos']) expect(block(sel), sel).toMatch(has('gap', '8px'));
  });
});

describe('Sessions.css — 44px for every pointer', () => {
  const block = blockOf(base('Sessions.css'));
  it('the filters, tick boxes, task links, sort headers and buttons are 44px', () => {
    expect(block('.ssv-sel select')).toMatch(has('block-size', '44px'));
    expect(block('.ssv-ck')).toMatch(/inline-size:\s*44px;\s*block-size:\s*44px/);
    for (const sel of ['.ssv-task', '.ssv-sort', '.ss-page [data-slot="button"]']) expect(block(sel), sel).toMatch(has('min-block-size', '44px'));
    for (const sel of ['.ssv-sort', '.ss-page [data-slot="button"]']) expect(block(sel), sel).toMatch(has('min-inline-size', '44px'));
  });
  it('the tick column holds the 44px box and the pager buttons are 8px apart', () => {
    expect(block('.ssv-col-ck')).toMatch(has('inline-size', '56px'));
    expect(block('.ss-foot nav > div')).toMatch(has('gap', '8px'));
  });
});
