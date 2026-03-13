"""
Sanctions Screening Service
Screens party names against OFAC, EU, and UN restricted party lists.
Uses fuzzy string matching for name variation detection.
"""

import json
import os
from models.schemas import SanctionResult, SanctionMatch

_DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

with open(os.path.join(_DATA_DIR, "sanctions_list.json"), "r", encoding="utf-8") as f:
    SANCTIONS_DATA = json.load(f)


def _normalize(name: str) -> str:
    """Normalize a name for comparison."""
    return " ".join(name.lower().strip().split())


def _fuzzy_score(name1: str, name2: str) -> float:
    """
    Compute fuzzy match score between two names.
    Uses character-level similarity (Jaccard on bigrams).
    """
    n1 = _normalize(name1)
    n2 = _normalize(name2)
    
    if n1 == n2:
        return 1.0
    
    if not n1 or not n2:
        return 0.0
    
    # Exact substring check
    if n1 in n2 or n2 in n1:
        return 0.90
    
    # Bigram Jaccard similarity
    def bigrams(s):
        return set(s[i:i+2] for i in range(len(s)-1))
    
    bg1 = bigrams(n1)
    bg2 = bigrams(n2)
    
    if not bg1 or not bg2:
        return 0.0
    
    intersection = bg1 & bg2
    union = bg1 | bg2
    
    return len(intersection) / len(union)


def screen_party(name: str) -> SanctionResult:
    """
    Screen a party name against all sanctions lists.
    Returns matches with confidence scores.
    """
    if not name.strip():
        return SanctionResult(screened_name=name, is_flagged=False, matches=[])
    
    matches = []
    
    for entity in SANCTIONS_DATA.get("entities", []):
        # Check against primary name
        score = _fuzzy_score(name, entity["name"])
        
        # Also check aliases
        best_alias = ""
        for alias in entity.get("aliases", []):
            alias_score = _fuzzy_score(name, alias)
            if alias_score > score:
                score = alias_score
                best_alias = alias
        
        # Threshold for flagging
        if score >= 0.60:
            matches.append(SanctionMatch(
                entity_name=entity["name"],
                matched_name=best_alias if best_alias else entity["name"],
                match_score=round(score * 100, 1),
                source=entity["source"],
                country=entity["country"],
                entity_type=entity["type"],
                aliases=entity.get("aliases", [])
            ))
    
    # Sort by match score descending
    matches.sort(key=lambda m: m.match_score, reverse=True)
    
    return SanctionResult(
        screened_name=name,
        is_flagged=len(matches) > 0,
        matches=matches
    )


def screen_destination(country_code: str) -> dict:
    """
    Check if a destination country is embargoed or restricted.
    """
    code = country_code.upper().strip()
    embargoed = SANCTIONS_DATA.get("embargoed_destinations", [])
    restricted = SANCTIONS_DATA.get("restricted_destinations", [])
    
    if code in embargoed:
        return {
            "flagged": True,
            "level": "EMBARGO",
            "message": f"Country '{code}' is under comprehensive trade embargo. Shipments are generally prohibited without specific government authorization."
        }
    elif code in restricted:
        return {
            "flagged": True,
            "level": "RESTRICTED",
            "message": f"Country '{code}' has trade restrictions. Certain goods may require export licenses. Consult compliance team."
        }
    else:
        return {
            "flagged": False,
            "level": "CLEAR",
            "message": f"No trade restrictions found for country '{code}'."
        }
