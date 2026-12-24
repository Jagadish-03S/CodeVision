import { UpcomingModule } from "@/components/dashboard/UpcomingModule";

export default function ArchitecturePage() {
  return (
    <UpcomingModule
      title="Architecture Visualizer"
      phase="Phase 7"
      description="Explore interactive dependency graphs, module relationships, and system-level architecture diagrams generated directly from parsed code."
      plannedCapabilities={[
        "Interactive module and function dependency graph explorer",
        "Layer and package clustering with zoom/pan navigation",
        "Exportable architecture diagrams and relationship summaries",
      ]}
    />
  );
}
