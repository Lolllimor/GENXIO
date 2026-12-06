import Image from "next/image";
import Link from "next/link";
import Competitions from "./components/Competitions";
import VideoShowcase from "./components/VideoShowcase";
import HeroParallax from "./components/HeroParallax";
import RevealOnScroll from "./components/RevealOnScroll";
import { getVideos } from "@/lib/videos";

const EMBERS = [
  { left: "6%", size: 3, duration: 7.5, delay: 0, driftX: "10px", color: "var(--purple)" },
  { left: "16%", size: 2, duration: 9.5, delay: 1.8, driftX: "-12px", color: "var(--amber)" },
  { left: "28%", size: 4, duration: 8, delay: 3.2, driftX: "8px", color: "var(--purple)" },
  { left: "42%", size: 2, duration: 6.5, delay: 0.6, driftX: "-6px", color: "var(--amber)" },
  { left: "58%", size: 3, duration: 10, delay: 2.4, driftX: "12px", color: "var(--purple)" },
  { left: "71%", size: 2, duration: 7, delay: 4.1, driftX: "-10px", color: "var(--amber)" },
  { left: "83%", size: 3, duration: 8.8, delay: 1.2, driftX: "6px", color: "var(--purple)" },
  { left: "93%", size: 2, duration: 6, delay: 3.6, driftX: "-8px", color: "var(--amber)" },
];

const PILLARS = [
  {
    n: "01",
    title: "Compete at the highest level",
    desc: "Structured scrims, ranked pushes, and tournament runs.",
  },
  {
    n: "02",
    title: "Grow. Improve. Adapt.",
    desc: "Real feedback and role-based coaching inside the clan.",
  },
  {
    n: "03",
    title: "Be part of a dedicated team",
    desc: "Active WhatsApp/Discord community, not a ghost town.",
  },
];

