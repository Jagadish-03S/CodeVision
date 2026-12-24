"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bot,
  FileCode2,
  FolderOpen,
  Loader2,
  Lock,
  MessageSquarePlus,
  Send,
  Settings,
} from "lucide-react";
import type {
  AIConversationResponse,
  AIMessageResponse,
  AIProviderResponse,
} from "@codevision/shared-types";
import { useAuth } from "@/components/auth/AuthContext";
import { apiClient } from "@/lib/api";

export default function AssistantPage() {
  const { user, loading: authLoading, activeProjectId, projects } = useAuth();
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const [providers, setProviders] = useState<AIProviderResponse[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [conversations, setConversations] = useState<AIConversationResponse[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AIMessageResponse[]>([]);
  const [input, setInput] = useState("");

  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProviders = useCallback(async () => {
    try {
      const list = await apiClient.getAIProviders();
      setProviders(list);
      const enabled = list.find((p) => p.is_enabled);
      if (enabled) setSelectedProvider(enabled.provider_key);
    } catch {
      setProviders([]);
    }
  }, []);

  const loadConversations = useCallback(async () => {
    if (!user || !activeProjectId) {
      setConversations([]);
      setActiveConvId(null);
      setMessages([]);
      return;
    }
    try {
      const list = await apiClient.listConversations(activeProjectId);
      setConversations(list);
    } catch {
      setConversations([]);
    }
  }, [user, activeProjectId]);

  useEffect(() => {
    void loadProviders();
  }, [loadProviders]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  const openConversation = async (convId: string) => {
    setActiveConvId(convId);
    setError(null);
    try {
      const msgs = await apiClient.listConversationMessages(convId);
      setMessages(msgs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load conversation.");
    }
  };

  const handleNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
    setError(null);
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeProjectId || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await apiClient.chatWithRepository({
        project_id: activeProjectId,
        conversation_id: activeConvId ?? undefined,
        message: input.trim(),
        provider_key: selectedProvider || undefined,
      });
      setActiveConvId(res.conversation.id);
      setMessages((prev) => [...prev, res.user_message, res.assistant_message]);
      setInput("");
      await loadConversations();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Chat request failed. Check your configured AI provider.",
      );
    } finally {
      setSending(false);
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
            Sign in to use the AI Assistant
          </h2>
          <p className="mt-2 text-sm text-cv-muted">
            Conversations are private and grounded in your indexed repositories.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login" className="rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white">
              Sign In
            </Link>
            <Link href="/register" className="rounded-lg border border-cv-border px-5 py-2.5 text-sm text-cv-text">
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
            Select a project first
          </h2>
          <p className="mt-2 text-sm text-cv-muted">
            The AI Assistant answers questions using the active project&apos;s uploaded repository context.
          </p>
          <Link href="/dashboard/projects" className="mt-6 inline-flex rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white">
            Go to Projects
          </Link>
        </div>
      </div>
    );
  }

  const enabledProviders = providers.filter((p) => p.is_enabled);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Conversations Sidebar */}
      <aside className="cv-card flex max-h-[680px] flex-col rounded-2xl p-4 lg:col-span-3">
        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cv-primary px-3 py-2 text-xs font-semibold text-white hover:bg-cv-primary/90"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          New Conversation
        </button>

        <div className="mt-4 flex-1 space-y-1.5 overflow-y-auto">
          {conversations.length === 0 ? (
            <p className="py-6 text-center text-xs text-cv-muted">
              No conversations yet for {activeProject.name}.
            </p>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => void openConversation(c.id)}
                className={`w-full rounded-lg px-3 py-2 text-left text-xs transition ${
                  activeConvId === c.id
                    ? "bg-cv-primary/20 text-cv-text"
                    : "text-cv-muted hover:bg-cv-surface hover:text-cv-text"
                }`}
              >
                <p className="truncate font-medium">{c.title}</p>
                <p className="mt-0.5 font-mono text-[9px] uppercase opacity-75">
                  {c.provider_key ?? "auto"}
                </p>
              </button>
            ))
          )}
        </div>
      </aside>

      {/* Chat Workspace */}
      <section className="cv-card flex h-[680px] flex-col overflow-hidden rounded-2xl lg:col-span-9">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cv-border/70 bg-cv-bg-secondary/60 px-5 py-3">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-cv-cyan" />
            <span className="text-sm font-semibold text-cv-text">
              {activeProject.name}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {enabledProviders.length > 0 ? (
              <select
                aria-label="Select AI provider"
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="rounded-lg border border-cv-border bg-cv-bg px-2.5 py-1 text-xs text-cv-text"
              >
                {enabledProviders.map((p) => (
                  <option key={p.provider_key} value={p.provider_key}>
                    {p.display_name} ({p.default_model})
                  </option>
                ))}
              </select>
            ) : (
              <Link
                href="/dashboard/ai-settings"
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-200 hover:bg-amber-500/20"
              >
                <Settings className="h-3.5 w-3.5" />
                Configure AI provider
              </Link>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Bot className="h-10 w-10 text-cv-primary/70" />
              <h3 className="mt-3 text-base font-semibold text-cv-text">
                Ask anything about {activeProject.name}
              </h3>
              <p className="mt-1 max-w-md text-xs text-cv-muted">
                Questions pull real source snippets and indexed symbols from your
                uploaded repository and cite exact file paths and line numbers.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "bg-cv-primary text-white"
                      : "border border-cv-border bg-cv-bg text-cv-text"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.role === "assistant" && m.citations.length > 0 && (
                    <div className="mt-3 border-t border-cv-border/60 pt-2">
                      <p className="mb-1.5 font-mono text-[9px] uppercase tracking-wider text-cv-cyan">
                        Referenced Code
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {m.citations.map((c, idx) => (
                          <span
                            key={`${c.file_id}-${idx}`}
                            className="inline-flex items-center gap-1 rounded border border-cv-border bg-cv-bg-secondary px-2 py-0.5 font-mono text-[10px] text-cv-muted"
                          >
                            <FileCode2 className="h-3 w-3 text-cv-primary" />
                            {c.relative_path}
                            {c.line_start ? `:L${c.line_start}` : ""}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {m.role === "assistant" && m.provider_key && (
                    <p className="mt-2 font-mono text-[9px] text-cv-muted/75">
                      {m.provider_key} · {m.model_id}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {error && (
          <div className="mx-5 mb-2 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => void handleSend(e)}
          className="flex gap-2.5 border-t border-cv-border/70 bg-cv-bg-secondary/60 p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about a file, function, architecture, or flow..."
            className="flex-1 rounded-xl border border-cv-border bg-cv-bg px-4 py-2.5 text-xs text-cv-text placeholder:text-cv-muted/60 focus:border-cv-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cv-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-cv-primary/90 disabled:opacity-60"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send
          </button>
        </form>
      </section>
    </div>
  );
}
