# Isometric Drawing → Automated MTO Generator

> AI-powered Material Take-Off extraction from piping isometric drawings.  
> **Stack**: Next.js 14 (App Router) · FastAPI · Google Gemini Vision API

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                         CLIENT (Browser)                            │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │              Next.js 14 (App Router, TypeScript)               │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │  │
│  │  │ Upload   │  │ Summary  │  │  MTO     │  │  Drawing     │  │  │
│  │  │ Zone     │  │ Cards    │  │  Table   │  │  Preview     │  │  │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────────┘  │  │
│  │  ┌──────────┐  ┌──────────────────────────────────────────┐   │  │
│  │  │ Metadata │  │          CSV Export (client + server)     │   │  │
│  │  │ Panel    │  └──────────────────────────────────────────┘   │  │
│  │  └──────────┘                                                 │  │
│  └───────────────────────────┬────────────────────────────────────┘  │
└──────────────────────────────┼───────────────────────────────────────┘
                               │ HTTP/REST
┌──────────────────────────────┼───────────────────────────────────────┐
│                     FastAPI Backend (Python)                         │
│  ┌───────────────────────────┴────────────────────────────────────┐  │
│  │                     API Endpoints                              │  │
│  │  POST /api/upload  │  GET /api/mto/{id}  │  GET /api/health   │  │
│  │                    │  GET /api/mto/{id}/csv                    │  │
│  └────────────┬───────────────────────────────────────────────────┘  │
│               │                                                      │
│  ┌────────────▼───────────────────────────────────────────────────┐  │
│  │                    AI Extraction Pipeline                       │  │
│  │  ┌──────────┐    ┌──────────────┐    ┌────────────────┐       │  │
│  │  │ Pre-     │───▶│ Gemini Vision│───▶│ Post-processor │       │  │
│  │  │ process  │    │ Extraction   │    │ + Validation   │       │  │
│  │  │ (PIL)    │    │ (Structured  │    │ (Pydantic,     │       │  │
│  │  │          │    │  JSON Output)│    │  derive bolts/ │       │  │
│  │  └──────────┘    └──────┬───────┘    │  gaskets)      │       │  │
│  │                         │            └────────────────┘       │  │
│  │                    ┌────▼────┐                                 │  │
│  │                    │ Mock    │ ◄── Fallback when no API key    │  │
│  │                    │ Pipeline│                                 │  │
│  │                    └─────────┘                                 │  │
│  └────────────────────────────────────────────────────────────────┘  │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐               │
│  │ Pydantic    │  │ In-Memory    │  │ Static File  │               │
│  │ Models      │  │ Job Store    │  │ Server       │               │
│  └─────────────┘  └──────────────┘  └──────────────┘               │
└─────────────────────────────────────────────────────────────────────┘
                               │
                               ▼
                    Google Gemini Vision API
                    (gemini-2.5-flash, free tier)
```

---

## Setup Instructions

### Prerequisites

| Tool   | Version  | Notes                          |
|--------|----------|--------------------------------|
| Python | ≥ 3.10   | Tested with 3.11               |
| Node.js| ≥ 18     | Tested with 20                 |
| npm    | ≥ 9      | Comes with Node.js             |

### 1. Clone / Extract

```bash
unzip yourname_isometric_mto.zip
cd isometric_mto
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp ../.env.example .env
# Edit .env and add your Gemini API key (optional — mock works without it)

# Start backend
uvicorn app.main:app --reload --port 8000
```

The backend will start at **http://localhost:8000**.  
Swagger docs available at **http://localhost:8000/docs**.

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start frontend
npm run dev
```

The frontend will start at **http://localhost:3000**.

### 4. (Optional) Docker Compose

```bash
# From project root
docker-compose up --build
```

---

## Environment Variables

| Variable            | Required | Default             | Description                          |
|---------------------|----------|---------------------|--------------------------------------|
| `GEMINI_API_KEY`    | No       | `""` (mock mode)    | Google AI Studio API key             |
| `GEMINI_MODEL`      | No       | `gemini-2.5-flash`  | Gemini model to use                  |
| `UPLOAD_DIR`        | No       | `uploads`           | Directory for uploaded files         |
| `MAX_FILE_SIZE`     | No       | `20971520` (20MB)   | Max upload file size in bytes        |
| `NEXT_PUBLIC_API_URL`| No      | `http://localhost:8000` | Backend URL for frontend         |

