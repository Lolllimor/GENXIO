"use client";

import { useEffect } from "react";

/**
 * Fades and slides in any element marked with `data-reveal` the first time it scrolls into view.
 * Elements already on screen at load are left alone, and nothing is hidden unless JavaScript runs,
 * so the page is never blank. An optional `--d` CSS variable on the element staggers its delay.
 */
export default function RevealOnScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pending = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]")).filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
    pending.forEach((el) => el.classList.add("reveal-hidden"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.classList.remove("reveal-hidden");
          el.classList.add("reveal-up");
          io.unobserve(el);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    pending.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
