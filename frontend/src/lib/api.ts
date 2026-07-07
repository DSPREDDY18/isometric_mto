import { JobResponse, JobResult } from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export class ApiError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function uploadDrawing(file: File): Promise<JobResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Upload failed' }));
    throw new ApiError(res.status, error.detail || 'Upload failed');
  }

  return res.json();
}

export async function getMtoResult(jobId: string): Promise<JobResult> {
  const res = await fetch(`${API_BASE}/api/mto/${jobId}`);

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Failed to fetch results' }));
    throw new ApiError(res.status, error.detail || 'Failed to fetch results');
  }

  return res.json();
}

export function getMtoCsvUrl(jobId: string): string {
  return `${API_BASE}/api/mto/${jobId}/csv`;
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    return res.ok;
  } catch {
    return false;
  }
}
