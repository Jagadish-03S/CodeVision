import { UpcomingModule } from "@/components/dashboard/UpcomingModule";

export default function ReportsPage() {
  return (
    <UpcomingModule
      title="Reports"
      phase="Phase 9"
      description="Export structured technical, code quality, architecture, and security reports for engineering reviews."
      plannedCapabilities={[
        "Generate Markdown and structured JSON analysis reports",
        "Snapshot findings across analysis runs",
        "Shareable executive and developer-level summaries",
      ]}
    />
  );
}
