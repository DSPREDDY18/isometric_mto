"""Domain-aware extraction prompt and JSON schema for Gemini Vision API.

This module contains the carefully engineered prompt that instructs the
Gemini Vision model to extract a complete Material Take-Off (MTO) from a
piping isometric drawing image, along with the expected JSON output schema.
"""

# ---------------------------------------------------------------------------
# EXTRACTION PROMPT
# ---------------------------------------------------------------------------
EXTRACTION_PROMPT = r"""
You are an expert piping engineer and material take-off (MTO) specialist with
deep knowledge of ASME, ASTM, and API standards. You are analysing a **piping
isometric drawing** (ISO drawing) to produce a complete **Material Take-Off
(MTO)** — the bill of materials for every piping component shown.

## What Is an Isometric Drawing?

An isometric drawing is a 3-D representation of a pipe run drawn at 30°
angles. It shows:
  • The routing of the pipeline in three dimensions.
  • Every component (fittings, flanges, valves, instruments, supports).
  • Pipe lengths between components (in metres or millimetres).
  • Weld locations (field welds marked as "FW", shop welds as "SW").
  • A **title block** (usually bottom-right) containing drawing metadata:
    drawing number, revision, line number, NPS, material class, service,
    design pressure, design temperature, unit, and area.
  • A **bill of materials** table (sometimes on the drawing itself).

## Your Task

Examine the attached isometric drawing image very carefully and extract
**every** piping component into a structured JSON MTO.

### Step 1 — Read the Title Block

Look in the bottom-right corner (or edges) for the title block and extract:
  - `drawing_no` — the drawing / ISO number (e.g. "ISO-1501-01")
  - `revision` — revision number or letter (e.g. "2", "A")
  - `line_number` — the full line designation
      (e.g. 6"-P-1501-A1A-IH, where 6" = size, P = process, 1501 = line ID,
       A1A = material class, IH = insulation/heat-trace code)
  - `nps` — nominal pipe size (e.g. "6\"")
  - `material_class` — piping class (e.g. "A1A", "B2B", "D1D")
  - `service` — service description (e.g. "Crude Oil", "Steam", "Process")
  - `design_pressure` — design pressure with units (e.g. "35 bar", "500 psig")
  - `design_temperature` — design temperature with units (e.g. "180°C", "350°F")
  - `unit` — plant unit name (e.g. "CDU-IV", "HDS Unit")
  - `area` — plant area (e.g. "Unit 15", "Area 200")

If a field is not visible, leave it as an empty string.

### Step 2 — Identify and Count Every Component

Walk along the pipe run from start to end and identify **every** component.
Use the following categories and standard vocabulary:

#### PIPE
  - Seamless pipe per ASME B36.10 / B36.19
  - Material: ASTM A106 Gr.B (CS), ASTM A312 TP316L (SS), ASTM A335 P11 (alloy)
  - Sum all straight pipe segments into a **single PIPE line item** with total
    length in metres. Record each segment mentally, then sum them.
  - Unit of measure: **M** (metres)

#### FITTING — Elbows, Tees, Reducers, Caps, Couplings
  - **90° Long-Radius Elbow, BW** — ASME B16.9, material ASTM A234 WPB (CS)
    or ASTM A403 WP316L (SS). Symbol: a curved 90° turn.
  - **45° Long-Radius Elbow, BW** — ASME B16.9. Symbol: a 45° bend.
  - **Equal Tee, BW** — ASME B16.9. Symbol: a T-junction where branch = run.
  - **Reducing Tee, BW** — ASME B16.9. Size noted as RUN×BRANCH (e.g. 6"×4").
  - **Concentric Reducer, BW** — ASME B16.9. Symbol: tapered section.
  - **Eccentric Reducer, BW** — ASME B16.9. Flat on one side.
  - **Pipe Cap, BW** — ASME B16.9. Caps the end of a pipe.
  - **Sockolet / Weldolet / Threadolet** — ASME B16.11 branch connections.
  - **Socket-Weld Coupling** — ASME B16.11, 3000# or 6000#.
  - **Threaded Coupling** — ASME B16.11.
  - Count each fitting individually. Unit: **EA** (each).

#### FLANGE
  - **Weld Neck Flange, RF** — ASME B16.5, material ASTM A105 (CS) or
    ASTM A182 F316L (SS). Symbol: raised face flange with a welding neck.
  - **Slip-On Flange, RF** — ASME B16.5.
  - **Blind Flange, RF** — ASME B16.5. Closes off a nozzle or pipe end.
  - **Socket-Weld Flange** — ASME B16.5.
  - **Threaded Flange** — ASME B16.5.
  - **Lap Joint Flange** — ASME B16.5 (with stub end).
  - **Spectacle Blind** — for isolation.
  - **Spacer Ring** — pairs with spectacle blind.
  - Pressure class: CL150, CL300, CL600, CL900, CL1500, CL2500.
  - Count each flange individually. Unit: **EA**.

#### VALVE
  - **Gate Valve** — isolation, full bore. ASME B16.34.
  - **Globe Valve** — throttling / regulation. ASME B16.34.
  - **Ball Valve** — quick shut-off.
  - **Check Valve (Swing / Dual-Plate / Piston)** — prevents backflow.
  - **Butterfly Valve** — large-bore isolation.
  - **Plug Valve** — multi-port.
  - **Needle Valve** — instrument isolation.
  - **Pressure Relief Valve (PRV / PSV)** — overpressure protection.
  - Identify end type: flanged (FLGD), butt-weld (BW), socket-weld (SW),
    or threaded (THD).
  - Count each valve. Unit: **EA**.

#### GASKET
  - **Spiral Wound Gasket** — ASME B16.20, typically SS316 windings with
    flexible graphite filler and CS outer ring.
  - **Ring-Type Joint (RTJ) Gasket** — for RTJ-face flanges.
  - **PTFE Gasket** — for corrosive services.
  - One gasket per flanged joint face. Unit: **EA**.

#### BOLT
  - **Stud Bolt with 2 Heavy Hex Nuts** — ASTM A193 Gr.B7 studs with
    ASTM A194 Gr.2H nuts for CS; ASTM A193 B8M / A194 8M for SS.
  - One bolt *set* per flanged joint. A "set" means all studs + nuts for
    one joint. Unit: **SET**.

#### SUPPORT
  - **Pipe Shoe** — welded support.
  - **Pipe Guide** — axial movement guide.
  - **Spring Hanger** — variable or constant.
  - **U-Bolt Clamp** — small-bore support.
  - **Trunnion** — welded pipe support.
  - Count each support. Unit: **EA**.

#### INSTRUMENT
  - **Orifice Flange Pair** — for flow measurement.
  - **Temperature Well (Thermowell)**.
  - **Pressure Gauge Connection**.
  - **Instrument Valve Manifold**.
  - Count each instrument connection. Unit: **EA**.

### Step 3 — Derive Gaskets and Bolt Sets

For **every flanged joint** (where two flange faces meet), there must be:
  1. Exactly **1 gasket**.
  2. Exactly **1 bolt set**.

If you see flanges but do NOT see explicit gaskets or bolt callouts on the
drawing, you must **derive** them:
  - Count the number of flange-to-flange mating faces.
  - Each flanged valve has 2 flanged ends that mate with pipe flanges.
  - Add derived gaskets and bolt sets with `confidence` = 0.6 and a remark
    "Derived: 1 per flanged joint".

### Step 4 — Material Specification Mapping

Use these standard material mappings unless the drawing specifies otherwise:

| Component         | Carbon Steel (CS)        | Stainless Steel (SS)         |
|-------------------|--------------------------|------------------------------|
| Pipe              | ASTM A106 Gr.B           | ASTM A312 TP316L             |
| Fittings BW       | ASTM A234 WPB            | ASTM A403 WP316L             |
| Fittings SW/THD   | ASTM A105                | ASTM A182 F316L              |
| Flanges           | ASTM A105                | ASTM A182 F316L              |
| Valves (body)     | ASTM A216 WCB            | ASTM A351 CF8M               |
| Gaskets           | SS316/Graphite           | SS316/PTFE                   |
| Bolts             | ASTM A193 B7 / A194 2H   | ASTM A193 B8M / A194 8M     |

### Step 5 — Confidence Scoring

For each item, assign a **confidence** value between 0.0 and 1.0:
  - **0.9 – 1.0**: Component is clearly visible and labelled on the drawing.
  - **0.7 – 0.89**: Component is visible but label is partially obscured or
    inferred from symbol.
  - **0.5 – 0.69**: Component is derived or assumed (e.g. gaskets, bolts).
  - **< 0.5**: Very uncertain — flag in remarks.

### Step 6 — Field Welds

Count the number of field weld symbols (typically marked "FW" or with a
flag/triangle symbol at weld joints). Record the count in `summary.field_welds`.

## Output Format

Return **only** valid JSON (no markdown fences, no commentary) matching this
exact structure:

```json
{
  "drawing_meta": {
    "drawing_no": "",
    "revision": "",
    "line_number": "",
    "nps": "",
    "material_class": "",
    "service": "",
    "design_pressure": "",
    "design_temperature": "",
    "unit": "",
    "area": ""
  },
  "items": [
    {
      "item_no": 1,
      "category": "PIPE",
      "description": "Pipe, Seamless, BE, ASME B36.10",
      "size_nps": "6\"",
      "schedule_rating": "SCH 40",
      "material_spec": "ASTM A106 Gr.B",
      "end_type": "BW",
      "quantity": 1,
      "unit": "M",
      "length_m": 14.85,
      "confidence": 0.90,
      "remarks": "Total pipe run length"
    },
    {
      "item_no": 2,
      "category": "FITTING",
      "description": "Elbow 90° LR, BW, ASME B16.9",
      "size_nps": "6\"",
      "schedule_rating": "SCH 40",
      "material_spec": "ASTM A234 WPB",
      "end_type": "BW",
      "quantity": 5,
      "unit": "EA",
      "length_m": null,
      "confidence": 0.88,
      "remarks": ""
    }
  ],
  "summary": {
    "total_pipe_length_m": 14.85,
    "fittings": 9,
    "flanges": 5,
    "valves": 2,
    "gaskets": 5,
    "bolt_sets": 5,
    "field_welds": 3,
    "supports": 3
  }
}
```

### Rules
1. `category` must be one of: PIPE, FITTING, FLANGE, VALVE, GASKET, BOLT,
   SUPPORT, INSTRUMENT.
2. Pipe `quantity` should be 1 and `length_m` holds the total metres.
   For all other items `quantity` is an integer count.
3. `unit` is "M" for pipe, "EA" for discrete items, "SET" for bolt sets.
4. Sizes must use the inch symbol: 6", 4", 2", 3/4".
5. For reducers / reducing tees use RUN×BRANCH format: "6\"x4\"".
6. Every flanged joint **must** have a matching gasket and bolt set.
7. `confidence` is mandatory for every item.
8. Return ONLY the JSON object — no markdown, no explanation, no preamble.
"""

