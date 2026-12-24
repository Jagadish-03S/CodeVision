"""Multi-language detection based on filename, extension, and simple ignore rules."""

from pathlib import PurePosixPath

IGNORED_DIRS = {
    ".git",
    "node_modules",
    ".next",
    "__pycache__",
    ".venv",
    "venv",
    "dist",
    "build",
    "target",
    ".pytest_cache",
    ".mypy_cache",
    ".idea",
    ".vscode",
}

EXTENSION_LANGUAGE_MAP: dict[str, str] = {
    ".py": "Python",
    ".pyi": "Python",
    ".js": "JavaScript",
    ".mjs": "JavaScript",
    ".cjs": "JavaScript",
    ".jsx": "JavaScript",
    ".ts": "TypeScript",
    ".mts": "TypeScript",
    ".cts": "TypeScript",
    ".tsx": "TypeScript",
    ".java": "Java",
    ".c": "C",
    ".h": "C",
    ".cpp": "C++",
    ".cc": "C++",
    ".cxx": "C++",
    ".hpp": "C++",
    ".hh": "C++",
    ".cs": "C#",
    ".go": "Go",
    ".rs": "Rust",
    ".rb": "Ruby",
    ".php": "PHP",
    ".kt": "Kotlin",
    ".kts": "Kotlin",
    ".swift": "Swift",
    ".dart": "Dart",
    ".sql": "SQL",
    ".sh": "Shell",
    ".bash": "Shell",
    ".zsh": "Shell",
    ".ps1": "PowerShell",
    ".html": "HTML",
    ".htm": "HTML",
    ".css": "CSS",
    ".scss": "SCSS",
    ".sass": "Sass",
    ".json": "JSON",
    ".yaml": "YAML",
    ".yml": "YAML",
    ".toml": "TOML",
    ".xml": "XML",
    ".md": "Markdown",
    ".txt": "Text",
    ".env": "Config",
    ".ini": "Config",
    ".cfg": "Config",
}

FILENAME_LANGUAGE_MAP: dict[str, str] = {
    "dockerfile": "Dockerfile",
    "makefile": "Makefile",
    "cmakelists.txt": "CMake",
    "cargo.toml": "TOML",
    "requirements.txt": "Text",
    ".gitignore": "Config",
    ".dockerignore": "Config",
    ".env.example": "Config",
}


def should_ignore_path(relative_path: str) -> bool:
    parts = PurePosixPath(relative_path).parts
    return any(part in IGNORED_DIRS for part in parts)


def detect_language(relative_path: str) -> tuple[str | None, str]:
    """Return (extension, language_name) for a normalized POSIX path."""
    path = PurePosixPath(relative_path)
    name_lower = path.name.lower()
    ext = path.suffix.lower() or None

    if name_lower in FILENAME_LANGUAGE_MAP:
        return ext, FILENAME_LANGUAGE_MAP[name_lower]
    if ext and ext in EXTENSION_LANGUAGE_MAP:
        return ext, EXTENSION_LANGUAGE_MAP[ext]
    return ext, "Other"
