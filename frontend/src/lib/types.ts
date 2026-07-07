export interface DrawingMeta {
  drawing_no: string;
  revision: string;
  line_number: string;
  nps: string;
  material_class: string;
  service: string;
  design_pressure: string;
  design_temperature: string;
  unit: string;
  area: string;
}

export type ComponentCategory =
  | 'PIPE' | 'FITTING' | 'FLANGE' | 'VALVE'
  | 'GASKET' | 'BOLT' | 'SUPPORT' | 'INSTRUMENT';

export interface MtoItem {
  item_no: number;
  category: ComponentCategory;
  description: string;
  size_nps: string;
  schedule_rating: string;
  material_spec: string;
  end_type: string;
  quantity: number;
  unit: string;
  length_m: number | null;
  confidence: number | null;
  remarks: string;
}

export interface MtoSummary {
  total_pipe_length_m: number;
  fittings: number;
  flanges: number;
  valves: number;
  gaskets: number;
  bolt_sets: number;
  field_welds: number;
  supports: number;
}

export interface MtoResult {
  drawing_meta: DrawingMeta;
  items: MtoItem[];
  summary: MtoSummary;
  pipeline_used: string;
}

export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface JobResponse {
  job_id: string;
  status: JobStatus;
  message: string;
}

export interface JobResult {
  job_id: string;
  status: JobStatus;
  filename: string;
  mto: MtoResult | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}
