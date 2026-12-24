"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FolderOpen,
  Loader2,
  Lock,
  Network,
  RefreshCw,
} from "lucide-react";
import type {
  ArchitectureGraphResponse,
  GraphNode,
} from "@codevision/shared-types";
import { useAuth } from "@/components/auth/AuthContext";
import { apiClient } from "@/lib/api";

const GROUP_COLORS = [
  "#6C8CFF",
  "#39D5E8",
  "#A78BFA",
  "#34D399",
  "#FBBF24",
  "#F472B6",
];

function computeCircularLayout(nodes: GraphNode[]) {
  const width = 820;
  const height = 520;
  const cx = width / 2;
  const cy = height / 2;
  const positions: Record<string, { x: number; y: number }> = {};

  if (nodes.length === 1) {
    positions[nodes[0].id] = { x: cx, y: cy };
    return { width, height, positions };
  }

  const internals = nodes.filter((n) => !n.is_external);
  const externals = nodes.filter((n) => n.is_external);

  const innerR = Math.min(180, 90 + internals.length * 10);
  internals.forEach((node, i) => {
    const angle = (i / Math.max(internals.length, 1)) * Math.PI * 2 - Math.PI / 2;
    positions[node.id] = {
      x: cx + Math.cos(angle) * innerR,
      y: cy + Math.sin(angle) * innerR,
    };
  });

  const outerR = Math.min(235, innerR + 65);
  externals.forEach((node, i) => {
    const angle = (i / Math.max(externals.length, 1)) * Math.PI * 2 - Math.PI / 2;
    positions[node.id] = {
      x: cx + Math.cos(angle) * outerR,
      y: cy + Math.sin(angle) * outerR,
    };
  });

  return { width, height, positions };
}

