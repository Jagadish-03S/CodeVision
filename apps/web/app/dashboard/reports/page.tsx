"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, FileBarChart2, FolderOpen, Loader2, Lock } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { apiClient } from "@/lib/api";

export default function ReportsPage() {
  const { user, loading: authLoading, activeProjectId, projects } = useAuth();
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;
  const [preview, setPreview] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleExport = async (format: "markdown" | "json") => {
    if (!activeProjectId) return;
    setLoading(true);
    try {
      const data = await apiClient.exportReport(activeProjectId, format);
      const text =
        format === "markdown"
          ? (data.content ?? "")
          : JSON.stringify(data, null, 2);
      setPreview(text);

      const blob = new Blob([text], {
        type: format === "markdown" ? "text/markdown" : "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${activeProject?.slug ?? "codevision"}-report.${format === "markdown" ? "md" : "json"}`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return <div className="flex items-center justify-center py-20 text-sm text-cv-muted"><Loader2 className="mr-2 h-4 w-4 animate-spin text-cv-primary" />Checking session...</div>;
  }
  if (!user) {
    return <div className="mx-auto max-w-xl py-10"><div className="cv-card rounded-2xl p-8 text-center"><Lock className="mx-auto h-8 w-8 text-cv-primary" /><h2 className="mt-4 text-xl font-semibold text-cv-text">Sign in to export reports</h2><Link href="/login" className="mt-6 inline-flex rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white">Sign In</Link></div></div>;
  }
  if (!activeProject) {
    return <div className="mx-auto max-w-xl py-10"><div className="cv-card rounded-2xl p-8 text-center"><FolderOpen className="mx-auto h-8 w-8 text-cv-cyan" /><h2 className="mt-4 text-xl font-semibold text-cv-text">Select a project first</h2><Link href="/dashboard/projects" className="mt-6 inline-flex rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white">Go to Projects</Link></div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="cv-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cv-cyan">Exportable Reports · Phase 9</p>
          <h2 className="mt-1 text-xl font-semibold text-cv-text">{activeProject.name}</h2>
          <p className="mt-1 text-xs text-cv-muted">Download combined code quality, bug detective, and security snapshot reports.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" disabled={loading} onClick={() => void handleExport("markdown")} className="inline-flex items-center gap-2 rounded-lg bg-cv-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">
            <Download className="h-3.5 w-3.5" />Export Markdown
          </button>
          <button type="button" disabled={loading} onClick={() => void handleExport("json")} className="inline-flex items-center gap-2 rounded-lg border border-cv-border bg-cv-bg-secondary px-4 py-2 text-xs text-cv-text disabled:opacity-60">
            <Download className="h-3.5 w-3.5" />Export JSON
          </button>
        </div>
      </div>

      {preview ? (
        <div className="cv-card rounded-2xl p-5">
          <pre className="max-h-[540px] overflow-auto rounded-xl border border-cv-border bg-cv-bg p-4 font-mono text-xs text-cv-text/95">
            {preview}
          </pre>
        </div>
      ) : (
        <div className="cv-card rounded-2xl border-dashed p-10 text-center">
          <FileBarChart2 className="mx-auto h-8 w-8 text-cv-muted/70" />
          <p className="mt-3 text-sm font-medium text-cv-text">Choose Markdown or JSON above to generate and download a report.</p>
        </div>
      )}
    </div>
  );
}
