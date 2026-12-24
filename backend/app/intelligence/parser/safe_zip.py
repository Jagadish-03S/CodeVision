"""Hardened ZIP ingestion with path-traversal, symlink, and archive-bomb defenses.

Never executes uploaded source code.
"""

from __future__ import annotations

import hashlib
import io
import os
import shutil
import stat
import uuid
import zipfile
from dataclasses import dataclass
from pathlib import Path, PurePosixPath

from app.intelligence.parser.language_detector import (
    detect_language,
    should_ignore_path,
)

MAX_UPLOAD_BYTES = 50 * 1024 * 1024  # 50 MB compressed upload cap
MAX_EXTRACTED_BYTES = 150 * 1024 * 1024  # 150 MB total uncompressed cap
MAX_SINGLE_FILE_BYTES = 5 * 1024 * 1024  # 5 MB per file cap
MAX_FILE_COUNT = 2500
MAX_COMPRESSION_RATIO = 100.0  # Archive-bomb ratio safeguard
EXCERPT_CHAR_LIMIT = 400


class UnsafeArchiveError(ValueError):
    """Raised when an uploaded archive violates security or size policies."""


@dataclass
class ExtractedFileMeta:
    relative_path: str
    extension: str | None
    language: str
    size_bytes: int
    line_count: int
    sha256_hash: str
    is_binary: bool
    excerpt: str | None


@dataclass
class SafeExtractionResult:
    storage_key: str
    extract_dir: Path
    files: list[ExtractedFileMeta]
    total_size_bytes: int
    language_breakdown: dict[str, int]


def get_storage_root() -> Path:
    custom = os.environ.get("CODEVISION_STORAGE_DIR")
    if custom:
        root = Path(custom).resolve()
    else:
        # <repo_root>/storage/repositories
        root = Path(__file__).resolve().parents[4] / "storage" / "repositories"
    root.mkdir(parents=True, exist_ok=True)
    return root


def _is_symlink_zip_entry(info: zipfile.ZipInfo) -> bool:
    unix_mode = info.external_attr >> 16
    return stat.S_ISLNK(unix_mode)


def _normalize_safe_relpath(raw_name: str) -> str:
    # Reject null bytes and Windows drive prefixes or backslashes traversal
    if "\x00" in raw_name:
        raise UnsafeArchiveError("Archive contains invalid null-byte path.")
    normalized = raw_name.replace("\\", "/")
    if normalized.startswith("/") or (len(normalized) >= 2 and normalized[1] == ":"):
        raise UnsafeArchiveError(f"Absolute path rejected in archive: {raw_name}")

    pure = PurePosixPath(normalized)
    if any(part == ".." for part in pure.parts):
        raise UnsafeArchiveError(f"Path traversal rejected in archive: {raw_name}")

    parts = [p for p in pure.parts if p not in ("", ".")]
    if not parts:
        raise UnsafeArchiveError("Empty path entry in archive.")
    return "/".join(parts)


def _strip_single_root_folder(paths: list[str]) -> str | None:
    if not paths:
        return None
    first_parts = {p.split("/", 1)[0] for p in paths if "/" in p}
    if len(first_parts) == 1 and all("/" in p for p in paths):
        return next(iter(first_parts))
    return None


def _is_binary_bytes(sample: bytes) -> bool:
    if b"\x00" in sample:
        return True
    try:
        sample.decode("utf-8")
        return False
    except UnicodeDecodeError:
        return True


