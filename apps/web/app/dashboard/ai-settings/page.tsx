"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  Save,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import type {
  AIProviderResponse,
  AIProviderTestResponse,
  ProviderKey,
} from "@codevision/shared-types";
import { apiClient } from "@/lib/api";

export default function AISettingsPage() {
  const [providers, setProviders] = useState<AIProviderResponse[]>([]);
  const [selectedKey, setSelectedKey] = useState<ProviderKey>("openai");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [baseUrlInput, setBaseUrlInput] = useState("");
  const [modelInput, setModelInput] = useState("");
  const [isEnabled, setIsEnabled] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [testResult, setTestResult] = useState<AIProviderTestResponse | null>(
    null,
  );

  const syncForm = useCallback((provider: AIProviderResponse) => {
    setBaseUrlInput(provider.base_url);
    setModelInput(
      provider.default_model ?? provider.available_models[0]?.model_id ?? "",
    );
    setIsEnabled(provider.is_enabled);
    setApiKeyInput("");
    setShowKey(false);
    setTestResult(null);
    setFeedback(null);
  }, []);

  const loadProviders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.getAIProviders();
      setProviders(data);
      const current = data.find((p) => p.provider_key === selectedKey) ?? data[0];
      if (current) {
        setSelectedKey(current.provider_key);
        syncForm(current);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Failed to load AI providers from backend.",
      });
    } finally {
      setLoading(false);
    }
  }, [selectedKey, syncForm]);

  useEffect(() => {
    void loadProviders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeProvider = providers.find((p) => p.provider_key === selectedKey);

  const handleSelectProvider = (key: ProviderKey) => {
    setSelectedKey(key);
    const next = providers.find((p) => p.provider_key === key);
    if (next) syncForm(next);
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
        prev.map((p) =>
          p.provider_key === updated.provider_key ? updated : p,
        ),
      );
      setApiKeyInput("");
      setShowKey(false);
      setFeedback({
        type: "success",
        text: clearKey
          ? `Removed stored API key for ${updated.display_name}.`
          : `Saved ${updated.display_name} configuration securely. API keys are encrypted at rest and never returned in plaintext.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not save provider configuration.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!activeProvider) return;
    setTesting(true);
    setTestResult(null);
    setFeedback(null);
    try {
      const result = await apiClient.testAIProvider({
        provider_key: activeProvider.provider_key,
        base_url: baseUrlInput.trim() || undefined,
        api_key: apiKeyInput.trim() || undefined,
        default_model: modelInput.trim() || undefined,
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
        text:
          err instanceof Error
            ? err.message
            : "Connection test request failed.",
      });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-cv-muted">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-cv-primary" />
        Loading AI providers...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="cv-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cv-cyan">
            Multi-AI Architecture
          </p>
          <h2 className="mt-1 text-xl font-semibold text-cv-text">
            AI Provider Configuration
          </h2>
          <p className="mt-1 text-sm text-cv-muted">
            Configure cloud or local models. API keys are encrypted with Fernet
            before database storage and never returned to the browser.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-cv-primary/30 bg-cv-primary/10 px-3 py-1.5 text-xs text-cv-primary">
          <ShieldCheck className="h-4 w-4" />
          <span>Live Validation · No Simulated Tests</span>
        </div>
      </div>

      {/* Storage warning if DB is down */}
      {activeProvider && !activeProvider.storage_available && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-medium">Database storage is currently unavailable</p>
            <p className="mt-0.5 text-amber-100/80">
              You can still run live connection tests with a temporary key, but
              saving credentials requires a connected PostgreSQL database and{" "}
              <code className="font-mono">ENCRYPTION_KEY</code>.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Provider Selector */}
        <div className="space-y-3 lg:col-span-4">
          {providers.map((provider) => {
            const active = provider.provider_key === selectedKey;
            return (
              <button
                key={provider.provider_key}
                type="button"
                onClick={() => handleSelectProvider(provider.provider_key)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  active
                    ? "border-cv-primary/60 bg-cv-primary/12 shadow-glow"
                    : "border-cv-border bg-cv-surface/65 hover:border-cv-primary/35"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-cv-text">
                    {provider.display_name}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                      provider.last_test_status === "connected"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : provider.last_test_status === "failed"
                          ? "bg-red-500/15 text-red-300"
                          : "bg-cv-bg-secondary text-cv-muted"
                    }`}
                  >
                    {provider.last_test_status}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-cv-muted">
                  {provider.description}
                </p>
                <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-cv-muted">
                  <span>
                    {provider.has_api_key
                      ? `Key saved (${provider.api_key_mask ?? "masked"})`
                      : provider.requires_api_key
                        ? "No key saved"
                        : "Local endpoint (no key)"}
                  </span>
                  <span>{provider.is_enabled ? "Enabled" : "Disabled"}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Configuration Panel */}
        {activeProvider && (
          <div className="cv-card space-y-5 rounded-2xl p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cv-border/70 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-cv-text">
                  {activeProvider.display_name}
                </h3>
                <p className="text-xs text-cv-muted">
                  Provider ID:{" "}
                  <code className="font-mono text-cv-cyan">
                    {activeProvider.provider_key}
                  </code>
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-cv-text">
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-cv-border bg-cv-bg text-cv-primary accent-cv-primary"
                />
                Enable provider
              </label>
            </div>

            {/* API Key Input */}
            <div>
              <label className="mb-1.5 flex items-center justify-between text-xs font-medium text-cv-text">
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-cv-cyan" />
                  API Key
                  {activeProvider.requires_api_key ? "" : " (optional for Ollama)"}
                </span>
                {activeProvider.has_api_key && (
                  <span className="font-mono text-[11px] text-emerald-300">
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
                        ? "Enter a new key to replace stored key..."
                        : activeProvider.requires_api_key
                          ? `Enter your ${activeProvider.display_name} API key`
                          : "Optional token for secured Ollama proxies"
                    }
                    className="w-full rounded-lg border border-cv-border bg-cv-bg px-3.5 py-2.5 pr-10 font-mono text-xs text-cv-text placeholder:text-cv-muted/60 focus:border-cv-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showKey ? "Hide API key" : "Show API key"}
                    onClick={() => setShowKey((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-cv-muted hover:text-cv-text"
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
                    title="Clear stored API key"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200 transition hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-cv-muted">
                Keys are never stored in browser localStorage and never echoed
                back after saving.
              </p>
            </div>

            {/* Base URL */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-cv-text">
                Base URL
              </label>
              <input
                type="url"
                value={baseUrlInput}
                onChange={(e) => setBaseUrlInput(e.target.value)}
                placeholder={activeProvider.default_base_url}
                className="w-full rounded-lg border border-cv-border bg-cv-bg px-3.5 py-2.5 font-mono text-xs text-cv-text placeholder:text-cv-muted/60 focus:border-cv-primary focus:outline-none"
              />
            </div>

            {/* Model Selection */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-cv-text">
                Default Model
              </label>
              <select
                value={modelInput}
                onChange={(e) => setModelInput(e.target.value)}
                className="w-full rounded-lg border border-cv-border bg-cv-bg px-3.5 py-2.5 text-xs text-cv-text focus:border-cv-primary focus:outline-none"
              >
                {activeProvider.available_models.map((m) => (
                  <option key={m.model_id} value={m.model_id}>
                    {m.display_name} ({m.model_id})
                    {m.supports_embeddings ? " · Embeddings" : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Feedback Messages */}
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
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Live Connection Test Result */}
            {testResult && (
              <div
                className={`rounded-xl border p-4 text-xs ${
                  testResult.connected
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-100"
                    : "border-red-500/40 bg-red-500/10 text-red-100"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-semibold">
                    {testResult.connected ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-400" />
                    )}
                    {testResult.connected
                      ? "Connection verified"
                      : "Connection failed"}
                  </span>
                  {testResult.latency_ms !== null && (
                    <span className="font-mono text-[11px] opacity-80">
                      {testResult.latency_ms} ms
                    </span>
                  )}
                </div>
                <p className="mt-1.5 opacity-90">{testResult.message}</p>
                {testResult.discovered_models.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {testResult.discovered_models.slice(0, 8).map((m) => (
                      <span
                        key={m}
                        className="rounded border border-emerald-500/30 bg-cv-bg/70 px-2 py-0.5 font-mono text-[10px]"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-cv-border/70 pt-4">
              <button
                type="button"
                disabled={testing}
                onClick={() => void handleTest()}
                className="inline-flex items-center gap-2 rounded-lg border border-cv-border bg-cv-bg-secondary px-4 py-2.5 text-xs font-medium text-cv-text transition hover:border-cv-cyan/50 disabled:opacity-60"
              >
                {testing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <PlugZap className="h-3.5 w-3.5 text-cv-cyan" />
                )}
                Test Connection
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave(false)}
                className="inline-flex items-center gap-2 rounded-lg bg-cv-primary px-5 py-2.5 text-xs font-semibold text-white shadow-glow transition hover:bg-cv-primary/90 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save Configuration
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
