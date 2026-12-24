import { UpcomingModule } from "@/components/dashboard/UpcomingModule";

export default function ExplorerPage() {
  return (
    <UpcomingModule
      title="Code Explorer"
      phase="Phase 3–4"
      description="Inspect imported repositories with fast multi-language file trees, Tree-sitter AST symbol extraction, and instant code navigation."
      plannedCapabilities={[
        "Safe ZIP ingestion and directory structure scanning",
        "Language detection for Python, JS/TS, Java, Go, Rust, C/C++, C#, and more",
        "Function, class, module, and import symbol indexing",
      ]}
    />
  );
}
