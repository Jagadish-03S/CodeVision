/**
 * Shared TypeScript contracts for CodeVision Web & Desktop clients.
 */

export type ProviderKey = "openai" | "gemini" | "anthropic" | "ollama";

export interface DatabaseHealth {
  connected: boolean;
  dialect: string;
  latency_ms: number | null;
  error: string | null;
}

export interface SecurityHealth {
  encryption_configured: boolean;
}

export interface HealthResponse {
  status: "healthy" | "degraded";
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  database: DatabaseHealth;
  security: SecurityHealth;
}

export interface AIModelOption {
  model_id: string;
  display_name: string;
  context_window: number | null;
  supports_streaming: boolean;
  supports_tools: boolean;
  supports_embeddings: boolean;
  embedding_dimensions: number | null;
}

export interface AIProviderResponse {
  provider_key: ProviderKey;
  display_name: string;
  description: string;
  requires_api_key: boolean;
  base_url: string;
  default_base_url: string;
  has_api_key: boolean;
  api_key_mask: string | null;
  is_enabled: boolean;
  default_model: string | null;
  available_models: AIModelOption[];
  last_tested_at: string | null;
  last_test_status: "connected" | "failed" | "untested";
  last_test_message: string | null;
  storage_available: boolean;
}

export interface AIProviderConfigureRequest {
  provider_key: ProviderKey;
  base_url?: string;
  api_key?: string;
  default_model?: string;
  is_enabled: boolean;
  clear_api_key?: boolean;
}

export interface AIProviderTestRequest {
  provider_key: ProviderKey;
  base_url?: string;
  api_key?: string;
  default_model?: string;
}

export interface AIProviderTestResponse {
  provider_key: ProviderKey;
  connected: boolean;
  status: "connected" | "failed";
  latency_ms: number | null;
  message: string;
  discovered_models: string[];
  tested_at: string;
}

export interface LanguageStat {
  language: string;
  count: number;
  percentage: number;
}

export interface RecentProjectItem {
  id: string;
  name: string;
  primary_language: string | null;
  status: string;
  updated_at: string;
}

export interface OverviewSummaryResponse {
  database_connected: boolean;
  total_projects: number | null;
  configured_ai_providers: number | null;
  connected_ai_providers: number | null;
  recent_projects: RecentProjectItem[];
  language_distribution: LanguageStat[];
  notice: string | null;
}
