# CodeVision

**Understand Code. Visualize Intelligence. Build Better Software.**

CodeVision (`CVISION`) is an AI-powered software intelligence and codebase analysis platform designed with one shared Python/FastAPI backend intelligence engine and two clients: a **Next.js web application** and a **Tauri 2 Windows desktop application**.

> **Current status:** **Phase 1 — Foundation and Product Interface** complete. Do not begin Phase 2 without explicit approval.

## What's Implemented in Phase 1

- **Monorepo architecture**: `apps/web`, `apps/desktop` (Tauri 2 scaffold), `backend`, `packages/*`, `infrastructure/database`.
- **3D animated landing page**: Three.js / React Three Fiber interactive code graph with reduced-motion and non-WebGL 2D fallback.
- **Responsive dashboard shell**: Full 12-item navigation with live **Overview**, **Projects** workspace shell, **AI Settings**, **Preferences**, and honestly labeled upcoming module screens.
- **FastAPI backend foundation**:
  - `GET /api/v1/health` — accurately reports backend health, database connectivity/latency, and encryption status.
  - `GET /api/v1/overview` — real database counts and honest empty states (never fabricated metrics).
  - `GET /api/v1/ai/providers` — OpenAI, Google Gemini, Anthropic Claude, and Ollama metadata + masked status.
  - `POST /api/v1/ai/providers/configure` — Fernet-encrypted API key storage (refuses plaintext storage if `ENCRYPTION_KEY` is missing).
  - `POST /api/v1/ai/providers/test` — live HTTP connectivity validation against real provider endpoints (never simulated).
- **Database foundation**: SQLAlchemy models and Alembic migration `0001_phase1_initial_schema` for `users`, `user_sessions`, `user_settings`, `projects`, `ai_providers`, and `ai_model_configs`.
- **Desktop preparation**: Least-privilege Tauri 2 configuration (`apps/desktop/src-tauri/tauri.conf.json` and `capabilities/default.json`) with no arbitrary filesystem access.

## Documentation

- [INSTALLATION.md](INSTALLATION.md) — Exact Windows 11 setup and startup commands.
- [ARCHITECTURE.md](ARCHITECTURE.md) — System architecture, security model, and database ER diagram.
- [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) — 13-phase roadmap and current status.

## Quick Start (Windows 11 PowerShell)

```powershell
# 1. Start PostgreSQL (with pgvector) and Redis
docker compose up -d postgres redis

# 2. Configure environment
Copy-Item .env.example .env
# Generate and paste ENCRYPTION_KEY in .env:
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"

# 3. Backend (in terminal 1)
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# 4. Frontend (in terminal 2)
cd apps/web
npm install
npm run dev
```

Open http://localhost:3000 (web app) and http://127.0.0.1:8000/docs (OpenAPI / Swagger docs).
