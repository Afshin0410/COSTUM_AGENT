"""
HS Classification Engine - The AI "Brain"
Uses Claude Sonnet 4.5 for intelligent HS code classification.
Falls back to local keyword matching when API key is not configured.
Still applies softmax for confidence normalization in both modes.
"""

import json
import math
import os
import re
import traceback
from models.schemas import HSCodeResult, HSCodeSuggestion
from services.gemini_client import is_available, TEXT_MODEL
import google.generativeai as genai

# Load HS codes database
_DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

with open(os.path.join(_DATA_DIR, "hs_codes.json"), "r", encoding="utf-8") as f:
    HS_DATABASE = json.load(f)


def _softmax(scores: list[float]) -> list[float]:
    """
    Compute softmax probabilities from raw scores.
    σ(z_i) = e^(z_i) / Σ(e^(z_j)) for j = 1..K
    """
    if not scores:
        return []
    max_score = max(scores)
    exp_scores = [math.exp(s - max_score) for s in scores]
    total = sum(exp_scores)
    return [round(e / total, 6) for e in exp_scores]


# ============ CLAUDE-POWERED CLASSIFICATION ============

def _build_hs_reference() -> str:
    """Build a condensed HS code reference string for the prompt."""
    lines = []
    for entry in HS_DATABASE:
        kw = ", ".join(entry.get("keywords", [])[:5])
        lines.append(f'{entry["code"]} | Ch.{entry["chapter"]} Sec.{entry["section"]} | {entry["description"]} | Keywords: {kw}')
    return "\n".join(lines)

_HS_REFERENCE = _build_hs_reference()

CLASSIFICATION_PROMPT = """You are an expert customs tariff classification specialist. Classify the following product description into the most appropriate Harmonized System (HS) codes.

PRODUCT DESCRIPTION:
{description}

REFERENCE HS CODE DATABASE:
{hs_reference}

Return EXACTLY a JSON array with your top 3 suggestions, ordered by confidence (highest first).
Each suggestion must have:
- "code": the HS code (e.g. "8517.12")
- "confidence": a number 0-100 representing your confidence percentage
- "explanation": a brief explanation of WHY this code fits (mention specific product attributes)

Example format:
[
  {{"code": "8517.12", "confidence": 92, "explanation": "Product is a wireless telephone device for cellular networks"}},
  {{"code": "8518.30", "confidence": 5, "explanation": "Could be headphones if audio-focused"}},
  {{"code": "8523.51", "confidence": 3, "explanation": "If it contains data storage capabilities"}}
]

IMPORTANT:
- Use codes ONLY from the reference database above
- Confidence values should sum to approximately 100
- Consider material composition, function, and end-use
- Return ONLY the JSON array, no other text"""


def classify_with_gemini(description: str) -> HSCodeResult | None:
    """
    Classify a product description using Gemini 1.5 Pro.
    """
    if not is_available():
        return None

    try:
        model = genai.GenerativeModel(
            model_name=TEXT_MODEL,
        )
        
        prompt = CLASSIFICATION_PROMPT.format(
            description=description,
            hs_reference=_HS_REFERENCE
        )
        
        response = model.generate_content(
            contents=prompt,
            generation_config=genai.types.GenerationConfig(
                temperature=0.4,
                max_output_tokens=1024,
            )
        )

        response_text = response.text.strip()

        # Clean markdown fences
        if response_text.startswith("```"):
            response_text = re.sub(r"```(?:json)?\s*", "", response_text)
            response_text = response_text.rstrip("`").strip()

        suggestions_raw = json.loads(response_text)

        # Build suggestions with softmax normalization
        raw_confidences = [s.get("confidence", 0) for s in suggestions_raw]
        softmax_scores = _softmax(raw_confidences)

        suggestions = []
        for i, s_raw in enumerate(suggestions_raw[:3]):
            code = s_raw.get("code", "")
            # Find matching entry in database for chapter/section info
            db_entry = next((e for e in HS_DATABASE if e["code"] == code), None)

            suggestions.append(HSCodeSuggestion(
                code=code,
                description=db_entry["description"] if db_entry else s_raw.get("explanation", ""),
                confidence=round(softmax_scores[i] * 100, 2) if i < len(softmax_scores) else 0,
                chapter=db_entry["chapter"] if db_entry else int(code.split(".")[0]) if "." in code else 0,
                section=db_entry["section"] if db_entry else "",
                explanation=f"[Gemini AI] {s_raw.get('explanation', '')}",
            ))

        needs_review = suggestions[0].confidence < 85.0 if suggestions else True

        return HSCodeResult(
            item_description=description,
            suggestions=suggestions,
            needs_review=needs_review,
            softmax_scores=softmax_scores[:3],
        )

    except Exception as e:
        print(f"[Gemini Classification Error] {e}")
        traceback.print_exc()
        return None


