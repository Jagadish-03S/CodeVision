"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Database,
  FolderGit2,
  FolderPlus,
  RefreshCw,
  ScanSearch,
  ServerCrash,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  XCircle,
} from "lucide-react";
import type {
  AIProviderResponse,
  HealthResponse,
  OverviewSummaryResponse,
} from "@codevision/shared-types";
import {
  AnimatedCounter,
  IntelligenceCoreEmblem,
  MotionCard,
  StatusPulse,
} from "@/components/ui/MotionPrimitives";
import { apiClient } from "@/lib/api";

export default function DashboardOverviewPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [overview, setOverview] = useState<OverviewSummaryResponse | null>(null);
  const [providers, setProviders] = useState<AIProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [h, o, p] = await Promise.all([
        apiClient.getHealth(),
        apiClient.getOverview(),
        apiClient.getAIProviders(),
      ]);
      setHealth(h);
      setOverview(o);
      setProviders(p);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach the CodeVision backend API.",
      );
      setHealth(null);
      setOverview(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const dbConnected = health?.database.connected ?? false;
  const connectedAICount = providers.filter(
    (p) => p.last_test_status === "connected",
  ).length;

  return (
    <div className="space-y-6">
      {/* Command Center Welcome Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-3xl border border-cv-primary/30 bg-gradient-to-br from-cv-surface via-cv-panel to-cv-bg p-6 sm:p-8 shadow-glow"
      >
        <div className="pointer-events-none absolute inset-0 cv-grid-overlay opacity-45" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cv-cyan/10 blur-[90px]" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-center gap-6">
            <IntelligenceCoreEmblem />
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-cv-cyan/30 bg-cv-cyan/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-cv-cyan">
                <Sparkles className="h-3 w-3" />
                <span>Intelligence Command Center</span>
              </div>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-cv-text sm:text-3xl">
                Welcome back to{" "}
                <span className="cv-gradient-text">CodeVision</span>
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-cv-muted">
                Your intelligent software engineering workspace — live telemetry
                from the shared FastAPI backend and database.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-cv-border bg-cv-bg/70 px-3.5 py-2 text-xs font-medium text-cv-text transition hover:border-cv-primary/50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            <Link
              href="/dashboard/ai-settings"
              className="inline-flex items-center gap-2 rounded-xl bg-cv-primary px-4 py-2 text-xs font-semibold text-white shadow-glow-sm transition hover:bg-cv-primary/90"
            >
              <Bot className="h-3.5 w-3.5" />
              Configure AI
            </Link>
          </div>
        </div>

        {/* Quick Actions Bar */}
        <div className="relative z-10 mt-6 grid gap-3 border-t border-cv-border/70 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/dashboard/projects"
            className="group flex items-center gap-3 rounded-xl border border-cv-border/80 bg-cv-bg/60 px-4 py-3 text-xs font-medium text-cv-text transition hover:border-cv-primary/50 hover:bg-cv-surface/80"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cv-primary/15 text-cv-primary group-hover:scale-105 transition">
              <FolderPlus className="h-4 w-4" />
            </span>
            <span>New Project</span>
          </Link>
          <Link
            href="/dashboard/explorer"
            className="group flex items-center gap-3 rounded-xl border border-cv-border/80 bg-cv-bg/60 px-4 py-3 text-xs font-medium text-cv-text transition hover:border-cv-cyan/50 hover:bg-cv-surface/80"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cv-cyan/15 text-cv-cyan group-hover:scale-105 transition">
              <UploadCloud className="h-4 w-4" />
            </span>
            <span>Import Repository</span>
          </Link>
          <Link
            href="/dashboard/bugs"
            className="group flex items-center gap-3 rounded-xl border border-cv-border/80 bg-cv-bg/60 px-4 py-3 text-xs font-medium text-cv-text transition hover:border-cv-secondary/50 hover:bg-cv-surface/80"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cv-secondary/15 text-cv-secondary group-hover:scale-105 transition">
              <ScanSearch className="h-4 w-4" />
            </span>
            <span>Analyze Code</span>
          </Link>
          <Link
            href="/dashboard/assistant"
            className="group flex items-center gap-3 rounded-xl border border-cv-border/80 bg-cv-bg/60 px-4 py-3 text-xs font-medium text-cv-text transition hover:border-cv-primary/50 hover:bg-cv-surface/80"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300 group-hover:scale-105 transition">
              <Bot className="h-4 w-4" />
            </span>
            <span>Open AI Assistant</span>
          </Link>
        </div>
      </motion.section>

      {/* Error / DB Warning Banners */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
          <ServerCrash className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div>
            <p className="font-medium">Backend API unreachable</p>
            <p className="mt-0.5 text-xs text-red-200/80">{error}</p>
          </div>
        </div>
      )}

      {!error && overview?.notice && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm text-amber-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="font-medium">Database status notice</p>
            <p className="mt-0.5 text-xs text-amber-100/80">{overview.notice}</p>
          </div>
        </div>
      )}

      {/* Animated KPI Cards (100% Real Data) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MotionCard delay={0.04} className="p-5">
          <div className="flex items-center justify-between text-cv-muted">
            <span className="text-xs font-medium">Total Projects</span>
            <FolderGit2 className="h-4 w-4 text-cv-primary" />
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-cv-text">
            {loading ? (
              <span className="inline-block h-8 w-14 rounded-lg cv-skeleton" />
            ) : overview?.total_projects === null ||
              overview?.total_projects === undefined ? (
              "N/A"
            ) : (
              <AnimatedCounter value={overview.total_projects} />
            )}
          </p>
          <p className="mt-1.5 text-[11px] text-cv-muted">
            {dbConnected ? "Synced from active database" : "Requires database"}
          </p>
        </MotionCard>

        <MotionCard delay={0.09} className="p-5">
          <div className="flex items-center justify-between text-cv-muted">
            <span className="text-xs font-medium">AI Providers Connected</span>
            <Bot className="h-4 w-4 text-cv-cyan" />
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-cv-text">
            {loading ? (
              <span className="inline-block h-8 w-20 rounded-lg cv-skeleton" />
            ) : (
              <>
                <AnimatedCounter value={connectedAICount} />
                <span className="ml-1 text-base font-normal text-cv-muted">
                  / 4
                </span>
              </>
            )}
          </p>
          <p className="mt-1.5 text-[11px] text-cv-muted">
            {overview?.configured_ai_providers ?? 0} enabled · live tested
          </p>
        </MotionCard>

        <MotionCard delay={0.14} className="p-5">
          <div className="flex items-center justify-between text-cv-muted">
            <span className="text-xs font-medium">Database Status</span>
            <Database className="h-4 w-4 text-cv-secondary" />
          </div>
          <div className="mt-3 flex items-center gap-2.5 text-lg font-semibold text-cv-text">
            {loading ? (
              <span className="inline-block h-7 w-28 rounded-lg cv-skeleton" />
            ) : dbConnected ? (
              <>
                <StatusPulse tone="emerald" />
                <span>Connected</span>
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-amber-400" />
                <span>Disconnected</span>
              </>
            )}
          </div>
          <p className="mt-2 font-mono text-[11px] text-cv-muted">
            {health
              ? `${health.database.dialect}${health.database.latency_ms !== null ? ` · ${health.database.latency_ms}ms` : ""}`
              : "Waiting for backend"}
          </p>
        </MotionCard>

        <MotionCard delay={0.19} className="p-5">
          <div className="flex items-center justify-between text-cv-muted">
            <span className="text-xs font-medium">Key Encryption</span>
            <ShieldCheck className="h-4 w-4 text-cv-cyan" />
          </div>
          <div className="mt-3 flex items-center gap-2 text-lg font-semibold text-cv-text">
            {loading ? (
              <span className="inline-block h-7 w-24 rounded-lg cv-skeleton" />
            ) : health?.security.encryption_configured ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <span>Active</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                <span>Unset</span>
              </>
            )}
          </div>
          <p className="mt-2 text-[11px] text-cv-muted">
            {health?.security.encryption_configured
              ? "Fernet encryption ready"
              : "Set ENCRYPTION_KEY in .env"}
          </p>
        </MotionCard>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <MotionCard delay={0.22} className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-cv-text">
                Recent Projects
              </h3>
              <Link
                href="/dashboard/projects"
                className="inline-flex items-center gap-1 text-xs font-medium text-cv-primary hover:text-cv-cyan transition"
              >
                Manage projects
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {overview && overview.recent_projects.length > 0 ? (
              <div className="mt-4 divide-y divide-cv-border/60">
                {overview.recent_projects.map((proj) => (
                  <Link
                    key={proj.id}
                    href="/dashboard/explorer"
                    className="flex items-center justify-between py-3 text-sm transition hover:translate-x-0.5"
                  >
                    <div>
                      <p className="font-medium text-cv-text">{proj.name}</p>
                      <p className="text-xs text-cv-muted">
                        {proj.primary_language ?? "Unscanned"} · {proj.status}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-cv-muted">
                      {new Date(proj.updated_at).toLocaleDateString()}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-cv-border-bright/60 bg-cv-bg/60 p-8 text-center">
                <FolderGit2 className="mx-auto h-7 w-7 text-cv-primary/60" />
                <p className="mt-3 text-sm font-medium text-cv-text">
                  No projects in your workspace yet
                </p>
                <p className="mt-1 text-xs text-cv-muted">
                  Create a project and upload a ZIP repository to unlock live
                  architecture graphs, bug detection, and AI chat.
                </p>
                <Link
                  href="/dashboard/projects"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-cv-primary/15 px-3.5 py-2 text-xs font-medium text-cv-primary transition hover:bg-cv-primary/25"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  Create First Project
                </Link>
              </div>
            )}
          </MotionCard>

          <MotionCard delay={0.26} className="p-6">
            <h3 className="text-sm font-semibold text-cv-text">
              Language Distribution
            </h3>
            {overview && overview.language_distribution.length > 0 ? (
              <div className="mt-4 space-y-3.5">
                {overview.language_distribution.map((lang) => (
                  <div key={lang.language}>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="font-medium text-cv-text">
                        {lang.language}
                      </span>
                      <span className="font-mono text-cv-muted">
                        {lang.count} ({lang.percentage}%)
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-cv-bg-secondary">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${lang.percentage}%` }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-cv-primary via-cv-secondary to-cv-cyan"
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-cv-muted">
                No language statistics yet. Upload a repository in{" "}
                <Link href="/dashboard/explorer" className="text-cv-cyan hover:underline">
                  Code Explorer
                </Link>{" "}
                to populate real language charts.
              </p>
            )}
          </MotionCard>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <MotionCard delay={0.24} className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-cv-text">
                AI Provider Status
              </h3>
              <Link
                href="/dashboard/ai-settings"
                className="text-xs font-medium text-cv-primary hover:text-cv-cyan transition"
              >
                Configure
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {providers.length > 0 ? (
                providers.map((p) => (
                  <Link
                    key={p.provider_key}
                    href="/dashboard/ai-settings"
                    className="flex items-center justify-between rounded-xl border border-cv-border/80 bg-cv-bg/65 px-3.5 py-3 text-xs transition hover:border-cv-primary/45"
                  >
                    <div>
                      <p className="font-medium text-cv-text">
                        {p.display_name}
                      </p>
                      <p className="font-mono text-[10px] text-cv-muted">
                        {p.default_model ?? "No model selected"}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                        p.last_test_status === "connected"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : p.last_test_status === "failed"
                            ? "bg-red-500/15 text-red-300"
                            : "bg-cv-surface text-cv-muted"
                      }`}
                    >
                      {p.last_test_status}
                    </span>
                  </Link>
                ))
              ) : (
                <div className="space-y-2">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-12 rounded-xl cv-skeleton" />
                  ))}
                </div>
              )}
            </div>
          </MotionCard>

          <MotionCard delay={0.28} className="p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-cv-text">
              <Activity className="h-4 w-4 text-cv-cyan" />
              <span>System Health</span>
            </div>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-cv-border/60 pb-2.5">
                <dt className="text-cv-muted">Backend API</dt>
                <dd className="inline-flex items-center gap-2 font-mono text-cv-text">
                  <StatusPulse tone={health ? "emerald" : "red"} />
                  {health ? `v${health.version} (${health.status})` : "offline"}
                </dd>
              </div>
              <div className="flex justify-between border-b border-cv-border/60 pb-2.5">
                <dt className="text-cv-muted">Environment</dt>
                <dd className="font-mono text-cv-text">
                  {health?.environment ?? "unknown"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-cv-muted">Security Policy</dt>
                <dd className="font-mono text-emerald-300">
                  Zero Repo Execution
                </dd>
              </div>
            </dl>
          </MotionCard>
        </div>
      </div>
    </div>
  );
}
