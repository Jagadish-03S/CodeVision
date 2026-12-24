"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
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
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserCircle2,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/components/auth/AuthContext";
import {
  AmbientBackground,
  PageTransition,
  StatusPulse,
} from "@/components/ui/MotionPrimitives";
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
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeItem =
    DASHBOARD_NAV_ITEMS.find((item) =>
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname.startsWith(item.href),
    ) ?? DASHBOARD_NAV_ITEMS[0];

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return DASHBOARD_NAV_ITEMS;
    return DASHBOARD_NAV_ITEMS.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4">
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
            title={isCollapsed ? item.label : undefined}
            onClick={() => setSidebarOpen(false)}
            className={`group relative flex items-center rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${
              isCollapsed ? "justify-center" : "justify-between"
            } ${
              isActive
                ? "text-cv-text"
                : "text-cv-muted hover:text-cv-text"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="cv-sidebar-active"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-xl border border-cv-primary/40 bg-gradient-to-r from-cv-primary/20 via-cv-primary/10 to-transparent shadow-glow-sm"
              />
            )}
            <span className="relative z-10 flex items-center gap-3 truncate">
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-all ${
                  isActive
                    ? "text-cv-cyan drop-shadow-[0_0_8px_rgba(56,217,232,0.55)]"
                    : "text-cv-muted group-hover:scale-105 group-hover:text-cv-text"
                }`}
              />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="relative flex min-h-screen bg-cv-bg text-cv-text">
      <AmbientBackground />

      {/* Desktop Collapsible Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 256 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 hidden shrink-0 flex-col border-r border-cv-border/80 bg-cv-bg-secondary/85 backdrop-blur-xl lg:flex"
      >
        <div
          className={`flex h-16 items-center border-b border-cv-border/70 ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <Logo href="/" compact={collapsed} />
          {!collapsed && (
            <button
              type="button"
              aria-label="Collapse sidebar"
              onClick={() => setCollapsed(true)}
              className="rounded-lg p-1.5 text-cv-muted transition hover:bg-cv-surface hover:text-cv-text"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {renderNavLinks(collapsed)}

        <div className="border-t border-cv-border/70 p-3">
          {collapsed ? (
            <button
              type="button"
              aria-label="Expand sidebar"
              onClick={() => setCollapsed(false)}
              className="flex w-full items-center justify-center rounded-xl border border-cv-border bg-cv-panel p-2.5 text-cv-muted transition hover:border-cv-primary/50 hover:text-cv-text"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            <div className="rounded-xl border border-cv-border bg-cv-panel/80 p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-cv-cyan">
                  Engine Status
                </span>
                <StatusPulse tone="emerald" />
              </div>
              <p className="mt-1.5 text-xs font-medium text-cv-text">
                CodeVision v0.1
              </p>
              <p className="mt-0.5 text-[11px] text-cv-muted">
                All 12 modules active
              </p>
            </div>
          )}
        </div>
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-cv-border bg-cv-bg-secondary"
            >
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
              {renderNavLinks(false)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Command Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-cv-border/75 bg-cv-bg/80 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-cv-border bg-cv-panel p-2 text-cv-muted hover:text-cv-text lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-semibold text-cv-text sm:text-base">
                  {activeItem.label}
                </h1>
                <span className="hidden rounded-full border border-cv-primary/30 bg-cv-primary/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-cv-cyan md:inline-block">
                  Workspace
                </span>
              </div>
              <p className="hidden truncate text-[11px] text-cv-muted sm:block">
                {activeItem.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden items-center gap-2 rounded-xl border border-cv-border bg-cv-panel/80 px-3 py-1.5 text-xs text-cv-muted transition hover:border-cv-primary/50 hover:text-cv-text md:inline-flex"
            >
              <Search className="h-3.5 w-3.5 text-cv-cyan" />
              <span>Search modules...</span>
              <kbd className="rounded border border-cv-border bg-cv-bg px-1.5 py-0.5 font-mono text-[10px]">
                Ctrl K
              </kbd>
            </button>

            {/* Active Project Selector */}
            {user && projects.length > 0 && (
              <div className="hidden items-center gap-2 rounded-xl border border-cv-border bg-cv-panel/80 px-2.5 py-1.5 text-xs sm:inline-flex">
                <FolderGit2 className="h-3.5 w-3.5 text-cv-primary" />
                <select
                  aria-label="Active project"
                  value={activeProjectId ?? ""}
                  onChange={(e) => setActiveProjectId(e.target.value || null)}
                  className="max-w-[140px] bg-transparent text-xs text-cv-text focus:outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id} className="bg-cv-bg">
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Link
              href="/dashboard/preferences"
              title="Theme & preferences"
              className="rounded-xl border border-cv-border bg-cv-panel/80 p-2 text-cv-muted transition hover:border-cv-primary/40 hover:text-cv-text"
            >
              <Palette className="h-4 w-4" />
            </Link>

            <button
              type="button"
              title="Notifications"
              className="relative rounded-xl border border-cv-border bg-cv-panel/80 p-2 text-cv-muted transition hover:border-cv-primary/40 hover:text-cv-text"
            >
              <Bell className="h-4 w-4" />
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 rounded-xl border border-cv-border bg-cv-panel/80 px-2.5 py-1.5 text-xs">
                  <UserCircle2 className="h-4 w-4 text-cv-cyan" />
                  <span className="hidden max-w-[110px] truncate text-cv-text sm:inline">
                    {user.display_name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-xl border border-cv-border bg-cv-panel/80 p-2 text-cv-muted transition hover:border-red-500/40 hover:text-red-300"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-cv-primary px-3.5 py-1.5 text-xs font-semibold text-white shadow-glow-sm transition hover:bg-cv-primary/90"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          <PageTransition key={pathname}>{children}</PageTransition>
        </main>
      </div>

      {/* Global Search Command Palette (Ctrl+K) */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-24 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -12 }}
              transition={{ duration: 0.18 }}
              className="cv-panel w-full max-w-lg overflow-hidden rounded-2xl shadow-card"
            >
              <div className="flex items-center gap-3 border-b border-cv-border px-4 py-3">
                <Search className="h-4 w-4 text-cv-cyan" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Jump to a CodeVision module..."
                  className="flex-1 bg-transparent text-sm text-cv-text placeholder:text-cv-muted focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="rounded-md p-1 text-cv-muted hover:text-cv-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto p-2">
                {searchResults.map((item) => {
                  const Icon = ICONS[item.id] ?? LayoutDashboard;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        router.push(item.href);
                        setSearchOpen(false);
                        setSearchQuery("");
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-cv-surface"
                    >
                      <Icon className="h-4 w-4 text-cv-primary" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-cv-text">
                          {item.label}
                        </p>
                        <p className="truncate text-[11px] text-cv-muted">
                          {item.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
                {searchResults.length === 0 && (
                  <p className="py-6 text-center text-xs text-cv-muted">
                    No matching modules found.
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
