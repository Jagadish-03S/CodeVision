"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FolderOpen, Gauge, Loader2, Lock, RefreshCw } from "lucide-react";
import type { QualityReportResponse } from "@codevision/shared-types";
import { useAuth } from "@/components/auth/AuthContext";
import { apiClient } from "@/lib/api";

export default function QualityPage() {
  const { user, loading: authLoading, activeProjectId, projects } = useAuth();
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const [report, setReport] = useState<QualityReportResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const loadQuality = useCallback(async () => {
    if (!user || !activeProjectId) {
      setReport(null);
      return;
    }
    setLoading(true);
    try {
      const data = await apiClient.getQualityMetrics(activeProjectId);
      setReport(data);
    } finally {
      setLoading(false);
    }
  }, [user, activeProjectId]);

  useEffect(() => {
    void loadQuality();
  }, [loadQuality]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-cv-muted">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-cv-primary" />
        Checking session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="cv-card rounded-2xl p-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-cv-primary" />
          <h2 className="mt-4 text-xl font-semibold text-cv-text">Sign in to inspect Code Quality</h2>
          <Link href="/login" className="mt-6 inline-flex rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (!activeProject) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="cv-card rounded-2xl p-8 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-cv-cyan" />
          <h2 className="mt-4 text-xl font-semibold text-cv-text">Select a project first</h2>
          <Link href="/dashboard/projects" className="mt-6 inline-flex rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white">
            Go to Projects
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="cv-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cv-cyan">
            Code Quality Engine · Phase 8
          </p>
          <h2 className="mt-1 text-xl font-semibold text-cv-text">{activeProject.name}</h2>
          <p className="mt-1 text-xs text-cv-muted">
            Complexity hotspots, function size, and heuristic maintainability index (0–100).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadQuality()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-cv-border bg-cv-bg-secondary px-3.5 py-2 text-xs text-cv-text"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="cv-card rounded-xl p-4">
          <p className="text-xs text-cv-muted">Files Analyzed</p>
          <p className="mt-1 text-2xl font-semibold text-cv-text">{report?.files_analyzed ?? 0}</p>
        </div>
        <div className="cv-card rounded-xl p-4">
          <p className="text-xs text-cv-muted">Total Lines</p>
          <p className="mt-1 text-2xl font-semibold text-cv-text">{report?.total_lines ?? 0}</p>
        </div>
        <div className="cv-card rounded-xl p-4">
          <p className="text-xs text-cv-muted">Avg Maintainability</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-300">
            {report?.avg_maintainability ?? "—"}
          </p>
        </div>
        <div className="cv-card rounded-xl p-4">
          <p className="text-xs text-cv-muted">Avg Complexity</p>
          <p className="mt-1 text-2xl font-semibold text-cv-primary">
            {report?.avg_complexity ?? "—"}
          </p>
        </div>
      </div>

      {report && report.files.length > 0 ? (
        <div className="cv-card overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-cv-border bg-cv-bg-secondary/60 text-[11px] uppercase tracking-wider text-cv-muted">
              <tr>
                <th className="px-4 py-3">File</th>
                <th className="px-4 py-3">Language</th>
                <th className="px-4 py-3 text-right">Lines</th>
                <th className="px-4 py-3 text-right">Functions</th>
                <th className="px-4 py-3 text-right">Complexity</th>
                <th className="px-4 py-3 text-right">Maintainability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cv-border/60">
              {report.files.map((f) => (
                <tr key={f.file_id} className="hover:bg-cv-surface/50">
                  <td className="px-4 py-3 font-mono text-[11px] text-cv-text">{f.relative_path}</td>
                  <td className="px-4 py-3 text-cv-muted">{f.language}</td>
                  <td className="px-4 py-3 text-right font-mono text-cv-muted">{f.line_count}</td>
                  <td className="px-4 py-3 text-right font-mono text-cv-muted">{f.function_count}</td>
                  <td className="px-4 py-3 text-right font-mono text-cv-primary">{f.complexity_score}</td>
                  <td className="px-4 py-3 text-right font-mono">
                    <span
                      className={
                        f.maintainability_index >= 75
                          ? "text-emerald-300"
                          : f.maintainability_index >= 50
                            ? "text-amber-300"
                            : "text-red-300"
                      }
                    >
                      {f.maintainability_index}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="cv-card rounded-2xl border-dashed p-10 text-center">
          <Gauge className="mx-auto h-8 w-8 text-cv-muted/70" />
          <p className="mt-3 text-sm font-medium text-cv-text">
            No quality metrics yet. Upload a repository in Code Explorer.
          </p>
        </div>
      )}
    </div>
  );
}
