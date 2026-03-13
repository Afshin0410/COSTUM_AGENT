"""
Duty & Tax Estimator
Calculates estimated import duties and VAT based on HS codes,
declared values, and destination countries.
"""

import json
import os
from models.schemas import DutyEstimate, DutyLineItem

_DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

with open(os.path.join(_DATA_DIR, "duty_rates.json"), "r", encoding="utf-8") as f:
    DUTY_DATA = json.load(f)


def get_available_destinations() -> list[dict]:
    """Return list of available destination countries."""
    names = DUTY_DATA.get("country_names", {})
    return [{"code": code, "name": name} for code, name in names.items()]


def estimate_duty(
    items: list[dict],
    destination: str,
    currency: str = "USD"
) -> DutyEstimate:
    """
    Estimate import duty and VAT for a list of items.
    
    Each item should have:
      - description: str
      - hs_code: str (e.g. "7318.15")
      - declared_value: float
    """
    dest_upper = destination.upper()
    rates = DUTY_DATA.get("rates", {})
    country_names = DUTY_DATA.get("country_names", {})
    
    # Get destination rate table
    dest_rates = rates.get(dest_upper, None)
    if not dest_rates:
        # Fallback to average rates
        dest_rates = {"default_vat": 15.0, "chapters": {}}
    
    vat_rate = dest_rates.get("default_vat", 0.0)
    chapter_rates = dest_rates.get("chapters", {})
    
    line_items = []
    subtotal = 0
    total_duty = 0
    total_vat = 0
    
    for item in items:
        hs_code = item.get("hs_code", "")
        value = item.get("declared_value", 0)
        desc = item.get("description", "")
        
        # Extract chapter from HS code (first 2 digits)
        chapter = ""
        if hs_code:
            chapter = hs_code.split(".")[0] if "." in hs_code else hs_code[:2]
            # Remove leading zeros for lookup
            chapter = str(int(chapter)) if chapter.isdigit() else chapter
        
        # Look up duty rate
        duty_rate = chapter_rates.get(chapter, 5.0)  # default 5% if not found
        
        # Calculate amounts
        duty_amount = round(value * (duty_rate / 100), 2)
        vat_base = value + duty_amount  # VAT is typically on CIF + duty
        vat_amount = round(vat_base * (vat_rate / 100), 2)
        total_landed = round(value + duty_amount + vat_amount, 2)
        
        line_items.append(DutyLineItem(
            description=desc,
            hs_code=hs_code,
            declared_value=value,
            duty_rate=duty_rate,
            duty_amount=duty_amount,
            vat_rate=vat_rate,
            vat_amount=vat_amount,
            total_landed=total_landed
        ))
        
        subtotal += value
        total_duty += duty_amount
        total_vat += vat_amount
    
    return DutyEstimate(
        destination=dest_upper,
        destination_name=country_names.get(dest_upper, dest_upper),
        currency=currency,
        items=line_items,
        subtotal_value=round(subtotal, 2),
        total_duty=round(total_duty, 2),
        total_vat=round(total_vat, 2),
        total_landed_cost=round(subtotal + total_duty + total_vat, 2)
    )
