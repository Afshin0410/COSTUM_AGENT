"""
Claude AI Client - Shared Anthropic client singleton.
Used by OCR engine and HS classifier for Claude Sonnet 4.5 API calls.
"""

import os
import anthropic


def get_client() -> anthropic.Anthropic | None:
    """
    Get the Anthropic client instance.
    Returns None if ANTHROPIC_API_KEY is not set.
    """
    api_key = os.getenv("ANTHROPIC_API_KEY", "")
    if not api_key or api_key.startswith("your-"):
        return None
    return anthropic.Anthropic(api_key=api_key)


def is_available() -> bool:
    """Check if the Anthropic API is configured."""
    api_key = os.getenv("ANTHROPIC_API_KEY", "")
    return bool(api_key) and not api_key.startswith("your-")


MODEL = "claude-sonnet-4-20250514"
