"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Database,
  FolderGit2,
  RefreshCw,
  ServerCrash,
  Settings,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type {
  AIProviderResponse,
  HealthResponse,
  OverviewSummaryResponse,
} from "@codevision/shared-types";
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

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="cv-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cv-cyan">
            CodeVision Workspace
          </p>
          <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-cv-text">
            Welcome to CodeVision
          </h2>
          <p className="mt-1 text-sm text-cv-muted">
            Live Phase 1 telemetry directly from the FastAPI backend and database.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-cv-border bg-cv-bg-secondary px-3.5 py-2 text-xs font-medium text-cv-text transition hover:border-cv-primary/50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            href="/dashboard/ai-settings"
            className="inline-flex items-center gap-2 rounded-lg bg-cv-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-cv-primary/90"
          >
            <Settings className="h-3.5 w-3.5" />
            AI Settings
          </Link>
        </div>
      </div>

      {/* Backend unreachable alert */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
          <ServerCrash className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div>
            <p className="font-medium">Backend API unreachable</p>
            <p className="mt-0.5 text-xs text-red-200/80">
              {error} Start the FastAPI server on port 8000 and click Refresh.
            </p>
          </div>
        </div>
      )}

      {/* Database notice when backend is up but DB is unreachable or unmigrated */}
      {!error && overview?.notice && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm text-amber-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="font-medium">Database status notice</p>
            <p className="mt-0.5 text-xs text-amber-100/80">{overview.notice}</p>
          </div>
        </div>
      )}

      {/* Real Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cv-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-cv-muted">
            <span className="text-xs font-medium">Total Projects</span>
            <FolderGit2 className="h-4 w-4 text-cv-primary" />
          </div>
          <p className="mt-3 text-2xl font-semibold text-cv-text">
            {loading
              ? "—"
              : overview?.total_projects === null || overview?.total_projects === undefined
                ? "N/A"
                : overview.total_projects}
          </p>
          <p className="mt-1 text-xs text-cv-muted">
            {dbConnected ? "From PostgreSQL/SQL database" : "Requires active database"}
          </p>
        </div>

        <div className="cv-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-cv-muted">
            <span className="text-xs font-medium">AI Providers Enabled</span>
            <Bot className="h-4 w-4 text-cv-cyan" />
          </div>
          <p className="mt-3 text-2xl font-semibold text-cv-text">
            {loading
              ? "—"
              : overview?.configured_ai_providers === null ||
                  overview?.configured_ai_providers === undefined
                ? "N/A"
                : `${overview.configured_ai_providers} / 4`}
          </p>
          <p className="mt-1 text-xs text-cv-muted">
            OpenAI, Gemini, Anthropic, Ollama
          </p>
        </div>

        <div className="cv-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-cv-muted">
            <span className="text-xs font-medium">Database Status</span>
            <Database className="h-4 w-4 text-cv-secondary" />
          </div>
          <p className="mt-3 flex items-center gap-2 text-lg font-semibold text-cv-text">
            {loading ? (
              "—"
            ) : dbConnected ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                Connected
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-amber-400" />
                Disconnected
              </>
            )}
          </p>
          <p className="mt-1 font-mono text-[11px] text-cv-muted">
            {health
              ? `${health.database.dialect}${health.database.latency_ms !== null ? ` · ${health.database.latency_ms}ms` : ""}`
              : "Waiting for backend"}
          </p>
        </div>

        <div className="cv-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-cv-muted">
            <span className="text-xs font-medium">Key Encryption</span>
            <ShieldCheck className="h-4 w-4 text-cv-cyan" />
          </div>
          <p className="mt-3 flex items-center gap-2 text-lg font-semibold text-cv-text">
            {loading ? (
              "—"
            ) : health?.security.encryption_configured ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                Active
              </>
            ) : (
              <>
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                Unset
              </>
            )}
          </p>
          <p className="mt-1 text-xs text-cv-muted">
            {health?.security.encryption_configured
              ? "Fernet encryption ready"
              : "Set ENCRYPTION_KEY in .env"}
          </p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Projects & Language Distribution */}
        <div className="space-y-6 lg:col-span-7">
          <section className="cv-card rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-cv-text">
                Recent Projects
              </h3>
              <Link
                href="/dashboard/projects"
                className="inline-flex items-center gap-1 text-xs text-cv-primary hover:underline"
              >
                Open workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {overview && overview.recent_projects.length > 0 ? (
              <div className="mt-4 divide-y divide-cv-border/70">
                {overview.recent_projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="flex items-center justify-between py-3 text-sm"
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
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-cv-border bg-cv-bg/60 p-8 text-center">
                <FolderGit2 className="mx-auto h-7 w-7 text-cv-muted/70" />
                <p className="mt-3 text-sm font-medium text-cv-text">
                  No projects stored yet
                </p>
                <p className="mt-1 text-xs text-cv-muted">
                  Real project records will appear here once project creation and
                  authentication are added in Phase 2.
                </p>
              </div>
            )}
          </section>

          <section className="cv-card rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-cv-text">
              Project Language Distribution
            </h3>
            {overview && overview.language_distribution.length > 0 ? (
              <div className="mt-4 space-y-3">
                {overview.language_distribution.map((lang) => (
                  <div key={lang.language}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-cv-text">{lang.language}</span>
                      <span className="font-mono text-cv-muted">
                        {lang.count} ({lang.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-cv-bg-secondary">
                      <div
                        className="h-2 rounded-full bg-gradient-to-r from-cv-primary to-cv-cyan"
                        style={{ width: `${lang.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-cv-muted">
                No language statistics available yet. Language detection arrives in
                Phase 3 with repository ingestion.
              </p>
            )}
          </section>
        </div>

        {/* AI Provider Status & System Health */}
        <div className="space-y-6 lg:col-span-5">
          <section className="cv-card rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-cv-text">
                AI Provider Status
              </h3>
              <Link
                href="/dashboard/ai-settings"
                className="text-xs text-cv-primary hover:underline"
              >
                Configure
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {providers.length > 0 ? (
                providers.map((p) => (
                  <div
                    key={p.provider_key}
                    className="flex items-center justify-between rounded-xl border border-cv-border/80 bg-cv-bg/60 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-cv-text">{p.display_name}</p>
                      <p className="font-mono text-[10px] text-cv-muted">
                        {p.default_model ?? "No model selected"}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                        p.last_test_status === "connected"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : p.last_test_status === "failed"
                            ? "bg-red-500/15 text-red-300"
                            : "bg-cv-surface text-cv-muted"
                      }`}
                    >
                      {p.last_test_status}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-cv-muted">
                  Connect the backend API to inspect AI provider configuration.
                </p>
              )}
            </div>
          </section>

          <section className="cv-card rounded-2xl p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-cv-text">
              <Activity className="h-4 w-4 text-cv-cyan" />
              <span>System Status & Activity</span>
            </div>
            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-cv-border/60 pb-2">
                <dt className="text-cv-muted">Backend API</dt>
                <dd className="font-mono text-cv-text">
                  {health ? `v${health.version} (${health.status})` : "offline"}
                </dd>
              </div>
              <div className="flex justify-between border-b border-cv-border/60 pb-2">
                <dt className="text-cv-muted">Environment</dt>
                <dd className="font-mono text-cv-text">
                  {health?.environment ?? "unknown"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-cv-muted">Recent Activity</dt>
                <dd className="text-cv-muted">No analysis jobs yet</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
