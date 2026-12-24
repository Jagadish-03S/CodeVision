/**
 * Shared API client usable by both Next.js Web and Tauri 2 Desktop clients.
 */

import type {
  AIChatRequest,
  AIChatResponse,
  AIConversationResponse,
  AIMessageResponse,
  AIModelCatalogEntry,
  AIProviderCapability,
  AIProviderConfigureRequest,
  AIProviderResponse,
  AIProviderTestRequest,
  AIProviderTestResponse,
  ArchitectureGraphResponse,
  AuthResponse,
  BugReportResponse,
  CodeDependencyResponse,
  CodeSymbolResponse,
  DocumentationResponse,
  ExportReportResponse,
  HealthResponse,
  IndexSummaryResponse,
  LoginRequest,
  OverviewSummaryResponse,
  ProjectCreateRequest,
  ProjectFileContentResponse,
  ProjectFileResponse,
  ProjectResponse,
  ProjectUpdateRequest,
  QualityReportResponse,
  RefactorApplyResponse,
  RefactorSuggestResponse,
  RegisterRequest,
  RepositoryResponse,
  SecurityReportResponse,
  UserSettingsResponse,
  UserSettingsUpdateRequest,
} from "../shared-types";

export class ApiClientError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export class CodeVisionClient {
  private baseUrl: string;
  private csrfToken: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  setCsrfToken(token: string | null) {
    this.csrfToken = token;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const method = (init?.method ?? "GET").toUpperCase();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(init?.headers as Record<string, string> | undefined),
    };

