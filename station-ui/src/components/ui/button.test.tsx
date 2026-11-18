// station-ui/src/components/ui/button.test.tsx — Button 每個 size 都有至少 44×44 的點擊區（todo station-ui-1）。
// 看得到的高度不變（h-9／h-8／h-10／size-9），點擊區是置中的 ::before，所以桌面版面不被撐高。
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button } from './button';

afterEach(cleanup);

const HIT = ['relative', 'before:absolute', 'before:top-1/2', 'before:left-1/2', 'before:size-full', 'before:min-h-11', 'before:min-w-11', 'before:-translate-x-1/2', 'before:-translate-y-1/2'];
const SEEN = { default: 'h-9', sm: 'h-8', lg: 'h-10', icon: 'size-9' } as const;
const cls = (size: keyof typeof SEEN) => render(<Button size={size}>x</Button>).container.querySelector('button')!.className.split(' ');

describe('Button', () => {
  it.each(Object.keys(SEEN) as (keyof typeof SEEN)[])('size %s has a 44x44 hit area and keeps its visible size', (size) => {
    const c = cls(size);
    expect(c).toEqual(expect.arrayContaining(HIT));
    expect(c).toContain(SEEN[size]);
  });
  it('keeps the coarse 44px and the focus ring', () => {
    expect(cls('sm')).toEqual(expect.arrayContaining(['pointer-coarse:h-11', 'focus-visible:ring-[3px]', 'focus-visible:ring-ring/50']));
    expect(cls('icon')).toContain('pointer-coarse:size-11');
  });
  it('asChild puts the hit area on the child', () => {
    const a = render(<Button asChild size="sm"><a href="#/x">x</a></Button>).container.querySelector('a')!;
    expect(a.className.split(' ')).toEqual(expect.arrayContaining(HIT));
  });
});
