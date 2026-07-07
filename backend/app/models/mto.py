"""Pydantic models for MTO (Material Take-Off) data structures."""

from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class ComponentCategory(str, Enum):
    """Piping component categories per industry standard classification."""

    PIPE = "PIPE"
    FITTING = "FITTING"
    FLANGE = "FLANGE"
    VALVE = "VALVE"
    GASKET = "GASKET"
    BOLT = "BOLT"
    SUPPORT = "SUPPORT"
    INSTRUMENT = "INSTRUMENT"


class EndType(str, Enum):
    """Pipe end connection types."""

    BW = "BW"      # Butt-weld
    SW = "SW"      # Socket-weld
    THD = "THD"    # Threaded
    FLGD = "FLGD"  # Flanged
    NA = "N/A"


class JobStatus(str, Enum):
    """Processing job lifecycle states."""

    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class DrawingMeta(BaseModel):
    """Metadata extracted from the isometric drawing title block."""

    drawing_no: str = Field(default="", description="Drawing number")
    revision: str = Field(default="", description="Revision number")
    line_number: str = Field(
        default="",
        description='Line number e.g. 6"-P-1501-A1A-IH',
    )
    nps: str = Field(default="", description="Nominal pipe size")
    material_class: str = Field(default="", description="Material class/spec")
    service: str = Field(default="", description="Service type")
    design_pressure: str = Field(default="", description="Design pressure")
    design_temperature: str = Field(default="", description="Design temperature")
    unit: str = Field(default="", description="Plant unit")
    area: str = Field(default="", description="Plant area")


class MtoItem(BaseModel):
    """A single line item in the Material Take-Off."""

    item_no: int = Field(description="Sequential item number")
    category: ComponentCategory = Field(description="Component category")
    description: str = Field(description="Full engineering description")
    size_nps: str = Field(default="", description="Nominal Pipe Size in inches")
    schedule_rating: str = Field(
        default="",
        description="Schedule or pressure class",
    )
    material_spec: str = Field(
        default="",
        description="ASTM/ASME material specification",
    )
    end_type: str = Field(default="", description="Connection type")
    quantity: float = Field(default=1, description="Count or length")
    unit: str = Field(default="EA", description="Unit of measure")
    length_m: Optional[float] = Field(
        default=None,
        description="Length in metres for pipe",
    )
    confidence: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
        description="AI confidence 0-1",
    )
    remarks: str = Field(default="", description="Additional remarks")


class MtoSummary(BaseModel):
    """Aggregated summary of the Material Take-Off."""

    total_pipe_length_m: float = Field(default=0.0)
    fittings: int = Field(default=0)
    flanges: int = Field(default=0)
    valves: int = Field(default=0)
    gaskets: int = Field(default=0)
    bolt_sets: int = Field(default=0)
    field_welds: int = Field(default=0)
    supports: int = Field(default=0)


class MtoResult(BaseModel):
    """Complete MTO extraction result."""

    drawing_meta: DrawingMeta
    items: list[MtoItem]
    summary: MtoSummary
    pipeline_used: str = Field(
        default="mock",
        description="Pipeline used: 'gemini' or 'mock'",
    )


class JobResponse(BaseModel):
    """Response returned when a new job is created."""

    job_id: str
    status: JobStatus
    message: str = ""


class JobResult(BaseModel):
    """Full job result including MTO data."""

    job_id: str
    status: JobStatus
    filename: str = ""
    mto: Optional[MtoResult] = None
    error: Optional[str] = None
    created_at: str = ""
    completed_at: Optional[str] = None


class ErrorResponse(BaseModel):
    """Structured error response."""

    detail: str
    error_code: str = "UNKNOWN_ERROR"
