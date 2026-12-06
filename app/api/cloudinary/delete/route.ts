import { NextResponse } from "next/server";
import { VIDEO_FOLDER } from "@/lib/cloudinary";
import { cloudinaryConfig, requireAdmin, signParams } from "@/lib/cloudinary-server";

export const dynamic = "force-dynamic";

/** Removes an uploaded video from Cloudinary. Admins only, and only inside the GenXio video folder. */
export async function POST(request: Request) {
  const cfg = cloudinaryConfig();
  if (!cfg) return NextResponse.json({ error: "Cloudinary isn't configured." }, { status: 503 });
  if (!(await requireAdmin())) return NextResponse.json({ error: "Not allowed." }, { status: 401 });

  const { publicId } = (await request.json().catch(() => ({}))) as { publicId?: string };
  if (!publicId || !publicId.startsWith(`${VIDEO_FOLDER}/`) || publicId.includes("..")) {
    return NextResponse.json({ error: "That isn't one of the site's videos." }, { status: 400 });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signParams({ public_id: publicId, timestamp }, cfg.apiSecret);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/video/destroy`, {
    method: "POST",
    body: new URLSearchParams({ public_id: publicId, timestamp: String(timestamp), api_key: cfg.apiKey, signature }),
  });
  const json = (await res.json().catch(() => ({}))) as { result?: string; error?: { message?: string } };
  if (!res.ok) return NextResponse.json({ error: json.error?.message ?? "Cloudinary couldn't delete it." }, { status: 502 });
  return NextResponse.json({ result: json.result ?? "ok" });
}
