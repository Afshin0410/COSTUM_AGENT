"""
API Routes - All REST endpoints for the Customs AI system.
"""

import random
from datetime import datetime, timedelta
from fastapi import APIRouter, UploadFile, File, Form, Header, Response
from fastapi.responses import StreamingResponse
from typing import Optional
import io

from services.ocr_engine import extract_from_upload
from services.hs_classifier import classify_item, classify_items
from services.rules_engine import validate_document
from services.doc_generator import generate_declaration, declaration_to_xml
from services.export_service import generate_declaration_pdf, generate_duty_excel, generate_audit_excel
from services.sanctions import screen_party, screen_destination
from services.duty_estimator import estimate_duty, get_available_destinations
from services.carbon_calculator import calculate_carbon, EMISSION_FACTORS
from services.audit_trail import log_action, get_history, get_stats
from services.auth import get_current_user
from services.tracking import get_all_shipments, get_shipment_detail, get_tracking_stats
from services.chatbot import chat_with_gemini
from models.schemas import ExtractedDocument, ShipmentItem

router = APIRouter(prefix="/api")


def _get_user(authorization: str = "") -> tuple[str, str]:
    """Extract user info from auth header for audit logging."""
    user = get_current_user(authorization) if authorization else None
    if user:
        return user.get("email", "unknown"), user.get("name", "Unknown")
    return "anonymous", "Anonymous"


# ============ UPLOAD & OCR ============

@router.post("/upload")
async def upload_document(file: UploadFile = File(...), authorization: str = Header(default="")):
    """Upload a shipping document and extract structured data via OCR."""
    email, name = _get_user(authorization)
    contents = await file.read()
    result = extract_from_upload(file.filename or "document.pdf", contents)
    lang = result.detected_language_name if result.is_translated else "English"
    log_action(
        action="document_uploaded", category="upload",
        user_email=email, user_name=name,
        entity_id=result.invoice_number, entity_type="document",
        details={"filename": file.filename, "document_type": result.document_type, "language": lang, "items_count": len(result.items), "total_value": result.total_value},
    )
    return {
        "success": True,
        "message": f"Successfully extracted data from '{file.filename}'",
        "data": result.model_dump()
    }

import asyncio
from concurrent.futures import ThreadPoolExecutor

@router.post("/upload-batch")
async def upload_documents_batch(files: list[UploadFile] = File(...), authorization: str = Header(default="")):
    """Upload multiple shipping documents and extract structured data concurrently via OCR."""
    email, name = _get_user(authorization)
    
    if not files:
        return {"success": False, "message": "No files provided"}
        
    # Read all file contents
    file_data = []
    for f in files:
        content = await f.read()
        file_data.append((f.filename or "document.pdf", content))
        
    # Process concurrently in a thread pool since extract_from_upload is synchronous
    loop = asyncio.get_event_loop()
    with ThreadPoolExecutor(max_workers=min(10, len(files))) as pool:
        tasks = [
            loop.run_in_executor(pool, extract_from_upload, filename, content)
            for filename, content in file_data
        ]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
    extracted_docs = []
    errors = []
    
    for i, res in enumerate(results):
        filename = file_data[i][0]
        if isinstance(res, Exception):
            errors.append({"filename": filename, "error": str(res)})
            continue
            
        lang = res.detected_language_name if res.is_translated else "English"
        log_action(
            action="document_uploaded_batch", category="upload",
            user_email=email, user_name=name,
            entity_id=res.invoice_number, entity_type="document",
            details={"filename": filename, "document_type": res.document_type, "language": lang, "items_count": len(res.items), "total_value": res.total_value, "is_batch": True},
        )
        # Include original filename in the dump for the frontend
        doc_dump = res.model_dump()
        doc_dump["source_filename"] = filename
        extracted_docs.append(doc_dump)
        
    return {
        "success": len(extracted_docs) > 0,
        "message": f"Successfully extracted data from {len(extracted_docs)} files.",
        "data": extracted_docs,
        "errors": errors if errors else None
    }


# ============ HS CLASSIFICATION ============

