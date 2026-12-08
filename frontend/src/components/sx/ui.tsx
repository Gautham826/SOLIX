import { type ReactNode, type ComponentType } from "react";
import { cn } from "@/lib/utils";

type IconType = ComponentType<{ className?: string }>;

export function GlassCard({
  className,
  hover = false,
  children,
}: {
  className?: string;
  hover?: boolean;
  children: ReactNode;
}) {
  return <div className={cn("glass-card rounded-2xl", hover && "glass-card-hover", className)}>{children}</div>;
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && (
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-primary">
            {eyebrow}
          </div>
        )}
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-primary md:text-5xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-lg text-on-surface-variant">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </section>
  );
}

const tones = {
  primary: { text: "text-primary", bg: "bg-primary/10", bar: "bg-primary glow-indigo" },
  secondary: { text: "text-secondary", bg: "bg-secondary/10", bar: "bg-secondary glow-amber" },
  tertiary: { text: "text-tertiary", bg: "bg-tertiary/10", bar: "bg-tertiary glow-green" },
  amber: { text: "text-secondary-container", bg: "bg-secondary-container/10", bar: "bg-secondary-container glow-amber" },
} as const;
export type Tone = keyof typeof tones;

export function StatCard({
  icon: Icon,
  label,
  value,
  unit,
  badge,
  tone = "primary",
  progress,
  footer,
  loading,
}: {
  icon: IconType;
  label: string;
  value: ReactNode;
  unit?: string;
  badge?: ReactNode;
  tone?: Tone;
  progress?: number;
  footer?: ReactNode;
  loading?: boolean;
}) {
  const t = tones[tone];
  return (
    <GlassCard hover className="flex flex-col gap-2 p-6">
      <div className="flex items-start justify-between">
        <div className={cn("rounded-lg p-2", t.bg)}>
          <Icon className={cn("h-5 w-5", t.text)} />
        </div>
        {badge && <span className={cn("text-sm font-semibold", t.text)}>{badge}</span>}
      </div>
      <span className="text-sm font-semibold uppercase tracking-widest text-on-surface-variant">{label}</span>
      <div className="flex items-baseline gap-1">
        {loading ? (
          <span className="h-10 w-24 animate-pulse rounded-md bg-surface-container-highest" />
        ) : (
          <>
            <span className="font-display text-4xl font-extrabold text-on-surface">{value}</span>
            {unit && <span className="text-xl font-semibold text-on-surface-variant">{unit}</span>}
          </>
        )}
      </div>
      {progress !== undefined && (
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/5">
          <div className={cn("h-full rounded-full", t.bar)} style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
        </div>
      )}
      {footer && <div className="mt-1 text-sm text-on-surface-variant">{footer}</div>}
    </GlassCard>
  );
}

export function Pill({ children, tone = "primary", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  const t = tones[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-white/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider",
        t.bg,
        t.text,
        className
      )}
    >
      {children}
    </span>
  );
}

export function LiveDot({ className }: { className?: string }) {
  return <span className={cn("inline-block h-2 w-2 animate-pulse rounded-full bg-tertiary", className)} />;
}

export function ErrorNote({ message }: { message: string }) {
  if (/not enough meter data/i.test(message)) {
    return (
      <a href="/ingestion"
        className="flex items-center gap-3 rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm text-secondary hover:bg-secondary/15">
        {message} Go to Data Ingestion →
      </a>
    );
  }
  return (
    <div className="rounded-xl border border-error/30 bg-error-container/20 px-4 py-3 text-sm text-error">
      {message}. Is the backend running at the address in <code className="font-mono">.env.local</code>?
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="flex h-full min-h-[160px] items-center justify-center text-center text-sm text-on-surface-variant">{children}</div>;
}

export function PrimaryButton({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        "glow-amber inline-flex items-center justify-center gap-2 rounded-xl bg-secondary px-5 py-3 text-sm font-semibold text-on-secondary transition-all hover:opacity-90 active:scale-95 disabled:opacity-50",
        className
      )}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-surface-container-high px-5 py-3 text-sm font-semibold text-on-surface transition-all hover:border-primary/40 hover:bg-surface-container-highest active:scale-95",
        className
      )}
    >
      {children}
    </button>
  );
}

export const chartColors = {
  solar: "#fec300",
  load: "#adc6ff",
  surplus: "#4ae176",
  grid: "rgba(255,255,255,0.06)",
  axis: "#908fa0",
};
