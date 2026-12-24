"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Download, FileText, FolderOpen, Loader2, Lock, RefreshCw } from "lucide-react";
import type { DocumentationResponse } from "@codevision/shared-types";
import { useAuth } from "@/components/auth/AuthContext";
import { apiClient } from "@/lib/api";

export default function DocumentationPage() {
  const { user, loading: authLoading, activeProjectId, projects } = useAuth();
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;
  const [doc, setDoc] = useState<DocumentationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadDoc = useCallback(async () => {
    if (!user || !activeProjectId) {
      setDoc(null);
      return;
    }
    setLoading(true);
    try {
      setDoc(await apiClient.generateDocumentation(activeProjectId));
    } finally {
      setLoading(false);
    }
  }, [user, activeProjectId]);

  useEffect(() => {
    void loadDoc();
  }, [loadDoc]);

  const handleCopy = async () => {
    if (!doc) return;
    await navigator.clipboard.writeText(doc.markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!doc) return;
    const blob = new Blob([doc.markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeProject?.slug ?? "codevision"}-README.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading) {
    return <div className="flex items-center justify-center py-20 text-sm text-cv-muted"><Loader2 className="mr-2 h-4 w-4 animate-spin text-cv-primary" />Checking session...</div>;
  }
  if (!user) {
    return <div className="mx-auto max-w-xl py-10"><div className="cv-card rounded-2xl p-8 text-center"><Lock className="mx-auto h-8 w-8 text-cv-primary" /><h2 className="mt-4 text-xl font-semibold text-cv-text">Sign in to generate documentation</h2><Link href="/login" className="mt-6 inline-flex rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white">Sign In</Link></div></div>;
  }
  if (!activeProject) {
    return <div className="mx-auto max-w-xl py-10"><div className="cv-card rounded-2xl p-8 text-center"><FolderOpen className="mx-auto h-8 w-8 text-cv-cyan" /><h2 className="mt-4 text-xl font-semibold text-cv-text">Select a project first</h2><Link href="/dashboard/projects" className="mt-6 inline-flex rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white">Go to Projects</Link></div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="cv-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cv-cyan">Documentation Generator · Phase 9</p>
          <h2 className="mt-1 text-xl font-semibold text-cv-text">{activeProject.name}</h2>
          <p className="mt-1 text-xs text-cv-muted">Generated directly from real scanned files, languages, symbols, and dependencies.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void loadDoc()} disabled={loading} className="inline-flex items-center gap-1.5 rounded-lg border border-cv-border bg-cv-bg-secondary px-3 py-2 text-xs text-cv-text"><RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />Regenerate</button>
          <button type="button" onClick={() => void handleCopy()} disabled={!doc} className="inline-flex items-center gap-1.5 rounded-lg border border-cv-border bg-cv-bg-secondary px-3 py-2 text-xs text-cv-text"><Copy className="h-3.5 w-3.5" />{copied ? "Copied!" : "Copy"}</button>
          <button type="button" onClick={handleDownload} disabled={!doc} className="inline-flex items-center gap-1.5 rounded-lg bg-cv-primary px-3.5 py-2 text-xs font-semibold text-white"><Download className="h-3.5 w-3.5" />Download README.md</button>
        </div>
      </div>

      <div className="cv-card rounded-2xl p-5">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-cv-text">
          <FileText className="h-4 w-4 text-cv-primary" />
          <span>Generated Markdown</span>
        </div>
        <pre className="max-h-[580px] overflow-auto rounded-xl border border-cv-border bg-cv-bg p-4 font-mono text-xs leading-relaxed text-cv-text/95">
          {doc?.markdown ?? "Generating..."}
        </pre>
      </div>
    </div>
  );
}
