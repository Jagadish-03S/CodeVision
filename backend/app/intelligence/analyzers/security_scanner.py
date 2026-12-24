"""Static security analyzer (never executes uploaded code, masks secret values)."""

from __future__ import annotations

import re
from dataclasses import dataclass

from app.intelligence.parser.safe_zip import read_repository_file
from app.models.repository import ProjectFile, Repository


@dataclass
class SecurityFinding:
    file_id: str
    relative_path: str
    line_number: int
    rule_id: str
    severity: str  # critical, high, medium, low
    title: str
    remediation: str
    snippet_masked: str


_RULES: list[tuple[str, str, re.Pattern[str], str, str]] = [
    (
        "SEC-AWS-KEY",
        "critical",
        re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
        "Possible hardcoded AWS Access Key ID",
        "Revoke and rotate this key immediately. Load credentials from environment variables or a secrets manager.",
    ),
    (
        "SEC-PRIVATE-KEY",
        "critical",
        re.compile(r"-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----"),
        "Hardcoded private key material",
        "Remove private keys from source control immediately, rotate the keypair, and store keys securely outside Git.",
    ),
    (
        "SEC-HARDCODED-SECRET",
        "high",
        re.compile(r"""(?i)\b(?:api_key|secret_key|password|access_token)\s*[:=]\s*['"]([^'"]{10,})['"]"""),
        "Possible hardcoded credential or secret",
        "Move secrets to environment variables (.env excluded from Git) or a secret vault.",
    ),
    (
        "SEC-SHELL-TRUE",
        "high",
        re.compile(r"subprocess\.(?:run|Popen|call|check_output)\([^)]*shell\s*=\s*True"),
        "subprocess invoked with shell=True",
        "Pass command arguments as a list with shell=False to prevent shell command injection.",
    ),
    (
        "SEC-TLS-VERIFY-OFF",
        "medium",
        re.compile(r"verify\s*=\s*False"),
        "TLS certificate verification disabled",
        "Keep TLS verification enabled (verify=True) to prevent man-in-the-middle attacks.",
    ),
    (
        "SEC-XSS-HTML",
        "high",
        re.compile(r"dangerouslySetInnerHTML\s*="),
        "React dangerouslySetInnerHTML usage",
        "Sanitize HTML with a strict allowlist (e.g. DOMPurify) or render structured JSX instead.",
    ),
    (
        "SEC-DEBUG-TRUE",
        "low",
        re.compile(r"(?i)^\s*DEBUG\s*=\s*True\b"),
        "Debug mode enabled in source code",
        "Control debug mode via environment configuration and disable it in production.",
    ),
]


def _mask_line(line: str) -> str:
    stripped = line.strip()[:140]
    # Redact quoted values that look like credentials
    return re.sub(r"""(['"])([^'"]{6,})(['"])""", r"\1***REDACTED***\3", stripped)


def run_security_scan(repo: Repository, files: list[ProjectFile]) -> list[SecurityFinding]:
    findings: list[SecurityFinding] = []
    for pf in files:
        if pf.is_binary:
            continue
        # Skip template example env files
        if pf.relative_path.endswith(".env.example"):
            continue
        try:
            source, _ = read_repository_file(repo.storage_key, pf.relative_path)
        except FileNotFoundError:
            continue

        for idx, line in enumerate(source.splitlines(), start=1):
            for rule_id, severity, pattern, title, remediation in _RULES:
                if pattern.search(line):
                    findings.append(
                        SecurityFinding(
                            file_id=str(pf.id),
                            relative_path=pf.relative_path,
                            line_number=idx,
                            rule_id=rule_id,
                            severity=severity,
                            title=title,
                            remediation=remediation,
                            snippet_masked=_mask_line(line),
                        )
                    )

    rank = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    findings.sort(key=lambda f: (rank.get(f.severity, 9), f.relative_path, f.line_number))
    return findings
