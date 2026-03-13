"""
Shipment Tracking Service - Simulated tracking for international shipments.
Provides realistic shipment status, timeline events, delay alerts, and ETA updates.
In production, this would integrate with carrier APIs (Maersk, DHL, FedEx, etc.)
"""

import random
import hashlib
from datetime import datetime, timedelta, timezone


# ═══ TRACKING STATUS DEFINITIONS ═══

STATUSES = {
    "booked": {"label": "Booked", "color": "#6366f1", "icon": "package"},
    "picked_up": {"label": "Picked Up", "color": "#8b5cf6", "icon": "truck"},
    "in_transit_origin": {"label": "In Transit (Origin)", "color": "#3b82f6", "icon": "navigation"},
    "customs_origin": {"label": "Customs Clearance (Origin)", "color": "#f59e0b", "icon": "shield"},
    "departed_origin": {"label": "Departed Origin Port", "color": "#06b6d4", "icon": "anchor"},
    "in_transit_sea": {"label": "In Transit (Sea/Air)", "color": "#0ea5e9", "icon": "ship"},
    "arrived_destination": {"label": "Arrived Destination Port", "color": "#10b981", "icon": "map-pin"},
    "customs_destination": {"label": "Customs Clearance (Dest)", "color": "#f59e0b", "icon": "shield-check"},
    "out_for_delivery": {"label": "Out for Delivery", "color": "#22c55e", "icon": "truck"},
    "delivered": {"label": "Delivered", "color": "#16a34a", "icon": "check-circle"},
    "delayed": {"label": "Delayed", "color": "#ef4444", "icon": "alert-triangle"},
    "held_customs": {"label": "Held at Customs", "color": "#ef4444", "icon": "alert-octagon"},
}

# ═══ SIMULATED SHIPMENTS ═══

