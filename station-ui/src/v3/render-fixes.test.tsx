// station-ui/src/v3/render-fixes.test.tsx — render 審查在 1440 與 412 量到的五個問題；jsdom 量不出版面，CSS 只讀規則文字，真正的寬度由 render.js 的 shot 證明。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
vi.mock('./api', () => ({ usePoll: vi.fn(), postAnswer: vi.fn(), postForm: vi.fn(), getJson: vi.fn() }));
import { GateAnswer } from './task/GateAnswer';
import { GATE_FX } from './task/fixtures';

// Vite 會改寫字面的 new URL('…', import.meta.url)；經過變數才保留 file:。
const here = import.meta.url;
const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, here)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = (css: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim().split(/\s*,\s*/), body: m[2] }));
const rule = (css: string, sel: string) => { const r = rules(css).find((x) => x.sel.includes(sel)); expect(r, sel).toBeTruthy(); return r!.body; };

describe('gate answer legend', () => {
  it('prints no 按 1–N hint when the gate has no options, and still prints it when it has', () => {
    const { container, rerender } = render(<GateAnswer gate={{ ...GATE_FX, options: [] }} />);
    expect(container.querySelector('legend')!.textContent).not.toMatch(/按 1/);
    rerender(<GateAnswer gate={GATE_FX} />);
    expect(container.querySelector('legend')!.textContent).toContain('按 1–3 也可以');
  });
});

describe('412 clamp rules', () => {
  const home = read('./home/home.css'), list = read('./home/list.css');
  it('the home gate title has no vertical padding (a third line would show in it); its 44px comes from a transparent border, and its height is capped at two lines', () => {
    const b = rule(home, '.hm-gate-t');
    expect(b).toMatch(/padding-block: 0/);
    expect(b).toMatch(/border-block: 12px solid transparent/);
    expect(rule(home, '.hm-gate-t.clamp2')).toMatch(/max-block-size: calc\(2\.8em \+ 24px\)/);
  });
  it('clamped home rows and list names set a line-height and a max-block-size of exactly that many lines', () => {
    expect(rule(home, '.hm-t b')).toMatch(/line-height: 1\.4/);
    expect(rule(home, '.hm-t b.clamp2')).toMatch(/max-block-size: 2\.8em/);
    expect(rule(home, '.hm-q.clamp3')).toMatch(/max-block-size: 4\.2em/);
    const l = rule(list, '.tl-t .clamp2');
    expect(l).toMatch(/line-height: 1\.5/);
    expect(l).toMatch(/max-block-size: 3em/);
  });
});

describe('focus and tap-target rules', () => {
  const list = read('./home/list.css'), gate = read('./task/gate.css');
  it('the list search input has its own :focus-visible ring and never turns its outline off', () => {
    expect(rule(list, '.tl-search input:focus-visible')).toMatch(/outline: 2px solid var\(--ring\)/);
    expect(rule(list, '.tl-search input')).not.toMatch(/outline: none/);
  });
  it('an option radio is a 44x44 box that keeps a 16px dot, with 8px between it and the text and the next option', () => {
    expect(rule(gate, '.ga-opt input')).toMatch(/inline-size: 44px/);
    expect(rule(gate, '.ga-opt input')).toMatch(/block-size: 44px/);
    expect(rule(gate, '.ga-opt input::before')).toMatch(/inline-size: 16px/);
    expect(rule(gate, '.ga-opt')).toMatch(/grid-template-columns: 44px /);
    expect(rule(gate, '.ga-opt')).toMatch(/gap: 8px/);
    expect(rule(gate, '.ga-opts')).toMatch(/gap: 8px/);
  });
  it('a list name link is at least 44 wide through its column, and a shell tab is at least 44 high', () => {
    expect(rule(list, '.tl-t tbody th a')).toMatch(/min-inline-size: 44px/);
    expect(rule(list, '.tl-t tbody th')).toMatch(/min-inline-size: 160px/);
    const tab = readFileSync(fileURLToPath(new URL('./Shell.tsx', here)), 'utf8').match(/const TAB = '([^']*)'/)![1].split(' ');
    expect(tab).toContain('min-h-11');
    expect(tab).toContain('min-w-11');
  });
});
