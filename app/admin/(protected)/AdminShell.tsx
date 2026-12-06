"use client";

import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MantineProvider, createTheme, type CSSVariablesResolver } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { toastInfo } from "./toast";

const mantineTheme = createTheme({
  primaryColor: "grape",
  fontFamily: "var(--font-mono)",
  headings: { fontFamily: "var(--font-display)" },
  defaultRadius: 0,
});

const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {},
  dark: {
    "--mantine-color-body": "var(--bg)",
    "--mantine-color-text": "var(--text)",
  },
});

function Icon({ d }: { d: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  dashboard: "M4 4h7v7H4V4Zm9 0h7v4h-7V4Zm0 7h7v9h-7v-9ZM4 14h7v6H4v-6Z",
  applications: "M4 4h16v10H4V4Zm0 10 4 6h8l4-6",
  roster: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-3.3 2.7-6 6-6s6 2.7 6 6M17 11a3 3 0 1 0 0-6M21 20c0-2.8-2-5.1-4.7-5.8",
  scrims: "M12 2 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-4Z",
  exits: "M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3",
  news: "M4 4h13v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4Zm13 4h3v10a2 2 0 0 1-2 2h-1M8 8h6M8 12h6M8 16h4",
  achievements: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM17 4h3a2 2 0 0 1-2 4M7 4H4a2 2 0 0 0 2 4",
  posters: "M4 4h16v16H4V4Zm0 12 5-5 4 4 3-3 4 4M9 9h.01",
  dice: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3.5 5h.01M15.5 8h.01M12 12h.01M8.5 16h.01M15.5 16h.01",
  clipboard: "M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1Zm-2 2H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-1M9 12h6M9 16h4",
  flag: "M5 21V4m0 0h12l-2.5 4L17 12H5",
  video: "M4 6h11a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm13 4 4-2v8l-4-2",
  results: "M4 20V10M11 20V4M18 20v-7M3 20h18",
  history: "M12 8v4l3 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-3a7.97 7.97 0 0 0-.3-2.2l2.1-1.6-2-3.4-2.5 1a8 8 0 0 0-1.9-1.1L15 2h-6l-.4 2.7a8 8 0 0 0-1.9 1.1l-2.5-1-2 3.4 2.1 1.6A8 8 0 0 0 4 12c0 .75.1 1.48.3 2.2l-2.1 1.6 2 3.4 2.5-1c.57.46 1.2.83 1.9 1.1L9 22h6l.4-2.7c.7-.27 1.33-.64 1.9-1.1l2.5 1 2-3.4-2.1-1.6c.2-.72.3-1.45.3-2.2Z",
};

const NAV_GROUPS = [
  {
    label: "Ops",
    links: [
      { href: "/admin", label: "Dashboard", exact: true, icon: ICONS.dashboard },
      { href: "/admin/applications", label: "Applications", icon: ICONS.applications },
      { href: "/admin/roster", label: "Roster", icon: ICONS.roster },
      { href: "/admin/history", label: "Timeline", icon: ICONS.history },
    ],
  },
  // {
  //   label: "Comp",
  //   links: [
  //     { href: "/admin/scrims", label: "Scrims", icon: ICONS.scrims },
  //     { href: "/admin/results", label: "Match Results", icon: ICONS.results },
  //   ],
  // },
  {
    label: "Clan",
    links: [
      { href: "/admin/randomizer", label: "Randomizer", icon: ICONS.dice },
      { href: "/admin/tournaments", label: "Tournaments", icon: ICONS.achievements },
      { href: "/admin/competitions", label: "Competitions", icon: ICONS.flag },
      { href: "/admin/videos", label: "Videos", icon: ICONS.video },
      { href: "/admin/registration", label: "Scrim Registration", icon: ICONS.clipboard },
      { href: "/admin/posters", label: "Poster Maker", icon: ICONS.posters },
  { href: "/admin/exits", label: "Exits", icon: ICONS.exits },
      { href: "/admin/news", label: "News", icon: ICONS.news },
      { href: "/admin/achievements", label: "Achievements", icon: ICONS.achievements },
    ],
  },
  {
    label: "System",
    links: [{ href: "/admin/settings", label: "Settings", icon: ICONS.settings }],
  },
];

const LINKS = NAV_GROUPS.flatMap((g) => g.links);

export default function AdminShell({
  email,
  pendingApplications = 0,
  children,
}: {
  email: string;
  pendingApplications?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [today, setToday] = useState("");
  const [pending, setPending] = useState(pendingApplications);
  const lastSeen = useRef(pendingApplications);

  // Keep the Applications badge fresh: check on every page change and every 45 seconds.
  useEffect(() => {
    const supabase = createClient();
    let stopped = false;
    const check = async () => {
      const { count } = await supabase.from("applications").select("id", { count: "exact", head: true }).eq("roster_status", "pending");
      if (stopped || count === null) return;
      if (count > lastSeen.current) toastInfo(count - lastSeen.current === 1 ? "A new application just came in." : `${count - lastSeen.current} new applications just came in.`, "Applications");
      lastSeen.current = count;
      setPending(count);
    };
    queueMicrotask(check);
    const timer = setInterval(check, 45_000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [pathname]);

  useEffect(() => {
    queueMicrotask(() =>
      setToday(new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })),
    );
  }, []);

  const activeLink = LINKS.find((l) => (l.exact ? pathname === l.href : pathname?.startsWith(l.href)));

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <MantineProvider theme={mantineTheme} defaultColorScheme="dark" cssVariablesResolver={cssVariablesResolver}>
      <Notifications position="top-right" limit={4} />
      <div className="admin-ambient" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <div className="admin-shell relative z-[1] flex min-h-screen w-full flex-col md:flex-row">
        <aside className="relative flex shrink-0 flex-col border-b border-line bg-[#0c0c12]/88 px-4 py-5 backdrop-blur-md md:sticky md:top-0 md:h-screen md:w-[248px] md:border-b-0 md:border-r md:px-4 md:py-6">
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-px bg-gradient-to-b from-purple/50 via-line to-transparent md:block" />
          <Link href="/admin" className="mb-7 flex items-center gap-3 px-1">
            <span className="hud-frame h-10 w-10 shrink-0 overflow-hidden bg-black p-[2px] [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]">
              <Image
                src="/logo.jpg"
                alt="GenXio logo"
                width={40}
                height={40}
                className="h-full w-full object-cover [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]"
              />
            </span>
            <span>
              <div className="font-display text-[15px] font-bold tracking-wide text-text">
                GEN<span className="text-purple">X</span>IO
              </div>
              <div className="live-dot mt-1">Command</div>
            </span>
          </Link>

          <nav className="flex gap-1.5 overflow-x-auto md:flex-1 md:flex-col md:gap-0 md:overflow-y-auto">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="flex gap-1 md:mb-3 md:flex-col md:gap-0.5">
                <div className="admin-nav-label">{"//"} {group.label}</div>
                {group.links.map((l) => {
                  const active = l.exact ? pathname === l.href : pathname?.startsWith(l.href);
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      className={`admin-nav-link ${active ? "admin-nav-link-active" : ""}`}
                    >
                      <Icon d={l.icon} />
                      {active ? "// " : ""}
                      {l.label}
                      {l.href === "/admin/applications" && pending > 0 && (
                        <span className="admin-badge" aria-label={`${pending} pending`}>
                          {pending > 99 ? "99+" : pending}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="mt-auto hidden border-t border-line pt-4 md:block">
            <div className="flex items-center gap-3 border border-line bg-white/[0.03] p-2.5 [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]">
              <span className="admin-avatar">{(email[0] ?? "A").toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12px] font-semibold text-text">{email}</div>
                <div className="live-dot mt-0.5 !text-[9px]">Admin</div>
              </div>
            </div>
            <button onClick={handleSignOut} className="btn btn-outline mt-2.5 w-full !py-2 !text-[10.5px]">
              Sign out
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="admin-topbar">
            <div className="hazard-stripe opacity-70" />
            <div className="flex items-center justify-between px-5 py-3.5 md:px-8">
              <div className="font-display text-[11px] uppercase tracking-[0.18em] text-text-dim">
                <span className="text-purple">{"//"}</span> Admin <span className="text-purple">/</span> {activeLink?.label ?? ""}
              </div>
              <div className="flex items-center gap-4">
                {today && (
                  <span className="hidden border border-line bg-white/[0.03] px-2.5 py-1 font-display text-[11px] uppercase tracking-[0.14em] text-text-dim md:inline">
                    {today}
                  </span>
                )}
                <span className="live-dot hidden md:inline-flex">Live</span>
                <button onClick={handleSignOut} className="text-[11px] font-semibold uppercase tracking-wide text-text-dim hover:text-text md:hidden">
                  Sign out
                </button>
              </div>
            </div>
          </div>
          <main className="admin-main flex-1 px-5 py-6 md:px-8 md:py-8">
            <div className="mx-auto w-full max-w-[1320px]">{children}</div>
          </main>
        </div>
      </div>
    </MantineProvider>
  );
}
