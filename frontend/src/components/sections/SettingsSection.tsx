"use client";
import { useEffect, useState, type ReactNode } from "react";
import {
  MapPin, Sun, IndianRupee, SlidersHorizontal, ChevronDown, BadgeCheck, CloudCheck, Activity, CheckCircle2, X, Zap,
  UserRound, BatteryCharging, Home, Store, Factory, Loader2,
} from "lucide-react";
import { fetchSettings, saveSettings, saveProfile, type UserSettings, type Profile } from "@/lib/api";
import { GlassCard, PrimaryButton, GhostButton, ErrorNote } from "@/components/sx/ui";
import { cn } from "@/lib/utils";

const CITIES = ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Tirunelveli", "Vellore", "Erode", "Thoothukudi", "Tiruppur", "Thanjavur"];
const ROLES = [
  { value: "household", label: "Household", icon: Home },
  { value: "msme", label: "MSME", icon: Store },
  { value: "factory", label: "Factory", icon: Factory },
];

export default function SettingsSection({ embedded = false }: { embedded?: boolean }) {
  const [form, setForm] = useState<UserSettings | null>(null);
  const [saved, setSaved] = useState<UserSettings | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({ profile: true, location: false, solar: false, tariff: false, battery: false });
  const [toast, setToast] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSettings()
      .then((r) => { setForm(r.settings); setSaved(r.settings); setProfile(r.profile); setName(r.profile.name); })
      .catch((e) => setError(e.message));
  }, []);

  const set = <K extends keyof UserSettings>(k: K, v: UserSettings[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const toggle = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }));

  async function save() {
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      const r = await saveSettings(form);
      let p = r.profile;
      if (profile && (name.trim() !== profile.name || p.role !== profile.role)) p = await saveProfile({ name, role: profile.role });
      setForm(r.settings); setSaved(r.settings); setProfile(p);
      try {
        const u = JSON.parse(localStorage.getItem("solix_user") || "{}");
        localStorage.setItem("solix_user", JSON.stringify({ ...u, name: p.name, role: p.role }));
      } catch {}
      setToast(true);
      setTimeout(() => setToast(false), 3000);
    } catch (e: any) {
      setError(e.message);
    }
    setSaving(false);
  }

  if (!form || !profile) {
    return error ? <ErrorNote message={error} /> : <p className="text-on-surface-variant">Loading settings…</p>;
  }

  const num = (k: keyof UserSettings) => (v: string) => set(k, (v === "" ? 0 : Number(v)) as never);

  return (
    <>
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <HeroStat label="Active Profile" value={`${form.capacity_kw} kW · ${ROLES.find((r) => r.value === profile.role)?.label}`} tone="text-primary"
          foot={<><span>{form.panels} panels · {form.electricity_board}</span><BadgeCheck className="h-5 w-5 text-primary" /></>} />
        <HeroStat label="Battery" value={form.battery_kwh ? `${form.battery_kwh} kWh / ${form.battery_kw} kW` : "No battery"} tone="text-tertiary"
          foot={<span className="flex items-center gap-2"><BatteryCharging className="h-4 w-4 text-tertiary" />Used by the optimiser</span>} />
        <HeroStat label="Weather Sync" value={form.city} tone="text-secondary"
          foot={<span className="flex items-center gap-2"><CloudCheck className="h-4 w-4 text-secondary" />Open-Meteo forecast for {form.city}</span>} />
      </section>

      {error && <ErrorNote message={error} />}

      <div className="space-y-6">
        <Section id="profile" open={open.profile} onToggle={toggle} icon={UserRound} title="Profile" subtitle="Your account and user type.">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Field label="Name" value={name} onChange={setName} />
            <Field label="Email" value={profile.email} onChange={() => {}} disabled />
          </div>
          <div className="mt-6">
            <span className="ml-1 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">User type</span>
            <div className="mt-2 grid max-w-xl grid-cols-3 gap-3">
              {ROLES.map(({ value, label, icon: Icon }) => (
                <button key={value} type="button" onClick={() => setProfile({ ...profile, role: value })}
                  className={cn("flex flex-col items-center gap-2 rounded-xl border p-3 text-sm font-semibold transition-all",
                    profile.role === value ? "border-primary/60 bg-primary/15 text-primary" : "border-white/10 bg-surface-container-low text-on-surface-variant")}>
                  <Icon className="h-5 w-5" /> {label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-on-surface-variant">Recommendations are tailored to your user type (e.g. machinery for MSMEs).</p>
          </div>
        </Section>

        <Section id="location" open={open.location} onToggle={toggle} icon={MapPin} title="Installation Location" subtitle="Used for weather-based forecasting.">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-2">
              <span className="ml-1 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">City</span>
              <select value={form.city} onChange={(e) => set("city", e.target.value)} className="neo-glow-input px-1 py-2">
                {CITIES.map((c) => <option key={c} className="bg-surface-container">{c}</option>)}
              </select>
            </label>
            <Field label="State" value={form.state} onChange={(v) => set("state", v)} />
            <Field label="Pincode" value={form.pincode} onChange={(v) => set("pincode", v)} />
            <Field label="Electricity board" value={form.electricity_board} onChange={(v) => set("electricity_board", v)} />
          </div>
        </Section>

        <Section id="solar" open={open.solar} onToggle={toggle} icon={Sun} title="Solar Configuration" subtitle="Array capacity and hardware.">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            <div className="flex flex-col justify-between rounded-2xl border border-white/5 bg-surface-container-low p-6 md:col-span-4">
              <span className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant">Array Capacity</span>
              <span className="my-2 font-display text-5xl font-medium text-secondary">{form.capacity_kw}<span className="text-xl text-on-surface-variant"> kWp</span></span>
              <span className="text-xs text-on-surface-variant">≈ {Math.round(form.capacity_kw * 4.5)} kWh/day typical yield in Tamil Nadu</span>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:col-span-8">
              <Field label="Solar capacity (kW)" type="number" value={String(form.capacity_kw)} onChange={num("capacity_kw")} />
              <Field label="Number of panels" type="number" value={String(form.panels)} onChange={num("panels")} />
              <Field label="Installation date" type="date" value={form.install_date} onChange={(v) => set("install_date", v)} />
              <Field label="Panel brand" value={form.panel_brand} onChange={(v) => set("panel_brand", v)} />
            </div>
          </div>
        </Section>

        <Section id="tariff" open={open.tariff} onToggle={toggle} icon={IndianRupee} title="Energy Tariff" subtitle="Used for savings, revenue and the optimiser.">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <Field label="Import tariff (₹/kWh)" type="number" value={String(form.import_rate)} onChange={num("import_rate")} />
            <Field label="Net-metering rate (₹/kWh)" type="number" value={String(form.export_rate)} onChange={num("export_rate")} />
            <Field label="Peak-hour multiplier" type="number" value={String(form.peak_multiplier)} onChange={num("peak_multiplier")} />
          </div>
          <p className="mt-4 text-xs text-on-surface-variant">
            Peak hours: 6–10 AM and 6–10 PM at ₹{(form.import_rate * form.peak_multiplier).toFixed(2)}/kWh. Net-metering credit after the 8% banking loss: ₹{(form.export_rate * 0.92).toFixed(2)}/kWh.
          </p>
        </Section>

        <Section id="battery" open={open.battery} onToggle={toggle} icon={BatteryCharging} title="Battery Storage" subtitle="Set capacity to 0 if you have no battery.">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Field label="Capacity (kWh)" type="number" value={String(form.battery_kwh)} onChange={num("battery_kwh")} />
            <Field label="Max charge / discharge (kW)" type="number" value={String(form.battery_kw)} onChange={num("battery_kw")} />
          </div>
        </Section>

        <GlassCard className="rounded-3xl p-8">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary"><SlidersHorizontal className="h-5 w-5" /></div>
            <h3 className="font-display text-2xl font-semibold">Advanced Controls</h3>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Toggle title="Self-Consumption" desc="Prioritize local usage" on={form.self_consumption} onChange={(v) => set("self_consumption", v)} />
            <Toggle title="Grid Feedback" desc="Allow exporting power" on={form.grid_feedback} onChange={(v) => set("grid_feedback", v)} />
            <Toggle title="AI Auto-Tune" desc="Continuous optimization" on={form.auto_tune} onChange={(v) => set("auto_tune", v)} />
            <Toggle title="Public API" desc="Enable integration" on={form.public_api} onChange={(v) => set("public_api", v)} />
          </div>
        </GlassCard>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
          <p className="flex items-center gap-2 text-sm text-on-surface-variant"><Activity className="h-4 w-4" />Saved to your SOLIX account.</p>
          <div className="flex gap-3">
            <GhostButton onClick={() => { setForm(saved); setName(profile.name); }}>Discard Changes</GhostButton>
            <PrimaryButton onClick={save} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}Apply Configuration</PrimaryButton>
          </div>
        </div>
      </div>

      <div className={cn("fixed bottom-24 right-6 z-[60] flex items-center gap-3 rounded-xl border border-tertiary/30 bg-surface-container-high px-5 py-4 shadow-2xl transition-all lg:bottom-8",
        toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0")}>
        <CheckCircle2 className="h-5 w-5 text-tertiary" />
        <div>
          <p className="text-sm font-semibold">Configuration Saved</p>
          <p className="text-xs text-on-surface-variant">Forecast and optimiser will use the new values.</p>
        </div>
        <button onClick={() => setToast(false)} className="ml-2 text-on-surface-variant hover:text-on-surface" aria-label="Close"><X className="h-4 w-4" /></button>
      </div>
    </>
  );
}

function HeroStat({ label, value, tone, foot }: { label: string; value: string; tone: string; foot: ReactNode }) {
  return (
    <GlassCard hover className="flex flex-col justify-between p-6">
      <div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">{label}</span>
        <div className={cn("mt-1 font-display text-2xl font-semibold", tone)}>{value}</div>
      </div>
      <div className="mt-4 flex items-center justify-between text-[13px] text-on-surface-variant">{foot}</div>
    </GlassCard>
  );
}

function Section({ id, open, onToggle, icon: Icon, title, subtitle, children }: {
  id: string; open: boolean; onToggle: (id: string) => void; icon: typeof MapPin; title: string; subtitle: string; children: ReactNode;
}) {
  return (
    <GlassCard className="overflow-hidden rounded-3xl">
      <button onClick={() => onToggle(id)} className="flex w-full items-center justify-between px-8 py-6 text-left transition-colors hover:bg-white/5">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
          <div>
            <h3 className="font-display text-2xl font-semibold">{title}</h3>
            <p className="text-sm text-on-surface-variant">{subtitle}</p>
          </div>
        </div>
        <ChevronDown className={cn("h-5 w-5 text-on-surface-variant transition-transform duration-300", open && "rotate-180")} />
      </button>
      {open && <div className="px-8 pb-8">{children}</div>}
    </GlassCard>
  );
}

function Field({ label, value, onChange, type = "text", disabled }: { label: string; value: string; onChange: (v: string) => void; type?: string; disabled?: boolean }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="ml-1 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{label}</span>
      <input type={type} value={value} disabled={disabled} step={type === "number" ? "any" : undefined} onChange={(e) => onChange(e.target.value)}
        className="neo-glow-input px-1 py-2 [color-scheme:dark] disabled:opacity-60" />
    </label>
  );
}

function Toggle({ title, desc, on, onChange }: { title: string; desc: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} role="switch" aria-checked={on}
      className={cn("flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all",
        on ? "border-tertiary/30 bg-tertiary/5 shadow-[0_0_15px_rgba(74,225,118,0.15)]" : "border-white/5 bg-surface-container-low")}>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-xs text-on-surface-variant">{desc}</p>
      </div>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-tertiary" : "bg-surface-container-highest")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all", on ? "left-[22px]" : "left-0.5")} />
      </span>
    </button>
  );
}
