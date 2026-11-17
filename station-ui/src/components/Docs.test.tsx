import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Docs, md } from './Docs';
import { hrefOf, parseRoute } from '@/lib/route';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Docs.css'), 'utf8');

vi.mock('@/components/Prose', () => ({
  Prose: ({ project, nonce }: { project: string; nonce?: string }) => <div data-testid="prose">{project + '|' + (nonce ?? '')}</div>,
}));

const PK = 'F:/ymlab/fankeel';
const OTHER = 'F:/ymlab/other';
const HEALTH = { at: '2026-11-17T01:49:00.000Z', projects: [{ pkey: PK, name: 'fankeel', dir: 'F:\\ymlab\\fankeel', files: 420, index: 'docs/README.md', noTree: false, last: '2026-11-17T01:20:00.000Z',
  cells: { drift: null, landed: null, index: null, diagram: null, flows: { n: 1, items: [{ path: 'docs/01-guide/design.md:12', name: 'route' }] },
    broken: { n: 2, items: [{ path: 'docs/a.md:3', tag: 'moved', note: 'names lib/x.js' }, { path: 'docs/b.md:5', tag: 'gone', note: 'links to c.md' }] }, unfiled: null } }] };
const NONE = { drift: null, landed: null, index: null, diagram: null, flows: null, broken: null, unfiled: null };
const proj = (over: Record<string, unknown> & { cells?: object }) => ({ ...HEALTH.projects[0], ...over, cells: { ...NONE, ...over.cells } });
const hit = (path: string, title: string) => ({ project: 'fankeel', pkey: PK, path, title, role: 'decision', count: 3, before: '… ', hit: 'Band', after: ' 第一列' });
const SEARCH = { q: 'Band', n: 2, hits: [hit('docs/a.md', 'A 頁'), hit('docs/b.md', 'B 頁')] };
const DOCS: Record<string, string> = { 'docs/a.md': '---\nstatus: current\n---\n\n# A 頁\n\n第一段講 Band。\n\n第二段。\n', 'docs/b.md': '# B 頁\n\n- 一\n- 二\n- 三 Band\n' };
const json = (x: unknown) => new Response(JSON.stringify(x));
function serve(search: () => Response = () => json(SEARCH), health: () => Response = () => json(HEALTH)) {
  const f = vi.fn(async (url: string, _opts?: RequestInit) => {
    const u = new URL(url, 'http://station');
    if (u.pathname === '/station/docs-health') return health();
    if (u.pathname === '/station/search') return search();
    const body = DOCS[u.searchParams.get('path') ?? ''];
    return u.searchParams.get('pkey') === PK && body ? new Response(body) : new Response('no such document on this page', { status: 404 });
  });
  vi.stubGlobal('fetch', f);
  return f;
}
afterEach(() => {
  vi.unstubAllGlobals();
  delete (navigator as { clipboard?: unknown }).clipboard;
});
const clip = (writeText?: () => Promise<void>) => Object.defineProperty(navigator, 'clipboard', { value: writeText ? { writeText } : undefined, configurable: true });
function draw(hash = '#/docs') {
  const go = vi.fn();
  const data = { sessions: [], nonce: 'n1', projects: [{ root: 'F:/ymlab', docs: [{ pkey: OTHER }, { pkey: PK, buckets: [{ label: 'current', count: 3 }], plannedNotBuilt: [], filing: null }] }],
    profiles: { projects: { 'F:\\ymlab\\fankeel': {}, 'F:\\ymlab\\other': {} } } };
  render(<Docs data={data} load={{ loading: false, hasData: true, error: null, readAt: 1 }} now={1} route={parseRoute(hash)} go={go} reload={() => {}} openGate={() => {}} />);
  return go;
}
const reader = () => document.querySelector('[data-block="docs-reader"]') as HTMLElement;
const body = () => reader().querySelector('.dk-rd-body')?.textContent ?? '';
async function searchAndOpen() {
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Band' } });
  await waitFor(() => expect(document.querySelectorAll('[data-block="docs-results"] [data-action="open-doc"]')).toHaveLength(2));
  fireEvent.click(document.querySelector('[data-block="docs-results"] [data-action="open-doc"]') as HTMLElement);
  await waitFor(() => expect(body()).toContain('第一段講'));
}

