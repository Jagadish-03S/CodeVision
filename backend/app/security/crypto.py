"""Encryption helpers for sensitive credentials stored at rest."""

from cryptography.fernet import Fernet, InvalidToken

from app.core.config import get_settings


class CredentialEncryptionError(RuntimeError):
    """Raised when credential encryption/decryption cannot proceed safely."""


def _get_fernet() -> Fernet:
    key = get_settings().encryption_key.strip()
    if not key:
        raise CredentialEncryptionError(
            "ENCRYPTION_KEY is not configured. Generate a Fernet key and set "
            "ENCRYPTION_KEY in your .env file before saving API credentials."
        )
    try:
        return Fernet(key.encode("utf-8"))
    except Exception as exc:
        raise CredentialEncryptionError(
            "ENCRYPTION_KEY is not a valid Fernet key. Generate one with: "
            'python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"'
        ) from exc


def is_encryption_configured() -> bool:
    try:
        _get_fernet()
        return True
    except CredentialEncryptionError:
        return False


def encrypt_secret(plaintext: str) -> str:
    """Encrypt a secret string using Fernet symmetric encryption."""
    if not plaintext:
        raise ValueError("Cannot encrypt an empty secret.")
    fernet = _get_fernet()
    return fernet.encrypt(plaintext.encode("utf-8")).decode("utf-8")


def decrypt_secret(ciphertext: str) -> str:
    """Decrypt a previously encrypted Fernet token."""
    fernet = _get_fernet()
    try:
        return fernet.decrypt(ciphertext.encode("utf-8")).decode("utf-8")
    except InvalidToken as exc:
        raise CredentialEncryptionError(
            "Failed to decrypt stored credential. Verify ENCRYPTION_KEY matches the key used to save it."
        ) from exc


def mask_secret(secret: str) -> str:
    """Return a safe masked preview of an API key (never exposes the full key)."""
    if not secret:
        return ""
    if len(secret) <= 8:
        return "•" * len(secret)
    return f"{secret[:3]}••••{secret[-4:]}"
