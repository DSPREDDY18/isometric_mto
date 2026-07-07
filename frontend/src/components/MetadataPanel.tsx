'use client';

import React from 'react';
import { DrawingMeta } from '@/lib/types';

interface MetadataPanelProps {
  meta: DrawingMeta;
}

interface MetaField {
  label: string;
  value: string;
  icon: React.ReactNode;
}

export default function MetadataPanel({ meta }: MetadataPanelProps) {
  const fields: MetaField[] = [
    {
      label: 'Drawing No.',
      value: meta.drawing_no,
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      ),
    },
    {
      label: 'Revision',
      value: meta.revision,
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-purple)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="1 4 1 10 7 10" />
          <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
        </svg>
      ),
    },
    {
      label: 'Line Number',
      value: meta.line_number,
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="4" y1="9" x2="20" y2="9" />
          <line x1="4" y1="15" x2="20" y2="15" />
          <line x1="10" y1="3" x2="8" y2="21" />
          <line x1="16" y1="3" x2="14" y2="21" />
        </svg>
      ),
    },
    {
      label: 'NPS',
      value: meta.nps,
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-emerald)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
        </svg>
      ),
    },
    {
      label: 'Material Class',
      value: meta.material_class,
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-amber)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2L2 7l10 5 10-5-10-5z" />
          <path d="M2 17l10 5 10-5" />
          <path d="M2 12l10 5 10-5" />
        </svg>
      ),
    },
    {
      label: 'Service',
      value: meta.service,
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
      ),
    },
    {
      label: 'Design Pressure',
      value: meta.design_pressure,
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-rose)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20V4" />
          <path d="M5 11l7-7 7 7" />
        </svg>
      ),
    },
    {
      label: 'Design Temperature',
      value: meta.design_temperature,
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-rose)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
        </svg>
      ),
    },
    {
      label: 'Unit',
      value: meta.unit,
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18" />
          <path d="M9 21V9" />
        </svg>
      ),
    },
    {
      label: 'Area',
      value: meta.area,
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-purple)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      ),
    },
  ];

  // Filter out empty values
  const visibleFields = fields.filter((f) => f.value && f.value.trim() !== '');

  if (visibleFields.length === 0) {
    return null;
  }

  return (
    <div className="glass-card fade-in" style={{ padding: '24px' }}>
      <h3 style={{
        fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)',
        textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '20px',
        display: 'flex', alignItems: 'center', gap: '8px',
      }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        Drawing Metadata
      </h3>
      <div className="metadata-grid">
        {visibleFields.map((field) => (
          <div key={field.label} className="metadata-item">
            <div className="meta-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {field.icon}
              {field.label}
            </div>
            <div className="meta-value">{field.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
