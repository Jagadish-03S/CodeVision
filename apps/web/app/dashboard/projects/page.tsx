"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  FolderGit2,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type {
  ProjectResponse,
  ProjectSourceType,
} from "@codevision/shared-types";
import { useAuth } from "@/components/auth/AuthContext";
import { apiClient } from "@/lib/api";

const LANGUAGES = [
  "",
  "TypeScript",
  "JavaScript",
  "Python",
  "Java",
  "C#",
  "C++",
  "C",
  "Go",
  "Rust",
  "PHP",
  "Ruby",
  "Kotlin",
  "Swift",
  "Dart",
  "SQL",
];

export default function ProjectsPage() {
  const {
    user,
    loading,
    projects,
    activeProjectId,
    setActiveProjectId,
    refreshProjects,
  } = useAuth();

  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectResponse | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [primaryLanguage, setPrimaryLanguage] = useState("");
  const [sourceType, setSourceType] = useState<ProjectSourceType>("empty");

  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const openCreateModal = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setPrimaryLanguage("");
    setSourceType("empty");
    setFeedback(null);
    setModalOpen(true);
  };

  const openEditModal = (project: ProjectResponse) => {
    setEditing(project);
    setName(project.name);
    setDescription(project.description ?? "");
    setPrimaryLanguage(project.primary_language ?? "");
    setSourceType((project.source_type as ProjectSourceType) || "empty");
    setFeedback(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      if (editing) {
        await apiClient.updateProject(editing.id, {
          name: name.trim(),
          description: description.trim(),
          primary_language: primaryLanguage.trim(),
        });
        setFeedback({ type: "success", text: `Updated "${name.trim()}".` });
      } else {
        const created = await apiClient.createProject({
          name: name.trim(),
          description: description.trim() || undefined,
          primary_language: primaryLanguage.trim() || undefined,
          source_type: sourceType,
        });
        setActiveProjectId(created.id);
        setFeedback({ type: "success", text: `Created "${created.name}".` });
      }
      await refreshProjects();
      setModalOpen(false);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Operation failed.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (project: ProjectResponse) => {
    setDeletingId(project.id);
    setFeedback(null);
    try {
      await apiClient.deleteProject(project.id);
      await refreshProjects();
      setFeedback({ type: "success", text: `Deleted "${project.name}".` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Delete failed.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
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
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-cv-primary/35 bg-cv-primary/10 text-cv-primary">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-cv-text">
            Sign in to manage projects
          </h2>
          <p className="mt-2 text-sm text-cv-muted">
            Projects are strictly isolated per user account. Sign in or create an
            account to create, edit, and organize your repositories.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cv-primary/90"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-lg border border-cv-border bg-cv-bg-secondary px-5 py-2.5 text-sm font-medium text-cv-text transition hover:border-cv-primary/50"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filtered = query.trim()
    ? projects.filter((p) =>
        p.name.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : projects;

  return (
    <div className="space-y-6">
      <div className="cv-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cv-cyan">
            Private Workspace · Phase 2
          </p>
          <h2 className="mt-1 text-xl font-semibold text-cv-text">Projects</h2>
          <p className="mt-1 text-sm text-cv-muted">
            Manage your projects securely. Repository ZIP upload arrives in Phase
            3.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-cv-primary px-4 py-2.5 text-xs font-semibold text-white shadow-glow transition hover:bg-cv-primary/90"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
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

      {/* Search */}
      {projects.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cv-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter projects..."
            className="w-full rounded-lg border border-cv-border bg-cv-surface/70 py-2 pl-9 pr-3 text-xs text-cv-text placeholder:text-cv-muted/60 focus:border-cv-primary focus:outline-none"
          />
        </div>
      )}

      {/* Project Grid */}
      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((proj) => {
            const isActive = proj.id === activeProjectId;
            return (
              <div
                key={proj.id}
                className={`cv-card flex flex-col justify-between rounded-2xl p-5 transition ${
                  isActive
                    ? "border-cv-primary/60 shadow-glow"
                    : "hover:border-cv-primary/35"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveProjectId(proj.id)}
                      className="text-left"
                    >
                      <h3 className="text-base font-semibold text-cv-text hover:text-cv-cyan">
                        {proj.name}
                      </h3>
                      <p className="font-mono text-[10px] text-cv-muted">
                        /{proj.slug}
                      </p>
                    </button>
                    {isActive && (
                      <span className="rounded-full bg-cv-cyan/15 px-2 py-0.5 font-mono text-[10px] text-cv-cyan">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="mt-3 line-clamp-2 text-xs text-cv-muted">
                    {proj.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-cv-border/60 pt-3">
                  <span className="rounded border border-cv-border bg-cv-bg-secondary px-2 py-0.5 font-mono text-[10px] text-cv-muted">
                    {proj.primary_language || "Unspecified"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Edit ${proj.name}`}
                      onClick={() => openEditModal(proj)}
                      className="rounded-lg p-1.5 text-cv-muted hover:bg-cv-surface hover:text-cv-text"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${proj.name}`}
                      disabled={deletingId === proj.id}
                      onClick={() => void handleDelete(proj)}
                      className="rounded-lg p-1.5 text-cv-muted hover:bg-red-500/15 hover:text-red-300 disabled:opacity-50"
                    >
                      {deletingId === proj.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="cv-card rounded-2xl border-dashed p-12 text-center">
          <FolderGit2 className="mx-auto h-8 w-8 text-cv-muted/70" />
          <p className="mt-3 text-sm font-medium text-cv-text">
            {query.trim()
              ? "No matching projects"
              : "No projects yet"}
          </p>
          <p className="mt-1 text-xs text-cv-muted">
            {query.trim()
              ? "Try a different search filter."
              : "Create your first project to organize repositories and analysis runs."}
          </p>
          {!query.trim() && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cv-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-cv-primary/90"
            >
              <Plus className="h-3.5 w-3.5" />
              Create First Project
            </button>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="cv-card w-full max-w-md rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-cv-border/70 pb-3">
              <h3 className="text-base font-semibold text-cv-text">
                {editing ? "Edit Project" : "New Project"}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-cv-muted hover:text-cv-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-cv-text">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. billing-service"
                  className="w-full rounded-lg border border-cv-border bg-cv-bg px-3 py-2 text-xs text-cv-text focus:border-cv-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-cv-text">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional summary of this codebase..."
                  className="w-full rounded-lg border border-cv-border bg-cv-bg px-3 py-2 text-xs text-cv-text focus:border-cv-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-cv-text">
                  Primary Language
                </label>
                <select
                  value={primaryLanguage}
                  onChange={(e) => setPrimaryLanguage(e.target.value)}
                  className="w-full rounded-lg border border-cv-border bg-cv-bg px-3 py-2 text-xs text-cv-text focus:border-cv-primary focus:outline-none"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang || "none"} value={lang}>
                      {lang || "Select later (auto-detect in Phase 3)"}
                    </option>
                  ))}
                </select>
              </div>

              {!editing && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-cv-text">
                    Source Type
                  </label>
                  <select
                    value={sourceType}
                    onChange={(e) =>
                      setSourceType(e.target.value as ProjectSourceType)
                    }
                    className="w-full rounded-lg border border-cv-border bg-cv-bg px-3 py-2 text-xs text-cv-text focus:border-cv-primary focus:outline-none"
                  >
                    <option value="empty">Empty workspace</option>
                    <option value="zip">ZIP archive (upload in Phase 3)</option>
                    <option value="github">GitHub (OAuth in Phase 11)</option>
                    <option value="local">Local folder (Tauri in Phase 12)</option>
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-cv-border/70 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-cv-border px-3.5 py-2 text-xs text-cv-muted hover:text-cv-text"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-cv-primary px-4 py-2 text-xs font-semibold text-white hover:bg-cv-primary/90 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {editing ? "Save Changes" : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
