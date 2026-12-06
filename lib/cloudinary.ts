// Shared (browser + server) helpers for videos hosted on Cloudinary.

const MARK = "/video/upload/";
const EXT = /\.[a-z0-9]+(\?.*)?$/i;

/** An mp4 at automatic quality — plays in every browser (Cloudinary converts on first request). */
export function videoSrc(url: string) {
  return url.includes(MARK) ? url.replace(MARK, `${MARK}q_auto/`).replace(EXT, ".mp4") : url;
}

/** A still frame (1s in) used as the poster/thumbnail. */
export function videoPoster(url: string, width = 960) {
  return url.includes(MARK) ? url.replace(MARK, `${MARK}so_1,w_${width},c_limit,q_auto,f_jpg/`).replace(EXT, ".jpg") : url;
}

export function formatDuration(seconds: number | null | undefined) {
  if (!seconds || seconds < 0) return "";
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function formatBytes(bytes: number | null | undefined) {
  if (!bytes) return "";
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

/** Folder (and public-id prefix) every GenXio video lives under — also what the delete endpoint insists on. */
export const VIDEO_FOLDER = "genxio/videos";
export const ALLOWED_FORMATS = "mp4,mov,m4v,webm,avi,mkv";
