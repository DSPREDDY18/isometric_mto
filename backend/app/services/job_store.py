"""In-memory job store for tracking extraction jobs."""

import uuid
from datetime import datetime, timezone
from typing import Optional

from app.models.mto import JobStatus, MtoResult


class Job:
    """Represents a single MTO extraction job."""

    def __init__(self, filename: str) -> None:
        self.job_id: str = str(uuid.uuid4())
        self.status: JobStatus = JobStatus.PENDING
        self.filename: str = filename
        self.file_path: str = ""
        self.mto: Optional[MtoResult] = None
        self.error: Optional[str] = None
        self.created_at: str = datetime.now(timezone.utc).isoformat()
        self.completed_at: Optional[str] = None


class JobStore:
    """Thread-safe in-memory store for extraction jobs."""

    def __init__(self) -> None:
        self._jobs: dict[str, Job] = {}

    def create_job(self, filename: str) -> Job:
        """Create and store a new job, returning it."""
        job = Job(filename)
        self._jobs[job.job_id] = job
        return job

    def get_job(self, job_id: str) -> Optional[Job]:
        """Retrieve a job by ID, or None if not found."""
        return self._jobs.get(job_id)

    def update_job(self, job_id: str, **kwargs: object) -> Optional[Job]:
        """Update arbitrary attributes on a job."""
        job = self._jobs.get(job_id)
        if job:
            for k, v in kwargs.items():
                setattr(job, k, v)
        return job


# Singleton instance used across the application
job_store = JobStore()
