// station-ui/src/v3/pm/report-table.test.tsx — 看這站的全文（station-ui-32）：報告的 markdown 表格畫成 table、不放進 pre；圍欄留在 pre；結尾的 json gate 圍欄不畫。
import detailSource from './Detail.tsx?raw';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { Detail } from './Detail';
import { rowOf, serve, threadOf } from './fixtures';

beforeEach(() => resetApi());
afterEach(() => vi.unstubAllGlobals());

const URL_ = '/station/v3/s/s-T1/report?stage=survey';
const TABLE = [
  '## 發現', '',
  '| 檔案 | 行 | 問題 |', '| --- | --- | --- |',
  '| docs/a.md | 4 | 名稱指到已經不存在的檔案 |', '| docs/b.md | 2 | 對上限的說法不同 |', '',
  'adversary: none', '',
  '```json gate', '{"questions":[],"next":"Land"}', '```', '',
].join('\n');

async function openReport(body: { text: string | null; tooBig: boolean }) {
  serve((u) => (u === URL_ ? body : threadOf()));
  render(<Detail id="T1" row={rowOf('T1')} onClose={() => {}} />);
  const d = (await screen.findByText('看這站的全文')).closest('details') as HTMLDetailsElement;
  d.open = true;
  fireEvent(d, new Event('toggle'));
  return d;
}

describe('看這站的全文', () => {
  it('a markdown table becomes a table with its head and rows, and nothing is in a pre', async () => {
    const d = await openReport({ text: TABLE, tooBig: false });
    await waitFor(() => expect(d.querySelector('table')).not.toBeNull());
    expect(d.querySelector('pre')).toBeNull();
    expect([...d.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['檔案', '行', '問題']);
    expect([...d.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent))).toEqual([
      ['docs/a.md', '4', '名稱指到已經不存在的檔案'],
      ['docs/b.md', '2', '對上限的說法不同'],
    ]);
    expect(d.querySelector('h4')?.textContent).toBe('發現');
    expect(d.textContent).toContain('adversary: none');
    expect(d.textContent).not.toContain('json gate');
    expect(d.textContent).not.toContain('|');
  });

  it('a fenced block stays in a pre and the text around it does not', async () => {
    const d = await openReport({ text: '先跑\n\n```\nnode scripts/x.js\n```\n\n再看', tooBig: false });
    await waitFor(() => expect(d.querySelector('pre')).not.toBeNull());
    expect(d.querySelector('pre')?.textContent).toBe('node scripts/x.js');
    expect([...d.querySelectorAll('.pm-md > p')].map((p) => p.textContent)).toEqual(['先跑', '再看']);
  });

  it('inline code in a cell is a code element and ** is dropped', async () => {
    const d = await openReport({ text: '| a | b |\n| --- | --- |\n| `lib/x.js` | **重要** |', tooBig: false });
    await waitFor(() => expect(d.querySelector('td code')?.textContent).toBe('lib/x.js'));
    expect(d.querySelectorAll('td')[1].textContent).toBe('重要');
  });

  it('a report over 2 MB says so instead of the text', async () => {
    const d = await openReport({ text: null, tooBig: true });
    await waitFor(() => expect(d.querySelector('[role="status"]')?.textContent).toBe('報告超過 2 MB，這裡不顯示'));
    expect(d.querySelector('.pm-md')).toBeNull();
  });
});

// station-ui-31 已刪 v3/task/GatePage.tsx 與它的 gp3- 規則：PM 詳情的全文 renderer 必須不經過它們。
describe('the report renderer does not live in GatePage', () => {
  it('Detail.tsx imports reportBlocks from @/lib/mreport and nothing from GatePage or gate.css', () => {
    const imports = detailSource
      .split('\n')
      .filter((l) => l.startsWith('import '));
    expect(imports.some((l) => /reportBlocks/.test(l) && /'@\/lib\/mreport'/.test(l))).toBe(true);
    expect(imports.filter((l) => /GatePage|gate\.css/.test(l))).toEqual([]);
  });
});
