"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Bug,
  Code2,
  Cpu,
  FileCode2,
  GitBranch,
  Layers,
  Lock,
  Network,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";

const CodeIntelligenceScene = dynamic(
  () =>
    import("@/components/landing/CodeIntelligenceScene").then(
      (mod) => mod.CodeIntelligenceScene,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center rounded-2xl border border-cv-border/70 bg-cv-bg-secondary/60">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-cv-primary/30 border-t-cv-cyan" />
      </div>
    ),
  },
);

const FEATURES = [
  {
    icon: Code2,
    title: "Multi-Language Intelligence",
    description:
      "Tree-sitter parsing and AST analyzers built to map functions, classes, and imports across modern languages.",
    phase: "Phase 3–4",
  },
  {
    icon: Bot,
    title: "Multi-AI Provider Layer",
    description:
      "Switch freely between OpenAI, Google Gemini, Anthropic Claude, and local Ollama models with encrypted keys.",
    phase: "Phase 1 Config",
  },
  {
    icon: Network,
    title: "Architecture Visualization",
    description:
      "Transform raw source directories into interactive dependency graphs and module-level architecture views.",
    phase: "Phase 7",
  },
  {
    icon: Bug,
    title: "Bug Detective",
    description:
      "Surface suspicious patterns, unhandled exceptions, null risks, and duplicate logic with file and line references.",
    phase: "Phase 8",
  },
  {
    icon: ShieldCheck,
    title: "Security Analyzer",
    description:
      "Static scanning for hardcoded secrets, unsafe configurations, and vulnerable dependencies without executing repo code.",
    phase: "Phase 9",
  },
  {
    icon: FileCode2,
    title: "Automated Documentation",
    description:
      "Generate grounded READMEs, API references, module guides, and technical reports directly from actual source code.",
    phase: "Phase 9",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Connect a Repository",
    description:
      "Upload a ZIP archive, connect GitHub via OAuth, or link a local directory via the Tauri desktop app.",
  },
  {
    step: "02",
    title: "Parse & Index Safely",
    description:
      "Static Tree-sitter parsing extracts symbols, dependencies, and embeddings into PostgreSQL + pgvector without executing untrusted code.",
  },
  {
    step: "03",
    title: "Visualize & Query",
    description:
      "Explore interactive architecture maps and ask repository-aware questions with exact file and line citations.",
  },
];

