/**
 * Shared TypeScript contracts for CodeVision Web & Desktop clients.
 */

export type ProviderKey = "openai" | "gemini" | "anthropic" | "ollama";
export type ProjectSourceType = "empty" | "zip" | "github" | "local";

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

export interface UserResponse {
  id: string;
  email: string;
  display_name: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
}

export interface AuthResponse {
  user: UserResponse;
  csrf_token: string;
}

export interface RegisterRequest {
  email: string;
  display_name: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserSettingsResponse {
  theme: string;
  reduced_motion: boolean;
  default_ai_provider_id: string | null;
  preferences: Record<string, unknown>;
  updated_at: string;
}

export interface UserSettingsUpdateRequest {
  theme?: string;
  reduced_motion?: boolean;
  preferences?: Record<string, unknown>;
}

export interface ProjectResponse {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  primary_language: string | null;
  source_type: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string;
  primary_language?: string;
  source_type?: ProjectSourceType;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  primary_language?: string;
  status?: string;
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

export interface AIProviderCapability {
  provider_key: ProviderKey;
  supports_chat: boolean;
  supports_streaming: boolean;
  supports_tools: boolean;
  supports_embeddings: boolean;
  requires_api_key: boolean;
  max_context_hint: number | null;
}

export interface AIModelCatalogEntry {
  provider_key: ProviderKey;
  provider_name: string;
  provider_enabled: boolean;
  model_id: string;
  display_name: string;
  context_window: number | null;
  supports_streaming: boolean;
  supports_tools: boolean;
  supports_embeddings: boolean;
  embedding_dimensions: number | null;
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

export interface RepositoryResponse {
  id: string;
  project_id: string;
  name: string;
  source_type: string;
  file_count: number;
  total_size_bytes: number;
  language_breakdown: Record<string, number>;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectFileResponse {
  id: string;
  repository_id: string;
  relative_path: string;
  extension: string | null;
  language: string | null;
  size_bytes: number;
  line_count: number;
  is_binary: boolean;
}

export interface ProjectFileContentResponse {
  id: string;
  relative_path: string;
  language: string | null;
  size_bytes: number;
  line_count: number;
  is_binary: boolean;
  truncated: boolean;
  content: string;
}

export interface IndexSummaryResponse {
  repository_id: string;
  files_scanned: number;
  symbols_indexed: number;
  dependencies_indexed: number;
  languages_parsed: string[];
}

export interface CodeSymbolResponse {
  id: string;
  repository_id: string;
  file_id: string;
  relative_path: string;
  name: string;
  kind: string;
  language: string;
  line_start: number;
  line_end: number | null;
  signature: string | null;
  parser_engine: string;
}

export interface CodeDependencyResponse {
  id: string;
  repository_id: string;
  source_file_id: string;
  source_path: string;
  target_module: string;
  target_file_id: string | null;
  target_path: string | null;
  dependency_type: string;
  line_number: number | null;
}

export interface AICitation {
  file_id: string;
  relative_path: string;
  line_start: number | null;
  symbol_name: string | null;
  reason: string;
}

export interface AIMessageResponse {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  citations: AICitation[];
  provider_key: string | null;
  model_id: string | null;
  created_at: string;
}

export interface AIConversationResponse {
  id: string;
  project_id: string;
  repository_id: string | null;
  title: string;
  provider_key: string | null;
  model_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AIChatRequest {
  project_id: string;
  repository_id?: string;
  conversation_id?: string;
  message: string;
  provider_key?: string;
  model_id?: string;
}

export interface AIChatResponse {
  conversation: AIConversationResponse;
  user_message: AIMessageResponse;
  assistant_message: AIMessageResponse;
}

export interface GraphNode {
  id: string;
  label: string;
  path: string;
  group: string;
  language: string;
  line_count: number;
  symbol_count: number;
  is_external: boolean;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  dependency_type: string;
  is_internal: boolean;
  line_number: number | null;
}

export interface ArchitectureGraphResponse {
  project_id: string;
  repository_id: string | null;
  repository_name: string | null;
  nodes: GraphNode[];
  edges: GraphEdge[];
  stats: Record<string, number>;
}

export interface BugFinding {
  file_id: string;
  relative_path: string;
  line_number: number;
  rule_id: string;
  severity: "high" | "medium" | "low";
  confidence: string;
  title: string;
  explanation: string;
}

export interface BugReportResponse {
  repository_id: string | null;
  repository_name: string | null;
  total: number;
  counts: { high: number; medium: number; low: number };
  findings: BugFinding[];
}

export interface QualityFileMetric {
  file_id: string;
  relative_path: string;
  language: string;
  line_count: number;
  function_count: number;
  max_function_lines: number;
  complexity_score: number;
  maintainability_index: number;
}

export interface QualityReportResponse {
  repository_id: string | null;
  repository_name: string | null;
  files_analyzed: number;
  total_lines: number;
  avg_maintainability: number | null;
  avg_complexity: number | null;
  files: QualityFileMetric[];
}

export interface SecurityFinding {
  file_id: string;
  relative_path: string;
  line_number: number;
  rule_id: string;
  severity: "critical" | "high" | "medium" | "low";
  title: string;
  remediation: string;
  snippet_masked: string;
}

export interface SecurityReportResponse {
  repository_id: string | null;
  repository_name: string | null;
  total: number;
  counts: { critical: number; high: number; medium: number; low: number };
  findings: SecurityFinding[];
}

export interface DocumentationResponse {
  project_id: string;
  repository_id: string | null;
  markdown: string;
  generated_at: string;
}

export interface ExportReportResponse {
  project_name: string;
  format: "json" | "markdown";
  generated_at: string;
  summary: Record<string, unknown>;
  content?: string;
  bug_findings?: BugFinding[];
  security_findings?: SecurityFinding[];
  quality_metrics?: QualityFileMetric[];
}

export interface RefactorSuggestResponse {
  repository_id: string;
  file_id: string;
  relative_path: string;
  original_code: string;
  proposed_code: string;
  unified_diff: string;
  provider_key: string;
  model_id: string;
}

export interface RefactorApplyResponse {
  file_id: string;
  relative_path: string;
  line_count: number;
  size_bytes: number;
  sha256_hash: string;
  status: string;
}
