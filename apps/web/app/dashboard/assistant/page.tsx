import { UpcomingModule } from "@/components/dashboard/UpcomingModule";

export default function AssistantPage() {
  return (
    <UpcomingModule
      title="AI Code Assistant"
      phase="Phase 6"
      description="Repository-aware conversational assistant backed by pgvector semantic search and your configured AI provider."
      plannedCapabilities={[
        "Chat with an entire indexed repository using real source code context",
        "Provide exact file path and line number references in answers",
        "Persist project-scoped conversation history across sessions",
      ]}
    />
  );
}
