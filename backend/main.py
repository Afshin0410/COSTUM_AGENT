"""
AI Customs Declaration & Clearance System - Backend API
FastAPI application entry point with authentication.
"""

import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

from fastapi import FastAPI, Request, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from routes.api import router
from services.auth import verify_google_token, create_jwt, get_current_user
from services.gemini_client import is_available as gemini_available

app = FastAPI(
    title="ClearanceAI - Customs Declaration System",
    description="AI-driven customs declaration automation with Gemini 2.5 Pro, HS classification, compliance validation, and document generation.",
    version="2.0.0"
)

# CORS for frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routes
app.include_router(router)


# ============ AUTH ENDPOINTS ============

@app.post("/api/auth/google")
async def google_login(payload: dict):
    """
    Verify Google OAuth2 ID token and issue a JWT session token.
    Expects: { "token": "<google_id_token>" }
    """
    id_token = payload.get("token", "")
    if not id_token:
        return JSONResponse(
            status_code=400,
            content={"success": False, "message": "No token provided"}
        )

    user_info = verify_google_token(id_token)
    if not user_info:
        return JSONResponse(
            status_code=401,
            content={"success": False, "message": "Invalid Google token"}
        )

    jwt_token = create_jwt(user_info)

    return {
        "success": True,
        "message": "Login successful",
        "data": {
            "token": jwt_token,
            "user": {
                "email": user_info["email"],
                "name": user_info["name"],
                "picture": user_info.get("picture", ""),
            }
        }
    }


@app.get("/api/auth/me")
async def get_me(authorization: str = Header(default="")):
    """Get current user info from JWT token."""
    user = get_current_user(authorization)
    if not user:
        return JSONResponse(
            status_code=401,
            content={"success": False, "message": "Not authenticated"}
        )

    return {
        "success": True,
        "data": {
            "email": user.get("email"),
            "name": user.get("name"),
            "picture": user.get("picture", ""),
        }
    }


# ============ SYSTEM ENDPOINTS ============

@app.get("/")
async def root():
    return {
        "name": "ClearanceAI",
        "version": "2.0.0",
        "status": "running",
        "ai_engine": "Gemini 2.5 Pro" if gemini_available() else "Local (fallback)",
        "auth": "Google OAuth2",
        "endpoints": [
            "POST /api/auth/google",
            "GET  /api/auth/me",
            "POST /api/upload",
            "POST /api/classify",
            "POST /api/classify-single",
            "POST /api/validate",
            "POST /api/generate-declaration",
            "POST /api/screen-sanctions",
            "POST /api/estimate-duty",
            "GET  /api/duty-destinations",
            "POST /api/calculate-carbon",
            "GET  /api/transport-modes",
            "GET  /api/analytics",
            "GET  /api/hs-codes",
        ]
    }


@app.get("/api/status")
async def system_status():
    """Get system status including AI engine availability."""
    return {
        "success": True,
        "data": {
            "gemini_available": gemini_available(),
            "ai_engine": "Gemini 2.5 Pro" if gemini_available() else "Local (keyword-based fallback)",
            "google_auth_configured": bool(os.getenv("GOOGLE_CLIENT_ID", "")),
        }
    }


# ============ PASSKEY ENDPOINTS ============

from services.passkey import has_passkey, set_passkey, verify_passkey, change_passkey


@app.get("/api/passkey/status")
async def passkey_status(authorization: str = Header(default="")):
    """Check if the current user has set up a passkey."""
    user = get_current_user(authorization)
    if not user:
        return JSONResponse(status_code=401, content={"success": False, "message": "Not authenticated"})
    email = user.get("email", "")
    return {"success": True, "data": {"has_passkey": has_passkey(email)}}


@app.post("/api/passkey/setup")
async def passkey_setup(payload: dict, authorization: str = Header(default="")):
    """Set up a new passkey for first time. Expects: { "passkey": "xxxx" }"""
    user = get_current_user(authorization)
    if not user:
        return JSONResponse(status_code=401, content={"success": False, "message": "Not authenticated"})

    email = user.get("email", "")
    if has_passkey(email):
        return JSONResponse(status_code=400, content={"success": False, "message": "Passkey already set. Use change endpoint."})

    passkey_val = payload.get("passkey", "")
    try:
        set_passkey(email, passkey_val)
        return {"success": True, "message": "Passkey created successfully"}
    except ValueError as e:
        return JSONResponse(status_code=400, content={"success": False, "message": str(e)})


@app.post("/api/passkey/verify")
async def passkey_verify(payload: dict, authorization: str = Header(default="")):
    """Verify passkey to unlock protected areas. Expects: { "passkey": "xxxx" }"""
    user = get_current_user(authorization)
    if not user:
        return JSONResponse(status_code=401, content={"success": False, "message": "Not authenticated"})

    email = user.get("email", "")
    passkey_val = payload.get("passkey", "")
    if verify_passkey(email, passkey_val):
        return {"success": True, "message": "Passkey verified"}
    else:
        return JSONResponse(status_code=403, content={"success": False, "message": "Incorrect passkey"})


@app.post("/api/passkey/change")
async def passkey_change(payload: dict, authorization: str = Header(default="")):
    """Change passkey. Expects: { "old_passkey": "xxxx", "new_passkey": "yyyy" }"""
    user = get_current_user(authorization)
    if not user:
        return JSONResponse(status_code=401, content={"success": False, "message": "Not authenticated"})

    email = user.get("email", "")
    old_pk = payload.get("old_passkey", "")
    new_pk = payload.get("new_passkey", "")
    try:
        change_passkey(email, old_pk, new_pk)
        return {"success": True, "message": "Passkey changed successfully"}
    except ValueError as e:
        return JSONResponse(status_code=400, content={"success": False, "message": str(e)})


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