def _generate_shipments():
    """Generate realistic sample shipments."""
    now = datetime.now(timezone.utc)

    shipments = [
        {
            "id": "SHP-2026-00147",
            "tracking_number": "MAEU7294618",
            "carrier": "Maersk",
            "carrier_logo": "🚢",
            "mode": "SEA",
            "origin": {"city": "Shanghai", "country": "CN", "port": "CNSHA"},
            "destination": {"city": "Rotterdam", "country": "NL", "port": "NLRTM"},
            "status": "in_transit_sea",
            "eta": (now + timedelta(days=8, hours=14)).isoformat(),
            "original_eta": (now + timedelta(days=7)).isoformat(),
            "delay_days": 1.5,
            "delay_reason": "Port congestion at Singapore transshipment hub",
            "items_summary": "Electronics - 2x40ft containers",
            "weight_kg": 18500,
            "value": 245000,
            "currency": "USD",
            "incoterm": "CIF",
            "vessel_name": "Maersk Edmonton",
            "voyage_number": "ME-2026-041",
            "container_numbers": ["MSKU1234567", "MSKU7654321"],
            "timeline": [
                {"timestamp": (now - timedelta(days=18)).isoformat(), "status": "booked", "location": "Shanghai, CN", "detail": "Booking confirmed - 2x40ft FCL"},
                {"timestamp": (now - timedelta(days=15)).isoformat(), "status": "picked_up", "location": "Pudong Industrial Zone, Shanghai", "detail": "Cargo collected from shipper warehouse"},
                {"timestamp": (now - timedelta(days=14)).isoformat(), "status": "in_transit_origin", "location": "Shanghai, CN", "detail": "In transit to port via road freight"},
                {"timestamp": (now - timedelta(days=13)).isoformat(), "status": "customs_origin", "location": "Shanghai Customs", "detail": "Export customs clearance submitted"},
                {"timestamp": (now - timedelta(days=12, hours=6)).isoformat(), "status": "customs_origin", "location": "Shanghai Customs", "detail": "Export clearance approved ✓"},
                {"timestamp": (now - timedelta(days=12)).isoformat(), "status": "departed_origin", "location": "Port of Shanghai", "detail": "Loaded on vessel Maersk Edmonton, Voyage ME-2026-041"},
                {"timestamp": (now - timedelta(days=7)).isoformat(), "status": "in_transit_sea", "location": "Singapore Strait", "detail": "Transshipment at Singapore - vessel change"},
                {"timestamp": (now - timedelta(days=6)).isoformat(), "status": "delayed", "location": "Port of Singapore", "detail": "⚠️ Delay: Port congestion at Singapore transshipment hub. New ETA +1.5 days"},
                {"timestamp": (now - timedelta(days=5)).isoformat(), "status": "in_transit_sea", "location": "Indian Ocean", "detail": "En route to Rotterdam via Suez Canal"},
            ],
            "alerts": [
                {"type": "delay", "severity": "warning", "message": "Shipment delayed by 1.5 days due to Singapore port congestion", "timestamp": (now - timedelta(days=6)).isoformat()},
                {"type": "eta_change", "severity": "info", "message": "ETA updated from Mar 18 to Mar 19", "timestamp": (now - timedelta(days=6)).isoformat()},
            ],
        },
        {
            "id": "SHP-2026-00152",
            "tracking_number": "176-84291056",
            "carrier": "DHL Express",
            "carrier_logo": "✈️",
            "mode": "AIR",
            "origin": {"city": "Munich", "country": "DE", "port": "DEMUC"},
            "destination": {"city": "London", "country": "GB", "port": "GBLHR"},
            "status": "customs_destination",
            "eta": (now + timedelta(hours=6)).isoformat(),
            "original_eta": (now + timedelta(hours=4)).isoformat(),
            "delay_days": 0,
            "delay_reason": None,
            "items_summary": "Auto Parts - Precision Engineering",
            "weight_kg": 1455,
            "value": 39250,
            "currency": "EUR",
            "incoterm": "DAP",
            "vessel_name": None,
            "voyage_number": "DHL-MUC-LHR-0310",
            "container_numbers": [],
            "timeline": [
                {"timestamp": (now - timedelta(days=2)).isoformat(), "status": "booked", "location": "Munich, DE", "detail": "Express shipment booked"},
                {"timestamp": (now - timedelta(days=1, hours=18)).isoformat(), "status": "picked_up", "location": "Industriestraße 42, Munich", "detail": "Collected by DHL courier"},
                {"timestamp": (now - timedelta(days=1, hours=12)).isoformat(), "status": "customs_origin", "location": "Munich Airport Customs", "detail": "Export declaration filed"},
                {"timestamp": (now - timedelta(days=1, hours=10)).isoformat(), "status": "customs_origin", "location": "Munich Airport Customs", "detail": "Export clearance approved ✓"},
                {"timestamp": (now - timedelta(days=1, hours=8)).isoformat(), "status": "departed_origin", "location": "Munich Airport (MUC)", "detail": "Departed on flight DHL-4829"},
                {"timestamp": (now - timedelta(hours=20)).isoformat(), "status": "arrived_destination", "location": "London Heathrow (LHR)", "detail": "Arrived at destination airport"},
                {"timestamp": (now - timedelta(hours=14)).isoformat(), "status": "customs_destination", "location": "UK Border Force, Heathrow", "detail": "Import customs clearance in progress"},
            ],
            "alerts": [
                {"type": "customs", "severity": "info", "message": "Import clearance pending — estimated 4-6 hours", "timestamp": (now - timedelta(hours=14)).isoformat()},
            ],
        },
        {
            "id": "SHP-2026-00138",
            "tracking_number": "OOLU2938471",
            "carrier": "OOCL",
            "carrier_logo": "🚢",
            "mode": "SEA",
            "origin": {"city": "Shenzhen", "country": "CN", "port": "CNSZN"},
            "destination": {"city": "Los Angeles", "country": "US", "port": "USLAX"},
            "status": "held_customs",
            "eta": None,
            "original_eta": (now - timedelta(days=1)).isoformat(),
            "delay_days": 3,
            "delay_reason": "Customs inspection required — documentation mismatch",
            "items_summary": "Consumer Electronics - 1x20ft container",
            "weight_kg": 8200,
            "value": 128000,
            "currency": "USD",
            "incoterm": "FOB",
            "vessel_name": "OOCL Hong Kong",
            "voyage_number": "OH-2026-018",
            "container_numbers": ["OOLU2938471"],
            "timeline": [
                {"timestamp": (now - timedelta(days=22)).isoformat(), "status": "booked", "location": "Shenzhen, CN", "detail": "Booking confirmed - 1x20ft FCL"},
                {"timestamp": (now - timedelta(days=20)).isoformat(), "status": "picked_up", "location": "Shenzhen Electronics District", "detail": "Cargo collected"},
                {"timestamp": (now - timedelta(days=19)).isoformat(), "status": "customs_origin", "location": "Shenzhen Customs", "detail": "Export clearance approved ✓"},
                {"timestamp": (now - timedelta(days=18)).isoformat(), "status": "departed_origin", "location": "Port of Shenzhen", "detail": "Loaded on OOCL Hong Kong"},
                {"timestamp": (now - timedelta(days=4)).isoformat(), "status": "arrived_destination", "location": "Port of Los Angeles", "detail": "Vessel arrived at berth"},
                {"timestamp": (now - timedelta(days=3)).isoformat(), "status": "customs_destination", "location": "US CBP, Los Angeles", "detail": "Import declaration submitted"},
                {"timestamp": (now - timedelta(days=2)).isoformat(), "status": "held_customs", "location": "US CBP, Los Angeles", "detail": "🚨 HELD: Documentation mismatch — HS code discrepancy on item #3"},
            ],
            "alerts": [
                {"type": "customs_hold", "severity": "critical", "message": "URGENT: Shipment held at US Customs — HS code mismatch on item #3. Provide corrected documentation.", "timestamp": (now - timedelta(days=2)).isoformat()},
                {"type": "delay", "severity": "warning", "message": "Delivery delayed — customs hold. Estimated additional 2-5 business days.", "timestamp": (now - timedelta(days=2)).isoformat()},
            ],
        },
        {
            "id": "SHP-2026-00161",
            "tracking_number": "FX-846291037",
            "carrier": "FedEx",
            "carrier_logo": "📦",
            "mode": "AIR",
            "origin": {"city": "Tokyo", "country": "JP", "port": "JPNRT"},
            "destination": {"city": "New York", "country": "US", "port": "USJFK"},
            "status": "delivered",
            "eta": None,
            "original_eta": (now - timedelta(days=1, hours=3)).isoformat(),
            "delay_days": 0,
            "delay_reason": None,
            "items_summary": "Semiconductor Components",
            "weight_kg": 320,
            "value": 87500,
            "currency": "JPY",
            "incoterm": "DDP",
            "vessel_name": None,
            "voyage_number": "FX-NRT-JFK-0308",
            "container_numbers": [],
            "timeline": [
                {"timestamp": (now - timedelta(days=4)).isoformat(), "status": "booked", "location": "Tokyo, JP", "detail": "Priority overnight shipment booked"},
                {"timestamp": (now - timedelta(days=3, hours=16)).isoformat(), "status": "picked_up", "location": "Akihabara District, Tokyo", "detail": "Collected by FedEx courier"},
                {"timestamp": (now - timedelta(days=3, hours=10)).isoformat(), "status": "customs_origin", "location": "Narita Airport Customs", "detail": "Export clearance approved ✓"},
                {"timestamp": (now - timedelta(days=3, hours=6)).isoformat(), "status": "departed_origin", "location": "Narita Airport (NRT)", "detail": "Departed on FedEx flight FX-8291"},
                {"timestamp": (now - timedelta(days=2, hours=18)).isoformat(), "status": "arrived_destination", "location": "JFK Airport, New York", "detail": "Arrived at FedEx hub"},
                {"timestamp": (now - timedelta(days=2, hours=12)).isoformat(), "status": "customs_destination", "location": "US CBP, JFK", "detail": "Import clearance approved ✓"},
                {"timestamp": (now - timedelta(days=2, hours=4)).isoformat(), "status": "out_for_delivery", "location": "New York, NY", "detail": "Out for delivery"},
                {"timestamp": (now - timedelta(days=2)).isoformat(), "status": "delivered", "location": "Manhattan, New York", "detail": "✅ Delivered - Signed by: J. Williams"},
            ],
            "alerts": [],
        },
    ]

    return shipments


