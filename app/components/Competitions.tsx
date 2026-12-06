import Image from "next/image";
import CountUp from "./CountUp";
import { getCompetitions, type Competition } from "@/lib/competitions";

/** How many cards of each kind show before the rest tuck behind a "Show more" button. */
const MAX_VISIBLE = 4;

/** Two cards per row on desktop, one on phones. */
const CARD_W = "w-full md:w-[calc(50%-0.5rem)]";

const TROPHY = (
  <>
    <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
    <path d="M17 5h3a2 2 0 0 1-2 4M7 5H4a2 2 0 0 0 2 4M12 14v4M8 21h8" />
  </>
);

const CROSSHAIR = (
  <>
    <circle cx="12" cy="12" r="6.5" />
    <circle cx="12" cy="12" r="1.2" />
    <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
  </>
);

function Readout({ value, label }: { value: number; label: string }) {
  return (
    <div className="stat-readout px-2 text-center md:min-w-[120px]">
      <div className="font-display text-[34px] font-bold leading-none text-text [text-shadow:0_0_22px_rgba(139,92,246,0.55)]"><CountUp value={value} /></div>
      <div className="mt-1.5 text-[10.5px] uppercase tracking-[0.14em] text-text-dim">{label}</div>
    </div>
  );
}

/** Big feature card for a tournament. */
function TournamentCard({ c, index }: { c: Competition; index: number }) {
  const hasArt = Boolean(c.image || c.logo);
  return (
    <li data-reveal style={{ ["--d" as string]: `${(index % 2) * 120}ms` }} className={`${CARD_W} group relative isolate flex min-h-[230px] flex-col justify-end overflow-hidden border border-amber/30 bg-black transition-all duration-300 hover:-translate-y-1 hover:border-amber/70 hover:shadow-[0_24px_60px_-24px_rgba(255,154,31,0.45)] md:min-h-[270px] [clip-path:polygon(0_0,calc(100%-22px)_0,100%_22px,100%_100%,22px_100%,0_calc(100%-22px))]`}>
      {c.image && (
        <Image src={c.image} alt="" fill sizes="(min-width: 1024px) 512px, 100vw" className="-z-20 object-cover object-[0%_20%] transition-transform md:object-[12%_20%] duration-700 group-hover:scale-105" />
      )}
      {c.logo && (
        <>
          <div className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_70%_90%_at_72%_45%,rgba(220,38,38,0.28),transparent_70%)]" />
          <Image src={c.logo} alt={`${c.name} logo`} width={600} height={500} sizes="(min-width: 1024px) 340px, 70vw" className="absolute right-3 top-3 -z-10 h-[78%] w-auto max-w-[62%] object-contain drop-shadow-[0_0_22px_rgba(239,68,68,0.55)] transition-transform duration-700 group-hover:scale-105 md:right-5" />
        </>
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/60 to-transparent" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/70 via-transparent to-amber/10" />

      {/* trophy watermark only when there's no artwork */}
      {!hasArt && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-5 top-5 -z-10 h-32 w-32 text-amber opacity-40" aria-hidden>
          {TROPHY}
        </svg>
      )}
      {!hasArt && (
        <span className="pointer-events-none absolute bottom-3 right-5 font-display text-[64px] font-bold leading-none text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.3)]" aria-hidden>
          {String(index).padStart(2, "0")}
        </span>
      )}

      <div className="p-5 md:p-6">
        <span className="mb-3 inline-flex items-center gap-2 border border-amber/70 bg-black/50 px-2.5 py-1 font-display text-[10.5px] font-bold uppercase tracking-[0.2em] text-amber backdrop-blur-sm">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {TROPHY}
          </svg>
          Tournament
        </span>
        <h3 className="font-display text-[28px] font-bold uppercase leading-[1.02] tracking-tight text-text [text-shadow:0_2px_18px_rgba(0,0,0,0.9)] md:text-[34px]">{c.name}</h3>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-amber via-amber/40 to-transparent" />
    </li>
  );
}

