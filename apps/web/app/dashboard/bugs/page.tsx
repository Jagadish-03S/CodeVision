"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bug, FolderOpen, Loader2, Lock, RefreshCw } from "lucide-react";
import type { BugReportResponse } from "@codevision/shared-types";
import { useAuth } from "@/components/auth/AuthContext";
import { apiClient } from "@/lib/api";

export default function BugsPage() {
  const { user, loading: authLoading, activeProjectId, projects } = useAuth();
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const [report, setReport] = useState<BugReportResponse | null>(null);
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [loading, setLoading] = useState(false);

  const loadBugs = useCallback(async () => {
    if (!user || !activeProjectId) {
      setReport(null);
      return;
    }
    setLoading(true);
    try {
      const data = await apiClient.getBugFindings(activeProjectId);
      setReport(data);
    } finally {
      setLoading(false);
    }
  }, [user, activeProjectId]);

  useEffect(() => {
    void loadBugs();
  }, [loadBugs]);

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
          <h2 className="mt-4 text-xl font-semibold text-cv-text">Sign in to run Bug Detective</h2>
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

  const findings = (report?.findings ?? []).filter(
    (f) => severityFilter === "all" || f.severity === severityFilter,
  );

  return (
    <div className="space-y-6">
      <div className="cv-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cv-cyan">
            Bug Detective · Phase 8
          </p>
          <h2 className="mt-1 text-xl font-semibold text-cv-text">{activeProject.name}</h2>
          <p className="mt-1 text-xs text-cv-muted">
            Static AST & pattern analysis with severity, confidence, and file/line references.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadBugs()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-cv-border bg-cv-bg-secondary px-3.5 py-2 text-xs text-cv-text"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Re-scan
        </button>
      </div>

      {/* Counts */}
      <div className="grid gap-4 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setSeverityFilter("all")}
          className={`cv-card rounded-xl p-4 text-left ${severityFilter === "all" ? "border-cv-primary" : ""}`}
        >
          <p className="text-xs text-cv-muted">Total Findings</p>
          <p className="mt-1 text-2xl font-semibold text-cv-text">{report?.total ?? 0}</p>
        </button>
        <button
          type="button"
          onClick={() => setSeverityFilter("high")}
          className={`cv-card rounded-xl p-4 text-left ${severityFilter === "high" ? "border-red-500/60" : ""}`}
        >
          <p className="text-xs text-red-300">High Severity</p>
          <p className="mt-1 text-2xl font-semibold text-red-300">{report?.counts.high ?? 0}</p>
        </button>
        <button
          type="button"
          onClick={() => setSeverityFilter("medium")}
          className={`cv-card rounded-xl p-4 text-left ${severityFilter === "medium" ? "border-amber-500/60" : ""}`}
        >
          <p className="text-xs text-amber-300">Medium Severity</p>
          <p className="mt-1 text-2xl font-semibold text-amber-300">{report?.counts.medium ?? 0}</p>
        </button>
        <button
          type="button"
          onClick={() => setSeverityFilter("low")}
          className={`cv-card rounded-xl p-4 text-left ${severityFilter === "low" ? "border-cv-cyan/60" : ""}`}
        >
          <p className="text-xs text-cv-cyan">Low Severity</p>
          <p className="mt-1 text-2xl font-semibold text-cv-cyan">{report?.counts.low ?? 0}</p>
        </button>
      </div>

      {findings.length > 0 ? (
        <div className="space-y-3">
          {findings.map((f, idx) => (
            <div key={`${f.file_id}-${f.rule_id}-${f.line_number}-${idx}`} className="cv-card rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                      f.severity === "high"
                        ? "bg-red-500/15 text-red-300"
                        : f.severity === "medium"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-cv-cyan/15 text-cv-cyan"
                    }`}
                  >
                    {f.severity}
                  </span>
                  <span className="font-mono text-[10px] text-cv-muted">{f.rule_id}</span>
                  <span className="font-mono text-[10px] text-cv-muted">confidence: {f.confidence}</span>
                </div>
                <span className="font-mono text-[11px] text-cv-primary">
                  {f.relative_path}:L{f.line_number}
                </span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-cv-text">{f.title}</h3>
              <p className="mt-1 text-xs text-cv-muted">{f.explanation}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="cv-card rounded-2xl border-dashed p-10 text-center">
          <Bug className="mx-auto h-8 w-8 text-cv-muted/70" />
          <p className="mt-3 text-sm font-medium text-cv-text">
            {report?.repository_id ? "No findings matching this filter" : "Upload a repository in Code Explorer first"}
          </p>
        </div>
      )}
    </div>
  );
}
