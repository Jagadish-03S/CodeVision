import Link from "next/link";
import { ArrowLeft, Clock3, Layers } from "lucide-react";

interface UpcomingModuleProps {
  title: string;
  phase: string;
  description: string;
  plannedCapabilities: string[];
}

export function UpcomingModule({
  title,
  phase,
  description,
  plannedCapabilities,
}: UpcomingModuleProps) {
  return (
    <div className="mx-auto max-w-3xl py-6">
      <div className="cv-card rounded-2xl p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-cv-secondary/40 bg-cv-secondary/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-cv-secondary">
          <Clock3 className="h-3.5 w-3.5" />
          <span>Upcoming · {phase}</span>
        </div>

        <h2 className="mt-5 text-2xl font-semibold tracking-tight text-cv-text">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-cv-muted">
          {description}
        </p>

        <div className="mt-6 rounded-xl border border-cv-border bg-cv-bg/70 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cv-cyan">
            <Layers className="h-4 w-4" />
            <span>Planned Capabilities</span>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-cv-muted">
            {plannedCapabilities.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cv-primary" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg border border-cv-border bg-cv-bg-secondary px-4 py-2 text-sm font-medium text-cv-text transition hover:border-cv-primary/50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Overview
          </Link>
          <Link
            href="/dashboard/ai-settings"
            className="inline-flex items-center gap-2 rounded-lg bg-cv-primary/15 px-4 py-2 text-sm font-medium text-cv-primary transition hover:bg-cv-primary/25"
          >
            Configure AI Providers
          </Link>
        </div>
      </div>
    </div>
  );
}
