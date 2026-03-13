"""
Authentication Service - Google OAuth2 + JWT sessions.
Verifies Google ID tokens and issues JWT session tokens for the app.
"""

import os
import time
import jwt
import requests

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
JWT_SECRET = os.getenv("JWT_SECRET", "clearance-ai-dev-secret-change-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 24

# Google's token info endpoint (simpler than using google-auth library)
GOOGLE_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"


def verify_google_token(id_token: str) -> dict | None:
    """
    Verify a Google OAuth2 ID token and return user info.
    Uses Google's tokeninfo endpoint for verification.
    Returns dict with: sub, email, name, picture, email_verified
    """
    try:
        # Verify the ID token with Google
        resp = requests.get(
            GOOGLE_TOKENINFO_URL,
            params={"id_token": id_token},
            timeout=10,
        )

        if resp.status_code != 200:
            print(f"[Auth] Google token verification failed: {resp.status_code}")
            return None

        payload = resp.json()

        # Verify the audience matches our client ID
        if GOOGLE_CLIENT_ID and payload.get("aud") != GOOGLE_CLIENT_ID:
            print(f"[Auth] Token audience mismatch: {payload.get('aud')} != {GOOGLE_CLIENT_ID}")
            return None

        # Verify email is verified
        if payload.get("email_verified") != "true":
            print("[Auth] Email not verified")
            return None

        return {
            "sub": payload.get("sub"),
            "email": payload.get("email"),
            "name": payload.get("name", payload.get("email", "User")),
            "picture": payload.get("picture", ""),
            "email_verified": True,
        }

    except Exception as e:
        print(f"[Auth] Token verification error: {e}")
        return None


def create_jwt(user_info: dict) -> str:
    """
    Create a JWT session token from verified Google user info.
    """
    payload = {
        "sub": user_info["sub"],
        "email": user_info["email"],
        "name": user_info["name"],
        "picture": user_info.get("picture", ""),
        "iat": int(time.time()),
        "exp": int(time.time()) + (JWT_EXPIRY_HOURS * 3600),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def verify_jwt(token: str) -> dict | None:
    """
    Verify a JWT session token and return the payload.
    Returns None if token is invalid or expired.
    """
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        print("[Auth] JWT expired")
        return None
    except jwt.InvalidTokenError as e:
        print(f"[Auth] Invalid JWT: {e}")
        return None


def get_current_user(authorization: str) -> dict | None:
    """
    Extract and verify user from Authorization header.
    Expects: "Bearer <jwt_token>"
    """
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization[7:]
    return verify_jwt(token)
