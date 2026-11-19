// station-ui/src/components/ProfileSetup.test.tsx — F9 專案設定：答案先選好推薦、表格只列會變的、
// 「寫入 N 項改動」一次 POST /profile、寫不進去時選擇都還在、換專案另問推薦、不連到詳細設定。
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProfileSetup, SuggestCard, suggestRows, useSuggest } from './ProfileSetup';
import { profilesOf } from '@/lib/profile-setup';

const DATA = { sessions: [], nonce: 'd1', profiles: { machine: { values: {} },
  projects: { 'F:\\p': { values: { worktree: 'false', 'land.integration': 'merge', guard: 'ask', 'dispatch.inflight': 8, 'design.mockup': 'opus', 'dispatch.floor': 'sonnet', 'judge.model': 'fable' } } } } };
const SUG = { front: true, recs: { main: { o: 'merge', src: 'rec', v: { local: 41, pr: 0 } } }, commitFormat: '^(feat|fix|merge): ' };
type Reply = { status?: number; body: unknown; gate?: Promise<unknown> };
let calls: { url: string; body: URLSearchParams | null }[] = [];
function serve(table: Record<string, Reply[]>) {
  calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), body: (init?.body as URLSearchParams) ?? null });
    const q = table[String(url).split('?')[0]] ?? [{ status: 404, body: 'no such route' }];
    const r = q.length > 1 ? q.shift()! : q[0];
    if (r.gate) await r.gate;
    const text = typeof r.body === 'string' ? r.body : JSON.stringify(r.body);
    return { ok: (r.status ?? 200) < 300, status: r.status ?? 200, text: async () => text, json: async () => JSON.parse(text) } as Response;
  }));
}
const QUIET = { '/station/suggest': [{ body: SUG }] };
const draw = (data: unknown = DATA, props: { nonce?: string } = { nonce: 'n1' }) => {
  const reload = vi.fn();
  return { reload, ...render(<ProfileSetup data={data as never} nonce={props.nonce} reload={reload} />) };
};
const rows = (c: HTMLElement) => [...c.querySelectorAll('[data-block="profile-write"] tbody th')].map((t) => t.textContent);
const row = (c: HTMLElement, name: string) => [...c.querySelectorAll('[data-block="profile-write"] tbody tr')]
  .map((r) => [...r.children].map((x) => x.textContent)).find((x) => x[0] === name);
const held = () => { let open = () => {}; const gate = new Promise<void>((r) => { open = r; }); return { gate, open }; };
const posts = () => calls.filter((c) => c.url === '/profile');
const heading = (c: HTMLElement) => c.querySelector('[data-block="profile-question"] h3')!.textContent;
const steps = (c: HTMLElement) => c.querySelectorAll('[data-block="profile-steps"] button');
const checked = (name: RegExp) => (screen.getByLabelText(name) as HTMLInputElement).checked;
const two = { ...DATA, profiles: { ...DATA.profiles, projects: { ...DATA.profiles.projects, 'F:\\q': { values: {} } } } };
afterEach(() => vi.unstubAllGlobals());

