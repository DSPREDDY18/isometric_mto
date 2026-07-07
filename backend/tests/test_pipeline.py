"""Tests for pipeline components — mock, postprocessor, and derivation logic."""

import pytest

from app.models.mto import (
    ComponentCategory,
    DrawingMeta,
    MtoItem,
    MtoResult,
    MtoSummary,
)
from app.pipeline.mock import generate_mock_mto
from app.pipeline.postprocessor import postprocess_mto


# -----------------------------------------------------------------------
# Mock pipeline
# -----------------------------------------------------------------------

class TestMockPipeline:
    """Tests for the mock MTO generator."""

    def test_returns_valid_mto_result(self) -> None:
        result = generate_mock_mto()
        assert isinstance(result, MtoResult)
        assert result.pipeline_used == "mock"

    def test_has_drawing_meta(self) -> None:
        result = generate_mock_mto()
        assert result.drawing_meta.drawing_no == "ISO-1501-01"
        assert result.drawing_meta.nps == '6"'

    def test_has_items(self) -> None:
        result = generate_mock_mto()
        assert len(result.items) >= 10  # 12 items in the mock

    def test_items_have_valid_categories(self) -> None:
        result = generate_mock_mto()
        valid = {e.value for e in ComponentCategory}
        for item in result.items:
            assert item.category.value in valid

    def test_pipe_item_has_length(self) -> None:
        result = generate_mock_mto()
        pipe_items = [i for i in result.items if i.category == ComponentCategory.PIPE]
        assert len(pipe_items) >= 1
        assert pipe_items[0].length_m is not None
        assert pipe_items[0].length_m > 0

    def test_summary_totals(self) -> None:
        result = generate_mock_mto()
        assert result.summary.total_pipe_length_m > 0
        assert result.summary.fittings > 0
        assert result.summary.flanges > 0
        assert result.summary.valves > 0


# -----------------------------------------------------------------------
# Postprocessor
# -----------------------------------------------------------------------

class TestPostprocessor:
    """Tests for MTO post-processing logic."""

    def test_normalises_pipe_unit(self) -> None:
        """Pipe items should always have unit='M'."""
        mto = MtoResult(
            drawing_meta=DrawingMeta(),
            items=[
                MtoItem(
                    item_no=1,
                    category=ComponentCategory.PIPE,
                    description="Pipe",
                    quantity=5.0,
                    unit="EA",  # wrong — should be normalised to M
                ),
            ],
            summary=MtoSummary(),
        )
        result = postprocess_mto(mto)
        assert result.items[0].unit == "M"
        assert result.items[0].length_m == 5.0

    def test_normalises_fitting_unit(self) -> None:
        """Fittings should have unit='EA' and integer quantity."""
        mto = MtoResult(
            drawing_meta=DrawingMeta(),
            items=[
                MtoItem(
                    item_no=1,
                    category=ComponentCategory.FITTING,
                    description="Elbow 90°",
                    quantity=3.7,
                    unit="M",  # wrong
                ),
            ],
            summary=MtoSummary(),
        )
        result = postprocess_mto(mto)
        assert result.items[0].unit == "EA"
        assert result.items[0].quantity == 3  # int()

    def test_normalises_bolt_unit(self) -> None:
        """Bolt items should have unit='SET'."""
        mto = MtoResult(
            drawing_meta=DrawingMeta(),
            items=[
                MtoItem(
                    item_no=1,
                    category=ComponentCategory.BOLT,
                    description="Stud Bolt",
                    quantity=4,
                    unit="EA",  # wrong
                ),
            ],
            summary=MtoSummary(),
        )
        result = postprocess_mto(mto)
        assert result.items[0].unit == "SET"

    def test_items_renumbered_sequentially(self) -> None:
        """Item numbers should be sequential starting from 1."""
        mto = MtoResult(
            drawing_meta=DrawingMeta(),
            items=[
                MtoItem(item_no=99, category=ComponentCategory.PIPE, description="Pipe"),
                MtoItem(item_no=50, category=ComponentCategory.FITTING, description="Elbow"),
            ],
            summary=MtoSummary(),
        )
        result = postprocess_mto(mto)
        assert [i.item_no for i in result.items] == [1, 2]

    def test_summary_recomputed(self) -> None:
        """Summary should be recomputed from actual items."""
        mto = MtoResult(
            drawing_meta=DrawingMeta(),
            items=[
                MtoItem(
                    item_no=1,
                    category=ComponentCategory.PIPE,
                    description="Pipe",
                    quantity=1,
                    unit="M",
                    length_m=10.5,
                ),
                MtoItem(
                    item_no=2,
                    category=ComponentCategory.FITTING,
                    description="Elbow",
                    quantity=3,
                ),
                MtoItem(
                    item_no=3,
                    category=ComponentCategory.VALVE,
                    description="Gate Valve",
                    quantity=1,
                ),
            ],
            summary=MtoSummary(),  # all zeros — should be recomputed
        )
        result = postprocess_mto(mto)
        assert result.summary.total_pipe_length_m == 10.5
        assert result.summary.fittings == 3
        assert result.summary.valves == 1


