"""
Validation & Rules Engine - The "Judge"
Validates shipment data for consistency, completeness, and regulatory compliance.
Performs cross-document checks, format validation, and embargo screening.
"""

import re
from models.schemas import ValidationResult, ValidationFlag, Severity, ExtractedDocument


# ISO country codes for validation
VALID_COUNTRY_CODES = {
    "AF","AL","DZ","AS","AD","AO","AG","AR","AM","AU","AT","AZ","BS","BH","BD","BB",
    "BY","BE","BZ","BJ","BT","BO","BA","BW","BR","BN","BG","BF","BI","KH","CM","CA",
    "CV","CF","TD","CL","CN","CO","KM","CG","CD","CR","CI","HR","CU","CY","CZ","DK",
    "DJ","DM","DO","EC","EG","SV","GQ","ER","EE","ET","FJ","FI","FR","GA","GM","GE",
    "DE","GH","GR","GD","GT","GN","GW","GY","HT","HN","HU","IS","IN","ID","IR","IQ",
    "IE","IL","IT","JM","JP","JO","KZ","KE","KI","KP","KR","KW","KG","LA","LV","LB",
    "LS","LR","LY","LI","LT","LU","MK","MG","MW","MY","MV","ML","MT","MH","MR","MU",
    "MX","FM","MD","MC","MN","ME","MA","MZ","MM","NA","NR","NP","NL","NZ","NI","NE",
    "NG","NO","OM","PK","PW","PA","PG","PY","PE","PH","PL","PT","QA","RO","RU","RW",
    "KN","LC","VC","WS","SM","ST","SA","SN","RS","SC","SL","SG","SK","SI","SB","SO",
    "ZA","ES","LK","SD","SR","SZ","SE","CH","SY","TW","TJ","TZ","TH","TL","TG","TO",
    "TT","TN","TR","TM","TV","UG","UA","AE","GB","US","UY","UZ","VU","VE","VN","YE",
    "ZM","ZW"
}

EMBARGOED_COUNTRIES = {"KP", "IR", "SY", "CU", "SD", "SO"}
RESTRICTED_COUNTRIES = {"RU", "BY", "VE", "MM", "ZW", "CD"}

VALID_INCOTERMS = {"EXW", "FCA", "FAS", "FOB", "CFR", "CIF", "CPT", "CIP", "DAP", "DPU", "DDP"}
VALID_CURRENCIES = {"USD", "EUR", "GBP", "JPY", "CNY", "INR", "CHF", "CAD", "AUD", "SGD", "HKD", "KRW"}

# Value thresholds for enhanced scrutiny
HIGH_VALUE_THRESHOLD = 100000  # USD
DE_MINIMIS_THRESHOLD = 800    # USD (US de minimis)