def safely_extract_zip(archive_bytes: bytes) -> SafeExtractionResult:
    """Validate and safely extract a ZIP archive into an isolated storage directory."""
    if not archive_bytes:
        raise UnsafeArchiveError("Uploaded ZIP file is empty.")
    if len(archive_bytes) > MAX_UPLOAD_BYTES:
        raise UnsafeArchiveError(
            f"Archive exceeds maximum upload size of {MAX_UPLOAD_BYTES // (1024 * 1024)} MB."
        )

    storage_root = get_storage_root()
    storage_key = str(uuid.uuid4())
    extract_dir = (storage_root / storage_key).resolve()
    extract_dir.mkdir(parents=True, exist_ok=True)

    try:
        with zipfile.ZipFile(io.BytesIO(archive_bytes)) as zf:
            infos = [i for i in zf.infolist() if not i.is_dir()]
            if not infos:
                raise UnsafeArchiveError("ZIP archive contains no files.")
            if len(infos) > MAX_FILE_COUNT:
                raise UnsafeArchiveError(
                    f"Archive exceeds maximum allowed file count ({MAX_FILE_COUNT})."
                )

            validated_entries: list[tuple[zipfile.ZipInfo, str]] = []
            for info in infos:
                if _is_symlink_zip_entry(info):
                    raise UnsafeArchiveError(f"Symlink entries are not permitted: {info.filename}")

                rel_path = _normalize_safe_relpath(info.filename)
                if info.file_size > MAX_SINGLE_FILE_BYTES:
                    raise UnsafeArchiveError(
                        f"File '{rel_path}' exceeds {MAX_SINGLE_FILE_BYTES // (1024 * 1024)} MB limit."
                    )

                if info.compress_size > 0:
                    ratio = info.file_size / info.compress_size
                    if ratio > MAX_COMPRESSION_RATIO and info.file_size > 1024 * 1024:
                        raise UnsafeArchiveError(
                            f"Suspicious compression ratio detected in '{rel_path}' (possible archive bomb)."
                        )

                validated_entries.append((info, rel_path))

            common_root = _strip_single_root_folder([rp for _, rp in validated_entries])
            extracted_files: list[ExtractedFileMeta] = []
            language_counts: dict[str, int] = {}
            total_bytes = 0

            for info, raw_rel in validated_entries:
                rel_path = (
                    raw_rel[len(common_root) + 1 :]
                    if common_root and raw_rel.startswith(f"{common_root}/")
                    else raw_rel
                )
                if not rel_path or should_ignore_path(rel_path):
                    continue

                dest_path = (extract_dir / rel_path).resolve()
                if not str(dest_path).startswith(str(extract_dir) + os.sep):
                    raise UnsafeArchiveError(f"Resolved path escapes target directory: {rel_path}")

                dest_path.parent.mkdir(parents=True, exist_ok=True)
                hasher = hashlib.sha256()
                written = 0
                sample = bytearray()

                with zf.open(info, "r") as src, open(dest_path, "wb") as dst:
                    while True:
                        chunk = src.read(65536)
                        if not chunk:
                            break
                        written += len(chunk)
                        total_bytes += len(chunk)
                        if written > MAX_SINGLE_FILE_BYTES:
                            raise UnsafeArchiveError(
                                f"File '{rel_path}' exceeded allowed uncompressed size."
                            )
                        if total_bytes > MAX_EXTRACTED_BYTES:
                            raise UnsafeArchiveError(
                                f"Archive exceeded total extracted size limit ({MAX_EXTRACTED_BYTES // (1024 * 1024)} MB)."
                            )
                        hasher.update(chunk)
                        dst.write(chunk)
                        if len(sample) < 4096:
                            sample.extend(chunk[: 4096 - len(sample)])

                is_binary = _is_binary_bytes(bytes(sample))
                line_count = 0
                excerpt: str | None = None
                if not is_binary:
                    text = dest_path.read_text(encoding="utf-8", errors="replace")
                    line_count = text.count("\n") + (1 if text else 0)
                    excerpt = text[:EXCERPT_CHAR_LIMIT] if text else None

                ext, language = detect_language(rel_path)
                language_counts[language] = language_counts.get(language, 0) + 1

                extracted_files.append(
                    ExtractedFileMeta(
                        relative_path=rel_path,
                        extension=ext,
                        language=language,
                        size_bytes=written,
                        line_count=line_count,
                        sha256_hash=hasher.hexdigest(),
                        is_binary=is_binary,
                        excerpt=excerpt,
                    )
                )

            if not extracted_files:
                raise UnsafeArchiveError(
                    "Archive contained only ignored directories (e.g. node_modules, .git)."
                )

            return SafeExtractionResult(
                storage_key=storage_key,
                extract_dir=extract_dir,
                files=extracted_files,
                total_size_bytes=total_bytes,
                language_breakdown=dict(
                    sorted(language_counts.items(), key=lambda kv: kv[1], reverse=True)
                ),
            )
    except UnsafeArchiveError:
        shutil.rmtree(extract_dir, ignore_errors=True)
        raise
    except zipfile.BadZipFile as exc:
        shutil.rmtree(extract_dir, ignore_errors=True)
        raise UnsafeArchiveError("Uploaded file is not a valid ZIP archive.") from exc
    except Exception:
        shutil.rmtree(extract_dir, ignore_errors=True)
        raise


def read_repository_file(storage_key: str, relative_path: str, max_bytes: int = 256 * 1024) -> tuple[str, bool]:
    """Safely read a stored repository file without path traversal."""
    safe_rel = _normalize_safe_relpath(relative_path)
    storage_root = get_storage_root()
    repo_dir = (storage_root / storage_key).resolve()
    target = (repo_dir / safe_rel).resolve()

    if not str(target).startswith(str(repo_dir) + os.sep) or not target.is_file():
        raise FileNotFoundError("Stored file not found.")

    raw = target.read_bytes()
    truncated = len(raw) > max_bytes
    if truncated:
        raw = raw[:max_bytes]
    return raw.decode("utf-8", errors="replace"), truncated