describe('Docs', () => {
  it('md keeps the first heading as the title, reads front matter, escapes, and marks the word and the cited line', () => {
    const r = md(DOCS['docs/b.md'], 'Band', 5);
    expect(r.title).toBe('B 頁');
    expect(r.html).toContain('<li data-l="5" class="hl" id="dk-line">三 <mark class="dk-mark">Band</mark></li>');
    expect(md(DOCS['docs/a.md']).meta.status).toBe('current');
    expect(md('<script>x</script>').html).toContain('&lt;script&gt;');
  });
  it('mark never lands inside an entity: q=lt keeps &lt; whole, q=< still marks it', () => {
    expect(md('a < b, lt', 'lt').html).toBe('<p data-l="1">a &lt; b, <mark class="dk-mark">lt</mark></p>');
    expect(md('x & amp', 'amp').html).toBe('<p data-l="1">x &amp; <mark class="dk-mark">amp</mark></p>');
    expect(md('a < b', '<').html).toBe('<p data-l="1">a <mark class="dk-mark">&lt;</mark> b</p>');
  });
  it('typing searches; open-doc shows the page in the reader column with the word marked (F7 done when)', async () => {
    const f = serve();
    draw();
    await searchAndOpen();
    expect(f.mock.calls.map((c) => c[0])).toContain('/station/search?q=Band');
    expect(reader().querySelector('#rd-t')?.textContent).toBe('A 頁');
    expect(reader().querySelector('.dk-rd-body mark.dk-mark')?.textContent).toBe('Band');
    expect(reader().textContent).toContain('1 / 2');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    await waitFor(() => expect(reader().querySelector('#rd-t')?.textContent).toBe('B 頁'));
    expect(reader().textContent).toContain('2 / 2');
  });
  it('/ jumps to the search box, but not with a modifier and not out of another input', () => {
    serve();
    draw();
    const q = screen.getByRole('searchbox');
    expect(fireEvent.keyDown(document.body, { key: '/', ctrlKey: true })).toBe(true);
    expect(document.activeElement).not.toBe(q);
    expect(fireEvent.keyDown(document.body, { key: '/' })).toBe(false);
    expect(document.activeElement).toBe(q);
    const other = document.body.appendChild(document.createElement('input'));
    other.focus();
    expect(fireEvent.keyDown(other, { key: '/' })).toBe(true);
    expect(document.activeElement).toBe(other);
    other.remove();
  });
  it('← → only step while a reader is open, never with a modifier, and leave the key alone at the ends', async () => {
    serve();
    draw();
    expect(fireEvent.keyDown(document.body, { key: 'ArrowRight' })).toBe(true);
    await searchAndOpen();
    expect(fireEvent.keyDown(document.body, { key: 'ArrowLeft' })).toBe(true);
    expect(fireEvent.keyDown(document.body, { key: 'ArrowRight', altKey: true })).toBe(true);
    expect(fireEvent.keyDown(document.body, { key: 'ArrowRight', metaKey: true })).toBe(true);
    expect(reader().textContent).toContain('1 / 2');
    expect(fireEvent.keyDown(document.body, { key: 'ArrowRight' })).toBe(false);
    await waitFor(() => expect(reader().textContent).toContain('2 / 2'));
  });
  it('a search serve does not answer is the alert with 重試搜尋, which asks again', async () => {
    let n = 0;
    const f = serve(() => (++n === 1 ? new Response('down', { status: 500 }) : json(SEARCH)));
    draw();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Band' } });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('搜尋沒有回答'));
    fireEvent.click(screen.getByRole('button', { name: '重試搜尋' }));
    await waitFor(() => expect(document.querySelectorAll('[data-action="open-doc"]')).toHaveLength(2));
    expect(f.mock.calls.filter((c) => c[0].startsWith('/station/search')).length).toBe(2);
  });
  it('a search with no hits says 0 頁 and 清空搜尋 empties the box', async () => {
    serve(() => json({ q: 'zzz', n: 0, hits: [] }));
    draw();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    await waitFor(() => expect(document.querySelector('.dk-count')?.textContent).toBe('0 頁含「zzz」'));
    fireEvent.click(screen.getByRole('button', { name: '清空搜尋' }));
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('');
  });
  it('複製路徑 says 已複製 only once the clipboard took it; a refusal or no clipboard selects the path instead', async () => {
    serve();
    draw();
    await searchAndOpen();
    const btn = () => reader().querySelector('.dk-rd-foot button') as HTMLElement;
    let done!: () => void;
    const write = vi.fn(() => new Promise<void>((r) => (done = r)));
    clip(write);
    fireEvent.click(btn());
    expect(write).toHaveBeenCalledWith('docs/a.md');
    expect(btn().textContent).toBe('複製路徑');
    done();
    await waitFor(() => expect(btn().textContent).toBe('已複製'));
    clip(() => Promise.reject(new Error('denied')));
    fireEvent.click(btn());
    await waitFor(() => expect(btn().textContent).toContain('沒複製到'));
    expect(String(window.getSelection())).toBe('docs/a.md');
    clip();
    window.getSelection()?.removeAllRanges();
    fireEvent.click(btn());
    await waitFor(() => expect(String(window.getSelection())).toBe('docs/a.md'));
    expect(btn().textContent).toContain('沒複製到');
  });
  it('a page opened from ?path= does not mark a search hit as pressed just by sharing its index', async () => {
    serve();
    draw('#/docs?path=' + encodeURIComponent('docs/a.md'));
    await waitFor(() => expect(body()).toContain('第一段講'));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Band' } });
    await waitFor(() => expect(document.querySelectorAll('[data-action="open-doc"]')).toHaveLength(2));
    const pressed = () => [...document.querySelectorAll('[data-action="open-doc"]')].map((b) => b.getAttribute('aria-pressed'));
    expect(pressed()).toEqual(['false', 'false']);
    fireEvent.click(document.querySelectorAll('[data-action="open-doc"]')[1]);
    expect(pressed()).toEqual(['false', 'true']);
  });
  it('the prose hash opens the 寫作風格 tab with the first project; the picker hands Prose another; 搜尋結果 goes back to the docs hash', () => {
    serve();
    const go = draw('#/docs/prose');
    expect(screen.getByRole('tab', { name: '寫作風格' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByTestId('prose').textContent).toBe('F:\\ymlab\\fankeel|n1');
    fireEvent.change(screen.getByLabelText('專案'), { target: { value: 'F:\\ymlab\\other' } });
    expect(screen.getByTestId('prose').textContent).toBe('F:\\ymlab\\other|n1');
    fireEvent.click(screen.getByRole('tab', { name: /搜尋結果/ }));
    expect(go).toHaveBeenCalledWith(hrefOf('docs'));
  });
  it('?path= from ⌘K opens that page, trying each project pkey until one has it', async () => {
    const f = serve();
    draw('#/docs?path=' + encodeURIComponent('docs/a.md'));
    await waitFor(() => expect(body()).toContain('第一段講'));
    const asked = f.mock.calls.map((c) => c[0]).filter((u) => u.startsWith('/station/doc?'));
    expect(asked).toEqual([OTHER, PK].map((k) => '/station/doc?pkey=' + encodeURIComponent(k) + '&path=' + encodeURIComponent('docs/a.md')));
  });
  it('the header counts the projects the search covers (the health rows), not the map.md cards; before they load it says 搜全部專案', async () => {
    serve(undefined, () => json({ ...HEALTH, projects: [HEALTH.projects[0], proj({ pkey: OTHER, name: 'other' }), proj({ pkey: 'F:/ymlab/third', name: 'third' })] }));
    const go = vi.fn();
    render(<Docs data={{ sessions: [{}], nonce: 'n1', projects: [], profiles: { projects: {} } } as never} load={{ loading: false, hasData: true, error: null, readAt: 1 }} now={1} route={parseRoute('#/docs')} go={go} reload={() => {}} openGate={() => {}} />);
    const head = () => document.querySelector('[data-block="docs-head"] p')?.textContent ?? '';
    expect(head()).toContain('搜全部專案的');
    await waitFor(() => expect(head()).toContain('搜 3 個專案的'));
    expect(head()).not.toContain('搜 0');
  });
  it('a page serve cannot read is the reader error state', async () => {
    serve();
    draw('#/docs?path=docs%2Fgone.md');
    await waitFor(() => expect(reader().getAttribute('data-state')).toBe('error'));
    expect(reader().textContent).toContain('讀不到 docs/gone.md');
  });
  it('Docs.css gives the Prose chips, textarea and settings link their focus rings and 44px coarse targets', () => {
    const rules = (sel: string) => css.split('}').filter((r) => r.split('{')[0].split(',').some((x) => x.trim() === sel)).join('}');
    for (const sel of ['.dk-chip:focus-visible', '.dk-ta:focus-visible', '.dk-prose-foot a:focus-visible', '.dk-rd-body:focus-visible']) expect(rules(sel)).toMatch(/outline:\s*3px solid/);
    const coarse = css.split('@media (pointer: coarse)')[1] ?? '';
    for (const sel of ['.dk-chip', '.dk-prose-foot a', '.dk-row', '.dk-tab', '.dk-select', '.dk-box']) expect(coarse.split('}')[0].split('{')[1].split(',').map((x) => x.trim())).toContain(sel);
    expect(coarse.split('}')[0]).toContain('min-block-size: 44px');
    expect(rules('.dk-prose-foot a')).toMatch(/padding/);
  });
  it('the health tab has the 舊流程圖 column; a cell lists its findings and one opens at its line', async () => {
    serve();
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    await screen.findByRole('columnheader', { name: '舊流程圖' });
    expect(document.querySelector('[data-block="docs-findings"]')?.textContent).toContain('流程圖 route 和程式碼畫的不一樣');
    fireEvent.click(screen.getByRole('button', { name: 'fankeel：壞掉的連結 2 條，看清單' }));
    const rows = document.querySelectorAll('[data-block="docs-findings"] [data-action="open-doc"]');
    expect(rows).toHaveLength(2);
    fireEvent.click(rows[1] as HTMLElement);
    await waitFor(() => expect(reader().querySelector('.dk-rd-body .hl')?.textContent).toBe('三 Band'));
    expect([...rows].map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
  });
  it('the project name opens its map card; 重新檢查 asks for a fresh run', async () => {
    const f = serve();
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'fankeel' }));
    const dlg = await screen.findByRole('dialog');
    expect(dlg.getAttribute('data-block')).toBe('docs-project');
    expect(dlg.textContent).toContain('planned, not built · 0');
    fireEvent.keyDown(dlg, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: /重新檢查/ }));
    await waitFor(() => expect(f.mock.calls.map((c) => c[0])).toContain('/station/docs-health?fresh=1'));
  });
  it('a health check serve does not answer is the error state with 重新檢查, which draws the table once it answers', async () => {
    let n = 0;
    serve(undefined, () => (++n === 1 ? new Response('docs-audit crashed\nstack', { status: 500 }) : json(HEALTH)));
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    const panel = () => document.querySelector('[data-block="docs-health"]') as HTMLElement;
    await waitFor(() => expect(panel().getAttribute('data-state')).toBe('error'));
    expect(screen.getByRole('alert').textContent).toContain('docs-audit crashed');
    fireEvent.click(screen.getByRole('button', { name: /重新檢查/ }));
    await screen.findByRole('columnheader', { name: '舊流程圖' });
    expect(panel().getAttribute('data-state')).toBeNull();
  });
  it('a project with no last edit sorts below one with a date', async () => {
    serve(undefined, () => json({ ...HEALTH, projects: [proj({ pkey: OTHER, name: 'other', last: null }), proj({})] }));
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    await screen.findByRole('columnheader', { name: '舊流程圖' });
    expect([...document.querySelectorAll('[data-block="docs-health"] tbody th .dk-mid')].map((x) => x.getAttribute('title'))).toEqual(['fankeel', 'other']);
  });
  it('a findings row is pressed only for the kind and project it was opened from, even on the same path and line', async () => {
    const cell = (item: object) => ({ n: 1, items: [{ path: 'docs/b.md:5', ...item }] });
    serve(undefined, () => json({ ...HEALTH, projects: [
      proj({ cells: { broken: cell({ tag: 'gone', note: 'links to c.md' }), drift: cell({ docAge: 3, declared: true, target: 'lib/x.js' }) } }),
      proj({ pkey: OTHER, name: 'other', last: '2026-11-16T01:20:00.000Z', cells: { broken: cell({ tag: 'gone', note: 'links to c.md' }) } }),
    ] }));
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'fankeel：壞掉的連結 1 條，看清單' }));
    const row = () => document.querySelector('[data-block="docs-findings"] [data-action="open-doc"]') as HTMLElement;
    fireEvent.click(row());
    expect(row().getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'fankeel：要重讀的頁 1 條，看清單' }));
    expect(row().getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'other：壞掉的連結 1 條，看清單' }));
    expect(row().getAttribute('aria-pressed')).toBe('false');
  });
  it('unfiled files are context: they count toward no defect, no tab badge and no default findings', async () => {
    serve(undefined, () => json({ ...HEALTH, projects: [proj({ cells: { unfiled: { n: 3, items: [] } } })] }));
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    await screen.findByRole('columnheader', { name: '舊流程圖' });
    expect(screen.getByRole('tab', { name: /要處理的文件/ }).textContent).toBe('要處理的文件0 個專案');
    expect(document.querySelector('.dk-caps')?.textContent).toContain('0 個有缺陷');
    expect(document.querySelector('[data-block="docs-findings"]')).toBeNull();
  });
  it('a health answer without a projects array is the error state', async () => {
    serve(undefined, () => json({ at: HEALTH.at }));
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    const panel = () => document.querySelector('[data-block="docs-health"]') as HTMLElement;
    await waitFor(() => expect(panel().getAttribute('data-state')).toBe('error'));
    expect(screen.getByRole('alert').textContent).toContain('回應裡沒有 projects');
  });
  it('a failed 重新檢查 over a drawn table keeps the table and says it is the last result', async () => {
    let n = 0;
    serve(undefined, () => (++n === 1 ? json(HEALTH) : new Response('docs-audit crashed', { status: 500 })));
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    await screen.findByRole('columnheader', { name: '舊流程圖' });
    fireEvent.click(screen.getByRole('button', { name: /重新檢查/ }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('這次沒有讀到'));
    expect(screen.getByRole('alert').textContent).toContain('表上是上次的結果');
    expect(screen.getByRole('columnheader', { name: '舊流程圖' })).toBeTruthy();
  });
  it('a project with no declared doc tree shows — in the unfiled column, not a check', async () => {
    serve(undefined, () => json({ ...HEALTH, projects: [proj({}), proj({ pkey: OTHER, name: 'other', noTree: true, last: '2026-11-16T01:20:00.000Z' })] }));
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    await screen.findByRole('columnheader', { name: '舊流程圖' });
    const unfiled = [...document.querySelectorAll('[data-block="docs-health"] tbody tr')].map((tr) => tr.lastElementChild as HTMLElement);
    expect(unfiled[0].querySelector('svg')).not.toBeNull();
    expect(unfiled[0].textContent).toBe('沒有');
    expect(unfiled[1].querySelector('svg')).toBeNull();
    expect(unfiled[1].querySelector('[title]')?.getAttribute('title')).toBe('other 沒宣告文件樹，不分歸檔');
    expect(unfiled[1].textContent).toBe('—沒宣告文件樹');
  });
  it('the health table controls have focus rings and 44px coarse targets', async () => {
    serve();
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    await screen.findByRole('columnheader', { name: '舊流程圖' });
    const rules = (sel: string) => css.split('}').filter((r) => r.split('{')[0].split(',').some((x) => x.trim() === sel)).join('}');
    const coarse = (css.split('@media (pointer: coarse)')[1] ?? '').split('}')[0].split('{')[1].split(',').map((x) => x.trim());
    for (const sel of ['.dk-n', '.dk-p', '.dk-row']) {
      expect(document.querySelector('[data-block="docs-health"] ' + sel)).not.toBeNull();
      expect(rules(sel + ':focus-visible')).toMatch(/outline:\s*3px solid/);
      expect(coarse).toContain(sel);
    }
    const key = document.querySelector('[data-block="docs-health"] details summary') as HTMLElement;
    expect(key.className.split(' ')).toEqual(expect.arrayContaining(['focus-visible:ring-[3px]', 'pointer-coarse:min-h-11']));
  });
});
