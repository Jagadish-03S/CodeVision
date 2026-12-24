# CodeVision Development Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| **Phase 1** | Foundation and product interface (monorepo, 3D landing page, dashboard shell, AI settings, FastAPI health & overview, initial 6-table Alembic migration, Tauri 2 scaffold) | **Complete** |
| **Phase 2** | Authentication (Argon2id + secure HTTP-only sessions + CSRF + rate limiting), user settings persistence, and full user-isolated project management CRUD | **Complete** |
| **Phase 3** | Safe repository ZIP upload, path-traversal/symlink/archive-bomb defenses, multi-language detection, and Code Explorer UI | **Complete** |
| **Phase 4** | Static AST/structural symbol extraction, dependency resolution, indexing APIs, and Code Explorer symbol/import outline | **Complete** |
| **Phase 5** | Multi-provider AI adapter layer (OpenAI, Gemini, Anthropic, Ollama), capability matrix, router fallback, and `/ai/models` API | **Complete** |
| **Phase 6** | Repository-aware AI assistant with exact file/line citations, persistent conversations, and interactive chat UI | **Complete** |
| **Phase 7** | Architecture and dependency graph APIs + interactive SVG Architecture Visualizer UI | **Complete** |
| **Phase 8** | Static Bug Detective analyzer, Code Quality Engine, and live `/dashboard/bugs` & `/dashboard/quality` screens | **Complete** |
| **Phase 9** | Static Security Analyzer (redacted secrets), grounded Documentation Generator, and exportable Markdown/JSON Reports | **Complete** |
| **Phase 10** | AI-powered refactoring API (`/refactor/suggest` unified diff + `/refactor/apply` requiring explicit approval) | **Complete** |
| **Phase 11** | Safe GitHub repository import API (`POST /api/v1/repositories/github/import` with SSRF URL validation) | **Complete** |
| **Phase 12** | Windows desktop Tauri 2 crate scaffold (`Cargo.toml`, `build.rs`, `src/main.rs`, least-privilege capabilities) — ready to compile once Rust is installed | **Scaffold complete** |
| **Phase 13** | Production Dockerfiles (backend & web multi-stage non-root) and `docker-compose.prod.yml` | **Complete** |