    if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
      const token = this.csrfToken ?? readCookie("cv_csrf");
      if (token) {
        headers["X-CSRF-Token"] = token;
      }
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      method,
      headers,
      credentials: "include",
      cache: "no-store",
    });

    if (!response.ok) {
      let message = `Request failed with status ${response.status}`;
      try {
        const body = (await response.json()) as { detail?: string };
        if (body.detail) message = body.detail;
      } catch {
        // Keep fallback error message
      }
      throw new ApiClientError(message, response.status);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  // System
  getHealth(): Promise<HealthResponse> {
    return this.request<HealthResponse>("/health");
  }

  getOverview(): Promise<OverviewSummaryResponse> {
    return this.request<OverviewSummaryResponse>("/overview");
  }

  // Auth
  async register(payload: RegisterRequest): Promise<AuthResponse> {
    const res = await this.request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    this.setCsrfToken(res.csrf_token);
    return res;
  }

  async login(payload: LoginRequest): Promise<AuthResponse> {
    const res = await this.request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    this.setCsrfToken(res.csrf_token);
    return res;
  }

  async logout(): Promise<void> {
    await this.request<{ message: string }>("/auth/logout", {
      method: "POST",
    });
    this.setCsrfToken(null);
  }

  async getMe(): Promise<AuthResponse> {
    const res = await this.request<AuthResponse>("/auth/me");
    this.setCsrfToken(res.csrf_token);
    return res;
  }

  // Settings
  getSettings(): Promise<UserSettingsResponse> {
    return this.request<UserSettingsResponse>("/settings");
  }

  updateSettings(
    payload: UserSettingsUpdateRequest,
  ): Promise<UserSettingsResponse> {
    return this.request<UserSettingsResponse>("/settings", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  // Projects
  listProjects(query?: string): Promise<ProjectResponse[]> {
    const qs = query?.trim()
      ? `?q=${encodeURIComponent(query.trim())}`
      : "";
    return this.request<ProjectResponse[]>(`/projects${qs}`);
  }

  createProject(payload: ProjectCreateRequest): Promise<ProjectResponse> {
    return this.request<ProjectResponse>("/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  getProject(projectId: string): Promise<ProjectResponse> {
    return this.request<ProjectResponse>(`/projects/${projectId}`);
  }

  updateProject(
    projectId: string,
    payload: ProjectUpdateRequest,
  ): Promise<ProjectResponse> {
    return this.request<ProjectResponse>(`/projects/${projectId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  deleteProject(projectId: string): Promise<void> {
    return this.request<void>(`/projects/${projectId}`, {
      method: "DELETE",
    });
  }

  // AI Providers
  getAIProviders(): Promise<AIProviderResponse[]> {
    return this.request<AIProviderResponse[]>("/ai/providers");
  }

  // Repositories
  async uploadRepositoryZip(
    projectId: string,
    file: File,
  ): Promise<RepositoryResponse> {
    const formData = new FormData();
    formData.append("project_id", projectId);
    formData.append("file", file);

    const headers: Record<string, string> = {};
    const token = this.csrfToken ?? readCookie("cv_csrf");
    if (token) {
      headers["X-CSRF-Token"] = token;
    }

    const response = await fetch(`${this.baseUrl}/repositories/upload`, {
      method: "POST",
      headers,
      body: formData,
      credentials: "include",
      cache: "no-store",
    });

    if (!response.ok) {
      let message = `Upload failed with status ${response.status}`;
      try {
        const body = (await response.json()) as { detail?: string };
        if (body.detail) message = body.detail;
      } catch {
        // Keep fallback
      }
      throw new ApiClientError(message, response.status);
    }

    return (await response.json()) as RepositoryResponse;
  }

  listProjectRepositories(projectId: string): Promise<RepositoryResponse[]> {
    return this.request<RepositoryResponse[]>(
      `/repositories/project/${projectId}`,
    );
  }

  listRepositoryFiles(
    repositoryId: string,
    options?: { q?: string; language?: string },
  ): Promise<ProjectFileResponse[]> {
    const params = new URLSearchParams();
    if (options?.q?.trim()) params.set("q", options.q.trim());
    if (options?.language?.trim()) params.set("language", options.language.trim());
    const qs = params.toString() ? `?${params.toString()}` : "";
    return this.request<ProjectFileResponse[]>(
      `/repositories/${repositoryId}/files${qs}`,
    );
  }

  getRepositoryFileContent(
    repositoryId: string,
    fileId: string,
  ): Promise<ProjectFileContentResponse> {
    return this.request<ProjectFileContentResponse>(
      `/repositories/${repositoryId}/files/${fileId}/content`,
    );
  }

  // Code Intelligence (Phase 4)
  indexRepository(repositoryId: string): Promise<IndexSummaryResponse> {
    return this.request<IndexSummaryResponse>(
      `/intelligence/index/${repositoryId}`,
      { method: "POST" },
    );
  }

  listSymbols(
    repositoryId: string,
    options?: { q?: string; kind?: string; fileId?: string },
  ): Promise<CodeSymbolResponse[]> {
    const params = new URLSearchParams();
    if (options?.q?.trim()) params.set("q", options.q.trim());
    if (options?.kind?.trim()) params.set("kind", options.kind.trim());
    if (options?.fileId) params.set("file_id", options.fileId);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return this.request<CodeSymbolResponse[]>(
      `/intelligence/${repositoryId}/symbols${qs}`,
    );
  }

  listDependencies(
    repositoryId: string,
    fileId?: string,
  ): Promise<CodeDependencyResponse[]> {
    const qs = fileId ? `?file_id=${encodeURIComponent(fileId)}` : "";
    return this.request<CodeDependencyResponse[]>(
      `/intelligence/${repositoryId}/dependencies${qs}`,
    );
  }

  configureAIProvider(
    payload: AIProviderConfigureRequest,
  ): Promise<AIProviderResponse> {
    return this.request<AIProviderResponse>("/ai/providers/configure", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  testAIProvider(
    payload: AIProviderTestRequest,
  ): Promise<AIProviderTestResponse> {
    return this.request<AIProviderTestResponse>("/ai/providers/test", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  getAICapabilities(): Promise<AIProviderCapability[]> {
    return this.request<AIProviderCapability[]>("/ai/capabilities");
  }

  getAIModels(): Promise<AIModelCatalogEntry[]> {
    return this.request<AIModelCatalogEntry[]>("/ai/models");
  }

  listConversations(projectId?: string): Promise<AIConversationResponse[]> {
    const qs = projectId ? `?project_id=${encodeURIComponent(projectId)}` : "";
    return this.request<AIConversationResponse[]>(`/ai/conversations${qs}`);
  }

  listConversationMessages(
    conversationId: string,
  ): Promise<AIMessageResponse[]> {
    return this.request<AIMessageResponse[]>(
      `/ai/conversations/${conversationId}/messages`,
    );
  }

  chatWithRepository(payload: AIChatRequest): Promise<AIChatResponse> {
    return this.request<AIChatResponse>("/ai/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  // Architecture (Phase 7)
  getArchitectureGraph(
    projectId: string,
    includeExternal = false,
  ): Promise<ArchitectureGraphResponse> {
    const qs = includeExternal ? "?include_external=true" : "";
    return this.request<ArchitectureGraphResponse>(
      `/architecture/${projectId}${qs}`,
    );
  }

  // Analysis (Phase 8)
  getBugFindings(projectId: string): Promise<BugReportResponse> {
    return this.request<BugReportResponse>(`/analysis/${projectId}/bugs`);
  }

  getQualityMetrics(projectId: string): Promise<QualityReportResponse> {
    return this.request<QualityReportResponse>(`/analysis/${projectId}/quality`);
  }

  // Security, Docs & Reports (Phase 9)
  getSecurityFindings(projectId: string): Promise<SecurityReportResponse> {
    return this.request<SecurityReportResponse>(`/security/${projectId}`);
  }

  generateDocumentation(projectId: string): Promise<DocumentationResponse> {
    return this.request<DocumentationResponse>(
      `/documentation/${projectId}/generate`,
    );
  }

  exportReport(
    projectId: string,
    format: "json" | "markdown" = "markdown",
  ): Promise<ExportReportResponse> {
    return this.request<ExportReportResponse>(
      `/reports/${projectId}/export?format=${format}`,
    );
  }

  // AI Refactoring (Phase 10)
  suggestRefactor(payload: {
    repository_id: string;
    file_id: string;
    goal: string;
    provider_key?: string;
    model_id?: string;
  }): Promise<RefactorSuggestResponse> {
    return this.request<RefactorSuggestResponse>("/refactor/suggest", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  applyRefactor(payload: {
    repository_id: string;
    file_id: string;
    proposed_code: string;
    approved: boolean;
  }): Promise<RefactorApplyResponse> {
    return this.request<RefactorApplyResponse>("/refactor/apply", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  // GitHub Import (Phase 11)
  importGitHubRepository(payload: {
    project_id: string;
    repo_url: string;
    branch?: string;
    github_token?: string;
  }): Promise<RepositoryResponse> {
    return this.request<RepositoryResponse>("/repositories/github/import", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
}
