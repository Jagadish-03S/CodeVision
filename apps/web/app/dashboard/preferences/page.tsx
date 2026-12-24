"use client";

import { useEffect, useState } from "react";
import { Monitor, SlidersHorizontal } from "lucide-react";

export default function PreferencesPage() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="cv-card rounded-2xl p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-cv-text">
          <SlidersHorizontal className="h-4 w-4 text-cv-cyan" />
          <span>Workspace Preferences</span>
        </div>
        <p className="mt-1 text-xs text-cv-muted">
          Persistent user-scoped preferences will be synced to the{" "}
          <code className="font-mono text-cv-cyan">user_settings</code> table in
          Phase 2 once authentication is active.
        </p>

        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-cv-border bg-cv-bg/60 p-4">
            <div>
              <p className="text-sm font-medium text-cv-text">Color Theme</p>
              <p className="text-xs text-cv-muted">
                CodeVision dark intelligence palette (#080B14)
              </p>
            </div>
            <span className="rounded-md border border-cv-primary/40 bg-cv-primary/15 px-3 py-1 font-mono text-[11px] text-cv-primary">
              Dark (Default)
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-cv-border bg-cv-bg/60 p-4">
            <div>
              <p className="text-sm font-medium text-cv-text">
                3D Reduced Motion
              </p>
              <p className="text-xs text-cv-muted">
                System preference detected automatically for the Three.js landing
                scene.
              </p>
            </div>
            <span className="rounded-md border border-cv-border bg-cv-surface px-3 py-1 font-mono text-[11px] text-cv-muted">
              {reducedMotion ? "Reduced (2D fallback)" : "Full 3D"}
            </span>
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
      </div>
    </div>
  );
}
