'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import UploadZone from '@/components/UploadZone';
import { uploadDrawing, ApiError } from '@/lib/api';

const FEATURES = [
  {
    title: 'Pipes & Lengths',
    desc: 'Detects pipe runs, sizes, schedules, and calculates total pipe lengths.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="10" rx="2" />
        <line x1="6" y1="7" x2="6" y2="17" />
        <line x1="18" y1="7" x2="18" y2="17" />
      </svg>
    ),
    color: '#3b82f6',
  },
  {
    title: 'Fittings & Flanges',
    desc: 'Identifies elbows, tees, reducers, flanges with ratings and types.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L2 7l10 5 10-5-10-5z" />
        <path d="M2 17l10 5 10-5" />
        <path d="M2 12l10 5 10-5" />
      </svg>
    ),
    color: '#8b5cf6',
  },
  {
    title: 'Valves',
    desc: 'Recognizes gate, globe, check, ball, and butterfly valves.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v6" />
        <path d="M8 8h8" />
        <path d="M6 12l6-4 6 4" />
        <path d="M6 12l6 4 6-4" />
        <path d="M12 16v6" />
      </svg>
    ),
    color: '#f59e0b',
  },
  {
    title: 'Gaskets & Bolts',
    desc: 'Counts gasket and bolt sets required for flanged connections.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </svg>
    ),
    color: '#10b981',
  },
  {
    title: 'Supports & Instruments',
    desc: 'Detects pipe supports, guides, anchors, and instrumentation.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 20h20" />
        <path d="M5 20V8l7-5 7 5v12" />
        <path d="M10 20v-6h4v6" />
      </svg>
    ),
    color: '#06b6d4',
  },
  {
    title: 'Drawing Metadata',
    desc: 'Extracts title block info: drawing no., revision, line number, specs.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#f472b6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
    color: '#ec4899',
  },
];

export default function HomePage() {
  const router = useRouter();
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = useCallback(
    async (file: File) => {
      setIsUploading(true);
      setError(null);
      setProgress(0);

      // Simulate upload progress
      const progressTimer = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressTimer);
            return 90;
          }
          return prev + Math.random() * 15;
        });
      }, 300);

      try {
        const response = await uploadDrawing(file);
        clearInterval(progressTimer);
        setProgress(100);

        // Brief delay to show 100% then redirect
        setTimeout(() => {
          router.push(`/results/${response.job_id}`);
        }, 500);
      } catch (err) {
        clearInterval(progressTimer);
        setIsUploading(false);
        setProgress(0);

        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('An unexpected error occurred. Please check your connection and try again.');
        }
      }
    },
    [router]
  );

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px' }}>
      {/* Hero Section */}
      <section
        className="fade-in"
        style={{
          textAlign: 'center',
          paddingTop: '80px',
          paddingBottom: '48px',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 14px',
            borderRadius: '20px',
            background: 'rgba(59, 130, 246, 0.1)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: 'var(--accent-blue)',
            marginBottom: '24px',
            letterSpacing: '0.03em',
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
          AI-Powered Extraction
        </div>

        <h1
          style={{
            fontSize: 'clamp(2rem, 5vw, 3.2rem)',
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
            marginBottom: '16px',
          }}
        >
          <span style={{ color: 'var(--text-primary)' }}>Isometric Drawing</span>
          <br />
          <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>→</span>{' '}
          <span className="gradient-text">MTO Generator</span>
        </h1>

        <p
          style={{
            fontSize: 'clamp(1rem, 2vw, 1.15rem)',
            color: 'var(--text-secondary)',
            maxWidth: '600px',
            margin: '0 auto',
            lineHeight: 1.7,
          }}
        >
          Upload your isometric piping drawings and get a complete Material Take-Off report in
          seconds. Powered by AI vision to extract pipes, fittings, valves, and more.
        </p>
      </section>

      {/* Upload Section */}
      <section style={{ paddingBottom: '64px' }}>
        <UploadZone
          onUpload={handleUpload}
          isUploading={isUploading}
          progress={progress}
          error={error}
        />
      </section>

      {/* Features Grid */}
      <section style={{ paddingBottom: '80px' }}>
        <h2
          style={{
            textAlign: 'center',
            fontSize: '0.8rem',
            fontWeight: 700,
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            marginBottom: '32px',
          }}
        >
          What We Extract
        </h2>
        <div
          className="stagger-in"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '16px',
          }}
        >
          {FEATURES.map((f, idx) => (
            <div
              key={f.title}
              className="feature-card"
              style={{ animationDelay: `${idx * 100}ms` }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: `${f.color}15`,
                  border: `1px solid ${f.color}30`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '14px',
                }}
              >
                {f.icon}
              </div>
              <h3
                style={{
                  fontSize: '1rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '6px',
                }}
              >
                {f.title}
              </h3>
              <p
                style={{
                  fontSize: '0.85rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.6,
                }}
              >
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
