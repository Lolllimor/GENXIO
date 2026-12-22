"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CLAN_TEAMS, CLAN_TEAM_STYLE, clanTeamMeta } from "@/lib/gameData";
import SearchBox from "../SearchBox";
import { Segmented } from "../posters/controls";
import { toastError, toastSuccess } from "../toast";
import Wheel, { WHEEL_COLORS, evenLayout, type WheelSegment } from "./Wheel";

interface Player {
  id: string;
  ign: string;
  clan_tag: string;
  clan_team: string | null;
  /** Typed in by hand, not on the roster. */
  guest?: boolean;
}

type TeamSize = "2" | "4";

const SPIN_MS = 4200;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const label = (p: Player) => (p.clan_tag ? `${p.clan_tag}丨${p.ign}` : p.ign);

/** Unbiased random integer in [0, n) using the browser's crypto RNG. */
function randInt(n: number) {
  const a = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / n) * n;
  let x = 0;
  do {
    crypto.getRandomValues(a);
    x = a[0];
  } while (x >= limit);
  return x % n;
}

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Instant (no wheel) team building. Fills teams in order, like the wheel does, so any leftovers make a shorter last team. */
function makeTeams(players: Player[], size: number): Player[][] {
  const mixed = shuffle(players);
  const teams: Player[][] = [];
  for (let i = 0; i < mixed.length; i += size) teams.push(mixed.slice(i, i + size));
  return teams;
}

/** A plain-English warning when `count` players can't be split into full teams of `size`, otherwise null. */
function unevenNote(count: number, size: number): string | null {
  const left = count % size;
  if (count < 2 || left === 0) return null;
  const noun = size === 2 ? "duo" : "squad";
  const full = Math.floor(count / size);
  const last = left === 1 ? "1 player on their own" : `1 ${noun} of only ${left}`;
  const fulls = full === 0 ? "" : `${full} full ${noun}${full === 1 ? "" : "s"} and `;
  const add = size - left;
  return `${count} players can't split evenly into ${noun}s: you'll get ${fulls}${last}. Add ${add} more or remove ${left}.`;
}

