-- CodeVision PostgreSQL initialization script
-- Enables required extensions for UUID generation and vector search.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";
