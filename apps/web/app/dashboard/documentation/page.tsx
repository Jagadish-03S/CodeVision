import { UpcomingModule } from "@/components/dashboard/UpcomingModule";

export default function DocumentationPage() {
  return (
    <UpcomingModule
      title="Documentation Generator"
      phase="Phase 9"
      description="Generate grounded READMEs, module docs, API specifications, and database schema explanations directly from repository analysis."
      plannedCapabilities={[
        "Automated README and onboarding guide generation",
        "API endpoint and schema documentation drafts",
        "Module-by-module technical summaries grounded in AST symbols",
      ]}
    />
  );
}