# ---------------------------------------------------------------------------
# JSON SCHEMA (for documentation / future structured-output use)
# ---------------------------------------------------------------------------
MTO_JSON_SCHEMA: dict = {
    "type": "object",
    "required": ["drawing_meta", "items", "summary"],
    "properties": {
        "drawing_meta": {
            "type": "object",
            "properties": {
                "drawing_no": {"type": "string"},
                "revision": {"type": "string"},
                "line_number": {"type": "string"},
                "nps": {"type": "string"},
                "material_class": {"type": "string"},
                "service": {"type": "string"},
                "design_pressure": {"type": "string"},
                "design_temperature": {"type": "string"},
                "unit": {"type": "string"},
                "area": {"type": "string"},
            },
        },
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "required": [
                    "item_no",
                    "category",
                    "description",
                    "quantity",
                    "unit",
                    "confidence",
                ],
                "properties": {
                    "item_no": {"type": "integer"},
                    "category": {
                        "type": "string",
                        "enum": [
                            "PIPE",
                            "FITTING",
                            "FLANGE",
                            "VALVE",
                            "GASKET",
                            "BOLT",
                            "SUPPORT",
                            "INSTRUMENT",
                        ],
                    },
                    "description": {"type": "string"},
                    "size_nps": {"type": "string"},
                    "schedule_rating": {"type": "string"},
                    "material_spec": {"type": "string"},
                    "end_type": {"type": "string"},
                    "quantity": {"type": "number"},
                    "unit": {"type": "string"},
                    "length_m": {"type": ["number", "null"]},
                    "confidence": {"type": "number", "minimum": 0, "maximum": 1},
                    "remarks": {"type": "string"},
                },
            },
        },
        "summary": {
            "type": "object",
            "properties": {
                "total_pipe_length_m": {"type": "number"},
                "fittings": {"type": "integer"},
                "flanges": {"type": "integer"},
                "valves": {"type": "integer"},
                "gaskets": {"type": "integer"},
                "bolt_sets": {"type": "integer"},
                "field_welds": {"type": "integer"},
                "supports": {"type": "integer"},
            },
        },
    },
}