describe('ProfileSetup', () => {
  it('F9 profile: answers start on the recommendations, the table lists only what moves, and data-action="write-profile" posts the project once', async () => {
    serve({ ...QUIET, '/profile': [{ body: 'written\n' }] });
    const { container, reload } = draw();
    await screen.findByText(/依據：git 本機 merge 41 次、PR 0 個。/);
    expect(rows(container)).toEqual(['開 worktree', '推不推遠端', '交出去的站', 'gate 頁等你', '離開前']);
    fireEvent.click(container.querySelector('[data-action="commit-format"]')!);
    fireEvent.click(screen.getByRole('button', { name: '寫入 6 項改動' }));
    await screen.findByText(/已寫入 6 項。/);
    expect(posts()).toHaveLength(1);
    const body = posts()[0].body!;
    expect([body.get('scope'), body.get('project'), body.get('nonce')]).toEqual(['project', 'F:\\p', 'n1']);
    expect(body.getAll('key')).toEqual(['worktree', 'land.push', 'stage.agents', 'gate.station', 'gate.away', 'commit.format']);
    expect(body.getAll('value')).toEqual(['bounded', 'false', 'survey,build,verify', 'off', 'hint', '^(feat|fix|merge): ']);
    expect((container.querySelector('[data-action="write-profile"]') as HTMLButtonElement).disabled).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });
  it('choosing a PR drops the push question, and 全部套用推薦 brings every answer back', async () => {
    serve({ '/station/suggest': [{ body: { ...SUG, recs: { main: { o: 'direct', src: 'rec', v: { local: 41, pr: 0 } } } } }] });
    const { container } = draw();
    await screen.findByText(/依據：git 本機 merge/);
    fireEvent.click(screen.getByLabelText(/開分支發 PR/));
    expect(screen.queryByText('合回去之後，要推到遠端嗎？')).toBeNull();
    fireEvent.click(container.querySelector('[data-action="apply-recs"]')!);
    expect(screen.getByText('合回去之後，要推到遠端嗎？')).toBeTruthy();
    expect(checked(/直接 commit 在目前分支/)).toBe(true);
  });
  it('a late suggestion moves the answers still on the author pick and keeps the ones already changed', async () => {
    const late = { ...SUG, recs: { main: { o: 'pr', src: 'rec', v: { local: 0, pr: 30 } }, ctx: { o: 'all', src: 'rec', v: { n: 4 } } } };
    const h = held();
    serve({ '/station/suggest': [{ body: late, gate: h.gate }] });
    const { container } = draw();
    expect(checked(/開分支，本機 merge 回來/)).toBe(true);
    fireEvent.click(screen.getByLabelText(/分支留著，我自己整合/));
    h.open();
    await screen.findByText(/依據：git 本機 merge 0 次、PR 30 個。/);
    expect(checked(/分支留著，我自己整合/)).toBe(true);
    fireEvent.click(steps(container)[2]);
    expect(checked(/全部交出去/)).toBe(true);
  });
  it('a suggestion that arrives after another project was picked is dropped', async () => {
    const late = { ...SUG, recs: { main: { o: 'pr', src: 'rec', v: { local: 0, pr: 30 } } } };
    const h = held();
    serve({ '/station/suggest': [{ body: late, gate: h.gate }, { body: { front: false, recs: {}, commitFormat: null } }] });
    const { container } = draw(two);
    fireEvent.click(container.querySelector('[data-block="profile-project"] [aria-haspopup="listbox"]')!);
    fireEvent.click(screen.getByRole('option', { name: /F:\\q/ }));
    await waitFor(() => expect(calls).toHaveLength(2));
    h.open();
    await h.gate;
    await new Promise((r) => setTimeout(r, 0));
    expect(checked(/開分支，本機 merge 回來/)).toBe(true);
    expect(screen.queryByText(/PR 30 個/)).toBeNull();
  });
  it('the agent slider and the free-text language each land as a row in the write table', async () => {
    serve(QUIET);
    const { container } = draw();
    await screen.findByText(/依據：git 本機 merge/);
    fireEvent.click(steps(container)[1]);
    const slider = screen.getByLabelText('一次最多派幾個 agent') as HTMLInputElement;
    expect([slider.type, slider.value]).toEqual(['range', '8']);
    fireEvent.change(slider, { target: { value: '20' } });
    expect(row(container, '一次派幾個')).toEqual(['一次派幾個', '一次 8 個', '一次 20 個']);
    fireEvent.click(steps(container)[2]);
    fireEvent.click(screen.getByLabelText(/其他語言/));
    expect(row(container, '報告語言')).toBeUndefined();
    fireEvent.change(screen.getByLabelText('語言名稱'), { target: { value: '日本語' } });
    expect(row(container, '報告語言')).toEqual(['報告語言', 'English', '日本語']);
  });
  it('a step button, 下一組 and 看要寫入的改動 move through the groups to the write section', async () => {
    const seen: Element[] = [];
    Element.prototype.scrollIntoView = vi.fn(function (this: Element) { seen.push(this); });
    serve(QUIET);
    const { container } = draw();
    await screen.findByText(/依據：git 本機 merge/);
    expect(heading(container)).toBe('1 / 5改動怎麼收');
    fireEvent.click(steps(container)[1]);
    expect(heading(container)).toBe('2 / 5同時跑多少');
    fireEvent.click(screen.getByRole('button', { name: /^下一組：/ }));
    expect(heading(container)).toBe('3 / 5主對話與報告');
    fireEvent.click(steps(container)[4]);
    expect(heading(container)).toBe('5 / 5離開電腦時');
    fireEvent.click(screen.getByRole('button', { name: '看要寫入的改動' }));
    expect(seen.map((e) => e.id)).toEqual(['st-write']);
  });
  it('narrow: the project name never wraps and the steps are a scrollable strip of 44px chips', async () => {
    serve(QUIET);
    const { container } = draw();
    await screen.findByText(/依據：git 本機 merge/);
    expect(container.querySelector('#st-proj-v b')!.className).toContain('whitespace-nowrap');
    expect(container.querySelector('[data-block="profile-steps"] ol')!.className).toContain('overflow-x-auto');
    for (const b of steps(container)) expect(b.className).toContain('max-sm:min-h-11');
  });
  it('narrow: the step strip scrolls sideways without drawing a native scrollbar', async () => {
    serve(QUIET);
    const { container } = draw();
    await screen.findByText(/依據：git 本機 merge/);
    const ol = container.querySelector('[data-block="profile-steps"] ol')!;
    const cls = ol.className.split(/\s+/);
    for (const c of ['overflow-x-auto', '[scrollbar-width:none]', 'max-sm:pb-1']) expect(cls, c).toContain(c);
  });
  it('draws no heading of its own: the settings view h1 already names it 專案設定', async () => {
    serve(QUIET);
    const { container } = draw();
    await screen.findByText(/依據：git 本機 merge/);
    const sec = container.querySelector('[data-block="settings-profile"]')!;
    expect(sec.getAttribute('aria-label')).toBe('專案設定');
    expect([...container.querySelectorAll('h1, h2')].map((h) => h.textContent)).toEqual([]);
  });
  it('while the suggestion is on its way it says 讀取推薦中…, and one that fails says 推薦取不到 and why', async () => {
    const h = held();
    serve({ '/station/suggest': [{ body: SUG, gate: h.gate }] });
    const { container, unmount } = draw();
    expect(container.querySelector('[data-block="profile-suggest"]')!.textContent).toBe('讀取推薦中…');
    h.open();
    await screen.findByText(/依據：git 本機 merge 41 次/);
    expect(container.querySelector('[data-block="profile-suggest"]')).toBeNull();
    unmount();
    serve({ '/station/suggest': [{ status: 502, body: 'suggest timed out\n' }] });
    const bad = draw();
    await waitFor(() => expect(bad.container.querySelector('[data-block="profile-suggest"]')!.textContent).toContain('推薦取不到：suggest timed out'));
  });
  it('narrow: the step grid has a shrinkable column and the action row wraps with 44px buttons', async () => {
    serve(QUIET);
    const { container } = draw();
    await screen.findByText(/依據：git 本機 merge/);
    expect(container.querySelector('[data-block="profile-steps"]')!.parentElement!.className).toContain('grid-cols-[minmax(0,1fr)]');
    const row = container.querySelector('[data-block="profile-actions"]')!;
    expect(row.className).toContain('flex-wrap');
    const btns = row.querySelectorAll('button');
    expect(btns.length).toBe(2);
    for (const b of btns) expect(b.className).toContain('min-h-11');
  });
  it('while a write is in flight a changed answer cannot send a second POST', async () => {
    const h = held();
    serve({ ...QUIET, '/profile': [{ body: 'written\n', gate: h.gate }] });
    const { container } = draw();
    await screen.findByText(/依據：git 本機 merge/);
    const btn = container.querySelector('[data-action="write-profile"]') as HTMLButtonElement;
    fireEvent.click(btn);
    await waitFor(() => expect(posts()).toHaveLength(1));
    fireEvent.click(screen.getByLabelText(/直接 commit 在目前分支/));
    expect(btn.disabled).toBe(true);
    fireEvent.click(btn);
    h.open();
    await screen.findByText(/已寫入 5 項。/);
    expect(posts()).toHaveLength(1);
  });
  it('the project list closes on Escape and on a click outside it', () => {
    serve(QUIET);
    const { container } = draw(two);
    const trig = container.querySelector('[data-block="profile-project"] [aria-haspopup="listbox"]')!;
    fireEvent.click(trig);
    fireEvent.keyDown(screen.getByLabelText('找專案'), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.click(trig);
    fireEvent.click(screen.getByLabelText('找專案'));
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.click(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();
  });
  it('a refused write keeps every choice and offers 再寫一次; with no nonce nothing can be written', async () => {
    serve({ ...QUIET, '/profile': [{ status: 400, body: 'not a profile key/value: x=y\n' }] });
    const { container, reload, unmount } = draw();
    await screen.findByText(/依據：git 本機 merge/);
    fireEvent.click(screen.getByRole('button', { name: '寫入 5 項改動' }));
    expect(await screen.findByText('沒寫進去：not a profile key/value: x=y。你的選擇都還在，再寫一次就好。')).toBeTruthy();
    expect(screen.getByRole('button', { name: '再寫一次 5 項' })).toBeTruthy();
    expect(rows(container)).toHaveLength(5);
    expect(reload).not.toHaveBeenCalled();
    unmount();
    const bare = draw({ ...DATA, nonce: undefined }, {});
    expect(screen.getByText('這頁不是經由監控站伺服器開的，不能寫入。')).toBeTruthy();
    expect((bare.container.querySelector('[data-action="write-profile"]') as HTMLButtonElement).disabled).toBe(true);
  });
  it('another project is picked from the list and asked for its own suggestion; no link to the missing detail page', async () => {
    serve(QUIET);
    const { container, unmount } = draw(two);
    expect(container.querySelector('a[href^="#/settings/detail"]')).toBeNull();
    fireEvent.click(container.querySelector('[data-block="profile-project"] [aria-haspopup="listbox"]')!);
    fireEvent.change(screen.getByLabelText('找專案'), { target: { value: 'q' } });
    fireEvent.click(screen.getByRole('option', { name: /F:\\q/ }));
    await waitFor(() => expect(calls.some((c) => c.url === '/station/suggest?project=' + encodeURIComponent('F:\\q'))).toBe(true));
    unmount();
    const none = draw({ ...DATA, profiles: { machine: { values: {} }, projects: {} } });
    expect(screen.getByText('還沒有登錄的專案。')).toBeTruthy();
    none.unmount();
    const wait = draw(null);
    expect(wait.container.querySelector('[data-block="profile-project"][data-state="loading"]')).not.toBeNull();
  });
});

// 設定頁的「專案設定建議」卡（mockup-settings settings-suggest）：一題一列，套用寫那一題會變的每個鍵。
const VALS = { worktree: 'false', 'land.integration': 'merge', 'land.push': 'false', guard: 'ask', 'dispatch.inflight': 8, 'stage.agents': 'survey,build,verify', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'gate.station': 'off', 'gate.away': 'hint' };
const PQ = { ...DATA, profiles: { machine: { values: {} }, projects: { 'F:\\p': { values: VALS }, 'F:\\q': { values: { ...VALS, worktree: 'bounded', 'land.push': '' } } } } };
const MERGE = { front: false, recs: { main: { o: 'merge', src: 'rec', v: { local: 41, pr: 0 } } }, commitFormat: null };
function Card({ data, reload }: { data: unknown; reload(): void }) {
  return <SuggestCard s={useSuggest(data as never, 'n1', reload)} />;
}
describe('專案設定建議', () => {
  it('suggestRows: one row per question that moves, named by its first moving key, carrying every moving key of it', () => {
    const got = suggestRows(profilesOf(DATA as never), 'F:\\p', SUG as never);
    expect(got.map((r) => r.name)).toEqual(['開 worktree', '推不推遠端', '交出去的站', 'gate 頁等你']);
    expect(got[0]).toMatchObject({ dir: 'F:\\p', q: 'main', src: '依你的紀錄：git 本機 merge 41 次、PR 0 個', from: '不開', to: 'bounded 以上', keys: [{ k: 'worktree', to: 'bounded' }] });
    expect(got[1].src).toBe('作者推薦：commit 留在本機');
    expect(got[3].keys).toEqual([{ k: 'gate.station', to: 'off' }, { k: 'gate.away', to: 'hint' }]);
    expect(suggestRows(profilesOf(PQ as never), 'F:\\p', MERGE as never).map((r) => r.name)).toEqual(['開 worktree']);
  });
  it('the card lists them; 套用 writes one question to its project, 全部套用 one POST per project, each then reload()', async () => {
    serve({ '/station/suggest': [{ body: MERGE }], '/profile': [{ body: 'written\n' }] });
    const reload = vi.fn();
    const { container } = render(<Card data={PQ} reload={reload} />);
    await screen.findByText('依你的紀錄：git 本機 merge 41 次、PR 0 個');
    expect(screen.getByRole('link', { name: '看全部：專案設定建議' }).getAttribute('href')).toBe('#/settings?view=profile');
    expect(container.querySelector('.sd-card-n')!.textContent).toBe('2 項，2 個專案');
    expect(container.querySelector('.sd-card-f [data-action="apply-all-suggestions"]')).not.toBeNull();
    expect(container.querySelector('.sd-card-b [data-action="apply-all-suggestions"]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '套用「開 worktree」到 p' }));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    fireEvent.click(container.querySelector('[data-action="apply-all-suggestions"]')!);
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(2));
    expect(posts().map((c) => [c.body!.get('scope'), c.body!.get('project'), c.body!.getAll('key').join(','), c.body!.getAll('value').join(',')]))
      .toEqual([['project', 'F:\\p', 'worktree', 'bounded'], ['project', 'F:\\p', 'worktree', 'bounded'], ['project', 'F:\\q', 'land.push', 'false']]);
    expect(calls.filter((c) => c.url.startsWith('/station/suggest')).map((c) => c.url))
      .toEqual(['/station/suggest?project=' + encodeURIComponent('F:\\p'), '/station/suggest?project=' + encodeURIComponent('F:\\q')]);
  });
  it('全部套用 failing on the second project names what was written, what was not, and still reload()s', async () => {
    serve({ '/station/suggest': [{ body: MERGE }], '/profile': [{ body: 'written\n' }, { status: 500, body: 'disk full\n' }] });
    const reload = vi.fn();
    const { container } = render(<Card data={PQ} reload={reload} />);
    await screen.findByText('依你的紀錄：git 本機 merge 41 次、PR 0 個');
    fireEvent.click(container.querySelector('[data-action="apply-all-suggestions"]')!);
    expect(await screen.findByText('只套用了 p 的 1 項；q 的 1 項沒套用：disk full')).toBeTruthy();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(posts()).toHaveLength(2);
  });
  it('a failed read says why with 再讀一次建議; nothing to change is the empty line; no data reads nothing', async () => {
    serve({ '/station/suggest': [{ status: 502, body: 'suggest timed out\n' }, { body: MERGE }] });
    const one = { ...PQ, profiles: { machine: { values: {} }, projects: { 'F:\\p': { values: { ...VALS, worktree: 'bounded' } } } } };
    const { container, unmount } = render(<Card data={one} reload={vi.fn()} />);
    await screen.findByText('讀不到建議：suggest timed out');
    fireEvent.click(screen.getByRole('button', { name: '再讀一次建議' }));
    await screen.findByText('1 個專案的設定都跟建議一樣。想逐題調整，按看全部。');
    expect(container.querySelector('[data-block="settings-suggest"] [data-state="empty"]')).not.toBeNull();
    expect(container.querySelector('.sd-card-n')!.textContent).toBe('0 項');
    unmount();
    calls = [];
    const none = render(<Card data={null} reload={vi.fn()} />);
    expect(none.container.querySelector('[data-block="settings-suggest"] [data-state="loading"]')).not.toBeNull();
    expect(calls).toHaveLength(0);
  });
});
