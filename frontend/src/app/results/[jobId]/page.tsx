'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getMtoResult, getMtoCsvUrl, ApiError } from '@/lib/api';
import { JobResult, MtoItem } from '@/lib/types';
import SummaryCards from '@/components/SummaryCards';
import MtoTable from '@/components/MtoTable';
import MetadataPanel from '@/components/MetadataPanel';
import DrawingPreview from '@/components/DrawingPreview';

export default function ResultsPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = params.jobId as string;

  const [result, setResult] = useState<JobResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchResult = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getMtoResult(jobId);
      setResult(data);
      setError(null);

      // If still processing, poll again
      if (data.status === 'processing' || data.status === 'pending') {
        setTimeout(fetchResult, 2000);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load results. Please check your connection.');
      }
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    if (jobId) {
      fetchResult();
    }
  }, [jobId, fetchResult]);

  const handleExportCsv = () => {
    window.open(getMtoCsvUrl(jobId), '_blank');
  };

  const handleExportClientCsv = () => {
    if (!result?.mto) return;
    
    const headers = [
      'Item No', 'Category', 'Description', 'Size (NPS)',
      'Schedule/Rating', 'Material Spec', 'End Type',
      'Quantity', 'Unit', 'Length (m)', 'Confidence', 'Remarks'
    ];
    
    const rows = result.mto.items.map((item: MtoItem) => [
      item.item_no,
      item.category,
      item.description,
      item.size_nps,
      item.schedule_rating,
      item.material_spec,
      item.end_type,
      item.quantity,
      item.unit,
      item.length_m ?? '',
      item.confidence !== null ? `${Math.round(item.confidence * 100)}%` : '',
      item.remarks,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row =>
        row.map(cell => {
          const str = String(cell);
          return str.includes(',') || str.includes('"') || str.includes('\n')
            ? `"${str.replace(/"/g, '""')}"`
            : str;
        }).join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `MTO_${result.mto.drawing_meta.drawing_no || jobId}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Loading state
  if (loading && !result) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          gap: '24px',
        }}
      >
        <div className="spinner" />
        <div style={{ textAlign: 'center' }}>
          <p
            style={{
              fontSize: '1.1rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
              marginBottom: '8px',
            }}
          >
            Analyzing Drawing...
          </p>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            The AI pipeline is extracting materials from your isometric
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div
        style={{
          maxWidth: '600px',
          margin: '80px auto',
          padding: '0 24px',
        }}
      >
        <div className="error-container" style={{ textAlign: 'center' }}>
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fb7185"
            strokeWidth="1.5"
            style={{ marginBottom: '16px' }}
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '8px' }}>
            Error Loading Results
          </h2>
          <p style={{ marginBottom: '20px' }}>{error}</p>
          <button className="btn-primary" onClick={() => router.push('/')}>
            ← Back to Upload
          </button>
        </div>
      </div>
    );
  }

  // Failed job
  if (result?.status === 'failed') {
    return (
      <div
        style={{
          maxWidth: '600px',
          margin: '80px auto',
          padding: '0 24px',
        }}
      >
        <div className="error-container" style={{ textAlign: 'center' }}>
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fb7185"
            strokeWidth="1.5"
            style={{ marginBottom: '16px' }}
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '8px' }}>
            Extraction Failed
          </h2>
          <p style={{ marginBottom: '20px' }}>
            {result.error || 'The AI pipeline could not process this drawing.'}
          </p>
          <button className="btn-primary" onClick={() => router.push('/')}>
            ← Try Another Drawing
          </button>
        </div>
      </div>
    );
  }

  const mto = result?.mto;
  if (!mto) return null;

  return (
    <div
      className="fade-in"
      style={{ maxWidth: '1400px', margin: '0 auto', padding: '32px 24px 80px' }}
    >
      {/* Header Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '32px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            className="btn-secondary"
            onClick={() => router.push('/')}
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            New Upload
          </button>
          <div>
            <h1
              style={{
                fontSize: '1.5rem',
                fontWeight: 800,
                letterSpacing: '-0.02em',
              }}
            >
              Material Take-Off
            </h1>
            <p
              style={{
                fontSize: '0.8rem',
                color: 'var(--text-muted)',
                marginTop: '2px',
              }}
            >
              {result?.filename || 'Extracted MTO Results'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {/* Pipeline badge */}
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '20px',
              fontSize: '0.7rem',
              fontWeight: 700,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              background:
                mto.pipeline_used === 'gemini'
                  ? 'rgba(16, 185, 129, 0.15)'
                  : 'rgba(245, 158, 11, 0.15)',
              color:
                mto.pipeline_used === 'gemini' ? '#34d399' : '#fbbf24',
              border: `1px solid ${
                mto.pipeline_used === 'gemini'
                  ? 'rgba(16, 185, 129, 0.3)'
                  : 'rgba(245, 158, 11, 0.3)'
              }`,
            }}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              {mto.pipeline_used === 'gemini' ? (
                <polyline points="20 6 9 17 4 12" />
              ) : (
                <>
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </>
              )}
            </svg>
            {mto.pipeline_used === 'gemini' ? 'AI Extracted' : 'Demo Data'}
          </span>

          {/* Export buttons */}
          <button className="btn-secondary" onClick={handleExportClientCsv}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export CSV
          </button>

          <button className="btn-primary" onClick={handleExportCsv}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            Server CSV
          </button>
        </div>
      </div>

      {/* Top section: Metadata + Drawing Preview */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '20px',
          marginBottom: '24px',
        }}
      >
        <MetadataPanel meta={mto.drawing_meta} />
        <DrawingPreview filename={result?.filename || ''} />
      </div>

      {/* Summary Cards */}
      <div style={{ marginBottom: '24px' }}>
        <h2
          style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            marginBottom: '14px',
          }}
        >
          Summary
        </h2>
        <SummaryCards summary={mto.summary} />
      </div>

      {/* MTO Table */}
      <div style={{ marginBottom: '24px' }}>
        <h2
          style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            marginBottom: '14px',
          }}
        >
          Material Take-Off ({mto.items.length} items)
        </h2>
        <MtoTable items={mto.items} />
      </div>
    </div>
  );
}
