"""Image pre-processing for uploaded drawing files.

Handles both raster images (PNG/JPEG) and PDF files, applying enhancement
for better AI recognition (contrast boost, sharpening, down-scaling).
"""

import base64
import io
import logging
from pathlib import Path

from PIL import Image, ImageEnhance

logger = logging.getLogger(__name__)


def preprocess_image(file_path: str) -> tuple[bytes, str]:
    """Pre-process an uploaded file into optimised image bytes.

    Args:
        file_path: Absolute path to the uploaded file.

    Returns:
        A tuple of ``(image_bytes, mime_type)``.
    """
    path = Path(file_path)

    if path.suffix.lower() == ".pdf":
        return _handle_pdf(file_path)

    # --- Raster image (PNG / JPEG) ---
    img = Image.open(file_path)
    img = _enhance_image(img)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue(), "image/png"


# ------------------------------------------------------------------
# Internal helpers
# ------------------------------------------------------------------

def _handle_pdf(file_path: str) -> tuple[bytes, str]:
    """Convert the first page of a PDF to an enhanced PNG image.

    Falls back to raw PDF bytes if *poppler* / *pdf2image* is unavailable.
    """
    try:
        from pdf2image import convert_from_path  # type: ignore[import-untyped]

        images = convert_from_path(file_path, dpi=200, first_page=1, last_page=1)
        if images:
            img = _enhance_image(images[0])
            buf = io.BytesIO()
            img.save(buf, format="PNG")
            return buf.getvalue(), "image/png"
    except ImportError:
        logger.warning(
            "pdf2image / poppler not installed — sending raw PDF to Gemini"
        )
    except Exception:
        logger.warning("pdf2image conversion failed — sending raw PDF", exc_info=True)

    # Fallback: raw PDF bytes
    with open(file_path, "rb") as fh:
        return fh.read(), "application/pdf"


def _enhance_image(img: Image.Image) -> Image.Image:
    """Enhance an image for better AI recognition.

    * Converts to RGB.
    * Down-scales if the longest side exceeds 4 096 px.
    * Slightly boosts contrast (+30 %) and sharpness (+20 %).
    """
    # Ensure RGB
    if img.mode != "RGB":
        img = img.convert("RGB")

    # Resize if too large (keep aspect ratio)
    max_dim = 4096
    if max(img.size) > max_dim:
        ratio = max_dim / max(img.size)
        new_size = (int(img.size[0] * ratio), int(img.size[1] * ratio))
        img = img.resize(new_size, Image.LANCZOS)

    # Contrast & sharpness boost
    img = ImageEnhance.Contrast(img).enhance(1.3)
    img = ImageEnhance.Sharpness(img).enhance(1.2)

    return img


def image_to_base64(image_bytes: bytes) -> str:
    """Encode raw image bytes as a base-64 string."""
    return base64.b64encode(image_bytes).decode("utf-8")