# -----------------------------------------------------------------------
# Gasket / Bolt derivation
# -----------------------------------------------------------------------

class TestGasketBoltDerivation:
    """Tests for automatic gasket and bolt set derivation."""

    def test_derives_gaskets_and_bolts_when_missing(self) -> None:
        """If flanges exist but no gaskets/bolts, they should be derived."""
        mto = MtoResult(
            drawing_meta=DrawingMeta(),
            items=[
                MtoItem(
                    item_no=1,
                    category=ComponentCategory.FLANGE,
                    description="Weld Neck Flange",
                    size_nps='6"',
                    quantity=4,
                ),
            ],
            summary=MtoSummary(),
        )
        result = postprocess_mto(mto)

        categories = [i.category for i in result.items]
        assert ComponentCategory.GASKET in categories
        assert ComponentCategory.BOLT in categories

        gaskets = [i for i in result.items if i.category == ComponentCategory.GASKET]
        bolts = [i for i in result.items if i.category == ComponentCategory.BOLT]

        assert gaskets[0].quantity == 4
        assert bolts[0].quantity == 4
        assert bolts[0].unit == "SET"

    def test_no_derivation_when_already_present(self) -> None:
        """If gaskets and bolts already exist, no extras should be added."""
        mto = MtoResult(
            drawing_meta=DrawingMeta(),
            items=[
                MtoItem(item_no=1, category=ComponentCategory.FLANGE, description="Flange", quantity=2),
                MtoItem(item_no=2, category=ComponentCategory.GASKET, description="Gasket", quantity=2),
                MtoItem(item_no=3, category=ComponentCategory.BOLT, description="Bolt", quantity=2, unit="SET"),
            ],
            summary=MtoSummary(),
        )
        result = postprocess_mto(mto)

        gasket_count = sum(1 for i in result.items if i.category == ComponentCategory.GASKET)
        bolt_count = sum(1 for i in result.items if i.category == ComponentCategory.BOLT)

        # Should NOT have added extras
        assert gasket_count == 1
        assert bolt_count == 1

    def test_no_derivation_without_flanges(self) -> None:
        """Without flanges, no gaskets or bolts should be derived."""
        mto = MtoResult(
            drawing_meta=DrawingMeta(),
            items=[
                MtoItem(item_no=1, category=ComponentCategory.PIPE, description="Pipe"),
                MtoItem(item_no=2, category=ComponentCategory.FITTING, description="Elbow"),
            ],
            summary=MtoSummary(),
        )
        result = postprocess_mto(mto)

        categories = {i.category for i in result.items}
        assert ComponentCategory.GASKET not in categories
        assert ComponentCategory.BOLT not in categories


# -----------------------------------------------------------------------
# Full pipeline round-trip
# -----------------------------------------------------------------------

class TestFullPipelineRoundTrip:
    """End-to-end test: mock → postprocess → validate."""

    def test_mock_through_postprocessor(self) -> None:
        raw = generate_mock_mto()
        result = postprocess_mto(raw)

        assert result.pipeline_used == "mock"
        assert len(result.items) >= 10
        assert result.summary.total_pipe_length_m > 0

        # Items should be sequentially numbered
        for idx, item in enumerate(result.items):
            assert item.item_no == idx + 1
