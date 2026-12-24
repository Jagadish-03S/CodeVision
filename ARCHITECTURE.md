# CodeVision Architecture

## Overview

CodeVision uses a **shared intelligence backend** powering both a **Next.js web application** and a future **Tauri 2 Windows desktop application**.

```mermaid
flowchart LR
  Web["apps/web (Next.js + R3F)"] -->|REST /api/v1| API["backend (FastAPI)"]
  Desktop["apps/desktop (Tauri 2 Scaffold)"] -->|REST /api/v1| API
  API --> DB[("PostgreSQL + pgvector")]
  API --> Redis[("Redis (Future Celery)")]
  API --> AI["Multi-AI Providers (OpenAI, Gemini, Anthropic, Ollama)"]
```

## Monorepo Layout (Phase 1)

```text
CodeVision/
├── apps/
│   ├── web/                  # Next.js 14 App Router + TypeScript + Tailwind + R3F
│   └── desktop/              # Tauri 2 least-privilege scaffold (Phase 12)
├── backend/
│   ├── app/
│   │   ├── api/v1/           # health, overview, ai endpoints
│   │   ├── core/             # settings and structured logging
│   │   ├── database/         # SQLAlchemy Base, engine, health check
│   │   ├── models/           # Phase 1 ORM models (6 tables)
│   │   ├── schemas/          # Pydantic request/response contracts
│   │   ├── security/         # Fernet encryption & key masking
│   │   └── services/         # AI provider storage & live connectivity checks
│   ├── alembic/              # Database migrations
│   ├── tests/                # Pytest API test suite
│   └── requirements.txt
├── packages/
│   ├── shared-types/         # Shared TypeScript API contracts
│   ├── api-client/           # Shared typed fetch client
│   └── design-system/        # Palette design tokens
├── infrastructure/
│   └── database/init.sql     # Enables pgcrypto + pgvector extensions
├── .env.example
├── .gitignore
├── docker-compose.yml
├── README.md
├── INSTALLATION.md
├── ARCHITECTURE.md
└── DEVELOPMENT_ROADMAP.md
```

## Phase 1 Database Entity Relationship Diagram

```mermaid
erDiagram
  users ||--o{ user_sessions : has
  users ||--o| user_settings : configures
  users ||--o{ projects : owns
  users ||--o{ ai_providers : owns
  ai_providers ||--o{ ai_model_configs : provides
  ai_providers ||--o{ user_settings : default_for

  users {
    uuid id PK
    string email UK
    string display_name
    string password_hash
    bool is_active
    bool is_verified
  }
  user_sessions {
    uuid id PK
    uuid user_id FK
    string session_token_hash UK
    timestamptz expires_at
    timestamptz revoked_at
  }
  user_settings {
    uuid id PK
    uuid user_id FK
    string theme
    bool reduced_motion
    uuid default_ai_provider_id FK
    json preferences
  }
  projects {
    uuid id PK
    uuid owner_id FK
    string name
    string slug
    string primary_language
    string source_type
    string status
  }
  ai_providers {
    uuid id PK
    uuid user_id FK
    string provider_key UK
    string display_name
    string base_url
    text api_key_encrypted
    string api_key_mask
    bool has_api_key
    bool is_enabled
    string default_model
    string last_test_status
  }
  ai_model_configs {
    uuid id PK
    uuid provider_id FK
    string model_id
    string display_name
    int context_window
    bool supports_streaming
    bool supports_tools
    bool supports_embeddings
    int embedding_dimensions
  }
```

## Security Model

- **Encrypted secrets at rest**: Provider API keys are encrypted with Fernet (`ENCRYPTION_KEY`) before persisting to `ai_providers.api_key_encrypted`. If `ENCRYPTION_KEY` is missing, the backend refuses to store plaintext keys (`HTTP 500`).
- **Never echoed**: API responses expose only `has_api_key` and a short mask (e.g., `sk-••••3210`). Keys are never stored in browser `localStorage`.
- **Untrusted repository policy**: CodeVision never executes uploaded source code on the backend. Static analysis and parsing (Phases 3–9) run without executing repository code.
- **Least-privilege desktop**: `apps/desktop/src-tauri/capabilities/default.json` grants only `core:default`. Arbitrary filesystem access is disabled until Phase 12.