export default async function Home() {
  const videos = await getVideos();

  return (
    <>
      <RevealOnScroll />
      <HeroParallax className="relative -mt-[76px] flex min-h-[580px] items-center overflow-hidden px-5 pb-16 pt-[140px] md:min-h-[clamp(600px,48vw,740px)] md:px-8 md:pb-[80px] md:pt-[150px]">
        <div className="hx-bg pointer-events-none absolute inset-0">
          <Image
            src="/hero-bg.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[75%_center] saturate-[1.15] brightness-110 md:object-center"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-bg/95 via-bg/80 via-[45%] to-transparent to-[85%] md:from-bg/95 md:via-bg/70 md:via-[40%]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-bg to-transparent" />
        <div className="hx-fx pointer-events-none absolute inset-0">
        <div className="light-shaft -left-1/4 -top-10" />
        {EMBERS.map((e, i) => (
          <span
            key={i}
            className="ember"
            style={{
              left: e.left,
              bottom: "-10px",
              width: e.size,
              height: e.size,
              background: e.color,
              animationDuration: `${e.duration}s`,
              animationDelay: `${e.delay}s`,
              ["--drift-x" as string]: e.driftX,
            }}
          />
        ))}
        </div>
        <div className="relative z-10 mx-auto w-full max-w-5xl">
          <div className="hero-rise mb-3 flex flex-wrap items-center gap-4">
            <div className="eyebrow">GenXio Esports — Call of Duty Mobile</div>
            <span className="live-dot">Recruiting</span>
          </div>
          <h1 className="font-display max-w-2xl text-[38px] font-bold uppercase leading-[1.02] tracking-tight md:text-[64px]">
            <span className="hero-word">Play.</span>{" "}
            <span className="hero-word" style={{ ["--d" as string]: "140ms" }}>Evolve.</span>{" "}
            <span className="hero-word text-purple [text-shadow:0_0_28px_rgba(139,92,246,0.55)]" style={{ ["--d" as string]: "280ms" }}>Dominate.</span>
          </h1>
          <p className="hero-rise mt-4 max-w-lg text-[13px] text-text/90 [text-shadow:0_1px_12px_rgba(0,0,0,0.9)] leading-[1.7] md:mt-[18px] md:text-[15px]" style={{ ["--d" as string]: "420ms" }}>
            GenXio is a competitive Call of Duty Mobile clan built on discipline, skill, and
            unity. We recruit players who want to get better, not just play — MP grinders, BR
            strategists, and everything in between.
          </p>
          <div className="hero-rise mt-8 flex flex-wrap gap-3.5" style={{ ["--d" as string]: "560ms" }}>
            <Link href="/apply" className="btn btn-primary">
              Join GenXio
            </Link>
            <span className="btn btn-outline pointer-events-none cursor-not-allowed opacity-45">
              See our results
            </span>
          </div>
        </div>
      </HeroParallax>

      <div className="hazard-stripe" />
      <div className="flex flex-wrap justify-center gap-4 border-b border-line bg-panel/40 px-5 py-7 md:gap-8 md:px-8">
        <div data-reveal className="stat-readout min-w-[130px] text-center">
          <div className="font-display text-2xl font-bold text-text md:text-[28px]">G¹</div>
          <div className="mt-1 text-[10.5px] uppercase tracking-[0.12em] text-text-dim">
            Flagship squad
          </div>
        </div>
        <div data-reveal className="stat-readout min-w-[130px] text-center">
          <div className="font-display text-2xl font-bold text-text md:text-[28px]">MP + BR</div>
          <div className="mt-1 text-[10.5px] uppercase tracking-[0.12em] text-text-dim">
            Full roster coverage
          </div>
        </div>
        <div data-reveal className="stat-readout min-w-[130px] text-center">
          <div className="font-display text-2xl font-bold text-text md:text-[28px]">24/7</div>
          <div className="mt-1 text-[10.5px] uppercase tracking-[0.12em] text-text-dim">
            Active community
          </div>
        </div>
      </div>

      <section id="about" className="mx-auto max-w-5xl scroll-mt-[84px] px-5 py-14 md:px-8 md:py-[70px]">
        <div className="grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:gap-12">
          <div data-reveal>
            <div className="eyebrow mb-2.5">Who we are</div>
            <h2 className="font-display mb-4 text-[26px] font-bold text-text">
              One team. One goal.
            </h2>
            <p className="mb-4 text-sm leading-[1.8] text-text-dim">
              GenXio was built for players who take Call of Duty Mobile seriously — whether
              that&apos;s climbing ranked, running structured scrims, or competing in
              tournaments. We&apos;re not a casual add-anyone Discord; every member is expected
              to show up, communicate, and improve.
            </p>
            <p className="text-sm leading-[1.8] text-text-dim">
              <b className="text-text">Skill. Discipline. Unity.</b> That&apos;s the standard.
              If you&apos;re grinding solo and want a squad that pushes you further, this is
              where you belong.
            </p>
          </div>
          <div className="flex flex-col gap-3.5">
            {PILLARS.map((p, i) => (
              <div
                key={p.n}
                data-reveal
                style={{ ["--d" as string]: `${i * 110}ms` }}
                className="flex gap-3.5 border border-line bg-panel/60 p-4 [clip-path:polygon(0_0,calc(100%-10px)_0,100%_10px,100%_100%,10px_100%,0_calc(100%-10px))]"
              >
                <div className="font-display shrink-0 text-sm font-bold text-purple [text-shadow:0_0_10px_rgba(139,92,246,0.5)]">
                  {p.n}
                </div>
                <div>
                  <div className="font-display text-[13px] font-semibold tracking-wide text-text">
                    {p.title}
                  </div>
                  <div className="mt-1 text-xs leading-relaxed text-text-dim">{p.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Competitions />

      {videos.length > 0 && (
        <section id="videos" data-reveal className="mx-auto max-w-5xl scroll-mt-[84px] px-5 py-14 md:px-8 md:py-[70px]" aria-labelledby="videos-heading">
          <div className="mb-7 max-w-xl">
            <div className="eyebrow mb-2.5">Highlights</div>
            <h2 id="videos-heading" className="font-display mb-3 text-[26px] font-bold text-text">
              Watch us play
            </h2>
            <p className="text-sm leading-[1.8] text-text-dim">Clips and highlights straight from the squad.</p>
          </div>
          <VideoShowcase videos={videos} />
        </section>
      )}

      <div className="relative overflow-hidden border-y border-line bg-panel px-5 py-14 text-center md:px-8">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(-45deg, var(--purple-dim) 0, var(--purple-dim) 1px, transparent 1px, transparent 14px)",
            maskImage: "radial-gradient(ellipse 60% 100% at 50% 50%, black, transparent)",
          }}
        />
        <div data-reveal className="relative z-10">
          <div className="eyebrow mb-3 justify-center">Roster intake open</div>
          <h2 className="font-display mb-3 text-[28px] font-bold uppercase tracking-tight text-text md:text-[34px]">
            Think you have what it takes?
          </h2>
          <p className="mb-6 text-[13.5px] text-text-dim">
            Applications are reviewed on activity, comms, and in-game skill — not just rank.
          </p>
          <Link href="/apply" className="btn btn-primary">
            Apply to GenXio
          </Link>
        </div>
      </div>
    </>
  );
}
