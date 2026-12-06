import { NextResponse } from "next/server";
import { ALLOWED_FORMATS, VIDEO_FOLDER } from "@/lib/cloudinary";
import { cloudinaryConfig, requireAdmin, signParams } from "@/lib/cloudinary-server";

export const dynamic = "force-dynamic";

/** Is Cloudinary set up? (No secrets — just a yes/no for the admin page.) */
export async function GET() {
  return NextResponse.json({ configured: Boolean(cloudinaryConfig()) });
}

/** Signs one upload so the browser can send the video straight to Cloudinary. Admins only. */
export async function POST() {
  const cfg = cloudinaryConfig();
  if (!cfg) return NextResponse.json({ error: "Cloudinary isn't configured." }, { status: 503 });
  if (!(await requireAdmin())) return NextResponse.json({ error: "Not allowed." }, { status: 401 });

  const timestamp = Math.floor(Date.now() / 1000);
  const params = { allowed_formats: ALLOWED_FORMATS, folder: VIDEO_FOLDER, timestamp };
  return NextResponse.json({
    cloudName: cfg.cloudName,
    apiKey: cfg.apiKey,
    timestamp,
    folder: VIDEO_FOLDER,
    allowedFormats: ALLOWED_FORMATS,
    signature: signParams(params, cfg.apiSecret),
  });
}
