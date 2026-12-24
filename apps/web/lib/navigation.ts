export interface NavItem {
  id: string;
  label: string;
  href: string;
  phase: string;
  available: boolean;
  description: string;
}

export const DASHBOARD_NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/dashboard",
    phase: "Phase 1",
    available: true,
    description: "Workspace health, real database stats, and quick actions.",
  },
  {
    id: "projects",
    label: "Projects",
    href: "/dashboard/projects",
    phase: "Phase 1 Shell",
    available: true,
    description: "Project workspace shell. Full CRUD & auth arrive in Phase 2.",
  },
  {
    id: "explorer",
    label: "Code Explorer",
    href: "/dashboard/explorer",
    phase: "Phase 3–4",
    available: false,
    description: "Repository file tree, language detection, and Tree-sitter AST symbols.",
  },
  {
    id: "assistant",
    label: "AI Assistant",
    href: "/dashboard/assistant",
    phase: "Phase 6",
    available: false,
    description: "Repository-aware AI chat with exact file and line citations.",
  },
  {
    id: "architecture",
    label: "Architecture",
    href: "/dashboard/architecture",
    phase: "Phase 7",
    available: false,
    description: "Interactive 3D/2D architecture diagrams and dependency graphs.",
  },
  {
    id: "bugs",
    label: "Bug Detective",
    href: "/dashboard/bugs",
    phase: "Phase 8",
    available: false,
    description: "Static bug detection, unhandled exceptions, and duplicate logic.",
  },
  {
    id: "security",
    label: "Security",
    href: "/dashboard/security",
    phase: "Phase 9",
    available: false,
    description: "Hardcoded secret scanning, insecure patterns, and remediation.",
  },
  {
    id: "quality",
    label: "Code Quality",
    href: "/dashboard/quality",
    phase: "Phase 8",
    available: false,
    description: "Complexity metrics, maintainability indicators, and duplication reports.",
  },
  {
    id: "documentation",
    label: "Documentation",
    href: "/dashboard/documentation",
    phase: "Phase 9",
    available: false,
    description: "Automated README, API, module, and schema documentation generation.",
  },
  {
    id: "reports",
    label: "Reports",
    href: "/dashboard/reports",
    phase: "Phase 9",
    available: false,
    description: "Exportable technical analysis and security reports.",
  },
  {
    id: "ai-settings",
    label: "AI Settings",
    href: "/dashboard/ai-settings",
    phase: "Phase 1",
    available: true,
    description: "Configure OpenAI, Gemini, Anthropic, and Ollama with live tests.",
  },
  {
    id: "preferences",
    label: "Preferences",
    href: "/dashboard/preferences",
    phase: "Phase 1",
    available: true,
    description: "Visual motion preferences, theme defaults, and workspace info.",
  },
];
