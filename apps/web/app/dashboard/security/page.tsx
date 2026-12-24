import { UpcomingModule } from "@/components/dashboard/UpcomingModule";

export default function SecurityPage() {
  return (
    <UpcomingModule
      title="Security Analyzer"
      phase="Phase 9"
      description="Static security analysis for hardcoded credentials, insecure configurations, common vulnerability patterns, and dependency risks."
      plannedCapabilities={[
        "Hardcoded secret and API key detection",
        "Integration with established static-analysis rulesets",
        "Actionable remediation guidance without executing untrusted code",
      ]}
    />
  );
}