@router.post("/classify")
async def classify_hs_codes(payload: dict, authorization: str = Header(default="")):
    """
    Classify items with HS codes.
    Expects: { "items": [{"description": "..."}, ...] }
    """
    email, name = _get_user(authorization)
    items = payload.get("items", [])
    if not items:
        return {"success": False, "message": "No items to classify", "data": []}

    results = []
    # Process in chunks of 50 to avoid token limits with large batch manifests
    chunk_size = 50
    for i in range(0, len(items), chunk_size):
        chunk = items[i:i + chunk_size]
        chunk_results = classify_items(chunk)
        results.extend(chunk_results)

    for r in results:
        top = r.suggestions[0] if r.suggestions else None
        log_action(
            action="hs_classified", category="classification",
            user_email=email, user_name=name,
            entity_type="classification",
            details={"description": r.item_description[:80], "top_code": top.code if top else "none", "confidence": top.confidence if top else 0, "needs_review": r.needs_review},
        )
    return {
        "success": True,
        "message": f"Classified {len(results)} items",
        "data": [r.model_dump() for r in results]
    }


@router.post("/classify-single")
async def classify_single(payload: dict):
    """
    Classify a single item description.
    Expects: { "description": "Stainless Steel Bolts" }
    """
    desc = payload.get("description", "")
    result = classify_item(desc)
    return {
        "success": True,
        "data": result.model_dump()
    }


# ============ VALIDATION ============

@router.post("/validate")
async def validate_shipment(payload: dict):
    """
    Validate shipment data for consistency and compliance.
    Expects an ExtractedDocument-compatible dict.
    """
    items = []
    for item_data in payload.get("items", []):
        items.append(ShipmentItem(**item_data))

    doc = ExtractedDocument(
        document_type=payload.get("document_type", "commercial_invoice"),
        invoice_number=payload.get("invoice_number", ""),
        invoice_date=payload.get("invoice_date", ""),
        exporter_name=payload.get("exporter_name", ""),
        exporter_address=payload.get("exporter_address", ""),
        exporter_country=payload.get("exporter_country", ""),
        importer_name=payload.get("importer_name", ""),
        importer_address=payload.get("importer_address", ""),
        importer_country=payload.get("importer_country", ""),
        incoterm=payload.get("incoterm", ""),
        total_value=payload.get("total_value", 0),
        total_weight_kg=payload.get("total_weight_kg", 0),
        currency=payload.get("currency", "USD"),
        items=items,
    )

    result = validate_document(doc)
    return {
        "success": True,
        "data": result.model_dump()
    }


# ============ DECLARATION GENERATION ============

@router.post("/generate-declaration")
async def gen_declaration(payload: dict):
    """
    Generate a customs declaration from shipment data.
    Expects: { document data + optional hs_results, destination_country, transport_mode }
    """
    items = []
    for item_data in payload.get("items", []):
        items.append(ShipmentItem(**item_data))

    doc = ExtractedDocument(
        document_type=payload.get("document_type", "commercial_invoice"),
        invoice_number=payload.get("invoice_number", ""),
        invoice_date=payload.get("invoice_date", ""),
        exporter_name=payload.get("exporter_name", ""),
        exporter_address=payload.get("exporter_address", ""),
        exporter_country=payload.get("exporter_country", ""),
        importer_name=payload.get("importer_name", ""),
        importer_address=payload.get("importer_address", ""),
        importer_country=payload.get("importer_country", ""),
        incoterm=payload.get("incoterm", ""),
        total_value=payload.get("total_value", 0),
        total_weight_kg=payload.get("total_weight_kg", 0),
        currency=payload.get("currency", "USD"),
        items=items,
    )

    declaration = generate_declaration(
        doc,
        destination_country=payload.get("destination_country", ""),
        transport_mode=payload.get("transport_mode", "SEA")
    )

    xml_output = declaration_to_xml(declaration)

    return {
        "success": True,
        "data": {
            "json": declaration.model_dump(),
            "xml": xml_output
        }
    }


# ============ SANCTIONS SCREENING ============

@router.post("/screen-sanctions")
async def sanctions_screening(payload: dict, authorization: str = Header(default="")):
    """
    Screen parties and destinations against sanctions lists.
    Expects: { "names": ["Party A", "Party B"], "destination": "XX" }
    """
    email, name_user = _get_user(authorization)
    names = payload.get("names", [])
    destination = payload.get("destination", "")

    party_results = []
    flagged_any = False
    for pname in names:
        result = screen_party(pname)
        party_results.append(result.model_dump())
        if result.is_flagged:
            flagged_any = True

    dest_result = None
    if destination:
        dest_result = screen_destination(destination)

    log_action(
        action="sanctions_screened", category="sanctions",
        user_email=email, user_name=name_user,
        entity_type="screening",
        details={"parties_screened": names, "destination": destination, "flagged": flagged_any},
        status="warning" if flagged_any else "success",
    )
    return {
        "success": True,
        "data": {
            "party_screening": party_results,
            "destination_screening": dest_result
        }
    }


