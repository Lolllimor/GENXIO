"use client";

import { useState, FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/env";
import { MP_OPERATORS, BR_CLASSES } from "@/lib/gameData";

type ToggleValue = "" | "Yes" | "No";

function Section({
  step,
  title,
  hint,
  children,
}: {
  step: string;
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="admin-panel">
      <div className="mb-5 flex items-start justify-between gap-4 border-b border-line pb-3.5">
        <div>
          <div className="font-display text-[11px] uppercase tracking-[0.18em] text-purple">
            {step}
          </div>
          <div className="mt-0.5 font-display text-base font-bold uppercase tracking-wide text-text">
            {title}
          </div>
        </div>
        <p className="hidden max-w-[220px] text-right text-[11px] leading-relaxed text-text-dim sm:block">
          {hint}
        </p>
      </div>
      {children}
    </div>
  );
}

function ChoiceRow({
  label,
  required,
  options,
  value,
  onChange,
  error,
}: {
  label: string;
  required?: boolean;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <div>
      <label>
        {label}
        {required ? <span className="text-red"> *</span> : null}
      </label>
      <div className="flex flex-wrap gap-2">
        {options.map((v) => (
          <button
            type="button"
            key={v}
            onClick={() => onChange(v)}
            className={`apply-choice ${value === v ? "apply-choice-active" : ""}`}
          >
            {v}
          </button>
        ))}
      </div>
      <FieldError text={error} />
    </div>
  );
}

function FieldError({ text }: { text?: string }) {
  return text ? (
    <p role="alert" className="mt-1.5 text-[11px] text-red">
      {text}
    </p>
  ) : null;
}

const STEPS = [
  { key: "identity", label: "Identity", fields: ["ign", "waName", "waNumber"] },
  { key: "playstyle", label: "Playstyle", fields: ["activity", "mode", "mpRole", "device", "comps", "scrim"] },
  { key: "loadout", label: "Loadout", fields: ["weapons", "mpOperator", "brClass"] },
] as const;

export default function ApplyPage() {
  const [ign, setIgn] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [waName, setWaName] = useState("");
  const [waNumber, setWaNumber] = useState("");
  const [activity, setActivity] = useState("");
  const [mode, setMode] = useState("");
  const [mpRole, setMpRole] = useState("");
  const [device, setDevice] = useState("");
  const [comps, setComps] = useState<ToggleValue>("");
  const [scrim, setScrim] = useState<ToggleValue>("");
  const [weapons, setWeapons] = useState("");
  const [mpOperator, setMpOperator] = useState("");
  const [brClass, setBrClass] = useState("");

  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  // A field's error only shows once it has been touched (left, picked, or the step was submitted).
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const clanTagPreview = `G¹丨${ign.trim() || "—"}`;
  const last = STEPS.length - 1;

  const phoneDigits = waNumber.replace(/\D/g, "");
  const errors: Record<string, string> = {};
  if (!ign.trim()) errors.ign = "Enter your in-game name.";
  else if (ign.trim().length < 2) errors.ign = "That's too short.";
  else if (ign.trim().length > 24) errors.ign = "Keep it to 24 characters or fewer.";
  if (!waName.trim()) errors.waName = "Enter your WhatsApp name.";
  if (!waNumber.trim()) errors.waNumber = "Enter a WhatsApp number we can reach.";
  else if (/[^\d\s+()-]/.test(waNumber) || phoneDigits.length < 7 || phoneDigits.length > 15) errors.waNumber = "Use a valid number, like +234 700 000 0000.";
  if (!activity) errors.activity = "Pick your activity level.";
  if (!mode) errors.mode = "Pick a mode.";
  if (!mpRole.trim()) errors.mpRole = "Tell us your MP role.";
  if (!device.trim()) errors.device = "Enter your device.";
  if (!comps) errors.comps = "Answer this one.";
  if (!scrim) errors.scrim = "Answer this one.";
  if (!weapons.trim()) errors.weapons = "List at least one weapon.";
  if (!mpOperator) errors.mpOperator = "Choose an operator.";
  if (!brClass) errors.brClass = "Choose a class.";

  const touch = (...fields: string[]) => setTouched((t) => ({ ...t, ...Object.fromEntries(fields.map((f) => [f, true])) }));
  const shown = (f: string) => (touched[f] ? errors[f] : undefined);
  const stepValid = (i: number) => STEPS[i].fields.every((f) => !errors[f]);
  const bad = (f: string) => (shown(f) ? { "aria-invalid": true as const, className: "!border-red" } : {});

  function goTo(i: number) {
    setMsg(null);
    setStep(i);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function next() {
    const fields = [...STEPS[step].fields];
    touch(...fields);
    const firstBad = fields.find((f) => errors[f]);
    if (firstBad) {
      queueMicrotask(() => (document.querySelector('[aria-invalid="true"], [role="alert"]') as HTMLElement | null)?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
    const n = Math.min(step + 1, last);
    setReached((r) => Math.max(r, n));
    goTo(n);
  }

  function resetForm() {
    setIgn("");
    setStatus("ACTIVE");
    setWaName("");
    setWaNumber("");
    setActivity("");
    setMode("");
    setMpRole("");
    setDevice("");
    setComps("");
    setScrim("");
    setWeapons("");
    setMpOperator("");
    setBrClass("");
    setTouched({});
    setStep(0);
    setReached(0);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (step < last) return next();

    // Last step: make sure every step is valid, jumping back to the first one that isn't.
    const firstBadStep = STEPS.findIndex((_, i) => !stepValid(i));
    if (firstBadStep !== -1) {
      touch(...STEPS.flatMap((s) => [...s.fields]));
      if (firstBadStep !== step) goTo(firstBadStep);
      return;
    }
    if (!supabaseConfigured) {
      setMsg("Applications aren't set up yet — check back soon.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("applications").insert({
        clan_tag: "G¹",
        ign: ign.trim(),
        status,
        whatsapp_name: waName.trim() || null,
        whatsapp_number: waNumber.trim() || null,
        activity,
        mode,
        mp_role: mpRole.trim() || null,
        device: device.trim() || null,
        comps_experience: comps === "Yes",
        scrim_availability: scrim === "Yes",
        weapons: weapons.trim() || null,
        mp_operator: mpOperator,
        br_class: brClass,
      });

      if (error) throw error;

      setDone(`G¹丨${ign.trim()}`);
      resetForm();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error(err);
      setMsg("Something went wrong saving your application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute right-[-140px] top-16 h-[320px] w-[320px] bg-contain bg-center bg-no-repeat grayscale md:h-[480px] md:w-[480px]"
        style={{ backgroundImage: "url(/logo.jpg)", opacity: "var(--decoration-opacity)" }}
      />

      <div className="relative z-10 mx-auto max-w-3xl px-5 pb-6 pt-14 md:px-8 md:pt-[60px]">
        <div className="mb-3 flex flex-wrap items-center gap-4">
          <div className="eyebrow">Roster intake</div>
          <span className="live-dot">Recruiting</span>
        </div>
        <h1 className="font-display text-[28px] font-bold uppercase tracking-tight text-text md:text-[42px]">
          Apply to <span className="text-purple [text-shadow:0_0_22px_rgba(139,92,246,0.45)]">GenXio</span>
        </h1>
        <p className="mt-3 max-w-xl text-[13.5px] leading-[1.75] text-text-dim">
          Request a slot on the <span className="font-semibold text-text">G¹</span> roster. We review activity, comms, and in-game skill — not just rank. Takes about two minutes.
        </p>
      </div>

      {done ? (
        <div className="relative z-10 mx-auto max-w-3xl px-5 pb-24 md:px-8">
          <div className="page-fade border border-green bg-green/10 px-6 py-8 text-center [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-green text-green">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m5 12 5 5 9-10" />
              </svg>
            </div>
            <div className="font-display text-xl font-bold uppercase tracking-wide text-text">Application received</div>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-text-dim">
              Thanks, <span className="font-semibold text-green">{done}</span>. Command will review it and reach out on WhatsApp.
            </p>
            <button type="button" onClick={() => setDone(null)} className="btn btn-outline mt-6">
              Submit another
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="relative z-10 mx-auto max-w-3xl px-5 pb-24 md:px-8">
          {/* progress */}
          <div className="mb-5" aria-label="Application progress">
            <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-text-dim">
              <span>
                Step <span className="text-text">{step + 1}</span> of {STEPS.length}
              </span>
              <span>{Math.round((step / STEPS.length) * 100)}% done</span>
            </div>
            <div className="h-1.5 bg-line/60">
              <div className="h-full bg-gradient-to-r from-purple to-cyan shadow-[0_0_10px_var(--purple)] transition-[width] duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {STEPS.map((s, i) => {
                const reachable = i <= reached;
                return (
                  <button
                    key={s.key}
                    type="button"
                    disabled={!reachable}
                    onClick={() => goTo(i)}
                    aria-current={i === step ? "step" : undefined}
                    className={`admin-chip transition-opacity ${i === step ? "!border-purple !text-purple" : ""} ${reachable ? "cursor-pointer" : "cursor-not-allowed opacity-45"}`}
                  >
                    {i < step && stepValid(i) ? "✓ " : `0${i + 1} `}
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div key={step} className="page-fade">
            {step === 0 && (
              <Section step="01 — Identity" title="Who are you" hint="Your IGN will be tagged G¹ on the roster.">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label>
                      In-game name (IGN) <span className="text-red">*</span>
                    </label>
                    <input value={ign} onChange={(e) => setIgn(e.target.value)} onBlur={() => touch("ign")} placeholder="e.g. Mide" autoComplete="off" {...bad("ign")} />
                    <FieldError text={shown("ign")} />
                    <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-text-dim">
                      <span>Clan tag preview</span>
                      <span className="font-display font-semibold tracking-wide text-purple">{clanTagPreview}</span>
                    </div>
                  </div>
                  <div>
                    <label>
                      WhatsApp name <span className="text-red">*</span>
                    </label>
                    <input value={waName} onChange={(e) => setWaName(e.target.value)} onBlur={() => touch("waName")} placeholder="e.g. ~Justayomide" {...bad("waName")} />
                    <FieldError text={shown("waName")} />
                  </div>
                  <div>
                    <label>
                      WhatsApp number <span className="text-red">*</span>
                    </label>
                    <input value={waNumber} onChange={(e) => setWaNumber(e.target.value)} onBlur={() => touch("waNumber")} placeholder="+234 700 000 0000" type="tel" inputMode="tel" {...bad("waNumber")} />
                    <FieldError text={shown("waNumber")} />
                  </div>
                  <ChoiceRow label="Status" options={["ACTIVE", "INACTIVE"]} value={status} onChange={setStatus} />
                </div>
              </Section>
            )}

            {step === 1 && (
              <Section step="02 — Playstyle" title="How you play" hint="Be honest. We build teams around this.">
                <div className="grid gap-5">
                  <ChoiceRow label="Activity level" required options={["Low", "Average", "High"]} value={activity} onChange={(v) => (touch("activity"), setActivity(v))} error={shown("activity")} />
                  <ChoiceRow label="Mode" required options={["MP", "BR", "Hybrid"]} value={mode} onChange={(v) => (touch("mode"), setMode(v))} error={shown("mode")} />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label>
                        MP role <span className="text-red">*</span>
                      </label>
                      <input value={mpRole} onChange={(e) => setMpRole(e.target.value)} onBlur={() => touch("mpRole")} placeholder="Slayer, Objective, Anchor…" {...bad("mpRole")} />
                      <FieldError text={shown("mpRole")} />
                    </div>
                    <div>
                      <label>
                        Device <span className="text-red">*</span>
                      </label>
                      <input value={device} onChange={(e) => setDevice(e.target.value)} onBlur={() => touch("device")} placeholder="e.g. iPhone 15 Pro" {...bad("device")} />
                      <FieldError text={shown("device")} />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <ChoiceRow label="Comp experience" required options={["Yes", "No"]} value={comps} onChange={(v) => (touch("comps"), setComps(v as ToggleValue))} error={shown("comps")} />
                    <ChoiceRow label="Scrim availability" required options={["Yes", "No"]} value={scrim} onChange={(v) => (touch("scrim"), setScrim(v as ToggleValue))} error={shown("scrim")} />
                  </div>
                </div>
              </Section>
            )}

            {step === 2 && (
              <Section step="03 — Loadout" title="What you run" hint="Main guns and operator / class.">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="md:col-span-3">
                    <label>
                      Weapon(s) <span className="text-red">*</span>
                    </label>
                    <input value={weapons} onChange={(e) => setWeapons(e.target.value)} onBlur={() => touch("weapons")} placeholder="e.g. USS9, Type 19" {...bad("weapons")} />
                    <FieldError text={shown("weapons")} />
                  </div>
                  <div>
                    <label>
                      MP operator <span className="text-red">*</span>
                    </label>
                    <select value={mpOperator} onChange={(e) => (touch("mpOperator"), setMpOperator(e.target.value))} onBlur={() => touch("mpOperator")} {...bad("mpOperator")}>
                      <option value="">Select…</option>
                      {MP_OPERATORS.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                    <FieldError text={shown("mpOperator")} />
                  </div>
                  <div className="md:col-span-2">
                    <label>
                      BR class <span className="text-red">*</span>
                    </label>
                    <select value={brClass} onChange={(e) => (touch("brClass"), setBrClass(e.target.value))} onBlur={() => touch("brClass")} {...bad("brClass")}>
                      <option value="">Select…</option>
                      {BR_CLASSES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                    <FieldError text={shown("brClass")} />
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-[11px] text-text-dim">
                  <span>You&apos;ll be listed as</span>
                  <span className="font-display font-semibold tracking-wide text-purple">{clanTagPreview}</span>
                </div>
              </Section>
            )}
          </div>

          {msg && (
            <div role="alert" className="mt-4 border border-red bg-red/10 px-4 py-3.5 text-[13px] text-red [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]">
              {msg}
            </div>
          )}

          <div className="mt-5 flex flex-col-reverse gap-3 border border-line bg-panel/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
            {step > 0 ? (
              <button type="button" onClick={() => goTo(step - 1)} className="btn btn-outline min-h-[48px] sm:min-w-[140px]">
                ← Back
              </button>
            ) : (
              <p className="text-[12px] leading-relaxed text-text-dim">Use a WhatsApp number we can reach.</p>
            )}
            <button type="submit" disabled={submitting} className="btn btn-primary min-h-[48px] sm:min-w-[220px]">
              {step < last ? "Next →" : submitting ? "Submitting…" : "Submit application"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
