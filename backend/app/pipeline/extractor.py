"""Gemini Vision API extractor for piping isometric drawings.

Sends a pre-processed drawing image to the Gemini multimodal model together
with the domain-aware extraction prompt, parses the structured JSON response,
and returns a validated ``MtoResult``.
"""

import json
import logging
from typing import Optional

from google import genai
from google.genai import types

from app.config import get_settings
from app.models.mto import (
    ComponentCategory,
    DrawingMeta,
    MtoItem,
    MtoResult,
    MtoSummary,
)
from app.pipeline.prompts import EXTRACTION_PROMPT

logger = logging.getLogger(__name__)


async def extract_mto_with_gemini(
    image_bytes: bytes,
    mime_type: str,
) -> Optional[MtoResult]:
    """Extract an MTO from a drawing image using the Gemini Vision API.

    Returns ``None`` when the API key is missing or extraction fails so that
    the caller can fall back to the mock pipeline.
    """
    settings = get_settings()

    if not settings.GEMINI_API_KEY:
        logger.warning("No Gemini API key configured — skipping AI extraction")
        return None

    try:
        client = genai.Client(api_key=settings.GEMINI_API_KEY)

        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                types.Part.from_text(text=EXTRACTION_PROMPT),
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.1,
            ),
        )

        raw_text = response.text
        if not raw_text:
            logger.error("Gemini returned an empty response")
            return None

        # Parse the JSON payload
        data: dict = json.loads(raw_text)
        return _parse_gemini_response(data)

    except json.JSONDecodeError as exc:
        logger.error("Failed to parse Gemini JSON response: %s", exc)
        return None
    except Exception:
        logger.exception("Gemini extraction failed")
        return None


# ------------------------------------------------------------------
# Internal helpers
# ------------------------------------------------------------------

def _parse_gemini_response(data: dict) -> MtoResult:
    """Parse raw Gemini JSON into a validated ``MtoResult``."""

    # --- Drawing metadata ---
    meta_data = data.get("drawing_meta", {})
    drawing_meta = DrawingMeta(**meta_data)

    # --- Line items ---
    items: list[MtoItem] = []
    raw_items: list[dict] = data.get("items", [])

    valid_categories = {e.value for e in ComponentCategory}

    for idx, item_data in enumerate(raw_items):
        try:
            # Ensure sequential item_no
            if "item_no" not in item_data:
                item_data["item_no"] = idx + 1

            # Normalise / validate category
            cat = str(item_data.get("category", "PIPE")).upper()
            if cat not in valid_categories:
                cat = "FITTING"  # safe default
            item_data["category"] = cat

            items.append(MtoItem(**item_data))
        except Exception as exc:
            logger.warning("Skipping invalid item %d: %s", idx, exc)
            continue

    # --- Summary ---
    summary_data = data.get("summary", {})
    summary = (
        MtoSummary(**summary_data) if summary_data else _compute_summary(items)
    )

    return MtoResult(
        drawing_meta=drawing_meta,
        items=items,
        summary=summary,
        pipeline_used="gemini",
    )


def _compute_summary(items: list[MtoItem]) -> MtoSummary:
    """Compute an ``MtoSummary`` from a list of ``MtoItem``s."""
    return MtoSummary(
        total_pipe_length_m=sum(
            item.length_m or 0
            for item in items
            if item.category == ComponentCategory.PIPE
        ),
        fittings=sum(
            int(item.quantity)
            for item in items
            if item.category == ComponentCategory.FITTING
        ),
        flanges=sum(
            int(item.quantity)
            for item in items
            if item.category == ComponentCategory.FLANGE
        ),
        valves=sum(
            int(item.quantity)
            for item in items
            if item.category == ComponentCategory.VALVE
        ),
        gaskets=sum(
            int(item.quantity)
            for item in items
            if item.category == ComponentCategory.GASKET
        ),
        bolt_sets=sum(
            int(item.quantity)
            for item in items
            if item.category == ComponentCategory.BOLT
        ),
        field_welds=0,
        supports=sum(
            int(item.quantity)
            for item in items
            if item.category == ComponentCategory.SUPPORT
        ),
    )
