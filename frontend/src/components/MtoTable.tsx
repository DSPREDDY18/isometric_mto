'use client';

import React, { useState, useMemo } from 'react';
import { MtoItem, ComponentCategory } from '@/lib/types';

interface MtoTableProps {
  items: MtoItem[];
}

type SortField = keyof MtoItem;
type SortDirection = 'asc' | 'desc';

const CATEGORY_BADGE_CLASS: Record<ComponentCategory, string> = {
  PIPE: 'badge-pipe',
  FITTING: 'badge-fitting',
  FLANGE: 'badge-flange',
  VALVE: 'badge-valve',
  GASKET: 'badge-gasket',
  BOLT: 'badge-bolt',
  SUPPORT: 'badge-support',
  INSTRUMENT: 'badge-instrument',
};

function ConfidenceDisplay({ confidence }: { confidence: number | null }) {
  if (confidence === null) return <span style={{ color: 'var(--text-muted)' }}>—</span>;

  const pct = Math.round(confidence * 100);
  let className = 'confidence-low';
  if (pct >= 80) className = 'confidence-high';
  else if (pct >= 50) className = 'confidence-medium';

  return (
    <span className={className} style={{ fontWeight: 600, fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem' }}>
      {pct}%
    </span>
  );
}

function SortIcon({ active, direction }: { active: boolean; direction: SortDirection }) {
  if (!active) {
    return (
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ opacity: 0.3, marginLeft: '4px' }}>
        <path d="M12 5v14M5 12l7-7 7 7" />
      </svg>
    );
  }
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="2.5" style={{ marginLeft: '4px', transform: direction === 'desc' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }}>
      <path d="M12 19V5M5 12l7-7 7 7" />
    </svg>
  );
}

export default function MtoTable({ items }: MtoTableProps) {
  const [sortField, setSortField] = useState<SortField>('item_no');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];

      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;

      let comparison = 0;
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        comparison = aVal - bVal;
      } else {
        comparison = String(aVal).localeCompare(String(bVal));
      }

      return sortDir === 'asc' ? comparison : -comparison;
    });
  }, [items, sortField, sortDir]);

  const columns: { key: SortField; label: string; width?: string }[] = [
    { key: 'item_no', label: '#', width: '50px' },
    { key: 'category', label: 'Category', width: '120px' },
    { key: 'description', label: 'Description' },
    { key: 'size_nps', label: 'Size (NPS)', width: '100px' },
    { key: 'schedule_rating', label: 'Sch/Rating', width: '100px' },
    { key: 'material_spec', label: 'Material', width: '140px' },
    { key: 'end_type', label: 'End Type', width: '100px' },
    { key: 'quantity', label: 'Qty', width: '60px' },
    { key: 'unit', label: 'Unit', width: '60px' },
    { key: 'length_m', label: 'Length (m)', width: '90px' },
    { key: 'confidence', label: 'Conf.', width: '70px' },
    { key: 'remarks', label: 'Remarks', width: '140px' },
  ];

  if (items.length === 0) {
    return (
      <div className="glass-card" style={{ padding: '48px', textAlign: 'center' }}>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ margin: '0 auto 16px' }}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>No MTO items found</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
          The extraction didn&apos;t identify any components
        </p>
      </div>
    );
  }

  return (
    <div className="table-wrapper fade-in">
      <table className="mto-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className="sortable-header"
                onClick={() => handleSort(col.key)}
                style={{ width: col.width, whiteSpace: 'nowrap' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                  {col.label}
                  <SortIcon active={sortField === col.key} direction={sortDir} />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedItems.map((item) => (
            <tr key={item.item_no}>
              <td style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {item.item_no}
              </td>
              <td>
                <span className={`badge ${CATEGORY_BADGE_CLASS[item.category] || ''}`}>
                  {item.category}
                </span>
              </td>
              <td style={{ maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                  title={item.description}>
                {item.description}
              </td>
              <td style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem' }}>
                {item.size_nps || '—'}
              </td>
              <td style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem' }}>
                {item.schedule_rating || '—'}
              </td>
              <td style={{ fontSize: '0.8rem' }} title={item.material_spec}>
                {item.material_spec || '—'}
              </td>
              <td style={{ fontSize: '0.85rem' }}>
                {item.end_type || '—'}
              </td>
              <td style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, textAlign: 'center' }}>
                {item.quantity}
              </td>
              <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {item.unit}
              </td>
              <td style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem' }}>
                {item.length_m !== null ? item.length_m.toFixed(2) : '—'}
              </td>
              <td>
                <ConfidenceDisplay confidence={item.confidence} />
              </td>
              <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                  title={item.remarks}>
                {item.remarks || '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
