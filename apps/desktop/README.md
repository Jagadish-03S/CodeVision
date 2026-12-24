# CodeVision Desktop (Tauri 2 Scaffold)

This directory prepares the **Tauri 2 Windows desktop client** architecture for **Phase 12**.

- **Status:** Architectural scaffold only (not yet compiled or packaged).
- **Reason:** Rust (`rustc`/`cargo`) is not installed in the current environment, and local repository scanning is scheduled for Phase 12.
- **Security model:** `src-tauri/capabilities/default.json` grants only `core:default`. Arbitrary filesystem access (`fs:*`) and shell execution (`shell:*`) are intentionally omitted.
- **Shared architecture:** Reuses the web UI (`apps/web`), shared TypeScript contracts (`packages/shared-types`), and shared API client (`packages/api-client`).
