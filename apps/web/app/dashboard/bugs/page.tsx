import { UpcomingModule } from "@/components/dashboard/UpcomingModule";

export default function BugsPage() {
  return (
    <UpcomingModule
      title="Bug Detective"
      phase="Phase 8"
      description="Automated static analysis to detect potential bugs, unhandled exceptions, null-reference risks, and suspicious patterns without executing uploaded code."
      plannedCapabilities={[
        "Severity and confidence scoring per finding",
        "Duplicate logic and suspicious control-flow detection",
        "Actionable explanations linked to exact file and line locations",
      ]}
    />
  );
}
