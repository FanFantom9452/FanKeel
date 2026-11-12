// station-ui/src/components/Home.tsx — 首頁（mockup data-block home、home-waiting、home-running、home-spend）。
// 規則模組的修正：區塊之間 gap-8、區塊內 gap-4、列之間 gap-2；第一張等你卡的「回答」是實心主按鈕；
// 過期與次要文字用 text-muted-foreground 不用 opacity；連結至少 24px 高；花費數字 250ms。
import NumberFlow from '@number-flow/react';
import { Button } from '@/components/ui/button';
import { BlockState, Missing } from '@/components/BlockState';
import { usd } from '@/lib/model.js';
import type { RunningRow, SpendToday, Stopped, WaitingCard } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';

const TIMING = { duration: 250, easing: 'ease-out' };

const DOT = { done: 'border-muted-foreground bg-muted-foreground', cur: 'w-4 border-foreground bg-foreground', todo: 'border-border' };

// station.js 寫 step/steps 為 0 表示 stage 不在 route 上：不畫，不湊數字。
function Progress({ c }: { c: WaitingCard }) {
  if (!c.stage || !c.step || !c.steps) return null;
  const { stage, step, steps } = c;
  return (
    <span className="flex items-center gap-2 text-xs text-muted-foreground">
      <span role="img" aria-label={`第 ${step} 站，共 ${steps} 站：${stage}`} className="inline-flex items-center gap-1">
        {Array.from({ length: steps }, (_, i) => {
          const at = i + 1 < step ? 'done' : i + 1 === step ? 'cur' : 'todo';
          return <span key={i} data-dot={at} className={'h-2 w-2 rounded-full border ' + DOT[at]} />;
        })}
      </span>
      <span className="whitespace-nowrap">{stage} <span className="tabular-nums">{step}/{steps}</span></span>
    </span>
  );
}

export function HomeWaiting({ cards, load, onOpen }: { cards: WaitingCard[]; load: Load; onOpen(id: string): void }) {
  return (
    <section data-block="home-waiting" id="home-waiting" aria-labelledby="hw-h" className="flex flex-col gap-4">
      <div className="flex items-baseline gap-2">
        <h2 id="hw-h" className="text-base font-semibold">等你</h2>
        {load.hasData ? <span className="rounded-sm bg-primary px-2 text-xs tabular-nums text-primary-foreground">{cards.length}</span> : <Missing />}
        {cards[0]?.waited && <span className="ms-auto text-sm text-muted-foreground">最久的{cards[0].waited}</span>}
      </div>
      <BlockState load={load} empty={cards.length === 0} emptyText="沒有關卡在等你。有 gate 在等時會排在這裡，最久的在最上面。">
        <ul className="flex flex-col gap-2">
          {cards.map((c, i) => (
            <li key={c.id}>
              <article className="flex flex-col gap-2 rounded-lg border bg-card p-4 transition-colors duration-150 hover:bg-accent/40">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {c.route && <span className="font-medium">{c.route}</span>}
                  {c.project && <span dir="auto" className="rounded-sm bg-muted px-2 text-xs">{c.project}</span>}
                  <span className="font-mono text-xs text-muted-foreground">{c.id.slice(0, 8)}</span>
                  <span className="ms-auto text-muted-foreground">{c.waited ?? <Missing />}</span>
                </div>
                <p dir="auto" className="text-sm text-muted-foreground">{c.task ?? '未命名的任務'}</p>
                {c.answerable ? (
                  <>
                    <p dir="auto" className="font-medium">{c.question}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Progress c={c} />
                      {c.optionCount > 0 && (
                        <span data-rec dir="auto" className="text-sm text-muted-foreground">
                          {c.optionCount} 個選項{c.recommended && <> · 建議 <b className="font-semibold text-foreground">{c.recommended}</b></>}
                        </span>
                      )}
                      <Button className="ms-auto" variant={i === 0 ? 'default' : 'outline'} data-action="open-gate" onClick={() => onOpen(c.id)}>
                        回答
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">這個關卡的問題沒有交到 station，請到終端回答。</p>
                    <Progress c={c} />
                  </>
                )}
              </article>
            </li>
          ))}
        </ul>
      </BlockState>
    </section>
  );
}

