"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from "react";
import type { SiteVideo } from "@/lib/videos";

function Arrow({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={dir === "prev" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} />
    </svg>
  );
}

const OVERLAY_BTN =
  "absolute z-10 flex h-10 w-10 items-center justify-center border border-white/25 bg-black/60 text-white backdrop-blur-sm transition-all hover:border-purple hover:bg-purple/80 " +
  "opacity-0 group-hover/player:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100";

export default function VideoShowcase({ videos }: { videos: SiteVideo[] }) {
  const [activeId, setActiveId] = useState(videos[0]?.id);
  // The first clip autoplays muted when it scrolls into view (browsers block sound until a click).
  // After that, anything that follows (next clip, picked thumbnail) starts straight away.
  const [started, setStarted] = useState(false);
  const [sound, setSound] = useState(false);
  const [theater, setTheater] = useState(false);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const many = videos.length > 1;
  const index = Math.max(0, videos.findIndex((v) => v.id === activeId));
  const current = videos[index];

  const go = useCallback(
    (i: number, withSound = false) => {
      const n = videos.length;
      setActiveId(videos[((i % n) + n) % n].id);
      setStarted(true);
      if (withSound) setSound(true);
    },
    [videos],
  );

  // Play while the player is on screen, pause when it leaves.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [current?.id]);

  // Theater mode: Esc closes, arrows switch clips, page scroll is locked.
  useEffect(() => {
    if (!theater) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTheater(false);
      else if (many && e.key === "ArrowRight") go(index + 1, true);
      else if (many && e.key === "ArrowLeft") go(index - 1, true);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [theater, many, go, index]);

  if (!current) return null;

  return (
    <div className={many ? "grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_300px]" : ""}>
      <div>
        {/* This box keeps its space in the page while the player is expanded into theater mode. */}
        <div className="aspect-video w-full">
          <div className={theater ? "fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-3 md:p-10" : "h-full"} onClick={theater ? () => setTheater(false) : undefined}>
            {theater && (
              <button type="button" aria-label="Close theater view" onClick={() => setTheater(false)} className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center border border-white/25 bg-black/70 text-white transition-colors hover:border-purple hover:bg-purple/80">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            )}
            <div
              onClick={(e) => e.stopPropagation()}
              className={`group/player relative overflow-hidden bg-black ${
                theater
                  ? "w-full max-w-[1280px] border border-purple/40 shadow-[0_0_80px_-20px_rgba(139,92,246,0.7)]"
                  : "h-full w-full border border-line shadow-[0_30px_80px_-40px_rgba(139,92,246,0.55)] [clip-path:polygon(0_0,calc(100%-16px)_0,100%_16px,100%_100%,16px_100%,0_calc(100%-16px))]"
              }`}
            >
              {/* key forces a fresh player when the video changes */}
              <video
                key={current.id}
                ref={videoRef}
                className="aspect-video max-h-[80vh] w-full bg-black"
                controls
                playsInline
                preload="metadata"
                poster={current.poster}
                autoPlay={started}
                muted={!sound}
                loop={!many}
                onEnded={() => many && go(index + 1)}
                src={current.src}
              >
                Your browser can&apos;t play this video.
              </video>

              {many && (
                <>
                  <button type="button" aria-label="Previous video" onClick={() => go(index - 1, true)} className={`${OVERLAY_BTN} left-3 top-1/2 -translate-y-1/2`}>
                    <Arrow dir="prev" />
                  </button>
                  <button type="button" aria-label="Next video" onClick={() => go(index + 1, true)} className={`${OVERLAY_BTN} right-3 top-1/2 -translate-y-1/2`}>
                    <Arrow dir="next" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-[22px] font-bold uppercase tracking-tight text-text md:text-[26px]">{current.title}</h3>
            {current.caption && <p className="mt-1.5 max-w-2xl text-sm leading-[1.8] text-text-dim">{current.caption}</p>}
          </div>
          <button type="button" onClick={() => setTheater(true)} className="flex shrink-0 items-center gap-2 border border-line bg-panel/60 px-3 py-2 font-display text-[10.5px] font-bold uppercase tracking-[0.16em] text-text-dim transition-colors hover:border-purple hover:text-purple">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </svg>
            Theater
          </button>
        </div>
      </div>

      {many && (
        // On desktop the list fills exactly the height of the player column and scrolls inside it if there are many videos.
        <div className="relative min-w-0 lg:min-h-[240px]">
          <ul className="flex gap-3 overflow-x-auto pb-1 lg:absolute lg:inset-0 lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:pb-0" aria-label="More videos">
            {videos.map((v, i) => {
              const on = v.id === current.id;
              return (
                <li key={v.id} className="w-[220px] shrink-0 lg:w-auto">
                  <button
                    type="button"
                    onClick={() => go(i, true)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setHoverId(v.id)}
                    onPointerLeave={() => setHoverId((h) => (h === v.id ? null : h))}
                    aria-current={on}
                    className={`group relative block w-full overflow-hidden border text-left transition-colors lg:flex ${on ? "border-purple shadow-[0_0_22px_-6px_rgba(139,92,246,0.7)]" : "border-line hover:border-purple/60"}`}
                  >
                    <div className="relative aspect-video bg-black lg:w-[140px] lg:shrink-0">
                      <img src={v.thumb} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100" />
                      {/* hovering with a mouse plays a silent preview */}
                      {hoverId === v.id && !on && <video src={v.src} muted loop autoPlay playsInline preload="none" className="absolute inset-0 h-full w-full object-cover" />}
                      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span className={`flex h-10 w-10 items-center justify-center rounded-full border ${on ? "border-purple bg-purple/80" : "border-white/40 bg-black/50"} backdrop-blur-sm ${hoverId === v.id && !on ? "opacity-0" : ""}`}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff" aria-hidden>
                            <path d="M8 5v14l11-7L8 5Z" />
                          </svg>
                        </span>
                      </span>
                      {v.duration && <span className="absolute bottom-1.5 right-1.5 bg-black/75 px-1.5 py-0.5 font-display text-[10.5px] font-bold tracking-wide text-white">{v.duration}</span>}
                    </div>
                    <div className="bg-panel/80 px-3 py-2.5 lg:flex lg:min-w-0 lg:flex-1 lg:items-center">
                      <div className={`line-clamp-2 font-display text-[13.5px] font-bold uppercase leading-tight tracking-wide ${on ? "text-purple" : "text-text"}`}>{v.title}</div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
