"""Static Bug Detective and Code Quality analyzers (never executes uploaded code)."""

from __future__ import annotations

import ast
import re
from dataclasses import dataclass

from app.intelligence.parser.safe_zip import read_repository_file
from app.models.repository import ProjectFile, Repository


@dataclass
class BugFinding:
    file_id: str
    relative_path: str
    line_number: int
    rule_id: str
    severity: str  # high, medium, low
    confidence: str  # high, medium
    title: str
    explanation: str


@dataclass
class QualityFileMetric:
    file_id: str
    relative_path: str
    language: str
    line_count: int
    function_count: int
    max_function_lines: int
    complexity_score: int
    maintainability_index: int  # 0..100 heuristic


def _analyze_python_ast(pf: ProjectFile, source: str) -> tuple[list[BugFinding], int, int, int]:
    findings: list[BugFinding] = []
    func_count = 0
    max_func_lines = 0
    complexity = 1

    try:
        tree = ast.parse(source)
    except SyntaxError as exc:
        findings.append(
            BugFinding(
                file_id=str(pf.id),
                relative_path=pf.relative_path,
                line_number=exc.lineno or 1,
                rule_id="PY-SYNTAX-ERROR",
                severity="high",
                confidence="high",
                title="Python syntax error",
                explanation=f"Unable to parse Python file: {exc.msg}.",
            )
        )
        return findings, 0, 0, 1

    for node in ast.walk(tree):
        if isinstance(node, (ast.If, ast.For, ast.AsyncFor, ast.While, ast.ExceptHandler, ast.With, ast.BoolOp)):
            complexity += 1

        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            func_count += 1
            end_line = getattr(node, "end_lineno", node.lineno) or node.lineno
            length = max(1, end_line - node.lineno + 1)
            max_func_lines = max(max_func_lines, length)
            if length > 80:
                findings.append(
                    BugFinding(
                        file_id=str(pf.id),
                        relative_path=pf.relative_path,
                        line_number=node.lineno,
                        rule_id="QUAL-LONG-FUNC",
                        severity="low",
                        confidence="high",
                        title=f"Oversized function '{node.name}' ({length} lines)",
                        explanation="Long functions are harder to test and maintain. Consider splitting into focused helpers.",
                    )
                )
            for default in node.args.defaults:
                if isinstance(default, (ast.List, ast.Dict, ast.Set)):
                    findings.append(
                        BugFinding(
                            file_id=str(pf.id),
                            relative_path=pf.relative_path,
                            line_number=node.lineno,
                            rule_id="PY-MUTABLE-DEFAULT",
                            severity="medium",
                            confidence="high",
                            title=f"Mutable default argument in '{node.name}'",
                            explanation="Default list/dict/set arguments are shared across calls. Use None and initialize inside the function.",
                        )
                    )

        elif isinstance(node, ast.ExceptHandler):
            if node.type is None:
                findings.append(
                    BugFinding(
                        file_id=str(pf.id),
                        relative_path=pf.relative_path,
                        line_number=node.lineno,
                        rule_id="PY-BARE-EXCEPT",
                        severity="medium",
                        confidence="high",
                        title="Bare except clause",
                        explanation="Catching all exceptions without specifying a type hides bugs and interrupts signals like KeyboardInterrupt.",
                    )
                )
            if len(node.body) == 1 and isinstance(node.body[0], ast.Pass):
                findings.append(
                    BugFinding(
                        file_id=str(pf.id),
                        relative_path=pf.relative_path,
                        line_number=node.lineno,
                        rule_id="PY-SWALLOWED-EXCEPTION",
                        severity="medium",
                        confidence="high",
                        title="Swallowed exception (except ...: pass)",
                        explanation="Silently ignoring exceptions makes failures difficult to diagnose.",
                    )
                )

        elif isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in ("eval", "exec"):
            findings.append(
                BugFinding(
                    file_id=str(pf.id),
                    relative_path=pf.relative_path,
                    line_number=node.lineno,
                    rule_id="PY-DYNAMIC-EXEC",
                    severity="high",
                    confidence="high",
                    title=f"Dangerous dynamic call '{node.func.id}()'",
                    explanation="Avoid eval()/exec() on untrusted data due to arbitrary code execution risk.",
                )
            )

    return findings, func_count, max_func_lines, complexity


