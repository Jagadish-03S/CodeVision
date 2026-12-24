"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Bot,
  Bug,
  Code2,
  FileBarChart2,
  FileText,
  FolderGit2,
  Gauge,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Network,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserCircle2,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/components/auth/AuthContext";
import { DASHBOARD_NAV_ITEMS } from "@/lib/navigation";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  projects: FolderGit2,
  explorer: Code2,
  assistant: Bot,
  architecture: Network,
  bugs: Bug,
  security: ShieldCheck,
  quality: Gauge,
  documentation: FileText,
  reports: FileBarChart2,
  "ai-settings": Settings,
  preferences: SlidersHorizontal,
};

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, projects, activeProjectId, setActiveProjectId, logout } =
    useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeItem =
    DASHBOARD_NAV_ITEMS.find((item) =>
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname.startsWith(item.href),
    ) ?? DASHBOARD_NAV_ITEMS[0];

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const renderNavLinks = () => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {DASHBOARD_NAV_ITEMS.map((item) => {
        const Icon = ICONS[item.id] ?? LayoutDashboard;
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.id}
            href={item.href}
            onClick={() => setSidebarOpen(false)}
            className={`group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive
                ? "border border-cv-primary/40 bg-cv-primary/15 text-cv-text"
                : "border border-transparent text-cv-muted hover:bg-cv-surface hover:text-cv-text"
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive
                    ? "text-cv-cyan"
                    : "text-cv-muted group-hover:text-cv-text"
                }`}
              />
              <span className="truncate">{item.label}</span>
            </span>
            {!item.available && (
              <span className="ml-2 shrink-0 rounded bg-cv-bg-secondary px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-cv-muted/80">
                Soon
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-cv-bg text-cv-text">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-cv-border/80 bg-cv-bg-secondary/75 lg:flex">
        <div className="flex h-16 items-center border-b border-cv-border/70 px-5">
          <Logo href="/" />
        </div>
        {renderNavLinks()}
        <div className="border-t border-cv-border/70 p-4">
          <div className="rounded-xl border border-cv-border bg-cv-surface/60 p-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-cv-cyan">
              Build Stage
            </p>
            <p className="mt-1 text-xs font-medium text-cv-text">
              Phase 2 · Auth & Projects
            </p>
            <p className="mt-0.5 text-[11px] text-cv-muted">
              Repo ingestion starts in Phase 3.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-cv-border bg-cv-bg-secondary">
            <div className="flex h-16 items-center justify-between border-b border-cv-border/70 px-5">
              <Logo href="/" />
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-cv-muted hover:bg-cv-surface hover:text-cv-text"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-cv-border/70 bg-cv-bg/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-cv-border p-2 text-cv-muted hover:text-cv-text lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-cv-text sm:text-base">
                {activeItem.label}
              </h1>
              <p className="hidden truncate text-xs text-cv-muted sm:block">
                {activeItem.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Live Project Selector */}
            {user && projects.length > 0 ? (
              <div className="hidden items-center gap-2 rounded-lg border border-cv-border bg-cv-surface/70 px-2.5 py-1 text-xs sm:inline-flex">
                <FolderGit2 className="h-3.5 w-3.5 text-cv-primary" />
                <select
                  aria-label="Active project"
                  value={activeProjectId ?? ""}
                  onChange={(e) => setActiveProjectId(e.target.value || null)}
                  className="max-w-[160px] bg-transparent text-xs text-cv-text focus:outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id} className="bg-cv-bg">
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <Link
                href="/dashboard/projects"
                className="hidden items-center gap-2 rounded-lg border border-cv-border bg-cv-surface/70 px-3 py-1.5 text-xs text-cv-muted transition hover:border-cv-primary/40 hover:text-cv-text sm:inline-flex"
              >
                <FolderGit2 className="h-3.5 w-3.5 text-cv-primary" />
                <span>{user ? "Create project" : "Projects"}</span>
              </Link>
            )}

            <button
              type="button"
              title="Notifications (Phase 3+)"
              className="relative rounded-lg border border-cv-border bg-cv-surface/70 p-2 text-cv-muted transition hover:text-cv-text"
            >
              <Bell className="h-4 w-4" />
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 rounded-lg border border-cv-border bg-cv-surface/70 px-2.5 py-1.5 text-xs">
                  <UserCircle2 className="h-4 w-4 text-cv-cyan" />
                  <span className="hidden max-w-[120px] truncate text-cv-text sm:inline">
                    {user.display_name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-lg border border-cv-border bg-cv-surface/70 p-2 text-cv-muted transition hover:border-red-500/40 hover:text-red-300"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-lg border border-cv-primary/45 bg-cv-primary/15 px-3 py-1.5 text-xs font-medium text-cv-text transition hover:bg-cv-primary/25"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
