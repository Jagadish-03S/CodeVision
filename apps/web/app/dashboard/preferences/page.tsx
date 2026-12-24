"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Loader2,
  Monitor,
  Save,
  SlidersHorizontal,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { apiClient } from "@/lib/api";

export default function PreferencesPage() {
  const { user, loading: authLoading } = useAuth();
  const [theme, setTheme] = useState("dark");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const sysReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!user) {
      setReducedMotion(sysReduced);
      return;
    }

    setLoadingSettings(true);
    apiClient
      .getSettings()
      .then((s) => {
        setTheme(s.theme);
        setReducedMotion(s.reduced_motion);
      })
      .catch(() => {
        setReducedMotion(sysReduced);
      })
      .finally(() => setLoadingSettings(false));
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setFeedback(null);
    try {
      await apiClient.updateSettings({
        theme,
        reduced_motion: reducedMotion,
      });
      setFeedback({
        type: "success",
        text: "Preferences saved to your account.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "Failed to save preferences.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="cv-card rounded-2xl p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-cv-text">
            <SlidersHorizontal className="h-4 w-4 text-cv-cyan" />
            <span>Workspace Preferences</span>
          </div>
          {!authLoading && !user && (
            <Link
              href="/login"
              className="text-xs font-medium text-cv-primary hover:underline"
            >
              Sign in to sync settings
            </Link>
          )}
        </div>
        <p className="mt-1 text-xs text-cv-muted">
          {user
            ? "Synced with your PostgreSQL user_settings record."
            : "Sign in to persist preferences across sessions."}
        </p>

        {loadingSettings ? (
          <div className="flex items-center py-8 text-xs text-cv-muted">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-cv-primary" />
            Loading saved preferences...
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-cv-border bg-cv-bg/60 p-4">
              <div>
                <p className="text-sm font-medium text-cv-text">Color Theme</p>
                <p className="text-xs text-cv-muted">
                  CodeVision dark intelligence palette (#080B14)
                </p>
              </div>
              <select
                value={theme}
                disabled={!user}
                onChange={(e) => setTheme(e.target.value)}
                className="rounded-md border border-cv-border bg-cv-surface px-3 py-1.5 font-mono text-[11px] text-cv-text disabled:opacity-60"
              >
                <option value="dark">Dark (Default)</option>
                <option value="system">System (Future)</option>
              </select>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-cv-border bg-cv-bg/60 p-4">
              <div>
                <p className="text-sm font-medium text-cv-text">
                  3D Reduced Motion
                </p>
                <p className="text-xs text-cv-muted">
                  Prefer static 2D fallbacks instead of animated Three.js scenes.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-cv-text">
                <input
                  type="checkbox"
                  disabled={!user}
                  checked={reducedMotion}
                  onChange={(e) => setReducedMotion(e.target.checked)}
                  className="h-4 w-4 accent-cv-primary disabled:opacity-60"
                />
                <span>{reducedMotion ? "Reduced" : "Full 3D"}</span>
              </label>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-cv-border bg-cv-bg/60 p-4">
              <div className="flex items-center gap-3">
                <Monitor className="h-5 w-5 text-cv-secondary" />
                <div>
                  <p className="text-sm font-medium text-cv-text">
                    Client Platform
                  </p>
                  <p className="text-xs text-cv-muted">
                    Running in Web mode. Tauri 2 Windows desktop packaging is
                    scheduled for Phase 12.
                  </p>
                </div>
              </div>
              <span className="rounded-md border border-cv-border bg-cv-surface px-3 py-1 font-mono text-[11px] text-cv-cyan">
                Web Client
              </span>
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-xl border p-3 text-xs ${
              feedback.type === "success"
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                : "border-red-500/35 bg-red-500/10 text-red-200"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 text-red-400" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {user && (
          <div className="mt-6 flex justify-end border-t border-cv-border/70 pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-2 rounded-lg bg-cv-primary px-4 py-2 text-xs font-semibold text-white hover:bg-cv-primary/90 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save Preferences
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