export default function ArchitecturePage() {
  const { user, loading: authLoading, activeProjectId, projects } = useAuth();
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const [graph, setGraph] = useState<ArchitectureGraphResponse | null>(null);
  const [includeExternal, setIncludeExternal] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadGraph = useCallback(async () => {
    if (!user || !activeProjectId) {
      setGraph(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getArchitectureGraph(
        activeProjectId,
        includeExternal,
      );
      setGraph(data);
      setSelectedNodeId((prev) =>
        prev && data.nodes.some((n) => n.id === prev) ? prev : null,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load architecture graph.",
      );
    } finally {
      setLoading(false);
    }
  }, [user, activeProjectId, includeExternal]);

  useEffect(() => {
    void loadGraph();
  }, [loadGraph]);

  const layout = useMemo(
    () => computeCircularLayout(graph?.nodes ?? []),
    [graph?.nodes],
  );

  const groupColorMap = useMemo(() => {
    const groups = Array.from(new Set((graph?.nodes ?? []).map((n) => n.group)));
    const map: Record<string, string> = {};
    groups.forEach((g, idx) => {
      map[g] = g === "external" ? "#64748B" : GROUP_COLORS[idx % GROUP_COLORS.length];
    });
    return map;
  }, [graph?.nodes]);

  const selectedNode = graph?.nodes.find((n) => n.id === selectedNodeId) ?? null;
  const inboundEdges = graph?.edges.filter((e) => e.target === selectedNodeId) ?? [];
  const outboundEdges = graph?.edges.filter((e) => e.source === selectedNodeId) ?? [];

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-cv-muted">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-cv-primary" />
        Checking session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="cv-card rounded-2xl p-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-cv-primary" />
          <h2 className="mt-4 text-xl font-semibold text-cv-text">
            Sign in to view architecture graphs
          </h2>
          <p className="mt-2 text-sm text-cv-muted">
            Graphs are generated from your private indexed repositories.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login" className="rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white">
              Sign In
            </Link>
            <Link href="/register" className="rounded-lg border border-cv-border px-5 py-2.5 text-sm text-cv-text">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!activeProject) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="cv-card rounded-2xl p-8 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-cv-cyan" />
          <h2 className="mt-4 text-xl font-semibold text-cv-text">
            Select a project first
          </h2>
          <Link href="/dashboard/projects" className="mt-6 inline-flex rounded-lg bg-cv-primary px-5 py-2.5 text-sm font-semibold text-white">
            Go to Projects
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="cv-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cv-cyan">
            Architecture Visualizer · Phase 7
          </p>
          <h2 className="mt-1 text-xl font-semibold text-cv-text">
            {activeProject.name}
            {graph?.repository_name ? ` · ${graph.repository_name}` : ""}
          </h2>
          <p className="mt-1 text-xs text-cv-muted">
            {graph?.stats.internal_nodes ?? 0} files · {graph?.stats.edges ?? 0}{" "}
            dependency links · {graph?.stats.symbols ?? 0} indexed symbols
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-cv-text">
            <input
              type="checkbox"
              checked={includeExternal}
              onChange={(e) => setIncludeExternal(e.target.checked)}
              className="h-4 w-4 accent-cv-primary"
            />
            Show external imports
          </label>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadGraph()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cv-border bg-cv-bg-secondary px-3 py-2 text-xs text-cv-text hover:border-cv-primary/50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
          {error}
        </div>
      )}

      {graph && graph.nodes.length > 0 ? (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Interactive Graph Canvas */}
          <div className="cv-card overflow-hidden rounded-2xl p-4 lg:col-span-8">
            <svg
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              className="h-[520px] w-full rounded-xl bg-cv-bg/70"
            >
              <defs>
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#6C8CFF" />
                </marker>
              </defs>

              {/* Edges */}
              {graph.edges.map((edge) => {
                const src = layout.positions[edge.source];
                const tgt = layout.positions[edge.target];
                if (!src || !tgt) return null;
                const highlighted =
                  selectedNodeId === edge.source || selectedNodeId === edge.target;
                return (
                  <line
                    key={edge.id}
                    x1={src.x}
                    y1={src.y}
                    x2={tgt.x}
                    y2={tgt.y}
                    stroke={highlighted ? "#39D5E8" : edge.is_internal ? "#6C8CFF" : "#475569"}
                    strokeWidth={highlighted ? 2 : 1.1}
                    strokeOpacity={highlighted ? 0.95 : edge.is_internal ? 0.5 : 0.35}
                    strokeDasharray={edge.is_internal ? undefined : "4 4"}
                    markerEnd={edge.is_internal ? "url(#arrow)" : undefined}
                  />
                );
              })}

              {/* Nodes */}
              {graph.nodes.map((node) => {
                const pos = layout.positions[node.id];
                if (!pos) return null;
                const color = groupColorMap[node.group] ?? "#6C8CFF";
                const isSelected = node.id === selectedNodeId;
                const r = node.is_external ? 9 : Math.min(20, 11 + node.symbol_count);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setSelectedNodeId(node.id)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle r={r + 6} fill="none" stroke="#39D5E8" strokeWidth="2" />
                    )}
                    <circle
                      r={r}
                      fill={color}
                      fillOpacity={node.is_external ? 0.4 : 0.85}
                      stroke="#080B14"
                      strokeWidth="2"
                    />
                    <text
                      y={r + 13}
                      textAnchor="middle"
                      fill="#F4F7FF"
                      fontSize="10"
                      className="pointer-events-none select-none font-mono"
                    >
                      {node.label.slice(0, 18)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Node Inspector */}
          <div className="cv-card rounded-2xl p-5 lg:col-span-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-cv-text">
              <Network className="h-4 w-4 text-cv-cyan" />
              <span>Node Inspector</span>
            </div>

            {selectedNode ? (
              <div className="mt-4 space-y-4 text-xs">
                <div>
                  <p className="font-mono text-sm font-semibold text-cv-text">
                    {selectedNode.label}
                  </p>
                  <p className="mt-0.5 break-all font-mono text-[10px] text-cv-muted">
                    {selectedNode.path}
                  </p>
                </div>
                <dl className="grid grid-cols-2 gap-2 rounded-xl border border-cv-border/70 bg-cv-bg/60 p-3">
                  <div>
                    <dt className="text-cv-muted">Language</dt>
                    <dd className="mt-0.5 font-medium text-cv-text">
                      {selectedNode.language}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-cv-muted">Symbols</dt>
                    <dd className="mt-0.5 font-medium text-cv-text">
                      {selectedNode.symbol_count}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-cv-muted">Inbound</dt>
                    <dd className="mt-0.5 font-medium text-cv-cyan">
                      {inboundEdges.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-cv-muted">Outbound</dt>
                    <dd className="mt-0.5 font-medium text-cv-primary">
                      {outboundEdges.length}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="mt-4 text-xs text-cv-muted">
                Click any node in the graph to inspect its path, language,
                symbols, and inbound/outbound dependencies.
              </p>
            )}

            <div className="mt-6 border-t border-cv-border/60 pt-4">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-cv-muted">
                Module Groups
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(groupColorMap).map(([group, color]) => (
                  <span
                    key={group}
                    className="inline-flex items-center gap-1.5 rounded-full border border-cv-border bg-cv-bg-secondary px-2.5 py-0.5 font-mono text-[10px] text-cv-text"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    {group}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="cv-card rounded-2xl border-dashed p-12 text-center">
          <Network className="mx-auto h-9 w-9 text-cv-muted/70" />
          <p className="mt-3 text-sm font-medium text-cv-text">
            No indexed architecture graph yet
          </p>
          <p className="mt-1 text-xs text-cv-muted">
            Upload a ZIP repository and run &ldquo;Index Symbols&rdquo; in Code Explorer to
            populate your dependency graph.
          </p>
          <Link
            href="/dashboard/explorer"
            className="mt-5 inline-flex rounded-lg bg-cv-primary px-4 py-2 text-xs font-semibold text-white"
          >
            Open Code Explorer
          </Link>
        </div>
      )}
    </div>
  );
}
