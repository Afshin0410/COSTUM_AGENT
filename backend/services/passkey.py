"""
Passkey Security Service - Custom PIN/passkey for protecting sensitive areas.
Stores hashed passkeys in a JSON file. Never stores or exposes raw passkeys.
"""

import json
import os
import hashlib
import secrets

_DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
PASSKEY_FILE = os.path.join(_DATA_DIR, "passkeys.json")


def _hash_passkey(passkey: str, salt: str = "") -> tuple[str, str]:
    """Hash a passkey with a salt using SHA-256. Returns (hash, salt)."""
    if not salt:
        salt = secrets.token_hex(16)
    hashed = hashlib.sha256((salt + passkey).encode("utf-8")).hexdigest()
    return hashed, salt


def _load_passkeys() -> dict:
    """Load passkey store from file."""
    if not os.path.exists(PASSKEY_FILE):
        return {}
    try:
        with open(PASSKEY_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, IOError):
        return {}


def _save_passkeys(data: dict):
    """Save passkey store to file."""
    os.makedirs(_DATA_DIR, exist_ok=True)
    with open(PASSKEY_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


def has_passkey(user_email: str) -> bool:
    """Check if a user has set up a passkey."""
    data = _load_passkeys()
    return user_email in data


def set_passkey(user_email: str, passkey: str) -> bool:
    """Set a new passkey for a user (first time setup)."""
    if len(passkey) < 4:
        raise ValueError("Passkey must be at least 4 characters")

    data = _load_passkeys()
    hashed, salt = _hash_passkey(passkey)
    data[user_email] = {"hash": hashed, "salt": salt}
    _save_passkeys(data)
    return True


def verify_passkey(user_email: str, passkey: str) -> bool:
    """Verify a passkey against the stored hash."""
    data = _load_passkeys()
    if user_email not in data:
        return False

    stored = data[user_email]
    hashed, _ = _hash_passkey(passkey, stored["salt"])
    return hashed == stored["hash"]


def change_passkey(user_email: str, old_passkey: str, new_passkey: str) -> bool:
    """Change passkey: verify old, then set new."""
    if not verify_passkey(user_email, old_passkey):
        raise ValueError("Current passkey is incorrect")
    if len(new_passkey) < 4:
        raise ValueError("New passkey must be at least 4 characters")

    data = _load_passkeys()
    hashed, salt = _hash_passkey(new_passkey)
    data[user_email] = {"hash": hashed, "salt": salt}
    _save_passkeys(data)
    return True
