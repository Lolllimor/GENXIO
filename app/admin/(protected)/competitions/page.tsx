"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import type { CompetitionKindDb, CompetitionRow } from "@/lib/supabase/types";
import Modal from "../Modal";
import RowMenu from "../RowMenu";
import { Segmented, UploadButton } from "../posters/controls";
import { fileToDataUrl } from "../posters/library";
import { toastError, toastSuccess } from "../toast";

const BUCKET = "competitions";

interface FormState {
  name: string;
  kind: CompetitionKindDb;
  subtitle: string;
  image_url: string;
  logo_url: string;
}

const EMPTY: FormState = { name: "", kind: "Tournament", subtitle: "", image_url: "", logo_url: "" };

function ImageField({ label, hint, value, onChange, upload }: { label: string; hint: string; value: string; onChange: (v: string) => void; upload: (f: File) => Promise<string | null> }) {
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <label>{label}</label>
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden border border-line bg-black">
          {value ? <img src={value} alt="" className="h-full w-full object-contain" /> : <span className="text-[10px] uppercase text-text-dim">None</span>}
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <UploadButton
            compact
            label={busy ? "Uploading…" : value ? "Replace image" : "Upload image"}
            onFile={async (f) => {
              setBusy(true);
              const url = await upload(f);
              setBusy(false);
              if (url) onChange(url);
            }}
          />
          {value && (
            <button type="button" onClick={() => onChange("")} className="w-fit text-[10.5px] uppercase tracking-wide text-text-dim hover:text-red">
              Remove
            </button>
          )}
        </div>
      </div>
      <p className="mt-1.5 text-[11px] text-text-dim">{hint}</p>
    </div>
  );
}

