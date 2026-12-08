"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Home, Store, Factory } from "lucide-react";
import { registerUser } from "@/lib/api";
import AuthShell, { AuthField, apiError } from "@/components/sx/AuthShell";
import { cn } from "@/lib/utils";

const roles = [
  { value: "household", label: "Household", icon: Home },
  { value: "msme", label: "MSME", icon: Store },
  { value: "factory", label: "Factory", icon: Factory },
];

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "household" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await registerUser(form);
      if (data.id) {
        router.push("/login");
        return;
      }
      setError(apiError(data.detail, "Registration failed"));
    } catch {
      setError("Could not connect to server");
    }
    setLoading(false);
  }

  return (
    <AuthShell title="Create account" subtitle="Join SOLIX to start optimising your energy"
      footer={<>Already have an account? <Link href="/login" className="font-semibold text-primary hover:underline">Sign in</Link></>}>
      {error && <div className="mb-6 rounded-xl border border-error/30 bg-error-container/20 px-4 py-3 text-sm text-error">{error}</div>}
      <form onSubmit={handleRegister} className="space-y-5">
        <AuthField label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Arun Kumar" required autoComplete="name" />
        <AuthField label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="arun@nexagrid.in" required autoComplete="email" />
        <AuthField label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" required autoComplete="new-password" />
        <div className="flex flex-col gap-2">
          <span className="ml-1 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">I am a</span>
          <div className="grid grid-cols-3 gap-3">
            {roles.map(({ value, label, icon: Icon }) => (
              <button type="button" key={value} onClick={() => setForm({ ...form, role: value })}
                className={cn("flex flex-col items-center gap-2 rounded-xl border p-3 text-sm font-semibold transition-all",
                  form.role === value ? "border-primary/60 bg-primary/15 text-primary" : "border-white/10 bg-surface-container-lowest/60 text-on-surface-variant hover:border-white/20")}>
                <Icon className="h-5 w-5" /> {label}
              </button>
            ))}
          </div>
        </div>
        <button type="submit" disabled={loading}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-secondary-container py-3.5 font-semibold text-on-secondary-container shadow-[0_0_20px_rgba(254,195,0,0.3)] transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</> : <>Create Account <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>
    </AuthShell>
  );
}
