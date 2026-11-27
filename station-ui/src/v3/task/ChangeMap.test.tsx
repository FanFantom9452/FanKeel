// covers: v3-task#change-map
// covers: v3-task#block-panel
// station-ui/src/v3/task/ChangeMap.test.tsx — 任務卡改動地圖：點一塊面板出現、還沒驗在檔案前、40 塊與 60 檔留在自己的框裡。
import { fireEvent, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChangeMap, untested, type Block } from './ChangeMap';
const B: Block[] = [
  { name: 'lib/', kind: '~', files: ['lib/foo.js', 'lib/old.js'], add: 4, del: 1, evidence: 'partial', why: 'feat: foo；fix: bar' },
  { name: 'tests/', kind: '+', files: ['tests/foo.test.js'], add: 1, del: 0, evidence: 'verified', why: 'feat: foo' },
  { name: 'docs/', kind: '-', files: ['docs/x.md'], add: 0, del: 1, evidence: 'none', why: '' },
];
const KINDS = ['+', '~', '-'] as const;
const many = (n: number, first: number): Block[] => Array.from({ length: n }, (_, i) => ({
  name: 'block-' + i + '：一個很長很長、要折兩行然後省略的塊名字，例如 gate 圖真實測試四問題',
  kind: KINDS[i % 3],
  files: Array.from({ length: i === 0 ? first : 1 }, (_, j) => 'station-ui/src/v3/task/very/deep/path/' + i + '/file-' + j + '.tsx'),
  add: i * 10, del: i, evidence: 'none', why: '',
}));
const css = readFileSync(resolve(__dirname, 'task.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (sel: string) => (new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}').exec(css) ?? [])[1] ?? '';
const panel = () => document.querySelector('[data-block="block-panel"]')!;
const nodes = () => [...document.querySelectorAll<HTMLButtonElement>('[data-action="pick-block"]')];
describe('ChangeMap', () => {
  it('starts with no block picked; clicking one fills the panel with why, proof, what is not verified and files', () => {
    render(<ChangeMap blocks={B} />);
    expect(panel().getAttribute('data-state')).toBe('empty');
    fireEvent.click(nodes()[0]);
    expect(nodes()[0].getAttribute('aria-pressed')).toBe('true');
    expect(panel().hasAttribute('data-state')).toBe(false);
    expect(panel().textContent).toContain('feat: foo；fix: bar');
    expect(panel().textContent).toContain('部分');
    expect([...panel().querySelectorAll('.tc-list li')].map((li) => li.textContent)).toEqual(['lib/old.js']);
    expect(panel().querySelectorAll('.tc-files li')).toHaveLength(2);
    fireEvent.click(nodes()[0]);
    expect(panel().getAttribute('data-state')).toBe('empty');
  });
  it('the panel reads 為什麼改, 怎麼證明, 還沒驗, then 檔案', () => {
    render(<ChangeMap blocks={B} />);
    fireEvent.click(nodes()[2]);
    expect([...panel().querySelectorAll('h3')].map((h) => h.textContent)).toEqual(['為什麼改', '怎麼證明', '還沒驗', '檔案']);
    expect(panel().textContent).toContain('沒有寫');
  });
  it('each node shows its glyph, evidence, file count and lines', () => {
    render(<ChangeMap blocks={B} />);
    const [lib, tests, docs] = nodes();
    expect(lib.getAttribute('data-kind')).toBe('~');
    expect(tests.getAttribute('data-ev')).toBe('verified');
    expect(docs.textContent).toContain('－');
    expect(lib.textContent).toContain('2 檔');
    expect(lib.textContent).toContain('+4');
    expect(lib.textContent).toContain('−1');
  });
  it('untested matches a test by the source file stem', () => {
    expect(untested(B[0], B)).toEqual(['lib/old.js']);
    expect(untested(B[1], B)).toEqual([]);
    expect(untested(B[2], B)).toEqual([]);
  });
  it('40 blocks and a 60-file block stay inside their own scrolling boxes', () => {
    const big = many(40, 60);
    render(<ChangeMap blocks={big} />);
    expect(nodes()).toHaveLength(40);
    for (const [i, n] of nodes().entries()) expect(n.getAttribute('title')).toBe(big[i].name);
    fireEvent.click(nodes()[0]);
    expect(panel().querySelectorAll('.tc-files li')).toHaveLength(60);
    expect(rule('.tc-board')).toContain('overflow: auto');
    expect(rule('.tc-side')).toContain('overflow: auto');
    expect(rule('.tc-name')).toContain('-webkit-line-clamp: 2');
    expect(rule('.tc-dir')).toContain('text-overflow: ellipsis');
    expect(rule('.tc-file')).toContain('min-block-size: 44px');
    expect(rule('.tc-body')).toContain('max-block-size: 45%');
  });
});
