"""
Gemini AI Client - Shared Google Generative AI client singleton.
Used by OCR engine, HS classifier, and Chatbot for Gemini 1.5 Pro API calls.
"""

import os
import google.generativeai as genai

# A global flag to track initialization to prevent repeated configure calls.
_initialized = False

def configure_client() -> bool:
    """
    Configures the Gemini client with the API key.
    Returns True if successfully configured, False otherwise.
    """
    global _initialized
    if _initialized:
        return True
        
    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key or api_key.startswith("your-"):
        return False
        
    genai.configure(api_key=api_key)
    _initialized = True
    return True

def is_available() -> bool:
    """Check if the Gemini API is configured."""
    return configure_client()

# Default model strings
VISION_MODEL = "gemini-2.5-pro"
TEXT_MODEL = "gemini-2.5-pro"
