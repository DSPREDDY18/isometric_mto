'use client';

import React, { useState } from 'react';

interface DrawingPreviewProps {
  imageUrl?: string | null;
  filename?: string;
}

export default function DrawingPreview({ imageUrl, filename }: DrawingPreviewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [imageError, setImageError] = useState(false);

  const hasImage = imageUrl && !imageError;

  return (
    <>
      <div className="glass-card fade-in" style={{ padding: '24px', height: '100%' }}>
        <h3 style={{
          fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)',
          textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '16px',
          display: 'flex', alignItems: 'center', gap: '8px',
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
          Drawing Preview
        </h3>

        {hasImage ? (
          <div
            style={{
              cursor: 'pointer', borderRadius: 'var(--radius-md)',
              overflow: 'hidden', border: '1px solid var(--border-color)',
              transition: 'all 0.3s ease', position: 'relative',
            }}
            onClick={() => setIsModalOpen(true)}
            role="button"
            tabIndex={0}
            aria-label="Click to enlarge drawing"
            onKeyDown={(e) => { if (e.key === 'Enter') setIsModalOpen(true); }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={filename || 'Isometric Drawing'}
              style={{
                width: '100%', height: 'auto', maxHeight: '360px',
                objectFit: 'contain', display: 'block',
                background: 'var(--bg-tertiary)',
              }}
              onError={() => setImageError(true)}
            />
            <div style={{
              position: 'absolute', bottom: '8px', right: '8px',
              background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
              borderRadius: '6px', padding: '4px 8px', display: 'flex',
              alignItems: 'center', gap: '4px', fontSize: '0.7rem',
              color: 'var(--text-secondary)',
            }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                <line x1="11" y1="8" x2="11" y2="14" />
                <line x1="8" y1="11" x2="14" y2="11" />
              </svg>
              Click to zoom
            </div>
          </div>
        ) : (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', height: '240px', borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--border-color)', background: 'var(--bg-glass)',
          }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5 }}>
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '12px' }}>
              No preview available
            </p>
            {filename && (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '4px', fontFamily: "'JetBrains Mono', monospace" }}>
                {filename}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Zoom Modal */}
      {isModalOpen && hasImage && (
        <div
          className="modal-overlay"
          onClick={() => setIsModalOpen(false)}
          role="dialog"
          aria-label="Drawing preview enlarged"
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={filename || 'Isometric Drawing'}
              style={{
                maxWidth: '90vw', maxHeight: '85vh',
                objectFit: 'contain', display: 'block',
                borderRadius: 'var(--radius-lg)',
              }}
            />
            <button
              onClick={() => setIsModalOpen(false)}
              style={{
                position: 'absolute', top: '12px', right: '12px',
                background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
                border: 'none', borderRadius: '50%', width: '36px', height: '36px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: 'white', transition: 'all 0.2s ease',
              }}
              aria-label="Close preview"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
