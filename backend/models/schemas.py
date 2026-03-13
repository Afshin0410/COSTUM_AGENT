from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


class Severity(str, Enum):
    INFO = "info"
    WARNING = "warning"
    ERROR = "error"
    CRITICAL = "critical"


class ShipmentItem(BaseModel):
    item_number: int = 1
    description: str = ""
    description_original: str = ""  # Original language description
    quantity: float = 0
    unit: str = "PCS"
    unit_value: float = 0
    total_value: float = 0
    weight_kg: float = 0
    origin_country: str = ""
    material: str = ""
    currency: str = "USD"


class TranslatedField(BaseModel):
    """Maps an original foreign-language field to its English translation."""
    field_name: str = ""
    original_label: str = ""   # e.g. "发票号码"
    original_value: str = ""   # e.g. "INV-2026-001"
    translated_label: str = "" # e.g. "Invoice Number"
    translated_value: str = "" # e.g. "INV-2026-001"


class ExtractedDocument(BaseModel):
    document_type: str = "commercial_invoice"
    invoice_number: str = ""
    invoice_date: str = ""
    exporter_name: str = ""
    exporter_address: str = ""
    exporter_country: str = ""
    importer_name: str = ""
    importer_address: str = ""
    importer_country: str = ""
    incoterm: str = "FOB"
    total_value: float = 0
    total_weight_kg: float = 0
    currency: str = "USD"
    items: list[ShipmentItem] = []
    raw_text: str = ""
    confidence: float = 0.0
    # Translation fields
    detected_language: str = "en"         # ISO 639-1 code
    detected_language_name: str = "English"  # Human-readable name
    is_translated: bool = False           # True if document was not in English
    original_text: str = ""               # Full text in original language
    translated_text: str = ""             # Full text translated to English
    field_mappings: list[TranslatedField] = []  # Field-by-field translation


class HSCodeSuggestion(BaseModel):
    code: str
    description: str
    confidence: float
    chapter: int
    section: str
    explanation: str = ""


class HSCodeResult(BaseModel):
    item_description: str
    suggestions: list[HSCodeSuggestion]
    needs_review: bool = False
    softmax_scores: list[float] = []


class ValidationFlag(BaseModel):
    field: str
    severity: Severity = Severity.WARNING
    message: str
    suggestion: str = ""


class ValidationResult(BaseModel):
    is_valid: bool = True
    flags: list[ValidationFlag] = []
    checks_passed: int = 0
    checks_total: int = 0
    score: float = 100.0


class Declaration(BaseModel):
    declaration_id: str = ""
    declaration_date: str = ""
    exporter: dict = {}
    importer: dict = {}
    items: list[dict] = []
    total_value: float = 0
    total_weight_kg: float = 0
    total_packages: int = 0
    incoterm: str = ""
    currency: str = "USD"
    origin_country: str = ""
    destination_country: str = ""
    transport_mode: str = ""
    declarations: list[str] = []
    status: str = "draft"


class SanctionMatch(BaseModel):
    entity_name: str
    matched_name: str
    match_score: float
    source: str
    country: str
    entity_type: str
    aliases: list[str] = []


class SanctionResult(BaseModel):
    screened_name: str
    is_flagged: bool = False
    matches: list[SanctionMatch] = []
    destination_flagged: bool = False
    destination_message: str = ""


class DutyLineItem(BaseModel):
    description: str
    hs_code: str
    declared_value: float
    duty_rate: float
    duty_amount: float
    vat_rate: float
    vat_amount: float
    total_landed: float


class DutyEstimate(BaseModel):
    destination: str
    destination_name: str
    currency: str = "USD"
    items: list[DutyLineItem] = []
    subtotal_value: float = 0
    total_duty: float = 0
    total_vat: float = 0
    total_landed_cost: float = 0


class CarbonResult(BaseModel):
    weight_kg: float
    distance_km: float
    transport_mode: str
    emission_factor: float
    co2_kg: float
    co2_tonnes: float
    equivalence: str = ""
    breakdown: dict = {}


class AnalyticsData(BaseModel):
    total_declarations: int = 0
    accuracy_rate: float = 0
    avg_clearance_hours: float = 0
    compliance_score: float = 0
    monthly_trend: list[dict] = []
    hs_distribution: list[dict] = []
    recent_activity: list[dict] = []
