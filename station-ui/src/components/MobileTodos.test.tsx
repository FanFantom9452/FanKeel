import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MobileTodos, loadTodos, projectDir, projectName, sortRows, sourcesOf, stateWord, todosUrl } from './MobileTodos';

const ROOT = 'F:\\ymlab\\fankeel';
const LAB = 'D:\\work\\sbir';
const A = 'aaaaaaaa-2323-4323-8323-00000000e001';
const ONE = '/station/todos.json?root=' + encodeURIComponent(ROOT);
const T = (id: string, state: string, title = id, task: string | null = null) => ({ id, title, state, task });
function stub(routes: Record<string, () => Response>) {
  const hits: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    hits.push(url);
    const route = routes[url];
    return route ? route() : new Response('no route', { status: 404 });
  }));
  return hits;
}
const json = (v: unknown, status = 200) => () => new Response(JSON.stringify(v), { status });
// waitFor only retries on a throw, so a null from querySelector must throw.
const shown = (block: string) => waitFor(() => {
  const b = document.querySelector<HTMLElement>('[data-block="' + block + '"]');
  if (!b) throw new Error(block + ' not shown yet');
  return b;
});
const ids = () => [...document.querySelectorAll('[data-todo]')].map((r) => r.getAttribute('data-todo'));

afterEach(() => { vi.unstubAllGlobals(); });

describe('MobileTodos helpers', () => {
  it('words, project names and the URL it reads', () => {
    expect([stateWord('ready'), stateWord('decision'), stateWord('blocked'), stateWord('watch'), stateWord('later')]).toEqual(['Ready', '待決定', 'Blocked', 'Watch', 'later']);
    expect([projectName(ROOT), projectName('/home/u/lab/')]).toEqual(['fankeel', 'lab']);
    expect(todosUrl('/station/peer/lab', ROOT, A)).toBe('/station/peer/lab/station/todos.json?root=' + encodeURIComponent(ROOT) + '&task=' + A);
    expect(todosUrl('', ROOT)).toBe(ONE);
  });

  it('sourcesOf: each machine and project once, another computer through its peer prefix, a bad name skipped', () => {
    const m = { host: 'pc', gates: [{ root: LAB, machine: 'Bad Name' }], tasks: [{ root: ROOT, machine: 'pc' }, { root: ROOT, machine: 'pc' }], stopped: [{ root: LAB, machine: 'lab' }], done: [{ root: ROOT }] };
    expect(sourcesOf(m, '')).toEqual([{ prefix: '', root: ROOT, machine: null }, { prefix: '/station/peer/lab', root: LAB, machine: 'lab' }]);
  });

  it('projectDir and sourcesOf: a row whose session sets project reads that dir; machine keeps that computer only', () => {
    expect([projectDir(ROOT, 'sub'), projectDir(ROOT, 'fankeel'), projectDir(ROOT), projectDir('/home/u/lab/', 'x')]).toEqual([ROOT + '\\sub', ROOT, ROOT, '/home/u/lab/x']);
    const m = { host: 'pc', tasks: [{ root: ROOT, machine: 'pc', project: 'sub' }, { root: ROOT, machine: 'pc', project: 'fankeel' }], stopped: [{ root: LAB, machine: 'lab', project: 'sbir' }] };
    expect(sourcesOf(m, '')).toEqual([{ prefix: '', root: ROOT + '\\sub', machine: null }, { prefix: '', root: ROOT, machine: null }, { prefix: '/station/peer/lab', root: LAB, machine: 'lab' }]);
    expect(sourcesOf(m, '', 'lab')).toEqual([{ prefix: '/station/peer/lab', root: LAB, machine: 'lab' }]);
    expect(sourcesOf(m, '', 'pc').map((s) => s.root)).toEqual([ROOT + '\\sub', ROOT]);
  });

  it('sortRows: Ready, 待決定, Blocked, Watch, then anything else, keeping the order within a state', () => {
    const r = (id: string, state: string) => ({ ...T(id, state), root: ROOT, machine: null });
    expect(sortRows([r('x', 'later'), r('b', 'blocked'), r('r2', 'ready'), r('w', 'watch'), r('d', 'decision'), r('r1', 'ready')]).map((x) => x.id)).toEqual(['r2', 'r1', 'd', 'b', 'w', 'x']);
  });

  it('loadTodos: one root that fails is no rows, keeping the status and the reason', async () => {
    stub({ [ONE]: () => new Response('cannot read the TODO entries: EACCES', { status: 500 }) });
    expect(await loadTodos('', ROOT)).toEqual({ rows: null, missed: 0, why: [{ name: '', status: 500, why: 'cannot read the TODO entries: EACCES', peer: null }] });
  });
});

