import Link from "next/link";
import { FolderGit2, GitBranch, Lock, UploadCloud } from "lucide-react";

export default function ProjectsPage() {
  return (
    <div className="space-y-6">
      <div className="cv-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cv-cyan">
            Workspace Shell · Phase 1
          </p>
          <h2 className="mt-1 text-xl font-semibold text-cv-text">Projects</h2>
          <p className="mt-1 text-sm text-cv-muted">
            Full project CRUD and session-based user authentication are
            scheduled for Phase 2.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-cv-border bg-cv-bg-secondary px-3 py-2 text-xs text-cv-muted">
          <Lock className="h-3.5 w-3.5 text-cv-secondary" />
          <span>Auth required in Phase 2</span>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="cv-card rounded-2xl p-6">
          <UploadCloud className="h-6 w-6 text-cv-primary" />
          <h3 className="mt-4 text-sm font-semibold text-cv-text">
            ZIP Repository Upload
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-cv-muted">
            Hardened archive extraction with path-traversal and archive-bomb
            protection. Planned for Phase 3.
          </p>
        </div>

        <div className="cv-card rounded-2xl p-6">
          <GitBranch className="h-6 w-6 text-cv-cyan" />
          <h3 className="mt-4 text-sm font-semibold text-cv-text">
            GitHub Import
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-cv-muted">
            OAuth repository selection, branch inspection, and commit-aware
            sync. Planned for Phase 11.
          </p>
        </div>

        <div className="cv-card rounded-2xl p-6">
          <FolderGit2 className="h-6 w-6 text-cv-secondary" />
          <h3 className="mt-4 text-sm font-semibold text-cv-text">
            Local Desktop Folders
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-cv-muted">
            Scoped local directory scanning via Tauri 2 least-privilege
            permissions. Planned for Phase 12.
          </p>
        </div>
      </div>

      <div className="cv-card rounded-2xl border-dashed p-10 text-center">
        <FolderGit2 className="mx-auto h-8 w-8 text-cv-muted/70" />
        <p className="mt-3 text-sm font-medium text-cv-text">
          No projects created in this workspace yet
        </p>
        <p className="mx-auto mt-1 max-w-md text-xs text-cv-muted">
          The <code className="font-mono text-cv-cyan">projects</code> database
          table and Alembic migration are ready. Once you approve Phase 2, we
          will wire Argon2id authentication and full project management endpoints.
        </p>
        <Link
          href="/dashboard"
          className="mt-5 inline-flex items-center rounded-lg border border-cv-border bg-cv-bg-secondary px-4 py-2 text-xs font-medium text-cv-text transition hover:border-cv-primary/50"
        >
          Return to Overview
        </Link>
      </div>
    </div>
  );
}
