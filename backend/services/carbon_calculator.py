"""
Carbon Footprint Calculator
Estimates CO₂ emissions for international shipments based on
weight, distance, and transport mode.
"""

import math
from models.schemas import CarbonResult


# Emission factors in kg CO₂ per tonne-km
EMISSION_FACTORS = {
    "SEA": 0.016,       # Container ship
    "AIR": 0.602,       # Air freight
    "ROAD": 0.096,      # Truck
    "RAIL": 0.028,      # Freight train
    "MULTIMODAL": 0.060 # Mixed modes average
}

# Approximate distances between major trade hubs (km)
# Origin -> Destination
ROUTE_DISTANCES = {
    ("CN", "US"): 11500,
    ("CN", "EU"): 10500,
    ("CN", "UK"): 10800,
    ("CN", "JP"): 2100,
    ("CN", "IN"): 4200,
    ("DE", "US"): 7800,
    ("DE", "UK"): 900,
    ("DE", "CN"): 8500,
    ("DE", "JP"): 9200,
    ("DE", "IN"): 6500,
    ("US", "EU"): 7500,
    ("US", "UK"): 6900,
    ("US", "JP"): 10800,
    ("US", "CN"): 11500,
    ("US", "IN"): 14500,
    ("IN", "US"): 14500,
    ("IN", "EU"): 7500,
    ("IN", "UK"): 7600,
    ("IN", "CN"): 4200,
    ("IN", "JP"): 6700,
    ("CO", "EU"): 9200,
    ("CO", "US"): 4200,
    ("BR", "EU"): 9100,
    ("BR", "US"): 7700,
    ("JP", "US"): 10800,
    ("JP", "EU"): 9800,
    ("KR", "US"): 10500,
    ("KR", "EU"): 9200,
}

# CO₂ equivalences for context
def _co2_equivalence(co2_kg: float) -> str:
    """Return a human-readable equivalence for the CO₂ amount."""
    if co2_kg < 1:
        return f"Equivalent to charging {int(co2_kg * 1200)} smartphones"
    elif co2_kg < 10:
        return f"Equivalent to driving a car {int(co2_kg * 4)} km"
    elif co2_kg < 100:
        return f"Equivalent to {int(co2_kg / 21)} round-trip flights London to Paris"
    elif co2_kg < 1000:
        trees = max(1, int(co2_kg / 22))
        return f"Would take {trees} trees one year to absorb"
    else:
        trees = int(co2_kg / 22)
        return f"Would take {trees:,} trees one year to absorb"


def get_distance(origin: str, destination: str) -> float:
    """
    Get approximate distance between two country codes.
    Falls back to a default estimate if route not found.
    """
    o = origin.upper()
    d = destination.upper()
    
    # Direct lookup
    if (o, d) in ROUTE_DISTANCES:
        return ROUTE_DISTANCES[(o, d)]
    if (d, o) in ROUTE_DISTANCES:
        return ROUTE_DISTANCES[(d, o)]
    
    # EU member state mapping
    eu_countries = {"DE", "FR", "IT", "ES", "NL", "BE", "AT", "PT", "GR", "PL", "SE", "DK", "FI", "IE", "CZ", "RO", "HU", "SK", "BG", "HR", "SI", "LT", "LV", "EE", "LU", "MT", "CY"}
    
    if o in eu_countries:
        for key, dist in ROUTE_DISTANCES.items():
            if key[0] == "DE" and key[1] == d:
                return dist
    if d in eu_countries:
        for key, dist in ROUTE_DISTANCES.items():
            if key[1] == "EU" and key[0] == o:
                return dist
    
    # Default estimate
    return 8000.0


def calculate_carbon(
    weight_kg: float,
    origin: str,
    destination: str,
    transport_mode: str = "SEA",
    distance_km: float | None = None
) -> CarbonResult:
    """
    Calculate CO₂ emissions for a shipment.
    
    Formula: CO₂ (kg) = weight (tonnes) × distance (km) × emission_factor (kg CO₂/tonne-km)
    """
    mode = transport_mode.upper()
    if mode not in EMISSION_FACTORS:
        mode = "SEA"
    
    emission_factor = EMISSION_FACTORS[mode]
    
    # Get distance
    if distance_km is None or distance_km <= 0:
        distance_km = get_distance(origin, destination)
    
    # Calculate emissions
    weight_tonnes = weight_kg / 1000.0
    co2_kg = round(weight_tonnes * distance_km * emission_factor, 3)
    co2_tonnes = round(co2_kg / 1000.0, 6)
    
    # Build breakdown by phase (simplified)
    breakdown = {
        "transport_emissions": round(co2_kg * 0.85, 3),
        "port_handling": round(co2_kg * 0.08, 3),
        "packaging_materials": round(co2_kg * 0.05, 3),
        "documentation_logistics": round(co2_kg * 0.02, 3),
    }
    
    equivalence = _co2_equivalence(co2_kg)
    
    return CarbonResult(
        weight_kg=weight_kg,
        distance_km=distance_km,
        transport_mode=mode,
        emission_factor=emission_factor,
        co2_kg=co2_kg,
        co2_tonnes=co2_tonnes,
        equivalence=equivalence,
        breakdown=breakdown
    )
