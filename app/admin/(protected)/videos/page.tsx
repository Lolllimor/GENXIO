"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatBytes, formatDuration, videoPoster, videoSrc } from "@/lib/cloudinary";
import type { VideoRow } from "@/lib/supabase/types";
import Modal from "../Modal";
import RowMenu from "../RowMenu";
import { toastError, toastSuccess } from "../toast";

interface Signature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
}

interface UploadResult {
  public_id: string;
  secure_url: string;
  duration?: number;
  width?: number;
  height?: number;
  bytes?: number;
}

/** Send the file straight to Cloudinary (with progress). The signature comes from our own admin-only endpoint. */
function uploadToCloudinary(file: File, sig: Signature, onProgress: (fraction: number) => void): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${sig.cloudName}/video/upload`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(json as UploadResult);
        else reject(new Error(json?.error?.message ?? "Cloudinary rejected the upload."));
      } catch {
        reject(new Error("Cloudinary sent back something unexpected."));
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading."));
    const body = new FormData();
    body.append("file", file);
    body.append("api_key", sig.apiKey);
    body.append("timestamp", String(sig.timestamp));
    body.append("folder", sig.folder);
    body.append("allowed_formats", sig.allowedFormats);
    body.append("signature", sig.signature);
    xhr.send(body);
  });
}

export default function VideosAdminPage() {
  const supabase = useMemo(() => createClient(), []);
  const fileRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<VideoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missingTable, setMissingTable] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [progress, setProgress] = useState<number | null>(null);

  const [editing, setEditing] = useState<VideoRow | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<VideoRow | null>(null);
  const [toDelete, setToDelete] = useState<VideoRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("videos").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false });
    if (error) {
      setMissingTable(/videos/i.test(error.message));
      setError(error.message);
    } else {
      setItems((data ?? []) as VideoRow[]);
      setError(null);
      setMissingTable(false);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    queueMicrotask(load);
    fetch("/api/cloudinary/sign")
      .then((r) => r.json())
      .then((j: { configured?: boolean }) => setConfigured(Boolean(j.configured)))
      .catch(() => setConfigured(false));
  }, [load]);

  function chooseFile(f: File | null) {
    setFile(f);
    if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim());
  }

  async function upload(e: FormEvent) {
    e.preventDefault();
    if (!file || !title.trim() || progress !== null) return;
    setError(null);
    setProgress(0);
    try {
      const signRes = await fetch("/api/cloudinary/sign", { method: "POST" });
      const sig = (await signRes.json()) as Signature & { error?: string };
      if (!signRes.ok) throw new Error(sig.error ?? "Couldn't start the upload.");

      const up = await uploadToCloudinary(file, sig, setProgress);
      const { error } = await supabase.from("videos").insert({
        title: title.trim(),
        caption: caption.trim() || null,
        public_id: up.public_id,
        video_url: up.secure_url,
        duration: up.duration ?? null,
        width: up.width ?? null,
        height: up.height ?? null,
        bytes: up.bytes ?? null,
        sort_order: Math.max(0, ...items.map((i) => i.sort_order)) + 1,
      });
      if (error) throw new Error(error.message);

      toastSuccess("Video uploaded — it's live on the homepage.");
      setFile(null);
      setTitle("");
      setCaption("");
      if (fileRef.current) fileRef.current.value = "";
      load();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed.";
      setError(message);
      toastError(message);
    }
    setProgress(null);
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing || !editTitle.trim()) return;
    setSaving(true);
    const { error } = await supabase.from("videos").update({ title: editTitle.trim(), caption: editCaption.trim() || null }).eq("id", editing.id);
    setSaving(false);
    if (error) {
      toastError(error.message);
      return;
    }
    toastSuccess("Video updated.");
    setEditing(null);
    load();
  }

  async function togglePublished(v: VideoRow) {
    const { error } = await supabase.from("videos").update({ published: !v.published }).eq("id", v.id);
    if (error) {
      toastError(error.message);
      return;
    }
    toastSuccess(v.published ? "Hidden from the homepage." : "Showing on the homepage.");
    load();
  }

  async function move(index: number, dir: -1 | 1) {
    const a = items[index];
    const b = items[index + dir];
    if (!a || !b) return;
    const orderA = a.sort_order === b.sort_order ? index + 1 : a.sort_order;
    const orderB = a.sort_order === b.sort_order ? index + 1 + dir : b.sort_order;
    const [r1, r2] = await Promise.all([
      supabase.from("videos").update({ sort_order: orderB }).eq("id", a.id),
      supabase.from("videos").update({ sort_order: orderA }).eq("id", b.id),
    ]);
    if (r1.error || r2.error) {
      toastError((r1.error ?? r2.error)!.message);
      return;
    }
    load();
  }

  async function remove() {
    if (!toDelete) return;
    setDeleting(true);
    const { error } = await supabase.from("videos").delete().eq("id", toDelete.id);
    if (error) {
      setDeleting(false);
      toastError(error.message);
      return;
    }
    // Also free the space on Cloudinary. If that fails the video is already gone from the site, so just say so.
    const res = await fetch("/api/cloudinary/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ publicId: toDelete.public_id }) }).catch(() => null);
    setDeleting(false);
    if (!res || !res.ok) toastError("Removed from the site, but couldn't delete the file from Cloudinary — you can delete it there manually.");
    else toastSuccess("Video deleted.");
    setToDelete(null);
    load();
  }

  const uploading = progress !== null;

  return (
    <div>
      <div className="mb-6">
        <div className="eyebrow mb-2.5">Website</div>
        <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-text md:text-[30px]">Videos</h1>
        <p className="mt-2 max-w-lg text-[13px] text-text-dim">Upload clips here and they play on the landing page. Videos are stored on Cloudinary. Changes appear within a minute.</p>
      </div>

      {configured === false && (
        <div className="mb-4 rounded-sm border border-amber bg-amber/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-amber">
          Cloudinary isn&apos;t connected yet. Add <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code> and <code>CLOUDINARY_API_SECRET</code> to your hosting environment variables (from your Cloudinary dashboard), then redeploy.
        </div>
      )}
      {missingTable ? (
        <div className="mb-4 rounded-sm border border-amber bg-amber/10 px-3.5 py-3 text-[12.5px] text-amber">
          Run <code>supabase/add_videos.sql</code> in the Supabase SQL editor, then reload this page.
        </div>
      ) : (
        error && <div className="mb-4 rounded-sm border border-red bg-red/10 px-3.5 py-3 text-[12.5px] text-red">{error}</div>
      )}

      <form onSubmit={upload} className="admin-panel mb-7">
        <h2 className="mb-4 font-display text-[13px] font-bold uppercase tracking-[0.16em] text-purple">Upload a video</h2>
        <div className="grid gap-3.5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label>Video file</label>
            <input ref={fileRef} type="file" accept="video/*" disabled={uploading || configured === false} onChange={(e) => chooseFile(e.target.files?.[0] ?? null)} />
            {file && <p className="mt-1.5 text-[11px] text-text-dim">{file.name} · {formatBytes(file.size)}</p>}
            <p className="mt-1 text-[11px] text-text-dim">MP4 or MOV works best. Cloudinary&apos;s free plan allows up to 100 MB per video.</p>
          </div>
          <div>
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. 2–1 vs WeChillin" disabled={uploading} required />
          </div>
          <div>
            <label>Caption (optional)</label>
            <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="One line about the clip" disabled={uploading} />
          </div>
        </div>
        {uploading && (
          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-[11px] uppercase tracking-wide text-text-dim">
              <span>{progress! >= 1 ? "Processing…" : "Uploading…"}</span>
              <span className="text-text">{Math.round(progress! * 100)}%</span>
            </div>
            <div className="h-2 bg-line/60">
              <div className="h-full bg-gradient-to-r from-purple to-cyan shadow-[0_0_10px_var(--purple)] transition-[width]" style={{ width: `${Math.round(progress! * 100)}%` }} />
            </div>
          </div>
        )}
        <button type="submit" disabled={!file || !title.trim() || uploading || configured === false} className="btn btn-primary mt-5">
          {uploading ? "Uploading…" : "Upload to the landing page"}
        </button>
      </form>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Edit video">
        <form onSubmit={saveEdit}>
          <div className="mb-3.5">
            <label>Title</label>
            <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required autoFocus />
          </div>
          <div className="mb-5">
            <label>Caption</label>
            <input value={editCaption} onChange={(e) => setEditCaption(e.target.value)} />
          </div>
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      </Modal>

      <Modal open={preview !== null} onClose={() => setPreview(null)} title={preview?.title ?? "Preview"}>
        {preview && <video key={preview.id} src={videoSrc(preview.video_url)} poster={videoPoster(preview.video_url, 960)} controls autoPlay playsInline className="aspect-video w-full bg-black" />}
      </Modal>

      <Modal open={toDelete !== null} onClose={() => setToDelete(null)} title="Delete video?" accent="amber">
        {toDelete && (
          <div>
            <p className="text-sm text-text-dim">
              Delete <span className="font-semibold text-text">{toDelete.title}</span>? It&apos;s removed from the landing page and from Cloudinary. To keep it but stop showing it, hide it instead.
            </p>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={remove} disabled={deleting} className="btn btn-primary flex-1 !bg-red !shadow-none">
                {deleting ? "Deleting…" : "Delete"}
              </button>
              <button type="button" onClick={() => setToDelete(null)} className="btn btn-outline flex-1">
                Cancel
              </button>
            </div>
          </div>
        )}
      </Modal>

      {loading ? (
        <p className="text-sm text-text-dim">Loading videos…</p>
      ) : items.length === 0 && !missingTable ? (
        <p className="text-sm text-text-dim">No videos yet. Upload one above — until you do, the &ldquo;Watch us play&rdquo; section is hidden on the landing page.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="min-w-[680px]">
            <thead>
              <tr>
                <th className="w-16">Order</th>
                <th>Video</th>
                <th>Details</th>
                <th>On homepage</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((v, i) => (
                <tr key={v.id}>
                  <td>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="px-1.5 text-text-dim hover:text-purple disabled:opacity-25">
                        ↑
                      </button>
                      <button type="button" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="px-1.5 text-text-dim hover:text-purple disabled:opacity-25">
                        ↓
                      </button>
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => setPreview(v)} aria-label={`Play ${v.title}`} className="group relative h-12 w-20 shrink-0 overflow-hidden border border-line bg-black">
                        <img src={videoPoster(v.video_url, 240)} alt="" className="h-full w-full object-cover opacity-80 group-hover:opacity-100" />
                        <span className="absolute inset-0 flex items-center justify-center">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff" aria-hidden>
                            <path d="M8 5v14l11-7L8 5Z" />
                          </svg>
                        </span>
                      </button>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-text">{v.title}</div>
                        {v.caption && <div className="truncate text-[11px] text-text-dim">{v.caption}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="text-[12px] text-text-dim">
                    {[formatDuration(v.duration), formatBytes(v.bytes), v.width && v.height ? `${v.width}×${v.height}` : ""].filter(Boolean).join(" · ") || "—"}
                  </td>
                  <td>
                    <button type="button" onClick={() => togglePublished(v)} className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${v.published ? "text-green" : "text-text-dim"}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${v.published ? "bg-green shadow-[0_0_8px_var(--green)]" : "bg-text-dim/50"}`} />
                      {v.published ? "Showing" : "Hidden"}
                    </button>
                  </td>
                  <td className="text-right">
                    <RowMenu
                      onEdit={() => {
                        setEditing(v);
                        setEditTitle(v.title);
                        setEditCaption(v.caption ?? "");
                      }}
                      onDelete={() => setToDelete(v)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