export default function CompetitionsAdminPage() {
  const supabase = useMemo(() => createClient(), []);
  const [items, setItems] = useState<CompetitionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  const [editing, setEditing] = useState<CompetitionRow | "new" | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<CompetitionRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("competitions").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: true });
    if (error) {
      setMissing(/competitions/i.test(error.message));
      setError(error.message);
    } else {
      setItems((data ?? []) as CompetitionRow[]);
      setError(null);
      setMissing(false);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  function openNew() {
    setForm(EMPTY);
    setEditing("new");
  }

  function openEdit(c: CompetitionRow) {
    setForm({ name: c.name, kind: c.kind, subtitle: c.subtitle ?? "", image_url: c.image_url ?? "", logo_url: c.logo_url ?? "" });
    setEditing(c);
  }

  /** Resize in the browser, then upload to the public storage bucket. Returns the public URL. */
  async function upload(file: File, kind: "art" | "logo"): Promise<string | null> {
    try {
      const dataUrl = await fileToDataUrl(file, kind === "logo" ? 900 : 1600);
      const blob = await (await fetch(dataUrl)).blob();
      const ext = blob.type === "image/png" ? "png" : "jpg";
      const path = `${kind}-${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
      if (error) {
        toastError(/bucket/i.test(error.message) ? "Run supabase/add_competitions.sql in the Supabase SQL editor first." : error.message);
        return null;
      }
      return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Upload failed.");
      return null;
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      kind: form.kind,
      subtitle: form.subtitle.trim() || null,
      image_url: form.image_url.trim() || null,
      logo_url: form.logo_url.trim() || null,
    };
    const res =
      editing === "new"
        ? await supabase.from("competitions").insert({ ...payload, sort_order: Math.max(0, ...items.map((i) => i.sort_order)) + 1 })
        : await supabase.from("competitions").update(payload).eq("id", (editing as CompetitionRow).id);
    setSaving(false);
    if (res.error) {
      setError(res.error.message);
      toastError(res.error.message);
      return;
    }
    toastSuccess(editing === "new" ? "Competition added." : "Competition updated.");
    setEditing(null);
    load();
  }

  async function togglePublished(c: CompetitionRow) {
    const { error } = await supabase.from("competitions").update({ published: !c.published }).eq("id", c.id);
    if (error) {
      toastError(error.message);
      return;
    }
    toastSuccess(c.published ? "Hidden from the homepage." : "Showing on the homepage.");
    load();
  }

  async function move(index: number, dir: -1 | 1) {
    const a = items[index];
    const b = items[index + dir];
    if (!a || !b) return;
    // swap sort positions (two single-row updates; an upsert would trip the NOT NULL columns)
    const orderA = a.sort_order === b.sort_order ? index + 1 : a.sort_order;
    const orderB = a.sort_order === b.sort_order ? index + 1 + dir : b.sort_order;
    const [r1, r2] = await Promise.all([
      supabase.from("competitions").update({ sort_order: orderB }).eq("id", a.id),
      supabase.from("competitions").update({ sort_order: orderA }).eq("id", b.id),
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
    const { error } = await supabase.from("competitions").delete().eq("id", toDelete.id);
    setDeleting(false);
    if (error) {
      toastError(error.message);
      return;
    }
    toastSuccess("Competition deleted.");
    setToDelete(null);
    load();
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow mb-2.5">Website</div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-text md:text-[30px]">Competitions</h1>
          <p className="mt-2 max-w-lg text-[13px] text-text-dim">The events shown in &ldquo;Where we&apos;ve competed&rdquo; on the homepage. Changes appear on the site within a minute.</p>
        </div>
        <button onClick={openNew} className="btn btn-primary !py-2.5 !text-[11px]">
          Add competition
        </button>
      </div>

      {missing ? (
        <div className="mb-4 rounded-sm border border-amber bg-amber/10 px-3.5 py-3 text-[12.5px] text-amber">
          Run <code>supabase/add_competitions.sql</code> in the Supabase SQL editor, then reload this page. Until then the homepage uses its built-in list.
        </div>
      ) : (
        error && <div className="mb-4 rounded-sm border border-red bg-red/10 px-3.5 py-3 text-[12.5px] text-red">{error}</div>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Add competition" : "Edit competition"}>
        <form onSubmit={save}>
          <div className="mb-3.5">
            <label>Name</label>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Devil's Playground" required autoFocus />
          </div>
          <div className="mb-3.5 grid gap-3.5 sm:grid-cols-2">
            <div>
              <label>Type</label>
              <Segmented
                value={form.kind}
                onChange={(kind) => setForm((f) => ({ ...f, kind }))}
                options={[
                  { id: "Tournament", label: "Tournament" },
                  { id: "Scrims", label: "Scrims" },
                ]}
              />
            </div>
            <div>
              <label>Small line under the name</label>
              <input value={form.subtitle} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} placeholder="e.g. Naija Gaming Network" />
            </div>
          </div>
          <div className="mb-3.5">
            <ImageField label="Card artwork" hint="Fills the whole tournament card — a wide landscape image works best." value={form.image_url} onChange={(v) => setForm((f) => ({ ...f, image_url: v }))} upload={(f) => upload(f, "art")} />
          </div>
          <div className="mb-5">
            <ImageField label="Logo" hint="Shown on its own on a dark card. Use a PNG with a transparent background." value={form.logo_url} onChange={(v) => setForm((f) => ({ ...f, logo_url: v }))} upload={(f) => upload(f, "logo")} />
          </div>
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? "Saving…" : editing === "new" ? "Add competition" : "Save changes"}
          </button>
        </form>
      </Modal>

      <Modal open={toDelete !== null} onClose={() => setToDelete(null)} title="Delete competition?" accent="amber">
        {toDelete && (
          <div>
            <p className="text-sm text-text-dim">
              Remove <span className="font-semibold text-text">{toDelete.name}</span> from the homepage? To keep it but stop showing it, hide it instead.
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
        <p className="text-sm text-text-dim">Loading competitions…</p>
      ) : items.length === 0 && !missing ? (
        <p className="text-sm text-text-dim">Nothing here yet — add your first competition. With none showing, the section is hidden from the homepage.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="min-w-[640px]">
            <thead>
              <tr>
                <th className="w-16">Order</th>
                <th>Competition</th>
                <th>Type</th>
                <th>On homepage</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((c, i) => (
                <tr key={c.id}>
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
                      <span className="flex h-11 w-16 shrink-0 items-center justify-center overflow-hidden border border-line bg-black">
                        {c.image_url || c.logo_url ? <img src={(c.image_url ?? c.logo_url) as string} alt="" className={`h-full w-full ${c.image_url ? "object-cover" : "object-contain p-1"}`} /> : <span className="text-[9px] uppercase text-text-dim">No art</span>}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-text">{c.name}</div>
                        {c.subtitle && <div className="truncate text-[11px] text-text-dim">{c.subtitle}</div>}
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`border px-2 py-[3px] text-[9.5px] font-semibold uppercase tracking-wide ${c.kind === "Tournament" ? "border-amber text-amber" : "border-purple text-purple"}`}>{c.kind}</span>
                  </td>
                  <td>
                    <button type="button" onClick={() => togglePublished(c)} className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${c.published ? "text-green" : "text-text-dim"}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${c.published ? "bg-green shadow-[0_0_8px_var(--green)]" : "bg-text-dim/50"}`} />
                      {c.published ? "Showing" : "Hidden"}
                    </button>
                  </td>
                  <td className="text-right">
                    <RowMenu onEdit={() => openEdit(c)} onDelete={() => setToDelete(c)} />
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