_JS_TODO_RE = re.compile(r"\b(TODO|FIXME|HACK)\b")
_JS_EMPTY_CATCH_RE = re.compile(r"catch\s*(?:\([^)]*\))?\s*\{\s*\}")
_JS_EVAL_RE = re.compile(r"\beval\s*\(")
_JS_BRANCH_RE = re.compile(r"\b(if|for|while|case|catch)\b|&&|\|\|")


def _analyze_generic(pf: ProjectFile, source: str) -> tuple[list[BugFinding], int]:
    findings: list[BugFinding] = []
    complexity = 1
    for idx, line in enumerate(source.splitlines(), start=1):
        complexity += len(_JS_BRANCH_RE.findall(line))
        if _JS_EVAL_RE.search(line) and pf.language in ("JavaScript", "TypeScript"):
            findings.append(
                BugFinding(
                    file_id=str(pf.id),
                    relative_path=pf.relative_path,
                    line_number=idx,
                    rule_id="JS-EVAL",
                    severity="high",
                    confidence="high",
                    title="Use of eval()",
                    explanation="Avoid eval() as it introduces code injection risks and hurts optimization.",
                )
            )
        if _JS_TODO_RE.search(line):
            findings.append(
                BugFinding(
                    file_id=str(pf.id),
                    relative_path=pf.relative_path,
                    line_number=idx,
                    rule_id="GEN-TODO",
                    severity="low",
                    confidence="medium",
                    title="Pending TODO / FIXME marker",
                    explanation="Track unresolved work items before production release.",
                )
            )

    if pf.language in ("JavaScript", "TypeScript"):
        for m in _JS_EMPTY_CATCH_RE.finditer(source):
            lineno = source[: m.start()].count("\n") + 1
            findings.append(
                BugFinding(
                    file_id=str(pf.id),
                    relative_path=pf.relative_path,
                    line_number=lineno,
                    rule_id="JS-EMPTY-CATCH",
                    severity="medium",
                    confidence="medium",
                    title="Empty catch block",
                    explanation="Swallowing errors in an empty catch block can mask runtime failures.",
                )
            )

    return findings, complexity


def run_bug_and_quality_analysis(
    repo: Repository,
    files: list[ProjectFile],
) -> tuple[list[BugFinding], list[QualityFileMetric]]:
    all_findings: list[BugFinding] = []
    metrics: list[QualityFileMetric] = []

    for pf in files:
        if pf.is_binary:
            continue
        try:
            source, _ = read_repository_file(repo.storage_key, pf.relative_path)
        except FileNotFoundError:
            continue

        if pf.language == "Python":
            findings, func_count, max_func_lines, complexity = _analyze_python_ast(pf, source)
        else:
            findings, complexity = _analyze_generic(pf, source)
            func_count = 0
            max_func_lines = 0

        all_findings.extend(findings)
        # Heuristic maintainability score (100 = cleanest, decreases with size/complexity)
        penalty = min(75, int((pf.line_count / 25) + (complexity * 1.4)))
        maintainability = max(15, 100 - penalty)

        metrics.append(
            QualityFileMetric(
                file_id=str(pf.id),
                relative_path=pf.relative_path,
                language=pf.language or "Other",
                line_count=pf.line_count,
                function_count=func_count,
                max_function_lines=max_func_lines,
                complexity_score=complexity,
                maintainability_index=maintainability,
            )
        )

    sev_rank = {"high": 0, "medium": 1, "low": 2}
    all_findings.sort(key=lambda f: (sev_rank.get(f.severity, 9), f.relative_path, f.line_number))
    metrics.sort(key=lambda m: m.complexity_score, reverse=True)
    return all_findings, metrics
