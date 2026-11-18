// station-ui/src/components/Dash.tsx — dashboard 一套元件（design §1）：每頁開頭的「要你做的事」、上方等寬 KPI 磚、下方等大工具卡、磚裡的走勢線。
// 顏色只標狀態（tone），旁邊一定有字；class 在 index.css 的 sd-ask、sd-kt、sd-card、sd-spark，各頁不另畫一套。
import type { ReactNode } from 'react';
import { ChevronRight, CircleAlert, CircleCheck } from 'lucide-react';

export function AskBanner({ items, empty }: { items: { text: string; href?: string; action?: string }[]; empty?: string }) {
  if (items.length === 0) {
    return (
      <div data-block="ask" data-none="1" className="sd-ask">
        <span className="sd-ask-s"><CircleCheck aria-hidden="true" /></span>
        <p className="sd-ask-t"><b className="sd-ask-l">{empty ?? '沒有要你處理的'}</b></p>
      </div>
    );
  }
  return (
    <div data-block="ask" className="sd-ask">
      <span className="sd-ask-s"><CircleAlert aria-hidden="true" /></span>
      <b className="sd-ask-l">要你做的事</b>
      <ul className="sd-ask-t">
        {items.map((it, i) => (
          <li key={i} dir="auto">
            {it.href ? <a href={it.href} data-action={it.action}>{it.text}</a> : <span data-action={it.action}>{it.text}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Sparkline({ points }: { points: number[] }) {
  const W = 100;
  const H = 32;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = max - min || 1;
  const d = points
    .map((v, i) => (i ? 'L' : 'M') + ((i * W) / (points.length - 1)).toFixed(1) + ' ' + (H - 2 - ((v - min) / span) * (H - 4)).toFixed(1))
    .join('');
  return (
    <svg className="sd-spark" viewBox={'0 0 ' + W + ' ' + H} preserveAspectRatio="none" aria-hidden="true">
      {points.length > 1 && <path d={d} fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

export function KpiTile({ label, value, sub, tone, emphasis, spark }: { label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'bad'; emphasis?: boolean; spark?: number[] }) {
  return (
    <div role="group" aria-label={label} className="sd-kt" data-tone={tone} data-emphasis={emphasis ? '1' : undefined}>
      <p className="sd-kt-l">{label}</p>
      <p className="sd-kt-n" title={value}>{value}</p>
      {sub && <p className="sd-kt-m">{sub}</p>}
      {spark && spark.length > 0 && <Sparkline points={spark} />}
    </div>
  );
}

export function ToolCard({ title, count, more, block, children, scroll, foot }: { title: string; count?: number | string; more?: string; block: string; children: ReactNode; scroll?: boolean; foot?: ReactNode }) {
  return (
    <section data-block={block} className="sd-card" aria-label={title}>
      <div className="sd-card-h">
        <h2>{title}</h2>
        {count !== undefined && <span className="sd-card-n">{count}</span>}
        {more && (
          <a className="sd-card-more" href={more}>
            看全部<span className="sr-only">：{title}</span>
            <ChevronRight aria-hidden="true" />
          </a>
        )}
      </div>
      <div className="sd-card-b" data-scroll={scroll ? '1' : undefined}>{children}</div>
      {foot ? <footer className="sd-card-f">{foot}</footer> : null}
    </section>
  );
}

// 手機分頁列：640px 以下一次只顯示一張卡，頁自己用 active 決定畫哪張；桌機不畫（卡片並排）。
export function SegTabs({ tabs, active, onPick, block }: { tabs: { key: string; label: string; count?: number }[]; active: string; onPick(key: string): void; block: string }) {
  return (
    <div role="tablist" data-block={block} className="sd-seg">
      {tabs.map((t) => (
        <button key={t.key} type="button" role="tab" data-key={t.key} aria-selected={t.key === active} className="sd-seg-t" onClick={() => onPick(t.key)}>
          {t.label}
          {t.count !== undefined && <span className="sd-seg-n">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
