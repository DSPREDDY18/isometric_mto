"""Tests for Pydantic MTO models."""

import pytest
from pydantic import ValidationError

from app.models.mto import (
    ComponentCategory,
    DrawingMeta,
    MtoItem,
    MtoSummary,
)


# -----------------------------------------------------------------------
# MtoItem
# -----------------------------------------------------------------------

class TestMtoItem:
    """Tests for the MtoItem model."""

    def test_valid_item_creation(self) -> None:
        """A fully-specified item should round-trip cleanly."""
        item = MtoItem(
            item_no=1,
            category=ComponentCategory.PIPE,
            description="Pipe, Seamless, BE",
            size_nps='6"',
            schedule_rating="SCH 40",
            material_spec="ASTM A106 Gr.B",
            end_type="BW",
            quantity=1,
            unit="M",
            length_m=10.5,
            confidence=0.9,
            remarks="test",
        )
        assert item.item_no == 1
        assert item.category == ComponentCategory.PIPE
        assert item.length_m == 10.5
        assert item.confidence == 0.9

    def test_item_defaults(self) -> None:
        """Optional fields should receive sensible defaults."""
        item = MtoItem(
            item_no=1,
            category=ComponentCategory.FITTING,
            description="Elbow 90°",
        )
        assert item.size_nps == ""
        assert item.quantity == 1
        assert item.unit == "EA"
        assert item.length_m is None
        assert item.confidence is None
        assert item.remarks == ""

    def test_invalid_category_raises(self) -> None:
        """An unrecognised category string must raise a validation error."""
        with pytest.raises(ValidationError):
            MtoItem(
                item_no=1,
                category="INVALID_CAT",  # type: ignore[arg-type]
                description="Bad item",
            )

    def test_confidence_lower_bound(self) -> None:
        """Confidence below 0.0 should be rejected."""
        with pytest.raises(ValidationError):
            MtoItem(
                item_no=1,
                category=ComponentCategory.PIPE,
                description="test",
                confidence=-0.1,
            )

    def test_confidence_upper_bound(self) -> None:
        """Confidence above 1.0 should be rejected."""
        with pytest.raises(ValidationError):
            MtoItem(
                item_no=1,
                category=ComponentCategory.PIPE,
                description="test",
                confidence=1.5,
            )

    def test_confidence_edge_values(self) -> None:
        """0.0 and 1.0 are valid boundaries."""
        item_low = MtoItem(
            item_no=1,
            category=ComponentCategory.PIPE,
            description="test",
            confidence=0.0,
        )
        item_high = MtoItem(
            item_no=2,
            category=ComponentCategory.PIPE,
            description="test",
            confidence=1.0,
        )
        assert item_low.confidence == 0.0
        assert item_high.confidence == 1.0


# -----------------------------------------------------------------------
# MtoSummary
# -----------------------------------------------------------------------

class TestMtoSummary:
    """Tests for the MtoSummary model."""

    def test_defaults(self) -> None:
        """All summary fields should default to zero."""
        summary = MtoSummary()
        assert summary.total_pipe_length_m == 0.0
        assert summary.fittings == 0
        assert summary.flanges == 0
        assert summary.valves == 0
        assert summary.gaskets == 0
        assert summary.bolt_sets == 0
        assert summary.field_welds == 0
        assert summary.supports == 0

    def test_custom_values(self) -> None:
        """Summary should accept and store custom counts."""
        summary = MtoSummary(
            total_pipe_length_m=14.85,
            fittings=9,
            flanges=5,
            valves=2,
            gaskets=5,
            bolt_sets=5,
            field_welds=3,
            supports=3,
        )
        assert summary.total_pipe_length_m == 14.85
        assert summary.fittings == 9


# -----------------------------------------------------------------------
# DrawingMeta
# -----------------------------------------------------------------------

class TestDrawingMeta:
    """Tests for the DrawingMeta model."""

    def test_defaults(self) -> None:
        """All metadata fields should default to empty strings."""
        meta = DrawingMeta()
        assert meta.drawing_no == ""
        assert meta.revision == ""
        assert meta.line_number == ""
        assert meta.nps == ""
        assert meta.material_class == ""
        assert meta.service == ""
        assert meta.design_pressure == ""
        assert meta.design_temperature == ""
        assert meta.unit == ""
        assert meta.area == ""

    def test_custom_values(self) -> None:
        """Metadata should accept and store custom values."""
        meta = DrawingMeta(
            drawing_no="ISO-1501-01",
            revision="2",
            line_number='6"-P-1501-A1A-IH',
            nps='6"',
            material_class="A1A",
            service="Process",
            design_pressure="35 bar",
            design_temperature="180°C",
            unit="CDU-IV",
            area="Unit 15",
        )
        assert meta.drawing_no == "ISO-1501-01"
        assert meta.nps == '6"'


# -----------------------------------------------------------------------
# ComponentCategory enum
# -----------------------------------------------------------------------

class TestComponentCategory:
    """Tests for the ComponentCategory enum."""

    def test_all_values(self) -> None:
        expected = {
            "PIPE", "FITTING", "FLANGE", "VALVE",
            "GASKET", "BOLT", "SUPPORT", "INSTRUMENT",
        }
        assert {e.value for e in ComponentCategory} == expected

    def test_string_value(self) -> None:
        assert ComponentCategory.PIPE == "PIPE"
        assert ComponentCategory.BOLT.value == "BOLT"