# ============ LOCAL FALLBACK CLASSIFICATION ============

def _compute_similarity(description: str, hs_entry: dict) -> float:
    """Keyword-based similarity for fallback classification."""
    desc_lower = description.lower()
    desc_words = set(desc_lower.split())
    score = 0.0
    keywords = hs_entry.get("keywords", [])
    hs_desc_lower = hs_entry.get("description", "").lower()

    for keyword in keywords:
        kw_lower = keyword.lower()
        if kw_lower in desc_lower:
            score += 3.0
        elif any(w in kw_lower or kw_lower in w for w in desc_words):
            score += 1.5

    hs_words = set(hs_desc_lower.split())
    stop_words = {"of", "the", "and", "or", "a", "an", "in", "for", "with", "not", "other", "on", "to", "by"}
    meaningful_common = (desc_words & hs_words) - stop_words
    score += len(meaningful_common) * 0.8

    for keyword in keywords:
        if keyword.lower() in desc_lower and len(keyword) > 3:
            score += 1.0

    return score


def classify_item_local(description: str, top_k: int = 3) -> HSCodeResult:
    """Local keyword-based classification fallback."""
    if not description.strip():
        return HSCodeResult(item_description=description, suggestions=[], needs_review=True, softmax_scores=[])

    scored_entries = [(entry, _compute_similarity(description, entry)) for entry in HS_DATABASE]
    scored_entries = [(e, s) for e, s in scored_entries if s > 0]
    scored_entries.sort(key=lambda x: x[1], reverse=True)

    if not scored_entries:
        return HSCodeResult(
            item_description=description,
            suggestions=[HSCodeSuggestion(
                code="9999.99", description="Unclassified - requires manual review",
                confidence=0.0, chapter=99, section="XXI",
                explanation="No matching HS code found. Manual classification required."
            )],
            needs_review=True, softmax_scores=[1.0]
        )

    top_entries = scored_entries[:max(top_k, 5)]
    raw_scores = [s for _, s in top_entries]
    probabilities = _softmax(raw_scores)

    suggestions = []
    softmax_scores = []

    for i in range(min(top_k, len(top_entries))):
        entry, _ = top_entries[i]
        prob = probabilities[i]
        matched_kw = [kw for kw in entry.get("keywords", []) if kw.lower() in description.lower()]
        explanation = f"Matched keywords: {', '.join(matched_kw)}. " if matched_kw else ""
        explanation += f"HS Chapter {entry['chapter']} (Section {entry['section']}): {entry['description']}"

        suggestions.append(HSCodeSuggestion(
            code=entry["code"], description=entry["description"],
            confidence=round(prob * 100, 2), chapter=entry["chapter"],
            section=entry["section"], explanation=explanation
        ))
        softmax_scores.append(prob)

    needs_review = suggestions[0].confidence < 85.0

    return HSCodeResult(
        item_description=description, suggestions=suggestions,
        needs_review=needs_review, softmax_scores=softmax_scores
    )


# ============ PUBLIC API ============

def classify_item(description: str, top_k: int = 3) -> HSCodeResult:
    """
    Classify a single product description into HS codes.
    Uses Gemini 1.5 Pro when available, falls back to local keyword matching.
    """
    if is_available():
        result = classify_with_gemini(description)
        if result:
            return result

    return classify_item_local(description, top_k)


def classify_items(items: list[dict]) -> list[HSCodeResult]:
    """Classify multiple items at once."""
    results = []
    for item in items:
        desc = item.get("description", "")
        result = classify_item(desc)
        results.append(result)
    return results