# ============ DUTY ESTIMATION ============

@router.post("/estimate-duty")
async def duty_estimation(payload: dict):
    """
    Estimate import duties and VAT.
    Expects: { "items": [...], "destination": "US", "currency": "USD" }
    """
    items = payload.get("items", [])
    destination = payload.get("destination", "US")
    currency = payload.get("currency", "USD")

    result = estimate_duty(items, destination, currency)
    return {
        "success": True,
        "data": result.model_dump()
    }


@router.get("/duty-destinations")
async def list_duty_destinations():
    """List available destination countries for duty estimation."""
    return {"success": True, "data": get_available_destinations()}


# ============ CARBON FOOTPRINT ============

@router.post("/calculate-carbon")
async def carbon_footprint(payload: dict):
    """
    Calculate carbon footprint for a shipment.
    Expects: { "weight_kg": 1000, "origin": "CN", "destination": "US", "transport_mode": "SEA" }
    """
    result = calculate_carbon(
        weight_kg=payload.get("weight_kg", 0),
        origin=payload.get("origin", ""),
        destination=payload.get("destination", ""),
        transport_mode=payload.get("transport_mode", "SEA"),
        distance_km=payload.get("distance_km", None)
    )
    return {
        "success": True,
        "data": result.model_dump()
    }


@router.get("/transport-modes")
async def list_transport_modes():
    """List available transport modes with emission factors."""
    return {
        "success": True,
        "data": [
            {"mode": mode, "emission_factor": factor, "unit": "kg CO₂/tonne-km"}
            for mode, factor in EMISSION_FACTORS.items()
        ]
    }


# ============ ANALYTICS ============

@router.get("/analytics")
async def get_analytics():
    """Get dashboard analytics data."""
    now = datetime.now()

    # Simulated monthly trend data
    monthly_trend = []
    for i in range(11, -1, -1):
        month = now - timedelta(days=i * 30)
        monthly_trend.append({
            "month": month.strftime("%b %Y"),
            "declarations": random.randint(120, 280),
            "accuracy": round(random.uniform(92, 99), 1),
            "clearance_hours": round(random.uniform(1.5, 6.0), 1)
        })

    # HS code distribution
    hs_distribution = [
        {"category": "Electronics (Ch.85)", "count": random.randint(80, 150), "color": "#6366f1"},
        {"category": "Machinery (Ch.84)", "count": random.randint(60, 120), "color": "#8b5cf6"},
        {"category": "Metals (Ch.72-76)", "count": random.randint(50, 100), "color": "#a78bfa"},
        {"category": "Textiles (Ch.50-63)", "count": random.randint(40, 90), "color": "#c4b5fd"},
        {"category": "Chemicals (Ch.28-38)", "count": random.randint(30, 70), "color": "#818cf8"},
        {"category": "Food (Ch.1-24)", "count": random.randint(20, 60), "color": "#7c3aed"},
        {"category": "Other", "count": random.randint(30, 80), "color": "#4f46e5"},
    ]

    # Recent activity
    activities = [
        {"id": "DEC-001", "type": "Declaration Submitted", "shipment": "Electronics from CN→US", "status": "cleared", "time": "2 hours ago"},
        {"id": "DEC-002", "type": "Classification Review", "shipment": "Auto parts from DE→UK", "status": "pending_review", "time": "4 hours ago"},
        {"id": "DEC-003", "type": "Sanction Alert", "shipment": "Chemicals to RU", "status": "flagged", "time": "6 hours ago"},
        {"id": "DEC-004", "type": "Declaration Submitted", "shipment": "Coffee from CO→NL", "status": "cleared", "time": "8 hours ago"},
        {"id": "DEC-005", "type": "Validation Failed", "shipment": "Textiles from BD→US", "status": "error", "time": "12 hours ago"},
        {"id": "DEC-006", "type": "Declaration Submitted", "shipment": "Machinery from JP→IN", "status": "cleared", "time": "1 day ago"},
    ]

    return {
        "success": True,
        "data": {
            "total_declarations": random.randint(2400, 2800),
            "accuracy_rate": round(random.uniform(95, 99), 1),
            "avg_clearance_hours": round(random.uniform(2.0, 4.5), 1),
            "compliance_score": round(random.uniform(96, 99.5), 1),
            "monthly_trend": monthly_trend,
            "hs_distribution": hs_distribution,
            "recent_activity": activities
        }
    }


