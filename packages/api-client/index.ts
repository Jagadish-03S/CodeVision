/**
 * Shared API client usable by both Next.js Web and Tauri 2 Desktop clients.
 */

import type {
  AIProviderConfigureRequest,
  AIProviderResponse,
  AIProviderTestRequest,
  AIProviderTestResponse,
  HealthResponse,
  OverviewSummaryResponse,
} from "../shared-types";

export class ApiClientError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

export class CodeVisionClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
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

    return (await response.json()) as T;
  }

  getHealth(): Promise<HealthResponse> {
    return this.request<HealthResponse>("/health");
  }

  getOverview(): Promise<OverviewSummaryResponse> {
    return this.request<OverviewSummaryResponse>("/overview");
  }

  getAIProviders(): Promise<AIProviderResponse[]> {
    return this.request<AIProviderResponse[]>("/ai/providers");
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
}