export function HomeRunning({ rows, stopped, load }: { rows: RunningRow[]; stopped: Stopped; load: Load }) {
  return (
    <section data-block="home-running" aria-labelledby="hr-h" className="flex flex-col gap-4">
      <div className="flex items-baseline gap-2">
        <h2 id="hr-h" className="text-base font-semibold">在跑</h2>
        <span className="text-sm tabular-nums text-muted-foreground">{load.hasData ? rows.length : <Missing />}</span>
        <span className="ms-auto text-sm text-muted-foreground">依最後動靜排序</span>
      </div>
      <BlockState load={load} empty={rows.length === 0} emptyText="沒有 session 在跑。">
        <ul className="flex flex-col gap-1">
          {rows.map((r) => (
            <li key={r.id}>
              <a
                href={'/#/s/' + encodeURIComponent(r.id)}
                className="flex min-h-11 items-center gap-4 rounded-md px-2 py-2 transition-colors duration-150 hover:bg-accent active:bg-accent/70"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    {r.project && <span dir="auto" className="rounded-sm bg-muted px-2">{r.project}</span>}
                    <span className="font-mono">{r.id.slice(0, 8)}</span>
                  </span>
                  <span dir="auto" className="truncate text-sm">{r.task ?? '未命名的任務'}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1 text-sm">
                  <span>
                    {r.stage ?? <Missing />}
                    {r.step !== null && r.steps !== null && <span className="ms-2 tabular-nums text-muted-foreground">{r.step}/{r.steps}</span>}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {r.agents === null ? <Missing /> : r.agents + ' 個派工在跑'} · {r.last ?? <Missing />}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </BlockState>
      {load.hasData && stopped.count > 0 && (
        <a href="/#/live" className="inline-flex min-h-11 items-center gap-2 self-start rounded-md px-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent active:bg-accent/70">
          {stopped.count} 個可能停了，最近一次動靜是 {stopped.last ?? '不明'}；在舊版看
        </a>
      )}
    </section>
  );
}

export function HomeSpend({ spend, load }: { spend: SpendToday; load: Load }) {
  return (
    <section data-block="home-spend" aria-labelledby="hs-h" className="flex flex-col gap-4 rounded-lg border p-4">
      <div className="flex items-baseline gap-2">
        <h2 id="hs-h" className="text-base font-semibold">今天花費</h2>
        <a href="/#/days" className="ms-auto inline-flex min-h-6 pointer-coarse:min-h-11 items-center rounded-sm text-sm text-primary underline-offset-4 transition-colors duration-150 hover:underline active:text-primary/70">花費頁</a>
      </div>
      <BlockState load={load} empty={spend.total === null} emptyText="今天還沒有算得出價錢的用量。" rows={1}>
        <NumberFlow
          value={spend.total ?? 0}
          format={{ style: 'currency', currency: 'USD' }}
          locales="en-US"
          spinTiming={TIMING}
          transformTiming={TIMING}
          opacityTiming={{ duration: 150, easing: 'ease-out' }}
          className="text-3xl font-semibold tabular-nums"
        />
        <p className="text-sm text-muted-foreground">主 {usd(spend.main) ?? <Missing />} · 派工 {usd(spend.agents) ?? <Missing />}</p>
        {spend.top.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">花最多的 session</span>
            <ol className="flex flex-col gap-1">
              {spend.top.map((t) => (
                <li key={t.id} className="flex items-center gap-2 text-sm">
                  <span dir="auto" className="min-w-0 flex-1 truncate" title={t.task ?? t.id}>{t.task ?? t.id.slice(0, 8)}</span>
                  <span className="tabular-nums">{usd(t.usd)}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </BlockState>
    </section>
  );
}

type Props = { waiting: WaitingCard[]; running: RunningRow[]; stopped: Stopped; spend: SpendToday; load: Load; onOpen(id: string): void };

export function Home({ waiting, running, stopped, spend, load, onOpen }: Props) {
  return (
    <div data-block="home" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-8">
        <HomeWaiting cards={waiting} load={load} onOpen={onOpen} />
        <HomeRunning rows={running} stopped={stopped} load={load} />
      </div>
      <HomeSpend spend={spend} load={load} />
    </div>
  );
}
