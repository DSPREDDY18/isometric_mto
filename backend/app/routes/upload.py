"""Upload endpoint — receives an isometric drawing and runs the MTO pipeline."""

import logging
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.config import get_settings
from app.models.mto import ErrorResponse, JobResponse, JobStatus
from app.pipeline.extractor import extract_mto_with_gemini
from app.pipeline.mock import generate_mock_mto
from app.pipeline.postprocessor import postprocess_mto
from app.pipeline.preprocessor import preprocess_image
from app.services.job_store import job_store

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post(
    "/api/upload",
    response_model=JobResponse,
    responses={400: {"model": ErrorResponse}, 413: {"model": ErrorResponse}},
)
async def upload_drawing(file: UploadFile = File(...)) -> JobResponse:
    """Upload an isometric drawing and extract the MTO.

    Accepts PNG, JPG, JPEG, or PDF files up to 20 MB.
    """
    settings = get_settings()

    # --- Validate filename / extension ---
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    ext = Path(file.filename).suffix.lower()
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Invalid file type '{ext}'. "
                f"Allowed: {', '.join(sorted(settings.ALLOWED_EXTENSIONS))}"
            ),
        )

    # --- Read and validate file size ---
    content = await file.read()
    if len(content) > settings.MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=(
                f"File too large ({len(content)} bytes). "
                f"Maximum: {settings.MAX_FILE_SIZE} bytes"
            ),
        )

    # --- Create job and persist the file ---
    job = job_store.create_job(file.filename)

    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)
    file_path = upload_dir / f"{job.job_id}{ext}"

    with open(file_path, "wb") as fh:
        fh.write(content)

    job.file_path = str(file_path)
    job.status = JobStatus.PROCESSING

    # --- Run pipeline (synchronous for simplicity) ---
    try:
        # 1. Pre-process
        image_bytes, mime_type = preprocess_image(str(file_path))

        # 2. AI extraction (returns None on failure / missing key)
        mto_result = await extract_mto_with_gemini(image_bytes, mime_type)

        if mto_result is None:
            logger.info(
                "Using mock pipeline (no API key or AI extraction failed)"
            )
            mto_result = generate_mock_mto()

        # 3. Post-process
        mto_result = postprocess_mto(mto_result)

        job.mto = mto_result
        job.status = JobStatus.COMPLETED
        job.completed_at = datetime.now(timezone.utc).isoformat()

        return JobResponse(
            job_id=job.job_id,
            status=job.status,
            message="MTO extraction completed",
        )

    except Exception as exc:
        logger.exception("Pipeline failed")
        job.status = JobStatus.FAILED
        job.error = str(exc)
        job.completed_at = datetime.now(timezone.utc).isoformat()
        return JobResponse(
            job_id=job.job_id,
            status=job.status,
            message=f"Processing failed: {exc}",
        )
