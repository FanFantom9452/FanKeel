// station-ui/src/v3/render-fixes2.test.tsx — render 審查第二輪：右欄可捲、改的檔欄對齊、沒有題的 waiting 關卡不算。CSS 只讀規則文字，版面由 render.js 的 shot 證明。舊首頁 HomeBody 已刪（station-ui-31），它那案一起拿掉。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { askable } from './gates';
import { GATE_FX } from './task/fixtures';

const here = import.meta.url;
const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, here)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const body = (css: string, sel: string) => { const r = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) => m[1].trim().split(/\s*,\s*/).includes(sel)); expect(r, sel).toBeTruthy(); return r![2]; };
const empty = { ...GATE_FX, question: '', options: [] };

describe('render round 2', () => {
  it('the home rail scrolls inside itself, so the stopped block\'s clear button stays reachable', () => {
    expect(body(read('./home/home.css'), '.hm-rail')).toMatch(/overflow-y: auto/);
  });
  it('files-tab rows put the path and the numbers on one baseline', () => {
    expect(body(read('./task/tabs.css'), '.tc-files td')).toMatch(/vertical-align: baseline/);
    expect(body(read('./task/tabs.css'), '.tc-files th')).toMatch(/vertical-align: baseline/);
    expect(read('./task/Tabs.tsx')).toMatch(/className="tc-trail tc-files"/);
  });
  it('list rows put the name and the numbers on one baseline, and the state icon sits inline on it', () => {
    const list = read('./home/list.css');
    expect(body(list, '.tl-t td')).toMatch(/vertical-align: baseline/);
    expect(body(list, '.tl-t th')).toMatch(/vertical-align: baseline/);
    expect(body(list, '.tl-t td:first-child .hm-eic')).toMatch(/display: inline-block/);
  });
  it('the pager starts 30px or more below the list box: a half-clipped row link reaches 22px past it and needs 8px from the next-page button', () => {
    const list = read('./home/list.css');
    const px = (b: string, prop: string) => Number(b.match(new RegExp('(?:^|[;\\s])' + prop + ': (\\d+)px'))?.[1] ?? 0);
    expect(px(body(list, '.tl'), 'gap') + px(body(list, '.tl-page'), 'padding-block-start')).toBeGreaterThanOrEqual(22 + 8);
  });
  it('askable drops a waiting gate with no question and no options, and keeps one with either', () => {
    expect(askable([empty, GATE_FX, { ...empty, question: '問題' }, { ...empty, options: GATE_FX.options }])).toHaveLength(3);
    expect(askable([empty])).toEqual([]);
  });
});