const TECH_STACK = [
  { label: "Next.js + TypeScript", category: "Web Frontend" },
  { label: "Three.js + R3F", category: "3D Engine" },
  { label: "Tauri 2 + Rust", category: "Desktop" },
  { label: "FastAPI + Python", category: "Backend" },
  { label: "Tree-sitter + AST", category: "Code Parsing" },
  { label: "PostgreSQL + pgvector", category: "Data & Vectors" },
  { label: "Redis + Celery", category: "Jobs & Cache" },
  { label: "OpenAI · Gemini · Claude · Ollama", category: "Multi-AI" },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-cv-bg text-cv-text">
      {/* Ambient radial lighting */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[540px] w-[900px] -translate-x-1/2 rounded-full bg-cv-primary/12 blur-[120px]" />
        <div className="absolute right-[-160px] top-[340px] h-[420px] w-[420px] rounded-full bg-cv-secondary/10 blur-[110px]" />
        <div className="absolute bottom-[-120px] left-[-100px] h-[380px] w-[380px] rounded-full bg-cv-cyan/8 blur-[110px]" />
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-cv-border/60 bg-cv-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Logo href="/" />
          <nav className="hidden items-center gap-7 text-sm text-cv-muted md:flex">
            <a href="#features" className="transition hover:text-cv-text">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-cv-text">
              How It Works
            </a>
            <a href="#architecture" className="transition hover:text-cv-text">
              Technology
            </a>
            <Link href="/dashboard/ai-settings" className="transition hover:text-cv-text">
              AI Providers
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg border border-cv-primary/50 bg-cv-primary/15 px-4 py-2 text-sm font-medium text-cv-text transition hover:bg-cv-primary/25"
            >
              Launch CodeVision
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-6 pb-20 pt-14 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-6"
            >
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cv-primary/35 bg-cv-primary/10 px-3.5 py-1.5 text-xs font-medium text-cv-cyan">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Phase 1 Foundation · Web + Desktop Architecture</span>
              </div>

              <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                <span className="cv-gradient-text">
                  Your Entire Codebase. Understood.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-cv-muted sm:text-lg">
                Meet an intelligent development platform that understands your
                software, visualizes its architecture and helps you build better
                code.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-cv-primary px-6 py-3 text-sm font-semibold text-white shadow-glow transition hover:bg-cv-primary/90"
                >
                  Launch CodeVision
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 rounded-xl border border-cv-border bg-cv-surface/70 px-6 py-3 text-sm font-medium text-cv-text transition hover:border-cv-primary/50 hover:bg-cv-surface-hover"
                >
                  Explore Features
                </a>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-cv-border/70 pt-6">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-cv-muted">
                    Architecture
                  </p>
                  <p className="mt-1 text-sm font-medium text-cv-text">
                    Web + Desktop
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-cv-muted">
                    AI Engine
                  </p>
                  <p className="mt-1 text-sm font-medium text-cv-text">
                    4 Providers
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-cv-muted">
                    Analysis
                  </p>
                  <p className="mt-1 text-sm font-medium text-cv-text">
                    Static & Safe
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="h-[380px] sm:h-[440px] lg:col-span-6 lg:h-[480px]"
            >
              <CodeIntelligenceScene />
            </motion.div>
          </div>
        </section>

        {/* Product Explanation */}
        <section className="border-y border-cv-border/60 bg-cv-bg-secondary/45 py-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid gap-8 lg:grid-cols-3">
              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-cv-primary/35 bg-cv-primary/10 text-cv-primary">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-cv-text">
                    One Intelligence Engine
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-cv-muted">
                    A single FastAPI backend powers both the Next.js web client
                    and the Tauri 2 Windows desktop application.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-cv-cyan/35 bg-cv-cyan/10 text-cv-cyan">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-cv-text">
                    Zero Arbitrary Execution
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-cv-muted">
                    Every imported repository is treated as untrusted input.
                    Static analysis never runs uploaded source code.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-cv-secondary/35 bg-cv-secondary/10 text-cv-secondary">
                  <TerminalSquare className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-cv-text">
                    Grounded in Real Code
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-cv-muted">
                    Designed to cite exact files and lines from indexed AST
                    symbols rather than inventing plausible explanations.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="mx-auto max-w-7xl px-6 py-24">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cv-cyan">
              Core Modules
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Engineered for serious software repositories
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-cv-muted sm:text-base">
              Built incrementally across 13 verified phases. Modules in upcoming
              phases are clearly labeled inside the workspace.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                  className="cv-card group rounded-2xl p-6 transition hover:border-cv-primary/50"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cv-border bg-cv-bg-secondary text-cv-primary transition group-hover:border-cv-primary/50 group-hover:text-cv-cyan">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-cv-border bg-cv-bg-secondary/80 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cv-muted">
                      {feature.phase}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-cv-text">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-cv-muted">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-cv-border/60 bg-cv-bg-secondary/35 py-24"
        >
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-cv-secondary">
                How It Works
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                From raw repository to visual clarity
              </h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-cv-border bg-cv-bg/70 p-6"
                >
                  <span className="font-mono text-2xl font-semibold text-cv-primary/70">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-cv-text">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-cv-muted">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Technology Stack */}
        <section id="architecture" className="mx-auto max-w-7xl px-6 py-24">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-cv-primary">
                Technology Stack
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Modern foundation built to scale
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 text-xs text-cv-muted">
              <Cpu className="h-4 w-4 text-cv-cyan" />
              <span>PostgreSQL · pgvector · FastAPI · Next.js · Tauri 2</span>
            </div>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TECH_STACK.map((tech) => (
              <div
                key={tech.category}
                className="rounded-xl border border-cv-border bg-cv-surface/60 px-5 py-4 transition hover:border-cv-primary/40"
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-cv-cyan">
                  {tech.category}
                </p>
                <p className="mt-1.5 text-sm font-medium text-cv-text">
                  {tech.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Call To Action */}
        <section className="mx-auto max-w-7xl px-6 pb-24">
          <div className="relative overflow-hidden rounded-3xl border border-cv-primary/35 bg-gradient-to-br from-cv-surface via-cv-bg-secondary to-cv-bg p-10 sm:p-14">
            <div className="absolute inset-0 cv-grid-overlay opacity-50" />
            <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  Ready to explore CodeVision?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-cv-muted sm:text-base">
                  Open the Phase 1 workspace to inspect real backend health,
                  database connectivity, and configure OpenAI, Gemini, Claude,
                  or local Ollama providers.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-cv-primary px-6 py-3 text-sm font-semibold text-white shadow-glow transition hover:bg-cv-primary/90"
                >
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/dashboard/ai-settings"
                  className="inline-flex items-center gap-2 rounded-xl border border-cv-border bg-cv-bg/70 px-6 py-3 text-sm font-medium text-cv-text transition hover:border-cv-cyan/50"
                >
                  Configure AI Providers
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-cv-border/70 bg-cv-bg-secondary/40">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-xs text-cv-muted sm:flex-row">
          <div className="flex items-center gap-3">
            <Logo href="/" compact />
            <span>
              <strong className="text-cv-text">CODEVISION</strong> — Understand
              Code. Visualize Intelligence. Build Better Software.
            </span>
          </div>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <GitBranch className="h-3.5 w-3.5 text-cv-primary" />
              Codename: CVISION · Phase 1
            </span>
            <Link href="/dashboard" className="hover:text-cv-text">
              Workspace
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
