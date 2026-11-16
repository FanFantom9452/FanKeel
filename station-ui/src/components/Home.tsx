// station-ui/src/components/Home.tsx — 首頁（mockup-home.html 的 home-waiting）：只放「等你回答」（design Gate 決定第二條）。
// 「在跑」只在進行中頁（F2）、花費在 F5。running、stopped、spend 選填 props 只讓 App.tsx 在 W 之前過 tsc，這裡不讀。
// 第一張能回答的卡是實心主按鈕；次要文字用 text-muted-foreground 不用 opacity。
import { Button } from '@/components/ui/button';
import { BlockState, Missing } from '@/components/BlockState';
import type { WaitingCard } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';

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

function Card({ c, lead, onOpen }: { c: WaitingCard; lead: boolean; onOpen(id: string): void }) {
  return (
    <article aria-label={c.task ?? '未命名的 session'} className="flex flex-col gap-2 rounded-lg border bg-card p-4 transition-colors duration-150 hover:bg-accent/40">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-sm bg-primary px-2 text-xs text-primary-foreground">等你回答</span>
        {c.route && <span className="font-medium">{c.route}</span>}
        {c.project && <span dir="auto" className="rounded-sm bg-muted px-2 text-xs">{c.project}</span>}
        <span className="font-mono text-xs text-muted-foreground">{c.id.slice(0, 8)}</span>
        <span className="ms-auto text-muted-foreground">{c.waited ?? <Missing />}</span>
      </div>
      <h3 dir="auto" className="text-sm text-muted-foreground">{c.task ?? '未命名的任務'}</h3>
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
            <Button className="ms-auto" variant={lead ? 'default' : 'outline'} data-action="open-gate" onClick={() => onOpen(c.id)}>
              回答這個關卡
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted-foreground">這個關卡的問題沒有交到 station，這裡沒有選項可看。到它的終端回答；答完這張卡就會離開這一欄。</p>
          <Button className="ms-auto" variant="outline" asChild>
            <a href={hrefOf('session', c.id)}>打開 session 看它停在哪</a>
          </Button>
        </div>
      )}
    </article>
  );
}

type Props = { waiting: WaitingCard[]; load: Load; onOpen(id: string): void; running?: unknown; stopped?: unknown; spend?: unknown };

export function Home({ waiting, load, onOpen }: Props) {
  const lead = waiting.findIndex((c) => c.answerable);
  return (
    <section data-block="home-waiting" id="home-waiting" aria-labelledby="hw-h" className="flex flex-col gap-4">
      <div className="flex items-baseline gap-2">
        <h2 id="hw-h" className="text-base font-semibold">等你回答</h2>
        {load.hasData ? <span className="rounded-sm bg-primary px-2 text-xs tabular-nums text-primary-foreground">{waiting.length}</span> : <Missing />}
        {waiting[0]?.waited && <span className="ms-auto text-sm text-muted-foreground">最久的{waiting[0].waited}</span>}
      </div>
      <BlockState load={load} empty={waiting.length === 0} emptyText="沒有關卡在等你。session 停在 gate 時會排在這裡，等最久的在最上面。">
        <ul className="flex flex-col gap-2">
          {waiting.map((c, i) => (
            <li key={c.id}>
              <Card c={c} lead={i === lead} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      </BlockState>
    </section>
  );
}
