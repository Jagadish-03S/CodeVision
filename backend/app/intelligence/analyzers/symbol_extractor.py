"""Static symbol and import extraction (Python AST + multi-language structural patterns).

Never executes uploaded source code.
"""

from __future__ import annotations

import ast
import re
from dataclasses import dataclass


@dataclass
class ExtractedSymbol:
    name: str
    kind: str  # function, async_function, class, interface, type, method, struct, enum
    line_start: int
    line_end: int | None
    signature: str | None
    parser_engine: str


@dataclass
class ExtractedDependency:
    target_module: str
    dependency_type: str  # import, from_import, require, include, use
    line_number: int


def _extract_python(source: str) -> tuple[list[ExtractedSymbol], list[ExtractedDependency]]:
    symbols: list[ExtractedSymbol] = []
    deps: list[ExtractedDependency] = []

    try:
        tree = ast.parse(source)
    except SyntaxError:
        return symbols, deps

    lines = source.splitlines()

    def _sig(lineno: int) -> str | None:
        if 1 <= lineno <= len(lines):
            return lines[lineno - 1].strip()[:240]
        return None

    for node in ast.walk(tree):
        if isinstance(node, ast.ClassDef):
            symbols.append(
                ExtractedSymbol(
                    name=node.name,
                    kind="class",
                    line_start=node.lineno,
                    line_end=getattr(node, "end_lineno", None),
                    signature=_sig(node.lineno),
                    parser_engine="python-ast",
                )
            )
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            kind = "async_function" if isinstance(node, ast.AsyncFunctionDef) else "function"
            symbols.append(
                ExtractedSymbol(
                    name=node.name,
                    kind=kind,
                    line_start=node.lineno,
                    line_end=getattr(node, "end_lineno", None),
                    signature=_sig(node.lineno),
                    parser_engine="python-ast",
                )
            )
        elif isinstance(node, ast.Import):
            for alias in node.names:
                deps.append(
                    ExtractedDependency(
                        target_module=alias.name,
                        dependency_type="import",
                        line_number=node.lineno,
                    )
                )
        elif isinstance(node, ast.ImportFrom):
            prefix = "." * (node.level or 0)
            module = f"{prefix}{node.module or ''}"
            if module:
                deps.append(
                    ExtractedDependency(
                        target_module=module,
                        dependency_type="from_import",
                        line_number=node.lineno,
                    )
                )

    symbols.sort(key=lambda s: s.line_start)
    deps.sort(key=lambda d: d.line_number)
    return symbols, deps


_JS_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"^\s*(?:export\s+)?(?:default\s+)?class\s+([A-Za-z_$][\w$]*)"), "class"),
    (re.compile(r"^\s*(?:export\s+)?(?:default\s+)?async\s+function\s+([A-Za-z_$][\w$]*)"), "async_function"),
    (re.compile(r"^\s*(?:export\s+)?(?:default\s+)?function\s+([A-Za-z_$][\w$]*)"), "function"),
    (re.compile(r"^\s*(?:export\s+)?interface\s+([A-Za-z_$][\w$]*)"), "interface"),
    (re.compile(r"^\s*(?:export\s+)?type\s+([A-Za-z_$][\w$]*)\s*="), "type"),
    (re.compile(r"^\s*(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>"), "function"),
]
_JS_IMPORT_RE = re.compile(r"""from\s+['"]([^'"]+)['"]""")
_JS_REQUIRE_RE = re.compile(r"""require\(\s*['"]([^'"]+)['"]\s*\)""")


def _extract_js_ts(source: str) -> tuple[list[ExtractedSymbol], list[ExtractedDependency]]:
    symbols: list[ExtractedSymbol] = []
    deps: list[ExtractedDependency] = []

    for idx, line in enumerate(source.splitlines(), start=1):
        for pattern, kind in _JS_PATTERNS:
            m = pattern.match(line)
            if m:
                symbols.append(
                    ExtractedSymbol(
                        name=m.group(1),
                        kind=kind,
                        line_start=idx,
                        line_end=None,
                        signature=line.strip()[:240],
                        parser_engine="structural-regex",
                    )
                )
                break

        for m in _JS_IMPORT_RE.finditer(line):
            deps.append(
                ExtractedDependency(
                    target_module=m.group(1),
                    dependency_type="import",
                    line_number=idx,
                )
            )
        for m in _JS_REQUIRE_RE.finditer(line):
            deps.append(
                ExtractedDependency(
                    target_module=m.group(1),
                    dependency_type="require",
                    line_number=idx,
                )
            )

    return symbols, deps


