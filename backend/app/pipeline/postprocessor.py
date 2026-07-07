"""Post-processing and validation for extracted MTO data.

Normalises units, derives missing gaskets/bolt sets from flanged joints,
re-sequences item numbers, and recomputes the summary.
"""

import logging
from app.models.mto import (
    ComponentCategory,
    MtoItem,
    MtoResult,
    MtoSummary,
)

logger = logging.getLogger(__name__)


def postprocess_mto(mto: MtoResult) -> MtoResult:
    """Post-process and validate an extracted MTO.

    1. Normalise each item (units, NPS format).
    2. Derive gaskets and bolt sets where missing.
    3. Re-number items sequentially.
    4. Recompute summary totals.
    """
    # Normalise each item
    normalised_items = [_normalize_item(item) for item in mto.items]

    # Derive gaskets / bolt sets for flanged joints if absent
    normalised_items = _derive_joint_consumables(normalised_items)

    # Re-number sequentially
    for idx, item in enumerate(normalised_items):
        item.item_no = idx + 1

    # Recompute summary
    summary = _compute_summary(normalised_items)

    return MtoResult(
        drawing_meta=mto.drawing_meta,
        items=normalised_items,
        summary=summary,
        pipeline_used=mto.pipeline_used,
    )


# ------------------------------------------------------------------
# Normalisation helpers
# ------------------------------------------------------------------

def _normalize_item(item: MtoItem) -> MtoItem:
    """Normalise units and values for a single MTO item."""

    if item.category == ComponentCategory.PIPE:
        item.unit = "M"
        if item.length_m is None and item.quantity > 0:
            item.length_m = item.quantity

    elif item.category in (
        ComponentCategory.FITTING,
        ComponentCategory.FLANGE,
        ComponentCategory.VALVE,
        ComponentCategory.SUPPORT,
        ComponentCategory.INSTRUMENT,
    ):
        item.unit = "EA"
        item.quantity = max(1, int(item.quantity))

    elif item.category == ComponentCategory.GASKET:
        item.unit = "EA"
        item.quantity = max(1, int(item.quantity))

    elif item.category == ComponentCategory.BOLT:
        item.unit = "SET"
        item.quantity = max(1, int(item.quantity))

    # Normalise NPS
    if item.size_nps:
        item.size_nps = _normalize_nps(item.size_nps)

    return item


def _normalize_nps(nps: str) -> str:
    """Normalise a Nominal Pipe Size string to a canonical form."""
    nps = nps.strip().replace("\u201c", '"').replace("\u201d", '"')
    nps = nps.replace("''", '"')
    if nps and not nps.endswith('"') and not nps.endswith("inch"):
        # If the leading token is numeric, append the inch symbol
        try:
            float(nps.replace("x", " ").replace("X", " ").split()[0])
            nps = nps + '"'
        except (ValueError, IndexError):
            pass
    return nps


# ------------------------------------------------------------------
# Gasket / Bolt derivation
# ------------------------------------------------------------------

def _derive_joint_consumables(items: list[MtoItem]) -> list[MtoItem]:
    """Derive gaskets and bolt sets for flanged joints when missing."""

    has_gaskets = any(i.category == ComponentCategory.GASKET for i in items)
    has_bolts = any(i.category == ComponentCategory.BOLT for i in items)

    if has_gaskets and has_bolts:
        return items

    flange_count = sum(
        int(i.quantity) for i in items if i.category == ComponentCategory.FLANGE
    )

    # Simplified heuristic: 1 gasket + 1 bolt set per flange face at a joint
    flanged_joints = flange_count
    if flanged_joints == 0:
        return items

    # Determine primary NPS from existing items
    primary_size = ""
    for item in items:
        if item.size_nps:
            primary_size = item.size_nps
            break

    next_no = max((i.item_no for i in items), default=0) + 1

    if not has_gaskets:
        items.append(
            MtoItem(
                item_no=next_no,
                category=ComponentCategory.GASKET,
                description="Spiral Wound Gasket, SS316/Graphite, ASME B16.20",
                size_nps=primary_size,
                schedule_rating="CL150",
                material_spec="SS316/Graphite",
                end_type="N/A",
                quantity=flanged_joints,
                unit="EA",
                confidence=0.6,
                remarks="Derived: 1 per flanged joint",
            )
        )
        next_no += 1

    if not has_bolts:
        items.append(
            MtoItem(
                item_no=next_no,
                category=ComponentCategory.BOLT,
                description=(
                    "Stud Bolt with 2 Heavy Hex Nuts, "
                    "ASTM A193 B7/A194 2H"
                ),
                size_nps=primary_size,
                schedule_rating="CL150",
                material_spec="ASTM A193 B7 / A194 2H",
                end_type="N/A",
                quantity=flanged_joints,
                unit="SET",
                confidence=0.6,
                remarks="Derived: 1 set per flanged joint",
            )
        )

    return items


# ------------------------------------------------------------------
# Summary computation
# ------------------------------------------------------------------

def _compute_summary(items: list[MtoItem]) -> MtoSummary:
    """Compute aggregate summary totals from a list of items."""
    return MtoSummary(
        total_pipe_length_m=round(
            sum(
                item.length_m or 0
                for item in items
                if item.category == ComponentCategory.PIPE
            ),
            2,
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
