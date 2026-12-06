"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import type { SiteVideo } from "@/lib/videos";

export default function VideoShowcase({ videos }: { videos: SiteVideo[] }) {
  const [activeId, setActiveId] = useState(videos[0]?.id);
  // false = the first video, which autoplays muted (browsers block sound without a click) and loops.
  // true = the visitor picked a thumbnail, so it plays with sound.
  const [autoplay, setAutoplay] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const current = videos.find((v) => v.id === activeId) ?? videos[0];

  // Play when the player scrolls into view, pause when it leaves.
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
  if (!current) return null;
  const others = videos.length > 1;

  return (
    <div
      className={others ? "grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_300px]" : ""}
    >
      <div>
        <div className="relative overflow-hidden border border-line bg-black shadow-[0_30px_80px_-40px_rgba(139,92,246,0.55)] [clip-path:polygon(0_0,calc(100%-16px)_0,100%_16px,100%_100%,16px_100%,0_calc(100%-16px))]">
          {/* key forces a fresh player when the video changes */}
          <video
            key={current.id}
            ref={videoRef}
            className="aspect-video w-full bg-black"
            controls
            playsInline
            preload="metadata"
            poster={current.poster}
            autoPlay={autoplay}
            muted={!autoplay}
            loop={!autoplay}
            src={current.src}
          >
            Your browser can&apos;t play this video.
          </video>
        </div>
        <div className="mt-4">
          <h3 className="font-display text-[22px] font-bold uppercase tracking-tight text-text md:text-[26px]">
            {current.title}
          </h3>
          {current.caption && (
            <p className="mt-1.5 max-w-2xl text-sm leading-[1.8] text-text-dim">
              {current.caption}
            </p>
          )}
        </div>
      </div>

      {others && (
        // On desktop the list fills exactly the height of the player column and scrolls inside it if there are many videos.
        <div className="relative min-w-0 lg:min-h-[240px]">
          <ul
            className="flex gap-3 overflow-x-auto pb-1 lg:absolute lg:inset-0 lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:pb-0"
            aria-label="More videos"
          >
            {videos.map((v) => {
              const on = v.id === current.id;
              return (
                <li key={v.id} className="w-[220px] shrink-0 lg:w-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setAutoplay(true);
                      setActiveId(v.id);
                    }}
                    aria-current={on}
                    className={`group relative block w-full overflow-hidden border text-left transition-colors lg:flex ${on ? "border-purple shadow-[0_0_22px_-6px_rgba(139,92,246,0.7)]" : "border-line hover:border-purple/60"}`}
                  >
                    <div className="relative aspect-video bg-black lg:w-[140px] lg:shrink-0">
                      <img
                        src={v.thumb}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
                      />
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-full border ${on ? "border-purple bg-purple/80" : "border-white/40 bg-black/50"} backdrop-blur-sm`}
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="#fff"
                            aria-hidden
                          >
                            <path d="M8 5v14l11-7L8 5Z" />
                          </svg>
                        </span>
                      </span>
                      {v.duration && (
                        <span className="absolute bottom-1.5 right-1.5 bg-black/75 px-1.5 py-0.5 font-display text-[10.5px] font-bold tracking-wide text-white">
                          {v.duration}
                        </span>
                      )}
                    </div>
                    <div className="bg-panel/80 px-3 py-2.5 lg:flex lg:min-w-0 lg:flex-1 lg:items-center">
                      <div
                        className={`line-clamp-2 font-display text-[13.5px] font-bold uppercase leading-tight tracking-wide ${on ? "text-purple" : "text-text"}`}
                      >
                        {v.title}
                      </div>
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