_GO_FUNC_RE = re.compile(r"^\s*func\s+(?:\([^)]*\)\s+)?([A-Za-z_]\w*)\s*\(")
_GO_TYPE_RE = re.compile(r"^\s*type\s+([A-Za-z_]\w*)\s+(struct|interface)")
_GO_IMPORT_RE = re.compile(r'^\s*(?:import\s+)?"([^"]+)"')


def _extract_go(source: str) -> tuple[list[ExtractedSymbol], list[ExtractedDependency]]:
    symbols: list[ExtractedSymbol] = []
    deps: list[ExtractedDependency] = []
    for idx, line in enumerate(source.splitlines(), start=1):
        mf = _GO_FUNC_RE.match(line)
        if mf:
            symbols.append(ExtractedSymbol(mf.group(1), "function", idx, None, line.strip()[:240], "structural-regex"))
        mt = _GO_TYPE_RE.match(line)
        if mt:
            symbols.append(ExtractedSymbol(mt.group(1), mt.group(2), idx, None, line.strip()[:240], "structural-regex"))
        mi = _GO_IMPORT_RE.match(line)
        if mi and not line.strip().startswith("//"):
            deps.append(ExtractedDependency(mi.group(1), "import", idx))
    return symbols, deps


_RS_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"^\s*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?fn\s+([A-Za-z_]\w*)"), "function"),
    (re.compile(r"^\s*(?:pub(?:\([^)]*\))?\s+)?struct\s+([A-Za-z_]\w*)"), "struct"),
    (re.compile(r"^\s*(?:pub(?:\([^)]*\))?\s+)?enum\s+([A-Za-z_]\w*)"), "enum"),
    (re.compile(r"^\s*(?:pub(?:\([^)]*\))?\s+)?trait\s+([A-Za-z_]\w*)"), "interface"),
]
_RS_USE_RE = re.compile(r"^\s*(?:pub\s+)?use\s+([^;]+);")


def _extract_rust(source: str) -> tuple[list[ExtractedSymbol], list[ExtractedDependency]]:
    symbols: list[ExtractedSymbol] = []
    deps: list[ExtractedDependency] = []
    for idx, line in enumerate(source.splitlines(), start=1):
        for pattern, kind in _RS_PATTERNS:
            m = pattern.match(line)
            if m:
                symbols.append(ExtractedSymbol(m.group(1), kind, idx, None, line.strip()[:240], "structural-regex"))
                break
        mu = _RS_USE_RE.match(line)
        if mu:
            deps.append(ExtractedDependency(mu.group(1).strip(), "use", idx))
    return symbols, deps


_JAVA_CLASS_RE = re.compile(r"^\s*(?:public|private|protected)?\s*(?:abstract|final)?\s*(class|interface|enum)\s+([A-Za-z_]\w*)")
_JAVA_IMPORT_RE = re.compile(r"^\s*import\s+(?:static\s+)?([^;]+);")


def _extract_java(source: str) -> tuple[list[ExtractedSymbol], list[ExtractedDependency]]:
    symbols: list[ExtractedSymbol] = []
    deps: list[ExtractedDependency] = []
    for idx, line in enumerate(source.splitlines(), start=1):
        mc = _JAVA_CLASS_RE.match(line)
        if mc:
            symbols.append(ExtractedSymbol(mc.group(2), mc.group(1), idx, None, line.strip()[:240], "structural-regex"))
        mi = _JAVA_IMPORT_RE.match(line)
        if mi:
            deps.append(ExtractedDependency(mi.group(1).strip(), "import", idx))
    return symbols, deps


def extract_code_intelligence(
    language: str,
    source: str,
) -> tuple[list[ExtractedSymbol], list[ExtractedDependency]]:
    """Extract symbols and dependencies safely using static analysis."""
    if language == "Python":
        return _extract_python(source)
    if language in ("TypeScript", "JavaScript"):
        return _extract_js_ts(source)
    if language == "Go":
        return _extract_go(source)
    if language == "Rust":
        return _extract_rust(source)
    if language == "Java":
        return _extract_java(source)
    return [], []