export default function RandomizerPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [members, setMembers] = useState<Player[]>([]);
  const [guests, setGuests] = useState<Player[]>([]);
  const [typed, setTyped] = useState("");
  const [tab, setTab] = useState<"roster" | "type">("roster");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [size, setSize] = useState<TeamSize>("2");

  // the draw
  const [started, setStarted] = useState(false);
  const [remaining, setRemaining] = useState<Player[]>([]);
  const [segs, setSegs] = useState<WheelSegment[]>([]); // the wheel as drawn; picked players are removed with an animation
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [teams, setTeams] = useState<Player[][]>([]);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [lastPick, setLastPick] = useState<{ p: Player; team: number; slot: number } | null>(null);
  const [auto, setAuto] = useState(false);
  const [starting, setStarting] = useState(false);

  // refs let the async spin loop always see the latest draw state
  const startedRef = useRef(false);
  const remRef = useRef<Player[]>([]);
  const segRef = useRef<WheelSegment[]>([]);
  const colorRef = useRef<Map<string, string>>(new Map());
  const rotRef = useRef(0);
  const teamsRef = useRef<Player[][]>([]);
  const autoRef = useRef(false);

  const n = Number(size);
  const noun = n === 2 ? "Duo" : "Squad";

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("members").select("id, ign, clan_tag, clan_team").eq("status", "ACTIVE").order("ign");
    if (error) {
      setError(error.message);
    } else {
      const list = (data ?? []) as Player[];
      setMembers(list);
      // keep any names that were typed in while the roster was still loading
      setSelected((s) => new Set([...s, ...list.map((p) => p.id)]));
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    queueMicrotask(load);
    return () => {
      autoRef.current = false;
    };
  }, [load]);

  const players = useMemo(() => [...guests, ...members], [guests, members]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return players.filter((p) => !q || `${p.clan_tag} ${p.ign}`.toLowerCase().includes(q));
  }, [players, query]);

  const pool = useMemo(() => players.filter((p) => selected.has(p.id)), [players, selected]);
  const wheelSegs = useMemo(
    () => (started ? segs : evenLayout(pool, (id) => WHEEL_COLORS[pool.findIndex((p) => p.id === id) % WHEEL_COLORS.length])),
    [started, segs, pool],
  );
  const plannedTeams = started ? Math.max(teams.length, Math.ceil((teams.reduce((s, t) => s + t.length, 0) + remaining.length) / n)) : Math.ceil(pool.length / n);
  const done = started && remaining.length === 0;
  const locked = started && !done;

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function setMany(list: Player[], on: boolean) {
    setSelected((s) => {
      const next = new Set(s);
      list.forEach((p) => (on ? next.add(p.id) : next.delete(p.id)));
      return next;
    });
  }

  /** One name per line. A name already on the list is just ticked, so nobody gets drawn twice. */
  function addTyped() {
    const names = typed.split("\n").map((x) => x.trim()).filter(Boolean);
    if (names.length === 0) return;
    const byName = new Map(players.flatMap((p) => [[p.ign.toLowerCase(), p.id] as const, [label(p).toLowerCase(), p.id] as const]));
    const fresh: Player[] = [];
    const ids: string[] = [];
    for (const name of names) {
      const key = name.toLowerCase();
      let id = byName.get(key);
      if (!id) {
        id = `guest-${crypto.randomUUID()}`;
        fresh.push({ id, ign: name, clan_tag: "", clan_team: null, guest: true });
        byName.set(key, id);
      }
      ids.push(id);
    }
    if (started) reset();
    setGuests((g) => [...g, ...fresh]);
    setSelected((s) => new Set([...s, ...ids]));
    setTyped("");
    setQuery("");
    setTab("roster");
    const count = new Set(ids).size;
    toastSuccess(`${count} name${count === 1 ? "" : "s"} on the randomizer.`);
  }

  function removeGuest(id: string) {
    if (started) reset();
    setGuests((g) => g.filter((p) => p.id !== id));
    setSelected((s) => new Set([...s].filter((x) => x !== id)));
  }

  function reset() {
    autoRef.current = false;
    startedRef.current = false;
    remRef.current = [];
    segRef.current = [];
    colorRef.current = new Map();
    rotRef.current = 0;
    teamsRef.current = [];
    setAuto(false);
    setStarted(false);
    setRemaining([]);
    setSegs([]);
    setHighlightId(null);
    setTeams([]);
    setLastPick(null);
    setSpinning(false);
    setAnimate(false);
    setRotation(0);
  }

  /** Smoothly remove a picked player's segment: it collapses into a seam while the others widen to fill the gap. */
  async function collapse(winnerId: string, rest: Player[]) {
    const from = segRef.current;
    const to = evenLayout(rest, (id) => colorRef.current.get(id) ?? WHEEL_COLORS[0]);
    const toMap = new Map(to.map((x) => [x.id, x]));
    const wi = from.findIndex((x) => x.id === winnerId);
    const next = from.slice(wi + 1).find((x) => toMap.has(x.id));
    const prev = [...from.slice(0, wi)].reverse().find((x) => toMap.has(x.id));
    const seam = next ? toMap.get(next.id)!.a0 : prev ? toMap.get(prev.id)!.a1 : 0;

    const DURATION = 520;
    const start = performance.now();
    await new Promise<void>((resolve) => {
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / DURATION);
        const e = 1 - Math.pow(1 - t, 3);
        setSegs(
          from.map((x) => {
            const tgt = x.id === winnerId ? { a0: seam, a1: seam } : toMap.get(x.id)!;
            return { ...x, a0: x.a0 + (tgt.a0 - x.a0) * e, a1: x.a1 + (tgt.a1 - x.a1) * e };
          }),
        );
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
      setTimeout(resolve, DURATION + 150); // never get stuck if frames are throttled
    });
    segRef.current = to;
    setSegs(to);
  }

  /** Spin once: land on one player, put them in the current team, then remove them from the wheel. The wheel keeps turning from wherever it stopped. */
  async function spinOnce(): Promise<boolean> {
    if (!startedRef.current) {
      remRef.current = pool;
      teamsRef.current = [];
      rotRef.current = 0;
      startedRef.current = true;
      colorRef.current = new Map(pool.map((p, i) => [p.id, WHEEL_COLORS[i % WHEEL_COLORS.length]]));
      const init = evenLayout(pool, (id) => colorRef.current.get(id) ?? WHEEL_COLORS[0]);
      segRef.current = init;
      setSegs(init);
    }
    const list = remRef.current;
    if (list.length === 0) return false;

    // choose among the players still in the draw, then aim at that player's segment as it is drawn right now
    const winner = list[randInt(list.length)];
    const seg = segRef.current.find((x) => x.id === winner.id)!;
    const jitter = (Math.random() - 0.5) * (seg.a1 - seg.a0) * 0.7; // anywhere inside the segment, never on an edge
    const desired = (((-((seg.a0 + seg.a1) / 2) + jitter) % 360) + 360) % 360;
    const curMod = ((rotRef.current % 360) + 360) % 360;
    const finalRot = rotRef.current + 360 * (5 + randInt(3)) + ((((desired - curMod) % 360) + 360) % 360);
    rotRef.current = finalRot;

    setHighlightId(null);
    setStarted(true);
    setSpinning(true);
    setAnimate(true);
    setRotation(finalRot);
    await sleep(SPIN_MS + 120);

    const t = teamsRef.current.map((x) => [...x]);
    if (t.length === 0 || t[t.length - 1].length >= n) t.push([]);
    t[t.length - 1].push(winner);
    const rest = list.filter((p) => p.id !== winner.id);
    teamsRef.current = t;
    remRef.current = rest;

    setTeams(t);
    setRemaining(rest);
    setLastPick({ p: winner, team: t.length, slot: t[t.length - 1].length });
    setSpinning(false);

    // flash the winning segment, then remove it
    setHighlightId(winner.id);
    await sleep(750);
    setHighlightId(null);
    await collapse(winner.id, rest);
    return rest.length > 0;
  }

  async function runAuto() {
    if (autoRef.current) return;
    autoRef.current = true;
    setAuto(true);
    while (autoRef.current) {
      const more = await spinOnce();
      if (!more) break;
      await sleep(900);
    }
    autoRef.current = false;
    setAuto(false);
  }

  /** Skip the wheel and build all teams instantly. */
  function instantRoll() {
    if (pool.length < 2) return;
    reset();
    const built = makeTeams(pool, n);
    startedRef.current = true;
    remRef.current = [];
    segRef.current = [];
    teamsRef.current = built;
    setSegs([]);
    setStarted(true);
    setTeams(built);
    setRemaining([]);
    setLastPick(null);
  }

  async function copy() {
    const text = [`🎲 Random ${noun.toLowerCase()}s`, ...teams.map((t, i) => `${noun} ${i + 1}: ${t.map(label).join(" + ")}`)].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toastSuccess("Copied — paste it in the group.");
    } catch {
      toastError("Couldn't copy to the clipboard.");
    }
  }

  /** Turn the teams into a tournament, ready for kills to be entered. */
  async function startTournament() {
    if (!done || starting || hasGuests) return;
    setStarting(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const today = new Date();
    const created = await supabase
      .from("tournaments")
      .insert({
        name: `Inners ${today.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`,
        tournament_date: today.toISOString().slice(0, 10),
        team_size: n,
        created_by: user?.id ?? null,
      })
      .select("id")
      .single();
    if (created.error) {
      setStarting(false);
      toastError(/tournaments/i.test(created.error.message) ? "Run supabase/add_tournaments.sql in the Supabase SQL editor first." : created.error.message);
      return;
    }
    const tid = created.data.id as string;
    const teamRows = teams.map((_, i) => ({ id: crypto.randomUUID(), tournament_id: tid, name: `Team ${i + 1}`, placement: i + 1 }));
    const teamRes = await supabase.from("tournament_teams").insert(teamRows);
    const playerRes = teamRes.error
      ? null
      : await supabase.from("tournament_players").insert(teams.flatMap((t, i) => t.map((p) => ({ team_id: teamRows[i].id, member_id: p.id, ign: p.ign, kills: 0 }))));
    const failure = teamRes.error ?? playerRes?.error;
    if (failure) {
      setStarting(false);
      toastError(failure.message);
      return;
    }
    toastSuccess("Tournament created — enter the kills.");
    router.push(`/admin/tournaments/${tid}`);
  }

  const tooFew = pool.length < 2;
  const note = unevenNote(pool.length, n);
  // while typing: what the total would be once these names are entered (repeats only count once)
  const typedNames = typed.split("\n").map((x) => x.trim().toLowerCase()).filter(Boolean);
  const typedNote = typedNames.length > 0 ? unevenNote(new Set([...pool.map((p) => p.ign.toLowerCase()), ...typedNames]).size, n) : null;
  // tournament results are tracked per roster member, so typed-in names can't be saved there
  const hasGuests = teams.some((t) => t.some((p) => p.guest));
  const currentTeam = started && teams.length > 0 && teams[teams.length - 1].length < n ? teams.length - 1 : teams.length;
  const nextSlot = currentTeam < teams.length ? teams[currentTeam].length + 1 : 1;
  const hubLabel = spinning ? "…" : done ? "Done ✓" : lastPick ? lastPick.p.ign : "Spin";

  const teamsCount = plannedTeams === 1 ? noun.toLowerCase() : `${noun.toLowerCase()}s`;
  // Side panels match the height of the screen on desktop and scroll inside, so everything stays in view.
  const column = "admin-panel flex min-h-0 flex-col !p-0 xl:h-[calc(100vh-230px)] xl:min-h-[510px]";
  const heading = "font-display text-[11px] font-bold uppercase tracking-[0.18em] text-purple";

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-2">Team picker</div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-text md:text-[30px]">Randomizer</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className={`min-w-[220px] ${locked ? "pointer-events-none opacity-60" : ""}`}>
            <Segmented
              value={size}
              onChange={(v) => {
                reset();
                setSize(v);
              }}
              options={[
                { id: "2", label: "Duo (2)" },
                { id: "4", label: "Squad (4)" },
              ]}
            />
          </div>
          {started && (
            <button type="button" onClick={reset} disabled={spinning} className="btn btn-outline !py-2.5 !text-[10.5px]">
              Start over
            </button>
          )}
        </div>
      </div>

      {error && <div className="mb-4 rounded-sm border border-red bg-red/10 px-3.5 py-3 text-[12.5px] text-red">{error}</div>}

      <div className="grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_280px]">
        {/* 1. who's playing */}
        <section className={`${column} lg:h-[720px] ${locked ? "pointer-events-none opacity-60" : ""}`} aria-label="Players">
          <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
            <h2 className={heading}>1 · Players</h2>
            <span className="text-[11.5px] text-text-dim">
              <b className="text-text">{pool.length}</b> / {players.length} selected
            </span>
          </div>
          <div className="grid grid-cols-2 border-b border-line" role="tablist">
            {(
              [
                ["roster", "Pick from list"],
                ["type", "Type names"],
              ] as const
            ).map(([id, text]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`whitespace-nowrap border-b-2 py-2.5 font-display !text-[10.5px] font-bold uppercase tracking-[0.14em] transition-colors ${tab === id ? "border-purple bg-purple/10 text-text" : "border-transparent text-text-dim hover:text-text"}`}
              >
                {text}
              </button>
            ))}
          </div>

          {tab === "type" ? (
            <div className="flex min-h-0 flex-1 flex-col p-4">
              <label htmlFor="manual-names">One name per line</label>
              <textarea
                id="manual-names"
                autoFocus
                className="min-h-[220px] flex-1 !resize-none"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    addTyped();
                  }
                }}
                placeholder={"Mide\nAyo"}
              />
              {typedNote && (
                <p role="status" className="mt-2.5 border border-amber/60 bg-amber/10 px-3 py-2 text-[11.5px] leading-relaxed text-amber">
                  {typedNote}
                </p>
              )}
              <button type="button" onClick={addTyped} disabled={!typed.trim()} className="btn btn-primary mt-3 w-full !py-2.5 !text-[11px]">
                Enter names
              </button>
            </div>
          ) : (
            <>
              <div className="border-b border-line px-4 py-3">
                <SearchBox value={query} onChange={setQuery} placeholder="Search players…" />
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <button type="button" className="admin-chip" onClick={() => setMany(players, true)}>Select all</button>
                  <button type="button" className="admin-chip" onClick={() => setMany(players, false)}>Unselect all</button>
                  {CLAN_TEAMS.map((t) => (
                    <button key={t.id} type="button" className="admin-chip" onClick={() => setSelected(new Set(players.filter((p) => p.clan_team === t.id).map((p) => p.id)))}>
                      Only {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-[420px] min-h-0 flex-1 overflow-y-auto lg:max-h-none">
                {loading && guests.length === 0 ? (
                  <p className="px-4 py-4 text-sm text-text-dim">Loading roster…</p>
                ) : visible.length === 0 ? (
                  <p className="px-4 py-4 text-sm text-text-dim">{players.length === 0 ? "No active members yet." : "No players match your search."}</p>
                ) : (
                  visible.map((p) => {
                    const on = selected.has(p.id);
                    const meta = clanTeamMeta(p.clan_team);
                    return (
                      <label key={p.id} className={`!mb-0 flex cursor-pointer items-center gap-3 border-b border-line/60 px-4 py-2.5 !normal-case hover:bg-white/[0.03] ${on ? "" : "opacity-50"}`}>
                        <input type="checkbox" checked={on} onChange={() => toggle(p.id)} className="admin-check" />
                        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-text">{label(p)}</span>
                        {p.guest && (
                          <>
                            <span className="border border-line px-1.5 py-[2px] text-[9.5px] font-semibold uppercase tracking-wide text-text-dim">Manual</span>
                            <button
                              type="button"
                              aria-label={`Remove ${p.ign}`}
                              onClick={(e) => {
                                e.preventDefault();
                                removeGuest(p.id);
                              }}
                              className="px-1 text-text-dim hover:text-red"
                            >
                              ✕
                            </button>
                          </>
                        )}
                        {meta && <span className={`border px-1.5 py-[2px] text-[9.5px] font-semibold uppercase tracking-wide ${CLAN_TEAM_STYLE[meta.id]}`}>{meta.label}</span>}
                      </label>
                    );
                  })
                )}
              </div>
            </>
          )}
        </section>

        {/* 2. the draw */}
        <section className={`${column} items-center justify-between !px-4 !py-4 lg:h-[720px]`} aria-label="Wheel">
          <div className="flex w-full items-center justify-between">
            <h2 className={heading}>2 · Draw</h2>
            <span className="text-[11.5px] text-text-dim">
              {tooFew && !loading ? <span className="text-amber">Select at least 2 players</span> : started ? `${remaining.length} left on the wheel` : `${pool.length} players → ${plannedTeams} ${teamsCount}`}
            </span>
          </div>

          {note && !started && (
            <p role="status" className="mt-3 w-full border border-amber/60 bg-amber/10 px-3 py-2 text-center text-[11.5px] leading-relaxed text-amber">
              {note}
            </p>
          )}

          {/* the wheel takes whatever height is left, so the buttons under it are never cut off */}
          <div className="relative my-2 aspect-square w-full lg:aspect-auto lg:min-h-0 lg:flex-1">
            <div className="absolute inset-0 [&>svg]:h-full">
              <Wheel segments={wheelSegs} highlightId={highlightId} rotation={rotation} animate={animate} ms={SPIN_MS} centerLabel={hubLabel} />
            </div>
          </div>

          <div className="w-full text-center">
            <div className="min-h-[34px]">
              {spinning ? (
                <p className="font-display text-[15px] font-bold uppercase tracking-[0.14em] text-amber">Picking for {noun} {currentTeam + 1} · slot {nextSlot}…</p>
              ) : lastPick ? (
                <p className="font-display text-[15px] font-bold uppercase tracking-[0.1em] text-text">
                  🎯 <span className="text-purple">{label(lastPick.p)}</span> → {noun} {lastPick.team}, slot {lastPick.slot}
                </p>
              ) : (
                <p className="text-[12px] text-text-dim">Press spin — {noun} 1 picks first.</p>
              )}
            </div>

            {!done ? (
              <div className="flex flex-col items-center gap-2.5">
                <button type="button" onClick={() => spinOnce()} disabled={tooFew || spinning || auto} className="btn btn-primary min-h-[46px] w-full max-w-[320px] !text-[13px]">
                  {spinning && !auto ? "Spinning…" : `Spin for ${noun} ${currentTeam + 1}`}
                </button>
                <div className={`grid w-full max-w-[320px] gap-2 ${started ? "" : "grid-cols-2"}`}>
                  {auto ? (
                    <button type="button" onClick={() => (autoRef.current = false)} className="btn btn-outline !px-2 !py-2 !text-[10px]">
                      Stop auto
                    </button>
                  ) : (
                    <button type="button" onClick={runAuto} disabled={tooFew || spinning} className="btn btn-outline !px-2 !py-2 !text-[10px]">
                      Auto-spin all
                    </button>
                  )}
                  {!started && (
                    <button type="button" onClick={instantRoll} disabled={tooFew} className="btn btn-outline !px-2 !py-2 !text-[10px]">
                      Skip the wheel
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="pb-2 font-display text-[13px] font-bold uppercase tracking-[0.14em] text-green">All players picked</p>
            )}
          </div>
        </section>

        {/* 3. results */}
        <section className={`${column} lg:col-span-2 xl:col-span-1`} aria-label="Teams">
          <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
            <h2 className={heading}>3 · Teams</h2>
            <span className="text-[11.5px] text-text-dim">
              <b className="text-text">{plannedTeams}</b> {teamsCount}
            </span>
          </div>

          <div className="grid min-h-0 flex-1 content-start gap-2.5 overflow-y-auto p-3 sm:grid-cols-2 xl:grid-cols-1">
            {plannedTeams === 0 && <p className="px-1 py-1 text-sm text-text-dim">Teams will appear here.</p>}
            {Array.from({ length: plannedTeams }, (_, ti) => {
              const t = teams[ti] ?? [];
              const active = started && ti === currentTeam && !done;
              return (
                <div key={ti} className={`border bg-white/[0.02] px-3 py-2.5 ${active ? "border-amber/70" : "border-line"}`}>
                  <div className={`mb-1.5 font-display text-[10.5px] font-bold uppercase tracking-[0.16em] ${active ? "text-amber" : "text-purple"}`}>
                    {noun} {ti + 1}
                    {active && " · picking"}
                  </div>
                  <ul className="space-y-1">
                    {Array.from({ length: n }, (_, si) => {
                      const p = t[si];
                      const fresh = lastPick && lastPick.team === ti + 1 && lastPick.slot === si + 1;
                      return p ? (
                        <li key={si} className={`truncate text-[13px] font-semibold text-text ${fresh ? "animate-[pickin_0.5s_ease-out]" : ""}`}>
                          {label(p)}
                        </li>
                      ) : done ? null : (
                        <li key={si} className="text-[12px] text-text-dim/45">— empty</li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>

          {done && (
            <div className="border-t border-line p-3">
              {hasGuests && <p className="mb-2 text-[11px] leading-relaxed text-amber">“Start tournament” only works with roster members, not typed names.</p>}
              <div className="grid gap-2">
                <button type="button" onClick={copy} className="btn btn-outline !py-2 !text-[10.5px]">
                  Copy for WhatsApp
                </button>
                <button type="button" onClick={startTournament} disabled={starting || hasGuests} className="btn btn-primary !py-2 !text-[10.5px]">
                  {starting ? "Creating…" : "Start tournament"}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
