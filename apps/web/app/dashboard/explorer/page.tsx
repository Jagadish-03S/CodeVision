"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  FileCode2,
  FolderOpen,
  Loader2,
  Lock,
  Search,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import type {
  ProjectFileContentResponse,
  ProjectFileResponse,
  RepositoryResponse,
} from "@codevision/shared-types";
import { useAuth } from "@/components/auth/AuthContext";
import { apiClient } from "@/lib/api";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ExplorerPage() {
  const { user, loading: authLoading, activeProjectId, projects } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [repos, setRepos] = useState<RepositoryResponse[]>([]);
  const [activeRepoId, setActiveRepoId] = useState<string | null>(null);
  const [files, setFiles] = useState<ProjectFileResponse[]>([]);
  const [search, setSearch] = useState("");
  const [langFilter, setLangFilter] = useState("");
  const [selectedFile, setSelectedFile] =
    useState<ProjectFileContentResponse | null>(null);

  const [uploading, setUploading] = useState(false);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [loadingContent, setLoadingContent] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;
  const activeRepo = repos.find((r) => r.id === activeRepoId) ?? null;

  const loadRepos = useCallback(async () => {
    if (!user || !activeProjectId) {
      setRepos([]);
      setActiveRepoId(null);
      return;
    }
    try {
      const list = await apiClient.listProjectRepositories(activeProjectId);
      setRepos(list);
      setActiveRepoId((prev) =>
        prev && list.some((r) => r.id === prev) ? prev : (list[0]?.id ?? null),
      );
    } catch {
      setRepos([]);
      setActiveRepoId(null);
    }
  }, [user, activeProjectId]);

  const loadFiles = useCallback(async () => {
    if (!activeRepoId) {
      setFiles([]);
      setSelectedFile(null);
      return;
    }
    setLoadingFiles(true);
    try {
      const list = await apiClient.listRepositoryFiles(activeRepoId, {
        q: search,
        language: langFilter,
      });
      setFiles(list);
    } catch {
      setFiles([]);
    } finally {
      setLoadingFiles(false);
    }
  }, [activeRepoId, search, langFilter]);

  useEffect(() => {
    void loadRepos();
  }, [loadRepos]);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const handleUpload = async (file: File | undefined) => {
    if (!file || !activeProjectId) return;
    if (!file.name.toLowerCase().endsWith(".zip")) {
      setFeedback({ type: "error", text: "Please select a .zip archive file." });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const created = await apiClient.uploadRepositoryZip(
        activeProjectId,
        file,
      );
      setFeedback({
        type: "success",
        text: `Safely scanned "${created.name}" (${created.file_count} files, ${formatBytes(created.total_size_bytes)}).`,
      });
      await loadRepos();
      setActiveRepoId(created.id);
      setSelectedFile(null);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Repository upload failed.",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSelectFile = async (f: ProjectFileResponse) => {
    if (!activeRepoId) return;
    setLoadingContent(true);
    try {
      const content = await apiClient.getRepositoryFileContent(
        activeRepoId,
        f.id,
      );
      setSelectedFile(content);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not load file.",
      });
    } finally {
      setLoadingContent(false);
    }
  };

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
          <h2 className="mt-4 text-xl font-semibold text-cv-text">
            Sign in to explore repositories
          </h2>
          <p className="mt-2 text-sm text-cv-muted">
            Uploaded ZIP archives are isolated per account and never executed.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-lg border border-cv-border px-5 py-2.5 text-sm text-cv-text"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!activeProject) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="cv-card rounded-2xl p-8 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-cv-cyan" />
          <h2 className="mt-4 text-xl font-semibold text-cv-text">
            Select or create a project first
          </h2>
          <p className="mt-2 text-sm text-cv-muted">
            Code Explorer attaches uploaded ZIP repositories to a project.
          </p>
          <Link
            href="/dashboard/projects"
            className="mt-6 inline-flex rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white"
          >
            Go to Projects
          </Link>
        </div>
      </div>
    );
  }

  const languageEntries = activeRepo
    ? Object.entries(activeRepo.language_breakdown)
    : [];
  const totalLangFiles = languageEntries.reduce((acc, [, n]) => acc + n, 0);

  return (
    <div className="space-y-6">
      {/* Header + Safe ZIP Upload */}
      <div className="cv-card flex flex-col justify-between gap-4 rounded-2xl p-6 lg:flex-row lg:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cv-cyan">
            Code Explorer · Phase 3
          </p>
          <h2 className="mt-1 text-xl font-semibold text-cv-text">
            {activeProject.name}
          </h2>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-cv-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Static-only ZIP scan · path-traversal, symlink & archive-bomb protected
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {repos.length > 0 && (
            <select
              aria-label="Select uploaded repository"
              value={activeRepoId ?? ""}
              onChange={(e) => {
                setActiveRepoId(e.target.value);
                setSelectedFile(null);
              }}
              className="rounded-lg border border-cv-border bg-cv-bg px-3 py-2 text-xs text-cv-text"
            >
              {repos.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.file_count} files)
                </option>
              ))}
            </select>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".zip"
            className="hidden"
            onChange={(e) => void handleUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-cv-primary px-4 py-2 text-xs font-semibold text-white shadow-glow transition hover:bg-cv-primary/90 disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UploadCloud className="h-4 w-4" />
            )}
            {uploading ? "Scanning ZIP..." : "Upload Repository ZIP"}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
            feedback.type === "success"
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
              : "border-red-500/35 bg-red-500/10 text-red-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Language Breakdown */}
      {activeRepo && languageEntries.length > 0 && (
        <div className="cv-card rounded-2xl p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-cv-text">
              Detected Languages ({activeRepo.file_count} files ·{" "}
              {formatBytes(activeRepo.total_size_bytes)})
            </span>
            {langFilter && (
              <button
                type="button"
                onClick={() => setLangFilter("")}
                className="text-cv-cyan hover:underline"
              >
                Clear filter ({langFilter})
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {languageEntries.map(([lang, count]) => {
              const pct = totalLangFiles
                ? Math.round((count / totalLangFiles) * 100)
                : 0;
              const selected = langFilter === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLangFilter(selected ? "" : lang)}
                  className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] transition ${
                    selected
                      ? "border-cv-cyan bg-cv-cyan/15 text-cv-cyan"
                      : "border-cv-border bg-cv-bg-secondary text-cv-muted hover:text-cv-text"
                  }`}
                >
                  {lang} · {count} ({pct}%)
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* File Browser & Code Preview */}
      {activeRepo ? (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* File List */}
          <div className="cv-card flex max-h-[600px] flex-col rounded-2xl p-4 lg:col-span-4">
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cv-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search file path..."
                className="w-full rounded-lg border border-cv-border bg-cv-bg py-1.5 pl-8 pr-3 text-xs text-cv-text focus:border-cv-primary focus:outline-none"
              />
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto pr-1">
              {loadingFiles ? (
                <p className="py-6 text-center text-xs text-cv-muted">
                  Loading files...
                </p>
              ) : files.length === 0 ? (
                <p className="py-6 text-center text-xs text-cv-muted">
                  No files match filter.
                </p>
              ) : (
                files.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => void handleSelectFile(f)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                      selectedFile?.id === f.id
                        ? "bg-cv-primary/20 text-cv-text"
                        : "text-cv-muted hover:bg-cv-surface hover:text-cv-text"
                    }`}
                  >
                    <span className="truncate font-mono text-[11px]">
                      {f.relative_path}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] opacity-70">
                      {f.line_count}L
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Safe Code Viewer */}
          <div className="cv-card flex max-h-[600px] flex-col overflow-hidden rounded-2xl lg:col-span-8">
            <div className="flex items-center justify-between border-b border-cv-border/70 bg-cv-bg-secondary/60 px-4 py-3 text-xs">
              <span className="inline-flex items-center gap-2 truncate font-mono text-cv-text">
                <FileCode2 className="h-4 w-4 text-cv-cyan" />
                {selectedFile ? selectedFile.relative_path : "Select a file"}
              </span>
              {selectedFile && (
                <span className="shrink-0 font-mono text-[10px] text-cv-muted">
                  {selectedFile.language} · {selectedFile.line_count} lines ·{" "}
                  {formatBytes(selectedFile.size_bytes)}
                </span>
              )}
            </div>
            <div className="flex-1 overflow-auto bg-cv-bg p-4">
              {loadingContent ? (
                <div className="flex items-center justify-center py-12 text-xs text-cv-muted">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-cv-primary" />
                  Loading file...
                </div>
              ) : selectedFile ? (
                <>
                  {selectedFile.truncated && (
                    <p className="mb-3 rounded border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
                      Preview truncated at 256 KB for safety and performance.
                    </p>
                  )}
                  <pre className="whitespace-pre font-mono text-xs leading-relaxed text-cv-text/95">
                    {selectedFile.content}
                  </pre>
                </>
              ) : (
                <p className="py-12 text-center text-xs text-cv-muted">
                  Choose any file from the left tree to inspect its contents.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="cv-card rounded-2xl border-dashed p-12 text-center">
          <UploadCloud className="mx-auto h-9 w-9 text-cv-muted/70" />
          <p className="mt-3 text-sm font-medium text-cv-text">
            No repository uploaded for this project yet
          </p>
          <p className="mt-1 text-xs text-cv-muted">
            Upload a `.zip` repository archive to scan its file structure and
            detect programming languages safely.
          </p>
        </div>
      )}
    </div>
  );
}
