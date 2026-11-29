// station-ui/src/v3/pm/Detail-head.test.tsx — 詳情頭行（station-122）：project 空時不以「 · 」起頭，plan 與 stage 照舊；project 有值時與原本相同。
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { Detail } from './Detail';
import { rowOf, serve, threadOf } from './fixtures';

beforeEach(() => resetApi());
afterEach(() => vi.unstubAllGlobals());

const head = () => document.querySelector('[data-block="detail-head"] p.pm-dim')?.textContent;
const settle = () => screen.findByText('推播走 lib/webpush.js，失敗時直接丟掉');

describe('Detail head line', () => {
  it('with no project it starts at plan, with no leading ·', async () => {
    serve(() => threadOf());
    render(<Detail id="T1" row={rowOf('T1', { project: '' })} onClose={() => {}} />);
    await settle();
    expect(head()).toBe('plan 6/6 · verify');
  });

  it('with a project it prints project · plan · stage as before', async () => {
    serve(() => threadOf());
    render(<Detail id="T1" row={rowOf('T1')} onClose={() => {}} />);
    await settle();
    expect(head()).toBe('fankeel · plan 6/6 · verify');
  });

  it('with no project, no plan and no stage it still prints plan — · —', async () => {
    serve(() => threadOf());
    render(<Detail id="T1" row={rowOf('T1', { project: '', planTotal: 0, planDone: 0, stage: '' })} onClose={() => {}} />);
    await settle();
    expect(head()).toBe('plan — · —');
  });
});
