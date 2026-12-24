# CodeVision Development Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| **Phase 1** | Foundation and product interface (monorepo, 3D landing page, dashboard shell, AI settings, FastAPI health & overview, initial 6-table Alembic migration, Tauri 2 scaffold) | **Complete** |
| **Phase 2** | Authentication (Argon2id + secure HTTP-only sessions + CSRF + rate limiting), user settings persistence, and full user-isolated project management CRUD | **Complete** |
| **Phase 3** | Safe repository ZIP upload, path-traversal/symlink/archive-bomb defenses, multi-language detection, and Code Explorer UI | **Complete** |
| **Phase 4** | Static AST/structural symbol extraction, dependency resolution, indexing APIs, and Code Explorer symbol/import outline | **Complete** |
| **Phase 5** | Multi-provider AI adapter layer (OpenAI, Gemini, Anthropic, Ollama), capability matrix, router fallback, and `/ai/models` API | **Complete** |
| **Phase 6** | Repository-aware AI assistant with exact file/line citations, persistent conversations, and interactive chat UI | **Complete** |
| **Phase 7** | Architecture and dependency graph APIs + interactive SVG Architecture Visualizer UI | **Complete (awaiting approval)** |
| **Phase 8** | Bug detective and code quality engine | Pending |
| **Phase 9** | Static security analyzer, documentation generator, and exportable reports | Pending |
| **Phase 10** | AI-powered refactoring with diff previews and explicit user approval | Pending |
| **Phase 11** | GitHub OAuth integration, branch sync, and collaboration | Pending |
| **Phase 12** | Windows desktop integration (Tauri 2 build + scoped local folder scanning) | Pending |
| **Phase 13** | Production deployment, performance optimization, observability, and launch | Pending |
