# Installation Guide — Windows 11

## Environment Prerequisites

| Tool | Required For | Status Detected | Install Command / Link |
| --- | --- | --- | --- |
| **Node.js LTS** | Next.js web app | `v24.19.0` (installed) | https://nodejs.org |
| **npm** | Package management | `11.17.0` (installed) | Bundled with Node.js |
| **Python 3.12+** | FastAPI backend | `3.12.10` (installed) | https://www.python.org |
| **Git** | Version control | `2.55.0` (installed) | https://git-scm.com |
| **Docker Desktop** | PostgreSQL + pgvector + Redis | `29.8.2` (installed) | https://www.docker.com/products/docker-desktop |
| **PostgreSQL (`psql`)** | Optional local CLI | Not on PATH | Optional if using Docker Compose |
| **Rust (`rustc`/`cargo`)** | Tauri 2 desktop builds (Phase 12) | Not installed | `winget install Rustlang.Rustup` |
| **pnpm** | Optional alternative to npm | Not installed | `npm install -g pnpm` (not required) |

## 1. Environment Configuration

From the repository root:

```powershell
Copy-Item .env.example .env
```

Generate a strong `SECRET_KEY` and a Fernet `ENCRYPTION_KEY`:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Paste both values into `.env`. Never commit `.env` to Git.

## 2. Start Database Services (Docker Compose)

Make sure Docker Desktop is running, then:

```powershell
docker compose up -d postgres redis
docker compose ps
```

`infrastructure/database/init.sql` automatically enables the `pgcrypto` and `vector` extensions.

## 3. Set Up and Run the Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify health:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/v1/health
```

Run backend tests:

```powershell
pytest
```

## 4. Set Up and Run the Web Frontend

Open a second PowerShell terminal in the repository root:

```powershell
cd apps/web
npm install
npm run dev
```

Verify typecheck, lint, and production build:

```powershell
npm run typecheck
npm run lint
npm run build
```

## 5. Desktop Preparation (Phase 12)

The Tauri 2 configuration is scaffolded under `apps/desktop/src-tauri/`. Compiling the native Windows binary requires installing Rust (`winget install Rustlang.Rustup`) and Visual Studio C++ Build Tools. Local repository scanning will be implemented in Phase 12.
