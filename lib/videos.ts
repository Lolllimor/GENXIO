import { formatDuration, videoPoster, videoSrc } from "@/lib/cloudinary";
import { supabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import type { VideoRow } from "@/lib/supabase/types";

export interface SiteVideo {
  id: string;
  title: string;
  caption: string;
  src: string;
  poster: string;
  thumb: string;
  duration: string;
}

/** Published videos in the order set in the admin. Empty if the table isn't set up or nothing is published. */
export async function getVideos(): Promise<SiteVideo[]> {
  if (!supabaseConfigured) return [];
  const { data, error } = await createPublicClient().from("videos").select("*").eq("published", true).order("sort_order", { ascending: true }).order("created_at", { ascending: false });
  if (error) return [];
  return ((data ?? []) as VideoRow[]).map((v) => ({
    id: v.id,
    title: v.title,
    caption: v.caption ?? "",
    src: videoSrc(v.video_url),
    poster: videoPoster(v.video_url, 1280),
    thumb: videoPoster(v.video_url, 480),
    duration: formatDuration(v.duration),
  }));
}
