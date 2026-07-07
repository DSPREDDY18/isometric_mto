"""Tests for API route endpoints using httpx TestClient."""

import io

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


# -----------------------------------------------------------------------
# Health endpoint
# -----------------------------------------------------------------------

class TestHealthEndpoint:
    """Tests for GET /api/health."""

    def test_health_returns_200(self) -> None:
        response = client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["service"] == "isometric-mto-api"


# -----------------------------------------------------------------------
# Upload endpoint
# -----------------------------------------------------------------------

class TestUploadEndpoint:
    """Tests for POST /api/upload."""

    def test_upload_rejects_invalid_extension(self) -> None:
        """A .txt file should be rejected with 400."""
        fake_file = io.BytesIO(b"not an image")
        response = client.post(
            "/api/upload",
            files={"file": ("test.txt", fake_file, "text/plain")},
        )
        assert response.status_code == 400
        assert "Invalid file type" in response.json()["detail"]

    def test_upload_rejects_no_filename(self) -> None:
        """A file with empty filename should be rejected with 400 or 422."""
        fake_file = io.BytesIO(b"not an image")
        response = client.post(
            "/api/upload",
            files={"file": ("", fake_file, "image/png")},
        )
        assert response.status_code in (400, 422)

    def test_upload_valid_png_returns_job(self) -> None:
        """A valid PNG upload should return a job_id and completed status.

        Without a Gemini API key, the mock pipeline is used.
        """
        # Create a minimal valid PNG (1×1 white pixel)
        from PIL import Image

        buf = io.BytesIO()
        img = Image.new("RGB", (10, 10), color="white")
        img.save(buf, format="PNG")
        buf.seek(0)

        response = client.post(
            "/api/upload",
            files={"file": ("test_drawing.png", buf, "image/png")},
        )
        assert response.status_code == 200
        data = response.json()
        assert "job_id" in data
        assert data["status"] in ("completed", "failed")

    def test_upload_valid_jpeg(self) -> None:
        """JPEG should also be accepted."""
        from PIL import Image

        buf = io.BytesIO()
        img = Image.new("RGB", (10, 10), color="white")
        img.save(buf, format="JPEG")
        buf.seek(0)

        response = client.post(
            "/api/upload",
            files={"file": ("drawing.jpg", buf, "image/jpeg")},
        )
        assert response.status_code == 200
        data = response.json()
        assert "job_id" in data


# -----------------------------------------------------------------------
# MTO retrieval endpoint
# -----------------------------------------------------------------------

class TestMtoEndpoint:
    """Tests for GET /api/mto/{job_id}."""

    def test_get_mto_invalid_id_returns_404(self) -> None:
        response = client.get("/api/mto/nonexistent-id-12345")
        assert response.status_code == 404

    def test_get_mto_after_upload(self) -> None:
        """After a successful upload, the MTO should be retrievable."""
        from PIL import Image

        buf = io.BytesIO()
        img = Image.new("RGB", (10, 10), color="white")
        img.save(buf, format="PNG")
        buf.seek(0)

        upload_resp = client.post(
            "/api/upload",
            files={"file": ("test.png", buf, "image/png")},
        )
        job_id = upload_resp.json()["job_id"]

        mto_resp = client.get(f"/api/mto/{job_id}")
        assert mto_resp.status_code == 200
        data = mto_resp.json()
        assert data["job_id"] == job_id
        assert data["status"] == "completed"
        assert data["mto"] is not None
        assert len(data["mto"]["items"]) > 0

    def test_csv_download_after_upload(self) -> None:
        """CSV download should work for a completed job."""
        from PIL import Image

        buf = io.BytesIO()
        img = Image.new("RGB", (10, 10), color="white")
        img.save(buf, format="PNG")
        buf.seek(0)

        upload_resp = client.post(
            "/api/upload",
            files={"file": ("test.png", buf, "image/png")},
        )
        job_id = upload_resp.json()["job_id"]

        csv_resp = client.get(f"/api/mto/{job_id}/csv")
        assert csv_resp.status_code == 200
        assert "text/csv" in csv_resp.headers["content-type"]
        assert "Item No" in csv_resp.text

    def test_csv_download_invalid_id_returns_404(self) -> None:
        response = client.get("/api/mto/nonexistent-id/csv")
        assert response.status_code == 404
