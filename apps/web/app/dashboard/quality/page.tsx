import { UpcomingModule } from "@/components/dashboard/UpcomingModule";

export default function QualityPage() {
  return (
    <UpcomingModule
      title="Code Quality Engine"
      phase="Phase 8"
      description="Measure complexity, maintainability indicators, oversized functions, and code duplication across your codebase."
      plannedCapabilities={[
        "Cyclomatic and cognitive complexity metrics",
        "Oversized function and module hotspot detection",
        "Historical quality trends per project and commit",
      ]}
    />
  );
}
