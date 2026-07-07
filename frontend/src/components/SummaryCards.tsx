'use client';

import React from 'react';
import { MtoSummary } from '@/lib/types';

interface SummaryCardsProps {
  summary: MtoSummary;
}

interface CardData {
  label: string;
  value: number | string;
  color: string;
  icon: React.ReactNode;
}

export default function SummaryCards({ summary }: SummaryCardsProps) {
  const cards: CardData[] = [
    {
      label: 'Total Pipe Length',
      value: `${summary.total_pipe_length_m.toFixed(1)}m`,
      color: '#3b82f6',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="10" rx="2" />
          <line x1="6" y1="7" x2="6" y2="17" />
          <line x1="18" y1="7" x2="18" y2="17" />
        </svg>
      ),
    },
    {
      label: 'Fittings',
      value: summary.fittings,
      color: '#8b5cf6',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2L2 7l10 5 10-5-10-5z" />
          <path d="M2 17l10 5 10-5" />
          <path d="M2 12l10 5 10-5" />
        </svg>
      ),
    },
    {
      label: 'Flanges',
      value: summary.flanges,
      color: '#06b6d4',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="4" />
          <line x1="12" y1="3" x2="12" y2="8" />
          <line x1="12" y1="16" x2="12" y2="21" />
        </svg>
      ),
    },
    {
      label: 'Valves',
      value: summary.valves,
      color: '#f59e0b',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v6" />
          <path d="M8 8h8" />
          <path d="M6 12l6-4 6 4" />
          <path d="M6 12l6 4 6-4" />
          <path d="M12 16v6" />
        </svg>
      ),
    },
    {
      label: 'Gaskets',
      value: summary.gaskets,
      color: '#10b981',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
        </svg>
      ),
    },
    {
      label: 'Bolt Sets',
      value: summary.bolt_sets,
      color: '#f43f5e',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fb7185" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      ),
    },
    ...(summary.field_welds > 0
      ? [
          {
            label: 'Field Welds',
            value: summary.field_welds,
            color: '#ec4899',
            icon: (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f472b6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            ),
          },
        ]
      : []),
    ...(summary.supports > 0
      ? [
          {
            label: 'Supports',
            value: summary.supports,
            color: '#94a3b8',
            icon: (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 20h20" />
                <path d="M5 20V8l7-5 7 5v12" />
                <path d="M10 20v-6h4v6" />
              </svg>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="summary-grid stagger-in">
      {cards.map((card, idx) => (
        <div
          key={card.label}
          className="summary-card"
          style={{
            animationDelay: `${idx * 80}ms`,
            borderTop: `2px solid ${card.color}`,
          }}
        >
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: '12px', opacity: 0.9,
          }}>
            {card.icon}
          </div>
          <div className="value" style={{ color: card.color }}>
            {card.value}
          </div>
          <div className="label">{card.label}</div>
        </div>
      ))}
    </div>
  );
}