/** Slimmer card for a scrim series. */
function ScrimCard({ c, index }: { c: Competition; index: number }) {
  return (
    <li data-reveal style={{ ["--d" as string]: `${(index % 2) * 120}ms` }} className={`${CARD_W} group relative flex items-center gap-4 overflow-hidden border border-line bg-panel/70 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-purple/70 hover:shadow-[0_18px_44px_-24px_rgba(139,92,246,0.6)] md:p-5 [clip-path:polygon(0_0,calc(100%-14px)_0,100%_14px,100%_100%,14px_100%,0_calc(100%-14px))]`}>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,rgba(139,92,246,0.14),transparent_55%)]" />
      <span className="relative flex h-14 w-14 shrink-0 items-center justify-center border border-purple/60 bg-purple/10 text-purple [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-500 group-hover:rotate-90" aria-hidden>
          {CROSSHAIR}
        </svg>
      </span>
      <div className="relative min-w-0 flex-1">
        <span className="mb-1.5 inline-block border border-purple/60 bg-purple/10 px-2 py-[3px] font-display text-[10px] font-bold uppercase tracking-[0.2em] text-purple">Scrims</span>
        <h3 className="font-display text-[22px] font-bold uppercase leading-tight tracking-tight text-text md:text-[24px]">{c.name}</h3>
        {c.subtitle && <p className="mt-0.5 text-[11.5px] tracking-[0.04em] text-text-dim">{c.subtitle}</p>}
      </div>
      <span className="font-display relative text-[34px] font-bold leading-none text-transparent [-webkit-text-stroke:1px_rgba(139,92,246,0.55)]" aria-hidden>
        {String(index).padStart(2, "0")}
      </span>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-purple via-purple/30 to-transparent" />
    </li>
  );
}

/**
 * One kind of card (all tournaments, or all scrims). Cards keep a fixed size in wrapping rows, so a
 * leftover card sits centred at the same size rather than stretching or leaving a hole. Past
 * MAX_VISIBLE the rest tuck behind a plain <details> toggle, so the section never grows endlessly.
 */
function Group({ items, one, many, render }: { items: Competition[]; one: string; many: string; render: (c: Competition, i: number) => React.ReactNode }) {
  if (items.length === 0) return null;
  const shown = items.slice(0, MAX_VISIBLE);
  const rest = items.slice(MAX_VISIBLE);
  const row = "flex flex-wrap justify-center gap-4";

  return (
    <div>
      <ul className={row}>{shown.map((c, i) => render(c, i))}</ul>
      {rest.length > 0 && (
        <details className="group/more mt-4">
          <summary className="mx-auto flex w-fit cursor-pointer list-none items-center gap-2 border border-line bg-panel/60 px-5 py-2.5 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-text-dim transition-colors hover:border-purple hover:text-purple [&::-webkit-details-marker]:hidden">
            <span className="group-open/more:hidden">
              Show {rest.length} more {rest.length === 1 ? one : many}
            </span>
            <span className="hidden group-open/more:inline">Show fewer</span>
          </summary>
          <ul className={`${row} mt-4`}>{rest.map((c, i) => render(c, MAX_VISIBLE + i))}</ul>
        </details>
      )}
    </div>
  );
}

export default async function Competitions() {
  return <CompetitionsView items={await getCompetitions()} />;
}

/** The whole section. Works for any number of tournaments and scrims, including none of one kind. */
export function CompetitionsView({ items: all }: { items: Competition[] }) {
  if (all.length === 0) return null;
  const tournaments = all.filter((c) => c.kind === "Tournament");
  const scrims = all.filter((c) => c.kind === "Scrims");

  return (
    <section id="competed" className="mx-auto max-w-5xl scroll-mt-[84px] px-5 py-14 md:px-8 md:py-[80px]" aria-labelledby="competed-heading">
      <div data-reveal className="mb-9 flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <div className="eyebrow mb-2.5">Track record</div>
          <h2 id="competed-heading" className="font-display mb-3 text-[30px] font-bold uppercase leading-none tracking-tight text-text md:text-[40px]">
            Where we&apos;ve <span className="text-purple [text-shadow:0_0_28px_rgba(139,92,246,0.55)]">competed</span>
          </h2>
          <p className="text-sm leading-[1.8] text-text-dim">GenXio has stepped into organised scrims and tournaments, testing the squad against teams across the scene.</p>
        </div>
        <div className="grid grid-cols-3 gap-3 md:flex md:gap-4">
          <Readout value={all.length} label="Events" />
          <Readout value={tournaments.length} label="Tournaments" />
          <Readout value={scrims.length} label="Scrims" />
        </div>
      </div>

      <div className="space-y-4">
        <Group items={tournaments} one="tournament" many="tournaments" render={(c, i) => <TournamentCard key={`${c.name}-${i}`} c={c} index={i + 1} />} />
        <Group items={scrims} one="scrim series" many="scrim series" render={(c, i) => <ScrimCard key={`${c.name}-${i}`} c={c} index={tournaments.length + i + 1} />} />
      </div>
      <p className="mt-4 text-[11px] text-text-dim/70">Event names, logos and artwork belong to their respective organizers.</p>
    </section>
  );
}
