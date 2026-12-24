"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import type {
  AIProviderResponse,
  AIProviderTestResponse,
  ProviderKey,
} from "@codevision/shared-types";
import { MotionCard, StatusPulse } from "@/components/ui/MotionPrimitives";
import { apiClient } from "@/lib/api";

const PROVIDER_ACCENTS: Record<
  ProviderKey,
  { color: string; badge: string; icon: React.ComponentType<{ className?: string }> }
> = {
  openai: {
    color: "from-emerald-500/20 to-cv-primary/10",
    badge: "text-emerald-300 border-emerald-500/35 bg-emerald-500/10",
    icon: Sparkles,
  },
  gemini: {
    color: "from-cv-primary/25 to-cv-cyan/15",
    badge: "text-cv-cyan border-cv-cyan/35 bg-cv-cyan/10",
    icon: Bot,
  },
  anthropic: {
    color: "from-cv-secondary/25 to-amber-500/10",
    badge: "text-cv-secondary border-cv-secondary/35 bg-cv-secondary/10",
    icon: ShieldCheck,
  },
  ollama: {
    color: "from-cv-cyan/20 to-cv-surface",
    badge: "text-cv-primary border-cv-primary/35 bg-cv-primary/10",
    icon: Cpu,
  },
};

export default function AISettingsPage() {
  const [providers, setProviders] = useState<AIProviderResponse[]>([]);
  const [modalKey, setModalKey] = useState<ProviderKey | null>(null);

  const [apiKeyInput, setApiKeyInput] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [baseUrlInput, setBaseUrlInput] = useState("");
  const [modelInput, setModelInput] = useState("");
  const [isEnabled, setIsEnabled] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingKey, setTestingKey] = useState<ProviderKey | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [testResult, setTestResult] = useState<AIProviderTestResponse | null>(null);

  const loadProviders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.getAIProviders();
      setProviders(data);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load AI providers.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProviders();
  }, [loadProviders]);

  const activeProvider = providers.find((p) => p.provider_key === modalKey) ?? null;

  const openConfigModal = (provider: AIProviderResponse) => {
    setModalKey(provider.provider_key);
    setBaseUrlInput(provider.base_url);
    setModelInput(provider.default_model ?? provider.available_models[0]?.model_id ?? "");
    setIsEnabled(provider.is_enabled);
    setApiKeyInput("");
    setShowKey(false);
    setFeedback(null);
    setTestResult(null);
  };

  const handleSave = async (clearKey = false) => {
    if (!activeProvider) return;
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await apiClient.configureAIProvider({
        provider_key: activeProvider.provider_key,
        base_url: baseUrlInput.trim() || undefined,
        api_key: !clearKey && apiKeyInput.trim() ? apiKeyInput.trim() : undefined,
        default_model: modelInput.trim() || undefined,
        is_enabled: isEnabled,
        clear_api_key: clearKey,
      });
      setProviders((prev) =>
        prev.map((p) => (p.provider_key === updated.provider_key ? updated : p)),
      );
      setApiKeyInput("");
      setShowKey(false);
      setFeedback({
        type: "success",
        text: clearKey
          ? `Removed stored API key for ${updated.display_name}.`
          : `Saved ${updated.display_name} configuration securely (Fernet encrypted at rest).`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not save configuration.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (provider: AIProviderResponse, inline = false) => {
    setTestingKey(provider.provider_key);
    if (!inline) {
      setTestResult(null);
      setFeedback(null);
    }
    try {
      const result = await apiClient.testAIProvider({
        provider_key: provider.provider_key,
        base_url: !inline && baseUrlInput.trim() ? baseUrlInput.trim() : undefined,
        api_key: !inline && apiKeyInput.trim() ? apiKeyInput.trim() : undefined,
        default_model: !inline && modelInput.trim() ? modelInput.trim() : undefined,
      });
      setTestResult(result);
      setProviders((prev) =>
        prev.map((p) =>
          p.provider_key === result.provider_key
            ? {
                ...p,
                last_test_status: result.status,
                last_test_message: result.message,
                last_tested_at: result.tested_at,
              }
            : p,
        ),
      );
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Connection test failed.",
      });
    } finally {
      setTestingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="cv-card flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cv-cyan">
            Multi-AI Infrastructure
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-cv-text">
            AI Provider Settings
          </h2>
          <p className="mt-1 text-sm text-cv-muted">
            Configure cloud or local AI engines. Credentials are encrypted with
            Fernet before storage and never returned to the browser.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-cv-primary/35 bg-cv-primary/10 px-3.5 py-2 text-xs text-cv-primary">
          <ShieldCheck className="h-4 w-4" />
          <span>Live Validation Only</span>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-48 rounded-2xl cv-skeleton" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {providers.map((provider, idx) => {
            const accent = PROVIDER_ACCENTS[provider.provider_key];
            const Icon = accent.icon;
            const isTestingThis = testingKey === provider.provider_key;

            return (
              <MotionCard
                key={provider.provider_key}
                delay={idx * 0.05}
                className="flex flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl border border-cv-border bg-gradient-to-br ${accent.color}`}
                      >
                        <Icon className="h-5 w-5 text-cv-text" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-cv-text">
                          {provider.display_name}
                        </h3>
                        <p className="font-mono text-[10px] text-cv-muted">
                          {provider.default_model ?? "No model selected"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${
                        provider.last_test_status === "connected"
                          ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                          : provider.last_test_status === "failed"
                            ? "border-red-500/35 bg-red-500/10 text-red-300"
                            : "border-cv-border bg-cv-bg-secondary text-cv-muted"
                      }`}
                    >
                      {provider.last_test_status === "connected" && (
                        <StatusPulse tone="emerald" />
                      )}
                      {provider.last_test_status}
                    </span>
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-cv-muted">
                    {provider.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[10px]">
                    <span className="rounded-md border border-cv-border bg-cv-bg/70 px-2.5 py-1 text-cv-muted">
                      {provider.has_api_key
                        ? `Key: ${provider.api_key_mask}`
                        : provider.requires_api_key
                          ? "No API key stored"
                          : "Local · no key needed"}
                    </span>
                    <span
                      className={`rounded-md border px-2.5 py-1 ${
                        provider.is_enabled
                          ? accent.badge
                          : "border-cv-border bg-cv-bg/70 text-cv-muted"
                      }`}
                    >
                      {provider.is_enabled ? "Enabled" : "Disabled"}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-cv-border/60 pt-4">
                  <button
                    type="button"
                    disabled={isTestingThis}
                    onClick={() => void handleTest(provider, true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cv-border bg-cv-bg-secondary px-3.5 py-2 text-xs font-medium text-cv-text transition hover:border-cv-cyan/50 disabled:opacity-60"
                  >
                    {isTestingThis ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <PlugZap className="h-3.5 w-3.5 text-cv-cyan" />
                    )}
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => openConfigModal(provider)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-cv-primary px-4 py-2 text-xs font-semibold text-white shadow-glow-sm transition hover:bg-cv-primary/90"
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    Configure
                  </button>
                </div>
              </MotionCard>
            );
          })}
        </div>
      )}

      {/* Inline quick-test toast */}
      {!modalKey && testResult && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl border p-4 text-xs ${
            testResult.connected
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-100"
              : "border-red-500/40 bg-red-500/10 text-red-100"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-semibold">
              {testResult.connected ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <XCircle className="h-4 w-4 text-red-400" />
              )}
              {testResult.provider_key.toUpperCase()} — {testResult.message}
            </span>
            <button
              type="button"
              onClick={() => setTestResult(null)}
              className="opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}

      {/* Animated Configuration Modal */}
      <AnimatePresence>
        {activeProvider && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="cv-panel w-full max-w-lg rounded-3xl p-6 shadow-card"
            >
              <div className="flex items-center justify-between border-b border-cv-border pb-4">
                <div>
                  <h3 className="text-lg font-semibold text-cv-text">
                    Configure {activeProvider.display_name}
                  </h3>
                  <p className="font-mono text-[11px] text-cv-cyan">
                    {activeProvider.provider_key}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalKey(null)}
                  className="rounded-lg p-1.5 text-cv-muted hover:bg-cv-surface hover:text-cv-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                {!activeProvider.storage_available && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-100">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>Database storage unavailable. Connect DB before saving.</span>
                  </div>
                )}

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-cv-border bg-cv-bg/60 px-4 py-3 text-xs text-cv-text">
                  <span>Enable this provider for routing &amp; chat</span>
                  <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={(e) => setIsEnabled(e.target.checked)}
                    className="h-4 w-4 accent-cv-primary"
                  />
                </label>

                <div>
                  <label className="mb-1.5 flex items-center justify-between text-xs font-medium text-cv-text">
                    <span className="inline-flex items-center gap-1.5">
                      <KeyRound className="h-3.5 w-3.5 text-cv-cyan" />
                      API Key
                    </span>
                    {activeProvider.has_api_key && (
                      <span className="font-mono text-[10px] text-emerald-300">
                        Stored: {activeProvider.api_key_mask}
                      </span>
                    )}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        type={showKey ? "text" : "password"}
                        value={apiKeyInput}
                        onChange={(e) => setApiKeyInput(e.target.value)}
                        autoComplete="off"
                        placeholder={
                          activeProvider.has_api_key
                            ? "Enter new key to replace..."
                            : "Paste API key..."
                        }
                        className="w-full rounded-xl border border-cv-border bg-cv-bg px-3.5 py-2.5 pr-10 font-mono text-xs text-cv-text focus:border-cv-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-cv-muted hover:text-cv-text"
                      >
                        {showKey ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {activeProvider.has_api_key && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleSave(true)}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-500/40 bg-red-500/10 px-3 text-xs text-red-200 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-cv-text">
                    Base URL
                  </label>
                  <input
                    type="url"
                    value={baseUrlInput}
                    onChange={(e) => setBaseUrlInput(e.target.value)}
                    className="w-full rounded-xl border border-cv-border bg-cv-bg px-3.5 py-2.5 font-mono text-xs text-cv-text focus:border-cv-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-cv-text">
                    Default Model
                  </label>
                  <select
                    value={modelInput}
                    onChange={(e) => setModelInput(e.target.value)}
                    className="w-full rounded-xl border border-cv-border bg-cv-bg px-3.5 py-2.5 text-xs text-cv-text focus:border-cv-primary focus:outline-none"
                  >
                    {activeProvider.available_models.map((m) => (
                      <option key={m.model_id} value={m.model_id}>
                        {m.display_name} ({m.model_id})
                      </option>
                    ))}
                  </select>
                </div>

                {feedback && (
                  <div
                    className={`rounded-xl border p-3 text-xs ${
                      feedback.type === "success"
                        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                        : "border-red-500/35 bg-red-500/10 text-red-200"
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {testResult && (
                  <div
                    className={`rounded-xl border p-3 text-xs ${
                      testResult.connected
                        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                        : "border-red-500/35 bg-red-500/10 text-red-200"
                    }`}
                  >
                    {testResult.message}
                  </div>
                )}
              </div>

              <div className="mt-6 flex justify-end gap-2.5 border-t border-cv-border pt-4">
                <button
                  type="button"
                  disabled={testingKey === activeProvider.provider_key}
                  onClick={() => void handleTest(activeProvider, false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cv-border bg-cv-bg-secondary px-4 py-2 text-xs font-medium text-cv-text hover:border-cv-cyan/50"
                >
                  <PlugZap className="h-3.5 w-3.5 text-cv-cyan" />
                  Test Connection
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cv-primary px-5 py-2 text-xs font-semibold text-white shadow-glow-sm hover:bg-cv-primary/90 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