To get a **free Gemini API key**: visit [aistudio.google.com](https://aistudio.google.com) → Create API Key → Copy it into `.env`.

---

## How the AI Pipeline Works

### Overview

The pipeline follows a three-stage architecture:

1. **Pre-processing** (`pipeline/preprocessor.py`)
2. **AI Extraction** (`pipeline/extractor.py` + `pipeline/prompts.py`)
3. **Post-processing & Validation** (`pipeline/postprocessor.py`)

### Stage 1: Pre-processing

- **PDF handling**: If a PDF is uploaded, it's rendered to a 200 DPI PNG using `pdf2image` (requires Poppler). Falls back to sending raw PDF bytes to Gemini.
- **Image optimization**: Images are converted to RGB, resized to max 4096px on the longest side (Gemini's optimal input range), and enhanced with +30% contrast and +20% sharpness using Pillow.
- **Output**: Optimized image bytes + MIME type ready for the vision API.

### Stage 2: AI Extraction (Gemini Vision)

- **Model**: `gemini-2.5-flash` (free tier, vision-capable)
- **Structured output**: Uses Gemini's `response_mime_type="application/json"` to get deterministic JSON — no regex parsing of free text.
- **Temperature**: Set to 0.1 for maximum consistency.
- **Prompt engineering** (`prompts.py` — 320+ lines): The prompt is the core IP of the pipeline:
  - Explains isometric drawing conventions (30° axes, single-line representation)
  - Defines every component family with ASME standard references:
    - Pipes (ASME B36.10/B36.19)
    - Fittings (ASME B16.9/B16.11) — elbows, tees, reducers, caps, olets
    - Flanges (ASME B16.5) — WN, SO, BL, SW
    - Valves (ASME B16.34) — gate, globe, check, ball, butterfly
    - Gaskets (ASME B16.20), Bolts (ASTM A193/A194)
  - Instructs to read the title block for metadata
  - Specifies material standards (A106 Gr.B, A234 WPB, A105, A182 F316L)
  - Demands confidence scoring per item (0.0–1.0)
  - Specifies the exact JSON output schema

### Stage 3: Post-processing

- **Pydantic validation**: All items validated against strict Pydantic models with type checking
- **Unit normalization**: Pipe → unit "M" (metres), discrete items → "EA", bolts → "SET"
- **NPS normalization**: Standardizes size format (e.g., `6` → `6"`)
- **Consumable derivation**: If the LLM didn't emit gaskets/bolts, the system derives them:
  - 1 gasket (spiral wound, SS316/graphite, ASME B16.20) per flanged joint
  - 1 bolt set (ASTM A193 B7 / A194 2H) per flanged joint
- **Summary recomputation**: Totals recalculated from validated items

### Mock Fallback

When no `GEMINI_API_KEY` is configured:
- The app runs end-to-end with realistic sample MTO data
- Mock returns 12 items covering all categories (pipe, fittings, flanges, valves, gaskets, bolts, supports)
- The frontend displays a **"Demo Data"** badge to indicate mock mode
- This ensures evaluators can test the full flow without API credentials

---

## Prompt & Schema

The full extraction prompt is in [`backend/app/pipeline/prompts.py`](backend/app/pipeline/prompts.py).

Key prompt design decisions:
- **Two-pass extraction**: First read the title block, then scan for components
- **Category-specific instructions**: Different guidance for counting pipes (by length) vs fittings (by count)
- **Standard vocabulary enforcement**: Descriptions must reference ASME/ASTM standards
- **Confidence calibration**: Clear rubric for high (>0.8), medium (0.5–0.8), and low (<0.5) confidence

---

## Accuracy Strategy

### What the pipeline gets right
- **Title block metadata**: Drawing number, revision, line number — usually clearly printed text
- **Component counting**: Elbows, tees, valves — distinctive symbols are recognizable
- **Pipe routing**: General pipe runs visible in single-line representation
- **Material spec inference**: Can read piping class from title block and infer materials

### Where it struggles
- **Dense hand-drawn drawings**: Overlapping annotations, crossed-out text, ink bleed
- **Small text/dimensions**: Exact pipe lengths between fittings in dense drawings
- **Spool/weld differentiation**: Shop welds vs field welds from ambiguous markings
- **Reducing items**: Detecting size changes from line thickness variations
- **Support types**: Shoe vs guide vs anchor — similar symbol appearances

### What I would improve with more time
1. **Multi-pass extraction**: First pass for components, second pass for dimensions/annotations
2. **OCR hybrid**: Use PaddleOCR/Tesseract for text extraction, Gemini for symbol detection
3. **BOM reconciliation**: If the drawing has an existing BOM table, extract it separately and cross-validate against symbol-detected components
4. **Fine-tuned model**: Train a YOLO/Faster-RCNN model on piping symbols for reliable detection
5. **Bounding box overlay**: Show detected components on the drawing image
6. **Multi-sheet PDF**: Process all pages and merge MTOs
7. **Template matching**: Use known symbol templates for deterministic matching
8. **Confidence calibration**: Validate confidence scores against ground truth

---

## API Endpoints

| Method | Endpoint               | Description                        |
|--------|------------------------|------------------------------------|
| POST   | `/api/upload`          | Upload drawing, returns `job_id`   |
| GET    | `/api/mto/{job_id}`    | Get MTO results and status         |
| GET    | `/api/mto/{job_id}/csv`| Download MTO as CSV                |
| GET    | `/api/health`          | Health check                       |
| GET    | `/docs`                | Swagger API documentation          |

### Design Choice: Synchronous Processing

This implementation uses **synchronous processing** — the `POST /api/upload` endpoint processes the drawing and returns the `job_id` with a `completed` status immediately. The client then fetches the full result via `GET /api/mto/{job_id}`.

**Trade-offs**:
- ✅ Simpler architecture, no task queue needed
- ✅ Fewer moving parts, easier to debug
- ✅ Sufficient for single-drawing processing (< 30s typical)
- ❌ Client blocks during upload processing (handled with progress animation)
- ❌ Would need async processing (Celery/Redis) for batch or concurrent uploads

---

## Assumptions

1. **Single drawing per upload**: The system processes one isometric at a time, as scoped.
2. **English text**: Title blocks and annotations are in English.
3. **Standard symbols**: The drawing uses standard piping isometric symbols per SP/SmartPlant conventions.
4. **Material inference**: When material specs aren't explicitly on the drawing, we infer from the piping class (e.g., A1A → carbon steel).
5. **Bolt counting**: One bolt **set** per flanged joint (a set includes all studs + nuts for that joint).
6. **NPS in inches**: All sizes normalized to NPS inches format.
7. **Lengths in metres**: All pipe lengths normalized to metres.

---

## Known Limitations

- **No persistent storage**: Jobs are stored in-memory; server restart clears all data.
- **No authentication**: Open API, no user/session management.
- **Single-threaded pipeline**: One extraction at a time.
- **PDF requires Poppler**: PDF-to-image conversion needs Poppler installed (Docker includes it).
- **AI accuracy varies**: Complex, dense, or hand-drawn isometrics may have lower extraction accuracy.
- **No drawing annotation/overlay**: Detected components are not highlighted on the drawing image.

---

## Project Structure

```
isometric_mto/
├── frontend/                     # Next.js 14 (App Router)
│   ├── src/
│   │   ├── app/
│   │   │   ├── globals.css       # Premium dark theme design system
│   │   │   ├── layout.tsx        # Root layout with nav
│   │   │   ├── page.tsx          # Upload page
│   │   │   └── results/[jobId]/
│   │   │       └── page.tsx      # Results page
│   │   ├── components/
│   │   │   ├── DrawingPreview.tsx # Drawing image viewer
│   │   │   ├── MetadataPanel.tsx  # Drawing metadata display
│   │   │   ├── MtoTable.tsx       # Sortable MTO table
│   │   │   ├── SummaryCards.tsx   # Summary stat cards
│   │   │   └── UploadZone.tsx    # Drag-and-drop upload
│   │   └── lib/
│   │       ├── api.ts            # API client
│   │       └── types.ts          # TypeScript types
│   └── package.json
├── backend/                      # FastAPI (Python)
│   ├── app/
│   │   ├── config.py             # Settings (pydantic-settings)
│   │   ├── main.py               # App entry point + CORS
│   │   ├── models/
│   │   │   └── mto.py            # Pydantic MTO models
│   │   ├── pipeline/
│   │   │   ├── extractor.py      # Gemini Vision extraction
│   │   │   ├── mock.py           # Mock fallback pipeline
│   │   │   ├── postprocessor.py  # Validation & derivation
│   │   │   ├── preprocessor.py   # Image optimization
│   │   │   └── prompts.py        # Extraction prompt (320+ lines)
│   │   ├── routes/
│   │   │   ├── health.py         # GET /api/health
│   │   │   ├── mto.py            # GET /api/mto endpoints
│   │   │   └── upload.py         # POST /api/upload
│   │   └── services/
│   │       └── job_store.py      # In-memory job storage
│   ├── tests/
│   │   ├── test_models.py        # Pydantic model tests
│   │   ├── test_pipeline.py      # Pipeline component tests
│   │   └── test_routes.py        # API endpoint tests
│   └── requirements.txt
├── samples/                      # Test drawings
├── .env.example                  # Environment template
├── docker-compose.yml            # Docker setup
└── README.md                     # This file
```

---

## Running Tests

```bash
cd backend
pip install -r requirements.txt
pytest tests/ -v
```

---

## What I Would Improve With More Time

1. **Async job processing**: Use background tasks or Celery for non-blocking uploads
2. **Persistent storage**: SQLite or PostgreSQL for job history
3. **Multi-sheet PDF**: Process all pages and merge/concatenate MTOs
4. **Bounding box overlay**: Highlight detected components on the drawing
5. **Excel export**: XLSX with formatted headers and summary sheet
6. **Weld counting**: Detect and count field welds vs shop welds
7. **Confidence heatmap**: Visual overlay showing high/low confidence regions
8. **BOM table OCR**: Dedicated OCR pass for existing BOM tables on the drawing
9. **Drawing comparison**: Compare AI-extracted MTO against existing BOM table
10. **User feedback loop**: Allow users to correct MTO items and improve extraction

---

## Tech Stack

| Layer     | Technology                              |
|-----------|-----------------------------------------|
| Frontend  | Next.js 14, TypeScript, Tailwind CSS    |
| Backend   | FastAPI, Python 3.11, Pydantic          |
| AI        | Google Gemini Vision (gemini-2.5-flash) |
| Testing   | Pytest, httpx                           |
| Container | Docker, Docker Compose                  |