def get_all_shipments() -> list[dict]:
    """Get all tracked shipments with summary info."""
    shipments = _generate_shipments()
    # Return summary (without full timeline for list view)
    summaries = []
    for s in shipments:
        summaries.append({
            "id": s["id"],
            "tracking_number": s["tracking_number"],
            "carrier": s["carrier"],
            "carrier_logo": s["carrier_logo"],
            "mode": s["mode"],
            "origin": s["origin"],
            "destination": s["destination"],
            "status": s["status"],
            "status_label": STATUSES.get(s["status"], {}).get("label", s["status"]),
            "status_color": STATUSES.get(s["status"], {}).get("color", "#888"),
            "eta": s["eta"],
            "delay_days": s["delay_days"],
            "delay_reason": s["delay_reason"],
            "items_summary": s["items_summary"],
            "value": s["value"],
            "currency": s["currency"],
            "alert_count": len(s["alerts"]),
            "has_critical": any(a["severity"] == "critical" for a in s["alerts"]),
            "events_count": len(s["timeline"]),
        })
    return summaries


def get_shipment_detail(shipment_id: str) -> dict | None:
    """Get full details of a specific shipment including timeline."""
    shipments = _generate_shipments()
    for s in shipments:
        if s["id"] == shipment_id:
            s["status_label"] = STATUSES.get(s["status"], {}).get("label", s["status"])
            s["status_color"] = STATUSES.get(s["status"], {}).get("color", "#888")
            # Add status info to timeline events
            for event in s["timeline"]:
                st = STATUSES.get(event["status"], {})
                event["status_label"] = st.get("label", event["status"])
                event["status_color"] = st.get("color", "#888")
            return s
    return None


def get_tracking_stats() -> dict:
    """Get overview statistics for the tracking dashboard."""
    shipments = _generate_shipments()

    total = len(shipments)
    in_transit = sum(1 for s in shipments if s["status"] in ["in_transit_sea", "in_transit_origin", "departed_origin"])
    at_customs = sum(1 for s in shipments if s["status"] in ["customs_origin", "customs_destination", "held_customs"])
    delivered = sum(1 for s in shipments if s["status"] == "delivered")
    delayed = sum(1 for s in shipments if s["delay_days"] > 0)
    critical = sum(1 for s in shipments if any(a["severity"] == "critical" for a in s["alerts"]))

    return {
        "total_shipments": total,
        "in_transit": in_transit,
        "at_customs": at_customs,
        "delivered": delivered,
        "delayed": delayed,
        "critical_alerts": critical,
    }
