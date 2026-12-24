"""Phase 11 tests: GitHub URL validation (SSRF defense)."""

import pytest

from app.api.v1.github import parse_github_repo_url


def test_parse_valid_github_urls():
    assert parse_github_repo_url("https://github.com/octocat/hello-world") == ("octocat", "hello-world")
    assert parse_github_repo_url("https://github.com/org/repo.git") == ("org", "repo")


@pytest.mark.parametrize(
    "bad_url",
    [
        "http://github.com/octocat/hello-world",
        "https://evil.com/octocat/hello-world",
        "https://127.0.0.1:8000/admin/secret",
        "https://user:pass@github.com/octocat/hello-world",
        "https://github.com/only-owner",
        "https://github.com/../etc/passwd",
    ],
)
def test_parse_rejects_unsafe_urls(bad_url: str):
    with pytest.raises(ValueError):
        parse_github_repo_url(bad_url)
