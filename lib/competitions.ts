import { supabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import type { CompetitionRow } from "@/lib/supabase/types";

export type CompetitionKind = "Scrims" | "Tournament";

export interface Competition {
  name: string;
  kind: CompetitionKind;
  /** Optional line under the name, e.g. what an abbreviation stands for. */
  subtitle?: string;
  /** Full-bleed artwork behind a tournament card (a /public path or a full URL). */
  image?: string;
  /** A transparent logo shown on its own on a dark card. */
  logo?: string;
}

/** Shown if the competitions table isn't set up yet (so the homepage never goes blank). */
export const FALLBACK_COMPETITIONS: Competition[] = [
  { name: "NGN Scrims", kind: "Scrims", subtitle: "Naija Gaming Network" },
  { name: "Elites Scrims", kind: "Scrims" },
  { name: "Devil's Playground", kind: "Tournament", logo: "/competitions/devil-playground-clear.webp" },
  { name: "Battle Royale Africa Championship", kind: "Tournament", image: "/competitions/br-africa-championship.webp" },
];

/** Published competitions in the order set in the admin. Falls back to the built-in list only if the table can't be read. */
export async function getCompetitions(): Promise<Competition[]> {
  if (!supabaseConfigured) return FALLBACK_COMPETITIONS;
  const { data, error } = await createPublicClient().from("competitions").select("*").eq("published", true).order("sort_order", { ascending: true }).order("created_at", { ascending: true });
  if (error) return FALLBACK_COMPETITIONS;
  return ((data ?? []) as CompetitionRow[]).map((r) => ({
    name: r.name,
    kind: r.kind,
    subtitle: r.subtitle ?? undefined,
    image: r.image_url ?? undefined,
    logo: r.logo_url ?? undefined,
  }));
}