# ============ HS CODE BROWSER ============

@router.get("/hs-codes")
async def browse_hs_codes():
    """Browse the HS code database."""
    import json, os
    data_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
    with open(os.path.join(data_dir, "hs_codes.json"), "r", encoding="utf-8") as f:
        codes = json.load(f)
    return {"success": True, "data": codes, "total": len(codes)}


# ============ AUDIT TRAIL ============

@router.get("/audit/history")
async def audit_history(
    limit: int = 50, offset: int = 0,
    category: Optional[str] = None,
    search: Optional[str] = None,
    status: Optional[str] = None,
):
    """Query audit trail history with filtering and pagination."""
    result = get_history(limit=limit, offset=offset, category=category, search=search, status=status)
    return {"success": True, "data": result}


@router.get("/audit/stats")
async def audit_stats():
    """Get audit trail statistics."""
    result = get_stats()
    return {"success": True, "data": result}


@router.get("/audit/categories")
async def audit_categories():
    """List available audit categories."""
    return {
        "success": True,
        "data": [
            {"id": "upload", "label": "Document Upload", "icon": "upload"},
            {"id": "classification", "label": "HS Classification", "icon": "tags"},
            {"id": "validation", "label": "Validation", "icon": "shield-check"},
            {"id": "declaration", "label": "Declaration", "icon": "file-text"},
            {"id": "sanctions", "label": "Sanctions Screening", "icon": "alert-triangle"},
            {"id": "duty", "label": "Duty Estimation", "icon": "calculator"},
            {"id": "carbon", "label": "Carbon Footprint", "icon": "leaf"},
            {"id": "auth", "label": "Authentication", "icon": "lock"},
        ]
    }


# ============ EXPORT ENDPOINTS ============

@router.post("/export/declaration/pdf")
async def export_declaration_pdf(payload: dict):
    """Export a declaration JSON as a generated PDF document."""
    pdf_bytes = generate_declaration_pdf(payload)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=declaration.pdf"}
    )

@router.post("/export/duty/excel")
async def export_duty_excel(payload: dict):
    """Export duty estimation results to an Excel spreadsheet."""
    excel_bytes = generate_duty_excel(payload)
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=duty_estimate.xlsx"}
    )

@router.get("/export/audit/excel")
async def export_audit_excel(
    limit: int = 1000, offset: int = 0,
    category: Optional[str] = None,
    search: Optional[str] = None,
    status: Optional[str] = None,
):
    """Export audit history to an Excel spreadsheet."""
    result = get_history(limit=limit, offset=offset, category=category, search=search, status=status)
    entries = result.get("entries", [])
    excel_bytes = generate_audit_excel(entries)
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=audit_history.xlsx"}
    )


# ============ SHIPMENT TRACKING ============

@router.get("/tracking")
async def list_shipments():
    """Get all tracked shipments."""
    shipments = get_all_shipments()
    return {"success": True, "data": shipments, "total": len(shipments)}


@router.get("/tracking/{shipment_id}")
async def shipment_detail(shipment_id: str):
    """Get detailed tracking info for a specific shipment."""
    detail = get_shipment_detail(shipment_id)
    if not detail:
        return {"success": False, "message": f"Shipment {shipment_id} not found"}
    return {"success": True, "data": detail}


@router.get("/tracking-stats")
async def tracking_stats():
    """Get tracking overview statistics."""
    stats = get_tracking_stats()
    return {"success": True, "data": stats}


# ============ CHATBOT ============

@router.post("/chat")
async def chatbot_endpoint(payload: dict):
    """
    Interact with the ClearanceAI Chatbot.
    Expects: { "message": "...", "history": [...], "context": {...} }
    """
    message = payload.get("message", "")
    history = payload.get("history", [])
    context = payload.get("context", {})
    
    if not message:
        return {"success": False, "message": "Message is required."}
        
    reply = chat_with_gemini(message, history, context)
    return {
        "success": True,
        "data": {
            "reply": reply
        }
    }

