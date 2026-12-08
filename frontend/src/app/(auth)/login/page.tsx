"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { loginUser } from "@/lib/api";
import AuthShell, { AuthField, apiError } from "@/components/sx/AuthShell";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await loginUser(email, password);
      if (data.access_token) {
        localStorage.setItem("solix_token", data.access_token);
        localStorage.setItem("solix_user", JSON.stringify(data.user));
        document.cookie = `solix_token=${data.access_token}; path=/; SameSite=Lax`;
        router.push("/dashboard");
        return;
      }
      setError(apiError(data.detail, "Invalid credentials"));
    } catch {
      setError("Could not connect to server");
    }
    setLoading(false);
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your SOLIX dashboard"
      footer={<>Don&apos;t have an account? <Link href="/register" className="font-semibold text-primary hover:underline">Create one</Link></>}>
      {error && <div className="mb-6 rounded-xl border border-error/30 bg-error-container/20 px-4 py-3 text-sm text-error">{error}</div>}
      <form onSubmit={handleLogin} className="space-y-5">
        <AuthField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email" />
        <AuthField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="current-password" />
        <button type="submit" disabled={loading}
          className="glow-indigo mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-semibold text-on-primary transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</> : <>Sign In <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>
    </AuthShell>
  );
}
