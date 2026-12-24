"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Compass,
  GitBranch,
  Layers,
  Shield,
  Terminal,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";

const IntelligenceCore3D = dynamic(
  () =>
    import("@/components/landing/IntelligenceCore3D").then(
      (mod) => mod.IntelligenceCore3D,
    ),
  { ssr: false },
);

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-[#050711] text-[#EDF2FF]">
      {/* Volumetric ambient depth */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 cv-grid-overlay opacity-40" />
        <div className="absolute right-[-8%] top-[-12%] h-[720px] w-[720px] rounded-full bg-[#5678FF]/12 blur-[160px]" />
        <div className="absolute left-[-10%] top-[28%] h-[520px] w-[520px] rounded-full bg-[#A18AFF]/10 blur-[150px]" />
        <div className="absolute bottom-[-10%] right-[18%] h-[460px] w-[460px] rounded-full bg-[#54E5F2]/8 blur-[140px]" />
      </div>

      {/* Minimal Floating Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#050711]/70 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-6 lg:px-10">
          <Logo href="/" />
          <nav className="hidden items-center gap-8 text-[13px] text-[#8B98B8] md:flex">
            <a href="#understand" className="transition hover:text-[#EDF2FF]">
              Intelligence
            </a>
            <a href="#dependencies" className="transition hover:text-[#EDF2FF]">
              Architecture
            </a>
            <a href="#detect" className="transition hover:text-[#EDF2FF]">
              Analysis
            </a>
            <a href="#collaborate" className="transition hover:text-[#EDF2FF]">
              AI Assistant
            </a>
          </nav>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full border border-[#5678FF]/45 bg-[#5678FF]/12 px-4 py-1.5 text-[13px] font-medium text-[#EDF2FF] transition hover:bg-[#5678FF]/25"
          >
            Open Workspace
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="relative z-10">
        {/* CINEMATIC FULL-VIEWPORT HERO */}
        <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1400px] items-center px-6 py-12 lg:px-10">
          <div className="grid w-full items-center gap-8 lg:grid-cols-12">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5"
            >
              <div className="inline-flex items-center gap-2.5 text-[11px] font-medium tracking-[0.22em] text-[#54E5F2] uppercase font-mono">
                <span className="h-1.5 w-1.5 rounded-full bg-[#54E5F2] shadow-[0_0_12px_#54E5F2]" />
                CodeVision OS · v0.1
              </div>

              <h1 className="mt-6 text-5xl font-semibold leading-[1.03] tracking-[-0.03em] sm:text-6xl xl:text-[68px]">
                See Beyond
                <br />
                The Code.
                <span className="mt-1 block cv-gradient-text">
                  Understand Everything.
                </span>
              </h1>

              <p className="mt-7 max-w-md text-[15px] leading-[1.7] text-[#8B98B8]">
                An intelligent engineering environment that transforms complex
                software repositories into understandable, visual and actionable
                intelligence.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Link
                  href="/dashboard"
                  className="group inline-flex items-center gap-2.5 rounded-full bg-[#EDF2FF] px-6 py-3 text-[13px] font-semibold text-[#050711] transition hover:bg-[#54E5F2]"
                >
                  Explore Workspace
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </Link>
                <a
                  href="#understand"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-[13px] font-medium text-[#EDF2FF] transition hover:border-[#5678FF]/60 hover:bg-[#111631]/60"
                >
                  Discover Intelligence
                </a>
              </div>

              <div className="mt-12 flex items-center gap-8 border-t border-white/[0.08] pt-6 font-mono text-[11px] text-[#8B98B8]">
                <div>
                  <span className="block text-[#EDF2FF]">Multi-AI</span>
                  OpenAI · Gemini · Claude · Ollama
                </div>
                <div className="h-7 w-px bg-white/[0.08]" />
                <div>
                  <span className="block text-[#EDF2FF]">Zero Execution</span>
                  Static & safe analysis
                </div>
              </div>
            </motion.div>

            {/* Right Unboxed Floating 3D Intelligence Core */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.95, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-[420px] sm:h-[520px] lg:col-span-7 lg:h-[640px]"
            >
              <IntelligenceCore3D />
            </motion.div>
          </div>
        </section>

        {/* SECTION 1 — Understand Your Codebase (Split Editorial + AST Pane) */}
        <section
          id="understand"
          className="border-t border-white/[0.06] py-28"
        >
          <div className="mx-auto grid max-w-[1400px] items-center gap-14 px-6 lg:grid-cols-12 lg:px-10">
            <div className="lg:col-span-5">
              <span className="font-mono text-[11px] tracking-[0.2em] text-[#54E5F2]">
                01 / UNDERSTAND
              </span>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Understand Your Codebase.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[#8B98B8]">
                Upload a ZIP archive or import directly from GitHub. CodeVision
                maps files, detects languages, and extracts functions, classes,
                and imports statically without ever running untrusted code.
              </p>
              <Link
                href="/dashboard/explorer"
                className="mt-7 inline-flex items-center gap-2 text-[13px] font-medium text-[#54E5F2] hover:underline"
              >
                Open Code Explorer <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#0D1226] to-[#050711] p-6 font-mono text-xs shadow-card">
                <div className="mb-4 flex items-center gap-2 text-[11px] text-[#8B98B8]">
                  <Terminal className="h-3.5 w-3.5 text-[#54E5F2]" />
                  <span>intelligence/indexer.py · python-ast</span>
                </div>
                <pre className="overflow-x-auto leading-7 text-[#EDF2FF]/90">
                  <span className="text-[#A18AFF]">class</span>{" "}
                  <span className="text-[#54E5F2]">CodeSymbol</span>{" "}
                  <span className="text-[#8B98B8]">→ indexed (L11–L29)</span>
                  {"\n"}
                  <span className="text-[#A18AFF]">def</span>{" "}
                  <span className="text-[#5678FF]">extract_code_intelligence</span>
                  <span className="text-[#8B98B8]">(language, source) → AST symbols</span>
                  {"\n"}
                  <span className="text-[#A18AFF]">import</span>{" "}
                  <span className="text-[#EDF2FF]">safe_zip</span>{" "}
                  <span className="text-[#8B98B8]">→ resolved internal edge</span>
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2 — Discover Hidden Dependencies (Full-Width Constellation) */}
        <section
          id="dependencies"
          className="border-t border-white/[0.06] bg-[#090D1A]/60 py-28"
        >
          <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-xl">
                <span className="font-mono text-[11px] tracking-[0.2em] text-[#5678FF]">
                  02 / ARCHITECTURE
                </span>
                <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                  Discover Hidden Dependencies.
                </h2>
                <p className="mt-4 text-[15px] leading-relaxed text-[#8B98B8]">
                  See how modules connect across your system with interactive
                  dependency graphs, inbound/outbound link inspection, and
                  module grouping.
                </p>
              </div>
              <Link
                href="/dashboard/architecture"
                className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5678FF] hover:text-[#54E5F2]"
              >
                Launch Architecture Canvas <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-12 overflow-hidden rounded-3xl border border-white/[0.07] bg-[#050711]/90 p-6">
              <svg viewBox="0 0 1000 220" className="h-[220px] w-full">
                <g stroke="#5678FF" strokeOpacity="0.32" strokeWidth="1.2">
                  <line x1="120" y1="110" x2="310" y2="60" />
                  <line x1="120" y1="110" x2="310" y2="160" />
                  <line x1="310" y1="60" x2="520" y2="110" />
                  <line x1="310" y1="160" x2="520" y2="110" />
                  <line x1="520" y1="110" x2="730" y2="55" />
                  <line x1="520" y1="110" x2="730" y2="165" />
                  <line x1="730" y1="55" x2="900" y2="110" />
                  <line x1="730" y1="165" x2="900" y2="110" />
                </g>
                {[
                  { x: 120, y: 110, label: "web/", c: "#54E5F2" },
                  { x: 310, y: 60, label: "api-client/", c: "#5678FF" },
                  { x: 310, y: 160, label: "shared-types/", c: "#A18AFF" },
                  { x: 520, y: 110, label: "api/v1/", c: "#54E5F2" },
                  { x: 730, y: 55, label: "intelligence/", c: "#5678FF" },
                  { x: 730, y: 165, label: "security/", c: "#A18AFF" },
                  { x: 900, y: 110, label: "postgres", c: "#54E5F2" },
                ].map((n) => (
                  <g key={n.label} transform={`translate(${n.x}, ${n.y})`}>
                    <circle r="10" fill={n.c} />
                    <circle r="20" fill={n.c} fillOpacity="0.1" />
                    <text
                      y="32"
                      textAnchor="middle"
                      fill="#EDF2FF"
                      fontSize="11"
                      className="font-mono"
                    >
                      {n.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>
        </section>

        {/* SECTION 3 — Detect Problems Before They Grow (Horizontal Rail) */}
        <section id="detect" className="border-t border-white/[0.06] py-28">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
            <span className="font-mono text-[11px] tracking-[0.2em] text-[#A18AFF]">
              03 / ANALYSIS & SECURITY
            </span>
            <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Detect Problems Before They Grow.
            </h2>

            <div className="mt-14 divide-y divide-white/[0.07] border-y border-white/[0.07]">
              {[
                {
                  icon: Compass,
                  label: "Bug Detective",
                  desc: "Bare except clauses, mutable default args, dynamic eval/exec, oversized functions, and empty catch blocks.",
                  href: "/dashboard/bugs",
                  accent: "text-[#54E5F2]",
                },
                {
                  icon: Shield,
                  label: "Security Intelligence",
                  desc: "Hardcoded keys, shell=True, disabled TLS verification, and XSS sinks — with matched secret values redacted.",
                  href: "/dashboard/security",
                  accent: "text-[#A18AFF]",
                },
                {
                  icon: Layers,
                  label: "Code Quality Engine",
                  desc: "Per-file complexity, function sizes, and heuristic maintainability scoring across indexed repositories.",
                  href: "/dashboard/quality",
                  accent: "text-[#5678FF]",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="group flex flex-col justify-between gap-4 py-8 transition hover:px-3 md:flex-row md:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <Icon className={`h-5 w-5 ${item.accent}`} />
                      <h3 className="text-xl font-medium text-[#EDF2FF]">
                        {item.label}
                      </h3>
                    </div>
                    <p className="max-w-lg text-sm text-[#8B98B8]">
                      {item.desc}
                    </p>
                    <ArrowUpRight className="h-5 w-5 shrink-0 text-[#8B98B8] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#EDF2FF]" />
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 4 — Collaborate With AI (Editorial Centerpiece) */}
        <section
          id="collaborate"
          className="border-t border-white/[0.06] bg-gradient-to-b from-[#090D1A]/60 to-[#050711] py-32"
        >
          <div className="mx-auto max-w-4xl px-6 text-center">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-[#54E5F2]">
              <Bot className="h-3.5 w-3.5" /> 04 / COLLABORATE WITH AI
            </span>
            <h2 className="mt-5 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Ask your repository.
              <br />
              <span className="cv-gradient-text">
                Get answers grounded in real lines.
              </span>
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-[#8B98B8]">
              Connect OpenAI, Google Gemini, Anthropic Claude, or local Ollama
              models with Fernet-encrypted credentials and exact file/line
              citations.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#EDF2FF] px-7 py-3.5 text-[13px] font-semibold text-[#050711] transition hover:bg-[#54E5F2]"
              >
                Enter Intelligence OS
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard/ai-settings"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-7 py-3.5 text-[13px] font-medium text-[#EDF2FF] transition hover:border-[#5678FF]/60"
              >
                Configure AI Providers
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] py-10">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-4 px-6 text-xs text-[#8B98B8] sm:flex-row lg:px-10">
          <div className="flex items-center gap-3">
            <Logo href="/" compact />
            <span className="font-mono tracking-wider text-[#EDF2FF]">
              CODEVISION
            </span>
            <span>— Intelligence for every line.</span>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
            <GitBranch className="h-3.5 w-3.5 text-[#5678FF]" />
            CVISION · Web + Desktop Architecture
          </span>
        </div>
      </footer>
    </div>
  );
}