describe('MobileTodos', () => {
  it('one project: its open entries by state, each with title, chip and id, read from that root only', async () => {
    const hits = stub({ [ONE]: json({ todos: [T('ui-1', 'blocked', '等 B'), T('ui-2', 'ready', '先做這條'), T('ui-3', 'decision', '要不要改'), T('ui-4', 'watch', '看著')] }) });
    render(<MobileTodos root={ROOT} empty="沒有" />);
    await shown('m-todo');
    expect([...document.querySelectorAll('[data-group]')].map((s) => s.getAttribute('aria-label'))).toEqual(['Ready', '待決定', 'Blocked', 'Watch']);
    expect(ids()).toEqual(['ui-2', 'ui-3', 'ui-1', 'ui-4']);
    expect(document.querySelector('[data-todo="ui-2"]')!.textContent).toBe('先做這條Readyui-2');
    expect(hits).toEqual([ONE]);
  });

  it('a session page on another computer reads through its base and asks for that task only', async () => {
    const url = '/station/peer/lab' + ONE + '&task=' + A;
    const hits = stub({ [url]: json({ todos: [T('ui-2', 'ready', '先做這條', A)] }) });
    render(<MobileTodos base="/station/peer/lab" root={ROOT} task={A} empty="這個任務沒有 TODO" />);
    await shown('m-todo');
    expect(ids()).toEqual(['ui-2']);
    expect(hits).toEqual([url]);
  });

  it('no open entry shows the empty text it was given', async () => {
    stub({ [ONE]: json({ todos: [] }) });
    render(<MobileTodos root={ROOT} empty="這個任務沒有 TODO" />);
    expect((await shown('m-todo-empty')).textContent).toBe('這個任務沒有 TODO');
  });

  it('a failed read says so, and 再讀一次 reads again', async () => {
    let up = false;
    const hits = stub({ [ONE]: () => (up ? json({ todos: [T('ui-2', 'ready')] })() : new Response('no such project on this station', { status: 404 })) });
    render(<MobileTodos root={ROOT} empty="沒有" />);
    expect((await shown('m-todo-error')).getAttribute('role')).toBe('alert');
    up = true;
    fireEvent.click(screen.getByRole('button', { name: '再讀一次' }));
    await shown('m-todo');
    expect(ids()).toEqual(['ui-2']);
    expect(hits).toEqual([ONE, ONE]);
  });

  it('全部專案: every project the rows name, this computer and another, merged with project tags', async () => {
    const peer = '/station/peer/lab/station/todos.json?root=' + encodeURIComponent(LAB);
    const hits = stub({
      '/station/mobile.json': json({ host: 'pc', gates: [], tasks: [{ root: ROOT, machine: 'pc' }], stopped: [{ root: LAB, machine: 'lab' }], done: [] }),
      [ONE]: json({ todos: [T('ui-3', 'decision', '要不要改'), T('ui-2', 'ready', '先做這條')] }),
      [peer]: json({ todos: [T('lab-1', 'ready', '附件頁碼')] }),
    });
    render(<MobileTodos root={null} empty="沒有開著的 TODO" />);
    await shown('m-todo');
    expect(ids()).toEqual(['ui-2', 'lab-1', 'ui-3']);
    expect(document.querySelector('[data-todo="ui-2"]')!.textContent).toBe('先做這條Readyui-2 · fankeel');
    expect(document.querySelector('[data-todo="lab-1"]')!.textContent).toBe('附件頁碼Readylab-1 · sbir · lab');
    expect(hits).toEqual(['/station/mobile.json', ONE, peer]);
  });

  it('全部專案 on one computer: machine keeps its projects, a session\'s project dir included, and reads no other', async () => {
    const sub = '/station/todos.json?root=' + encodeURIComponent(ROOT + '\\sub');
    const peer = '/station/peer/lab/station/todos.json?root=' + encodeURIComponent(LAB);
    const hits = stub({
      '/station/mobile.json': json({ host: 'pc', tasks: [{ root: ROOT, machine: 'pc', project: 'sub' }], stopped: [{ root: LAB, machine: 'lab' }] }),
      [sub]: json({ todos: [T('sub-1', 'ready', '子專案那條')] }),
      [peer]: json({ todos: [T('lab-1', 'ready')] }),
    });
    render(<MobileTodos root={null} machine="pc" empty="沒有" />);
    await shown('m-todo');
    expect(ids()).toEqual(['sub-1']);
    expect(document.querySelector('[data-todo="sub-1"]')!.textContent).toBe('子專案那條Readysub-1 · sub');
    expect(hits).toEqual(['/station/mobile.json', sub]);
  });

  it('全部專案: a paired computer that is down comes back as this station\'s 502, counted, the rest still shows; no mobile.json is an error', async () => {
    const peer = '/station/peer/lab/station/todos.json?root=' + encodeURIComponent(LAB);
    const mobile = json({ host: 'pc', tasks: [{ root: ROOT, machine: 'pc' }], stopped: [{ root: LAB, machine: 'lab' }] });
    stub({ '/station/mobile.json': mobile, [ONE]: json({ todos: [T('ui-2', 'ready')] }), [peer]: () => new Response('cannot reach lab: connect ETIMEDOUT', { status: 502 }) });
    const { unmount } = render(<MobileTodos root={null} empty="沒有" />);
    expect((await shown('m-todo-missed')).textContent).toBe('1 個專案的 TODO 沒讀到：sbir · lab 連不到 lab，那台電腦睡著了，或它的 station 關了。');
    expect(ids()).toEqual(['ui-2']);
    unmount();
    stub({ ['/station/peer/lab' + ONE]: () => new Response('cannot reach lab: connect ETIMEDOUT', { status: 502 }) });
    const one = render(<MobileTodos base="/station/peer/lab" root={ROOT} empty="沒有" />);
    expect((await shown('m-todo-error')).querySelector('p')!.textContent).toBe('看不到 TODO：連不到 lab，那台電腦睡著了，或它的 station 關了。');
    one.unmount();
    stub({});
    render(<MobileTodos root={null} empty="沒有" />);
    await shown('m-todo-error');
  });

  it('全部專案: no reply on a peer row is this station not answering, never the peer', async () => {
    const peer = '/station/peer/lab/station/todos.json?root=' + encodeURIComponent(LAB);
    stub({
      '/station/mobile.json': json({ host: 'pc', tasks: [{ root: ROOT, machine: 'pc' }], stopped: [{ root: LAB, machine: 'lab' }] }),
      [ONE]: json({ todos: [T('ui-2', 'ready')] }),
      [peer]: () => { throw new TypeError('Failed to fetch'); },
    });
    render(<MobileTodos root={null} empty="沒有" />);
    expect((await shown('m-todo-missed')).textContent).toBe('1 個專案的 TODO 沒讀到：sbir · lab 讀不到：這台 station 沒回應，還沒問到 lab。');
    expect(ids()).toEqual(['ui-2']);
  });

  it('a reply that is not TODO data or not mobile.json is worded by cause, no debug token', async () => {
    const peer = '/station/peer/lab/station/todos.json?root=' + encodeURIComponent(LAB);
    const mobile = json({ host: 'pc', tasks: [{ root: ROOT, machine: 'pc' }], stopped: [{ root: LAB, machine: 'lab' }] });
    stub({ '/station/mobile.json': mobile, [ONE]: () => new Response('<html>', { status: 200 }), [peer]: json({ list: [] }) });
    const { unmount } = render(<MobileTodos root={null} empty="沒有" />);
    expect((await shown('m-todo-error')).querySelector('p')!.textContent).toBe('看不到 TODO：fankeel 讀不到（回的不是 TODO 資料）；sbir · lab 讀不到（回的不是 TODO 資料）。');
    unmount();
    for (const body of ['<html>', 'null']) {
      stub({ '/station/mobile.json': () => new Response(body, { status: 200 }) });
      const r = render(<MobileTodos root={null} empty="沒有" />);
      expect((await shown('m-todo-error')).querySelector('p')!.textContent).toBe('看不到 TODO：讀不到（這台 station 沒有回 mobile.json）。');
      r.unmount();
    }
  });

  it('全部專案: this computer\'s TODO.md unreadable is 讀不到 with the reason, never 沒回應', async () => {
    const peer = '/station/peer/lab/station/todos.json?root=' + encodeURIComponent(LAB);
    stub({
      '/station/mobile.json': json({ host: 'pc', tasks: [{ root: ROOT, machine: 'pc' }], stopped: [{ root: LAB, machine: 'lab' }] }),
      [ONE]: () => new Response('cannot read the TODO entries: ENOENT', { status: 500 }),
      [peer]: json({ todos: [T('lab-1', 'ready')] }),
    });
    render(<MobileTodos root={null} empty="沒有" />);
    expect((await shown('m-todo-missed')).textContent).toBe('1 個專案的 TODO 沒讀到：fankeel 讀不到（TODO 檔讀不出來）。');
    expect(ids()).toEqual(['lab-1']);
  });

  it('one project: the error names the cause, 讀不到 for an error reply and 沒回應 only for no reply', async () => {
    stub({ [ONE]: () => new Response('cannot read the TODO entries: EACCES', { status: 500 }) });
    const { unmount } = render(<MobileTodos root={ROOT} empty="沒有" />);
    expect((await shown('m-todo-error')).querySelector('p')!.textContent).toBe('看不到 TODO：讀不到（TODO 檔讀不出來）。');
    unmount();
    stub({ [ONE]: () => { throw new TypeError('Failed to fetch'); } });
    render(<MobileTodos root={ROOT} empty="沒有" />);
    expect((await shown('m-todo-error')).querySelector('p')!.textContent).toBe('看不到 TODO：那台電腦沒回應。');
  });

  it('each refusal scripts/station.js and lib/peers.js send is worded in Chinese by cause; one it does not know shows who answered and the code, never the English line', async () => {
    const cases: [string, number, string, string][] = [
      ['/station/peer/lab', 403, 'only a paired phone reads another computer through this station', '只有配對過的手機能經這台讀 lab'],
      ['/station/peer/lab', 502, 'lab refused this station\'s token: pair it again from the 測站 sheet', 'lab 不認這台 station 的配對了，到測站重新配對'],
      ['/station/peer/lab', 404, 'no paired computer named lab', '這台 station 沒和 lab 配對'],
      ['/station/peer/lab', 404, 'no such project on this station', 'lab 沒有登記這個專案'],
      ['', 404, 'no such project on this station', '這台 station 沒有登記這個專案'],
      ['', 401, 'pair this phone first: scan the QR on the station\'s 手機遠端 card', '這支手機還沒配對'],
      ['/station/peer/lab', 404, 'not found', '讀不到（lab 回 404）'],
      ['', 421, 'this station answers on 127.0.0.1 only', '讀不到（這台 station 回 421）'],
    ];
    for (const [base, status, why, said] of cases) {
      stub({ [base + ONE]: () => new Response(why + '\n', { status }) });
      const r = render(<MobileTodos base={base} root={ROOT} empty="沒有" />);
      const p = (await shown('m-todo-error')).querySelector('p')!.textContent;
      expect(p, why).toBe('看不到 TODO：' + said + '。');
      r.unmount();
    }
  });
});