def validate_document(doc: ExtractedDocument) -> ValidationResult:
    """
    Run all validation checks on an extracted document.
    Returns a comprehensive validation result with flags.
    """
    flags = []
    checks_passed = 0
    checks_total = 0

    # === 1. COMPLETENESS CHECKS ===
    
    # Check required fields exist
    required_fields = {
        "invoice_number": doc.invoice_number,
        "invoice_date": doc.invoice_date,
        "exporter_name": doc.exporter_name,
        "importer_name": doc.importer_name,
        "incoterm": doc.incoterm,
        "total_value": doc.total_value,
        "currency": doc.currency,
    }
    
    for field_name, field_value in required_fields.items():
        checks_total += 1
        if not field_value:
            flags.append(ValidationFlag(
                field=field_name,
                severity=Severity.ERROR,
                message=f"Required field '{field_name}' is missing or empty.",
                suggestion=f"Please provide the {field_name.replace('_', ' ')}."
            ))
        else:
            checks_passed += 1

    # === 2. FORMAT VALIDATION ===
    
    # Country code validation
    for label, code in [("exporter_country", doc.exporter_country), ("importer_country", doc.importer_country)]:
        checks_total += 1
        if code:
            if code.upper() not in VALID_COUNTRY_CODES:
                flags.append(ValidationFlag(
                    field=label,
                    severity=Severity.ERROR,
                    message=f"Invalid ISO country code: '{code}'.",
                    suggestion="Use a valid ISO 3166-1 alpha-2 country code."
                ))
            else:
                checks_passed += 1
        else:
            flags.append(ValidationFlag(
                field=label,
                severity=Severity.WARNING,
                message=f"Country code for {label.replace('_', ' ')} is missing.",
                suggestion="Add the two-letter ISO country code."
            ))

    # Incoterm validation
    checks_total += 1
    if doc.incoterm:
        if doc.incoterm.upper() not in VALID_INCOTERMS:
            flags.append(ValidationFlag(
                field="incoterm",
                severity=Severity.ERROR,
                message=f"Invalid Incoterm: '{doc.incoterm}'.",
                suggestion=f"Use one of: {', '.join(sorted(VALID_INCOTERMS))}"
            ))
        else:
            checks_passed += 1

    # Currency validation
    checks_total += 1
    if doc.currency:
        if doc.currency.upper() not in VALID_CURRENCIES:
            flags.append(ValidationFlag(
                field="currency",
                severity=Severity.WARNING,
                message=f"Uncommon currency code: '{doc.currency}'.",
                suggestion=f"Common currencies: {', '.join(sorted(VALID_CURRENCIES))}"
            ))
        else:
            checks_passed += 1

    # Date format validation
    checks_total += 1
    if doc.invoice_date:
        if not re.match(r'^\d{4}[-/]\d{2}[-/]\d{2}$', doc.invoice_date):
            flags.append(ValidationFlag(
                field="invoice_date",
                severity=Severity.WARNING,
                message=f"Non-standard date format: '{doc.invoice_date}'.",
                suggestion="Use YYYY-MM-DD format."
            ))
        else:
            checks_passed += 1

    # === 3. CONSISTENCY CHECKS ===
    
    # Item totals vs declared total
    if doc.items:
        calculated_value = sum(item.total_value for item in doc.items)
        calculated_weight = sum(item.weight_kg for item in doc.items)

        checks_total += 1
        if doc.total_value > 0 and abs(calculated_value - doc.total_value) > 0.01:
            diff = abs(calculated_value - doc.total_value)
            flags.append(ValidationFlag(
                field="total_value",
                severity=Severity.ERROR,
                message=f"Sum of line items ({calculated_value:.2f}) does not match declared total ({doc.total_value:.2f}). Difference: {diff:.2f}.",
                suggestion="Verify item values and total. Ensure all items are included."
            ))
        else:
            checks_passed += 1

        checks_total += 1
        if doc.total_weight_kg > 0 and abs(calculated_weight - doc.total_weight_kg) > 0.5:
            diff = abs(calculated_weight - doc.total_weight_kg)
            flags.append(ValidationFlag(
                field="total_weight_kg",
                severity=Severity.WARNING,
                message=f"Sum of item weights ({calculated_weight:.1f} kg) does not match declared total ({doc.total_weight_kg:.1f} kg). Difference: {diff:.1f} kg.",
                suggestion="Verify item weights and total weight declaration."
            ))
        else:
            checks_passed += 1

        # Check individual items
        for item in doc.items:
            checks_total += 1
            expected_total = round(item.quantity * item.unit_value, 2)
            if abs(item.total_value - expected_total) > 0.01:
                flags.append(ValidationFlag(
                    field=f"item_{item.item_number}_total_value",
                    severity=Severity.ERROR,
                    message=f"Item #{item.item_number}: qty ({item.quantity}) × unit price ({item.unit_value}) = {expected_total}, but declared total is {item.total_value}.",
                    suggestion="Recalculate the line item total value."
                ))
            else:
                checks_passed += 1

            checks_total += 1
            if item.quantity <= 0:
                flags.append(ValidationFlag(
                    field=f"item_{item.item_number}_quantity",
                    severity=Severity.ERROR,
                    message=f"Item #{item.item_number}: quantity is zero or negative.",
                    suggestion="Provide a positive quantity."
                ))
            else:
                checks_passed += 1

            checks_total += 1
            if not item.description.strip():
                flags.append(ValidationFlag(
                    field=f"item_{item.item_number}_description",
                    severity=Severity.ERROR,
                    message=f"Item #{item.item_number}: missing product description.",
                    suggestion="Provide a detailed product description for HS classification."
                ))
            else:
                checks_passed += 1

    # === 4. REGULATORY COMPLIANCE ===
    
    # Embargo check on destination
    checks_total += 1
    dest = doc.importer_country.upper() if doc.importer_country else ""
    if dest in EMBARGOED_COUNTRIES:
        flags.append(ValidationFlag(
            field="importer_country",
            severity=Severity.CRITICAL,
            message=f"EMBARGO ALERT: Destination country '{dest}' is under comprehensive trade embargo.",
            suggestion="This shipment may be prohibited. Consult your compliance officer immediately."
        ))
    elif dest in RESTRICTED_COUNTRIES:
        flags.append(ValidationFlag(
            field="importer_country",
            severity=Severity.WARNING,
            message=f"RESTRICTION: Destination country '{dest}' has trade restrictions. Additional licensing may be required.",
            suggestion="Check if an export license is needed for goods to this destination."
        ))
    else:
        checks_passed += 1

    # High-value threshold
    checks_total += 1
    if doc.total_value > HIGH_VALUE_THRESHOLD:
        flags.append(ValidationFlag(
            field="total_value",
            severity=Severity.INFO,
            message=f"High-value shipment ({doc.currency} {doc.total_value:,.2f}) exceeds enhanced scrutiny threshold.",
            suggestion="This shipment may require additional documentation or supervisory approval."
        ))
    else:
        checks_passed += 1

    # De minimis check
    checks_total += 1
    if 0 < doc.total_value < DE_MINIMIS_THRESHOLD and dest == "US":
        flags.append(ValidationFlag(
            field="total_value",
            severity=Severity.INFO,
            message=f"Shipment value ({doc.currency} {doc.total_value:,.2f}) is below US de minimis threshold (${DE_MINIMIS_THRESHOLD}).",
            suggestion="This shipment may qualify for simplified entry procedures."
        ))
        checks_passed += 1
    else:
        checks_passed += 1

    # Calculate score
    score = round((checks_passed / checks_total * 100) if checks_total > 0 else 0, 1)
    is_valid = not any(f.severity in (Severity.ERROR, Severity.CRITICAL) for f in flags)

    return ValidationResult(
        is_valid=is_valid,
        flags=flags,
        checks_passed=checks_passed,
        checks_total=checks_total,
        score=score
    )
