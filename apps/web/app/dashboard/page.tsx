"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bot,
  FolderGit2,
  FolderPlus,
  RefreshCw,
  ScanSearch,
  ServerCrash,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import type {
  AIProviderResponse,
  HealthResponse,
  OverviewSummaryResponse,
} from "@codevision/shared-types";
import {
  AnimatedCounter,
  StatusPulse,
} from "@/components/ui/MotionPrimitives";
import { apiClient } from "@/lib/api";

const IntelligenceCore3D = dynamic(
  () =>
    import("@/components/landing/IntelligenceCore3D").then(
      (mod) => mod.IntelligenceCore3D,
    ),
  { ssr: false },
);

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
  const connectedAI = providers.filter((p) => p.last_test_status === "connected").length;
  const totalLangs = (overview?.language_distribution ?? []).reduce((a, l) => a + l.count, 0);

  return (
    <div className="space-y-10">
      {/* ASYMMETRICAL INTELLIGENCE HORIZON (NOT a rectangular card box!) */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative grid items-center gap-8 border-b border-white/[0.07] pb-10 lg:grid-cols-12"
      >
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#54E5F2]">
            <StatusPulse tone={dbConnected ? "emerald" : "amber"} />
            <span>
              {dbConnected
                ? `Engine Online · ${health?.database.dialect} ${health?.database.latency_ms ?? ""}ms`
                : "Engine Standby"}
            </span>
          </div>

          <h2 className="mt-4 text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-[#EDF2FF] sm:text-5xl">
            Your Engineering
            <br />
            <span className="cv-gradient-text">Intelligence.</span>
          </h2>
          <p className="mt-3 max-w-lg text-[15px] text-[#8B98B8]">
            Everything happening across your software ecosystem — live from the
            shared FastAPI intelligence engine.
          </p>

          {/* Hairline Inline Telemetry Readout (Replaces generic 4 KPI boxes) */}
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8B98B8]">
                Projects
              </p>
              <p className="mt-0.5 text-2xl font-semibold text-[#EDF2FF]">
                {loading ? (
                  "—"
                ) : overview?.total_projects !== null &&
                  overview?.total_projects !== undefined ? (
                  <AnimatedCounter value={overview.total_projects} />
                ) : (
                  "N/A"
                )}
              </p>
            </div>
            <div className="h-8 w-px bg-white/[0.08]" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8B98B8]">
                AI Providers
              </p>
              <p className="mt-0.5 text-2xl font-semibold text-[#EDF2FF]">
                <AnimatedCounter value={connectedAI} />
                <span className="ml-1 text-sm font-normal text-[#8B98B8]">/ 4</span>
              </p>
            </div>
            <div className="h-8 w-px bg-white/[0.08]" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8B98B8]">
                Encryption
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                {health?.security.encryption_configured ? "Fernet Active" : "Unset"}
              </p>
            </div>
            <div className="ml-auto">
              <button
                type="button"
                onClick={() => void loadData()}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs text-[#EDF2FF] transition hover:border-[#5678FF]/60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                Sync
              </button>
            </div>
          </div>
        </div>

        {/* Live 3D Orbital Core Preview */}
        <div className="relative h-[220px] sm:h-[260px] lg:col-span-5 lg:h-[290px]">
          <IntelligenceCore3D compact />
        </div>
      </motion.section>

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

      {/* ASYMMETRICAL 7 / 5 SPATIAL WORKSPACE */}
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left 7: Command Launchpad + Recent Projects */}
        <div className="space-y-10 lg:col-span-7">
          <section>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8B98B8]">
              Command Launchpad
            </p>
            <div className="mt-3 divide-y divide-white/[0.07] border-y border-white/[0.07]">
              {[
                { num: "01", title: "Create or Manage Projects", desc: "Private user-isolated workspaces", href: "/dashboard/projects", icon: FolderPlus, color: "text-[#5678FF]" },
                { num: "02", title: "Import Repository & Explore AST", desc: "Safe ZIP scan + symbol extraction", href: "/dashboard/explorer", icon: UploadCloud, color: "text-[#54E5F2]" },
                { num: "03", title: "Inspect Architecture & Risks", desc: "Graphs, bugs, security & quality", href: "/dashboard/architecture", icon: ScanSearch, color: "text-[#A18AFF]" },
                { num: "04", title: "Query AI Code Assistant", desc: "Grounded answers with line citations", href: "/dashboard/assistant", icon: Bot, color: "text-emerald-300" },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.num}
                    href={action.href}
                    className="group flex items-center justify-between gap-4 py-4 transition hover:bg-white/[0.02] hover:px-2"
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-[11px] text-[#8B98B8]/70">
                        {action.num}
                      </span>
                      <Icon className={`h-4 w-4 ${action.color}`} />
                      <div>
                        <p className="text-sm font-medium text-[#EDF2FF]">
                          {action.title}
                        </p>
                        <p className="text-xs text-[#8B98B8]">{action.desc}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#8B98B8] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#54E5F2]" />
                  </Link>
                );
              })}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8B98B8]">
                Recent Projects
              </p>
              <Link
                href="/dashboard/projects"
                className="inline-flex items-center gap-1 text-xs text-[#54E5F2] hover:underline"
              >
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {overview && overview.recent_projects.length > 0 ? (
              <div className="mt-3 divide-y divide-white/[0.06]">
                {overview.recent_projects.map((proj) => (
                  <Link
                    key={proj.id}
                    href="/dashboard/explorer"
                    className="flex items-center justify-between py-3 text-sm transition hover:text-[#54E5F2]"
                  >
                    <span className="inline-flex items-center gap-2.5 font-medium">
                      <FolderGit2 className="h-4 w-4 text-[#5678FF]" />
                      {proj.name}
                    </span>
                    <span className="font-mono text-[11px] text-[#8B98B8]">
                      {proj.primary_language ?? "Unscanned"} ·{" "}
                      {new Date(proj.updated_at).toLocaleDateString()}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs text-[#8B98B8]">
                No projects yet. Start with{" "}
                <Link href="/dashboard/projects" className="text-[#54E5F2] hover:underline">
                  Create Project
                </Link>{" "}
                to begin analyzing codebases.
              </p>
            )}
          </section>
        </div>

        {/* Right 5: Language Ribbon + AI Provider Matrix + System Health */}
        <div className="space-y-8 lg:col-span-5">
          <section className="rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#0D1226]/90 to-[#050711] p-6">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#54E5F2]">
                AI Engine Matrix
              </p>
              <Link
                href="/dashboard/ai-settings"
                className="text-xs text-[#5678FF] hover:text-[#54E5F2]"
              >
                Configure
              </Link>
            </div>
            <div className="mt-4 divide-y divide-white/[0.06]">
              {providers.map((p) => (
                <Link
                  key={p.provider_key}
                  href="/dashboard/ai-settings"
                  className="flex items-center justify-between py-3 text-xs transition hover:opacity-100"
                >
                  <div>
                    <p className="font-medium text-[#EDF2FF]">{p.display_name}</p>
                    <p className="font-mono text-[10px] text-[#8B98B8]">
                      {p.default_model ?? "No model"}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider ${
                      p.last_test_status === "connected"
                        ? "text-emerald-300"
                        : p.last_test_status === "failed"
                          ? "text-red-300"
                          : "text-[#8B98B8]"
                    }`}
                  >
                    {p.last_test_status}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8B98B8]">
              Language Constellation
            </p>
            {totalLangs > 0 ? (
              <div className="mt-3 space-y-3">
                <div className="flex h-2.5 overflow-hidden rounded-full bg-[#111631]">
                  {(overview?.language_distribution ?? []).map((l, idx) => {
                    const colors = ["#5678FF", "#54E5F2", "#A18AFF", "#34D399"];
                    return (
                      <div
                        key={l.language}
                        style={{
                          width: `${l.percentage}%`,
                          backgroundColor: colors[idx % colors.length],
                        }}
                      />
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-3 font-mono text-[10px] text-[#8B98B8]">
                  {(overview?.language_distribution ?? []).map((l) => (
                    <span key={l.language}>
                      {l.language} {l.percentage}%
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#8B98B8]">
                Awaiting first uploaded repository.
              </p>
            )}
          </section>

          <section className="border-t border-white/[0.07] pt-5">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#8B98B8]">
              <Activity className="h-3.5 w-3.5 text-[#54E5F2]" />
              <span>Runtime Telemetry</span>
            </div>
            <p className="mt-2 font-mono text-xs text-[#8B98B8]">
              API {health ? `v${health.version} (${health.status})` : "offline"} ·{" "}
              {health?.environment ?? "unknown"} · Zero repo execution enforced
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
