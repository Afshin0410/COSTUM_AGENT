"""
Audit Trail Service - Logs all system actions for compliance and history tracking.
Uses a JSON file-based store (in production, replace with a database).
"""

import json
import os
import uuid
from datetime import datetime, timezone
from typing import Optional

# Store audit logs in a JSON file
_DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
AUDIT_LOG_FILE = os.path.join(_DATA_DIR, "audit_log.json")


def _load_logs() -> list[dict]:
    """Load audit logs from file."""
    if not os.path.exists(AUDIT_LOG_FILE):
        return []
    try:
        with open(AUDIT_LOG_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, IOError):
        return []


def _save_logs(logs: list[dict]):
    """Save audit logs to file."""
    os.makedirs(_DATA_DIR, exist_ok=True)
    with open(AUDIT_LOG_FILE, "w", encoding="utf-8") as f:
        json.dump(logs, f, indent=2, ensure_ascii=False, default=str)


def log_action(
    action: str,
    category: str,
    user_email: str = "system",
    user_name: str = "System",
    details: Optional[dict] = None,
    before_value: Optional[str] = None,
    after_value: Optional[str] = None,
    entity_id: Optional[str] = None,
    entity_type: Optional[str] = None,
    status: str = "success",
) -> dict:
    """
    Log an action to the audit trail.

    Args:
        action: What happened (e.g., "document_uploaded", "hs_classified", "declaration_generated")
        category: Action category (upload, classification, validation, declaration, sanctions, duty, carbon, auth)
        user_email: Who performed the action
        user_name: Display name of the user
        details: Extra context (e.g., filename, HS code, destination)
        before_value: Value before change (for modifications)
        after_value: Value after change
        entity_id: ID of the affected entity (e.g., invoice number, declaration ID)
        entity_type: Type of entity (document, classification, declaration, screening)
        status: success, error, warning
    """
    entry = {
        "id": str(uuid.uuid4())[:12],
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "action": action,
        "category": category,
        "user_email": user_email,
        "user_name": user_name,
        "details": details or {},
        "before_value": before_value,
        "after_value": after_value,
        "entity_id": entity_id or "",
        "entity_type": entity_type or "",
        "status": status,
    }

    logs = _load_logs()
    logs.insert(0, entry)  # newest first

    # Keep max 1000 entries (in production, use a database)
    if len(logs) > 1000:
        logs = logs[:1000]

    _save_logs(logs)
    return entry


def get_history(
    limit: int = 50,
    offset: int = 0,
    category: Optional[str] = None,
    user_email: Optional[str] = None,
    search: Optional[str] = None,
    status: Optional[str] = None,
) -> dict:
    """
    Query audit history with filtering and pagination.

    Returns: { "entries": [...], "total": N, "limit": N, "offset": N }
    """
    logs = _load_logs()

    # Apply filters
    if category:
        logs = [e for e in logs if e.get("category") == category]
    if user_email:
        logs = [e for e in logs if e.get("user_email") == user_email]
    if status:
        logs = [e for e in logs if e.get("status") == status]
    if search:
        search_lower = search.lower()
        logs = [
            e for e in logs
            if search_lower in e.get("action", "").lower()
            or search_lower in json.dumps(e.get("details", {})).lower()
            or search_lower in e.get("entity_id", "").lower()
            or search_lower in e.get("user_name", "").lower()
        ]

    total = len(logs)
    entries = logs[offset:offset + limit]

    return {
        "entries": entries,
        "total": total,
        "limit": limit,
        "offset": offset,
    }


def get_stats() -> dict:
    """Get audit trail statistics for the dashboard."""
    logs = _load_logs()

    category_counts = {}
    status_counts = {"success": 0, "error": 0, "warning": 0}
    user_counts = {}

    for entry in logs:
        cat = entry.get("category", "other")
        category_counts[cat] = category_counts.get(cat, 0) + 1

        st = entry.get("status", "success")
        if st in status_counts:
            status_counts[st] += 1

        user = entry.get("user_name", "Unknown")
        user_counts[user] = user_counts.get(user, 0) + 1

    return {
        "total_actions": len(logs),
        "by_category": category_counts,
        "by_status": status_counts,
        "by_user": user_counts,
    }
