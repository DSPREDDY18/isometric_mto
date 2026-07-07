'use client';

import React, { useState, useRef, useCallback } from 'react';

interface UploadZoneProps {
  onUpload: (file: File) => Promise<void>;
  isUploading: boolean;
  progress: number;
  error: string | null;
}

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/tiff', 'image/bmp', 'application/pdf'];
const MAX_SIZE_MB = 50;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

export default function UploadZone({ onUpload, isUploading, progress, error }: UploadZoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = useCallback((file: File): string | null => {
    if (!ACCEPTED_TYPES.includes(file.type) && !file.name.match(/\.(png|jpg|jpeg|tif|tiff|bmp|pdf)$/i)) {
      return 'Invalid file type. Please upload PNG, JPEG, TIFF, BMP, or PDF files.';
    }
    if (file.size > MAX_SIZE_BYTES) {
      return `File too large. Maximum size is ${MAX_SIZE_MB}MB. Your file is ${(file.size / (1024 * 1024)).toFixed(1)}MB.`;
    }
    return null;
  }, []);

  const handleFile = useCallback(async (file: File) => {
    setValidationError(null);
    const err = validateFile(file);
    if (err) {
      setValidationError(err);
      return;
    }
    setSelectedFile(file);
    await onUpload(file);
  }, [validateFile, onUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleClick = useCallback(() => {
    if (!isUploading) fileInputRef.current?.click();
  }, [isUploading]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const displayError = validationError || error;

  return (
    <div style={{ width: '100%', maxWidth: '640px', margin: '0 auto' }}>
      <div
        className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
        role="button"
        tabIndex={0}
        aria-label="Upload isometric drawing"
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick(); }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.tif,.tiff,.bmp,.pdf"
          onChange={handleInputChange}
          style={{ display: 'none' }}
        />

        {isUploading ? (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <div className="spinner" />
            <div>
              <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                {progress < 100 ? 'Uploading...' : 'Processing drawing...'}
              </p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {progress < 100 ? 'Sending file to server' : 'AI is extracting MTO data'}
              </p>
            </div>
            <div className="progress-bar" style={{ width: '80%' }}>
              <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : selectedFile && !displayError ? (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            {/* File icon */}
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--accent-emerald)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 12l2 2 4-4" />
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <div>
              <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{selectedFile.name}</p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            {/* Upload cloud icon */}
            <div style={{
              width: '72px', height: '72px', borderRadius: '50%',
              background: 'rgba(59, 130, 246, 0.1)', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              transition: 'all 0.3s ease'
            }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                Drop your isometric drawing here
              </p>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                or <span style={{ color: 'var(--accent-blue)', fontWeight: 500 }}>click to browse</span>
              </p>
            </div>
            <div style={{
              display: 'flex', gap: '8px', flexWrap: 'wrap',
              justifyContent: 'center', marginTop: '4px'
            }}>
              {['PNG', 'JPEG', 'TIFF', 'BMP', 'PDF'].map((fmt) => (
                <span key={fmt} style={{
                  padding: '3px 10px', borderRadius: '6px',
                  background: 'var(--bg-tertiary)', fontSize: '0.7rem',
                  color: 'var(--text-muted)', fontWeight: 500,
                  letterSpacing: '0.05em', fontFamily: "'JetBrains Mono', monospace"
                }}>
                  {fmt}
                </span>
              ))}
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              Maximum file size: {MAX_SIZE_MB}MB
            </p>
          </div>
        )}
      </div>

      {/* Error display */}
      {displayError && (
        <div className="error-container fade-in" style={{ marginTop: '16px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: '1px' }}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div>
            <p style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '2px' }}>Upload Error</p>
            <p style={{ fontSize: '0.85rem', opacity: 0.9 }}>{displayError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
