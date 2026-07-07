"""MTO retrieval endpoints — JSON result and CSV export."""

import csv
import io

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from app.models.mto import ErrorResponse, JobResult, JobStatus
from app.services.job_store import job_store

router = APIRouter()


@router.get(
    "/api/mto/{job_id}",
    response_model=JobResult,
    responses={404: {"model": ErrorResponse}},
)
async def get_mto(job_id: str) -> JobResult:
    """Retrieve the full MTO result for a given job."""
    job = job_store.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    return JobResult(
        job_id=job.job_id,
        status=job.status,
        filename=job.filename,
        mto=job.mto,
        error=job.error,
        created_at=job.created_at,
        completed_at=job.completed_at,
    )


@router.get(
    "/api/mto/{job_id}/csv",
    responses={
        404: {"model": ErrorResponse},
        400: {"model": ErrorResponse},
    },
)
async def get_mto_csv(job_id: str) -> StreamingResponse:
    """Download the MTO as a CSV file."""
    job = job_store.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    if job.status != JobStatus.COMPLETED or not job.mto:
        raise HTTPException(status_code=400, detail="MTO not ready")

    # --- Build CSV in memory ---
    output = io.StringIO()
    writer = csv.writer(output)

    # Header row
    writer.writerow(
        [
            "Item No",
            "Category",
            "Description",
            "Size (NPS)",
            "Schedule/Rating",
            "Material Spec",
            "End Type",
            "Quantity",
            "Unit",
            "Length (m)",
            "Confidence",
            "Remarks",
        ]
    )

    for item in job.mto.items:
        writer.writerow(
            [
                item.item_no,
                item.category.value,
                item.description,
                item.size_nps,
                item.schedule_rating,
                item.material_spec,
                item.end_type,
                item.quantity,
                item.unit,
                item.length_m if item.length_m is not None else "",
                f"{item.confidence:.0%}" if item.confidence is not None else "",
                item.remarks,
            ]
        )

    output.seek(0)

    drawing_no = job.mto.drawing_meta.drawing_no or job_id
    filename = f"MTO_{drawing_no}.csv"

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
