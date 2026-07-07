import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Isometric MTO Generator | AI-Powered Material Take-Off',
  description:
    'Transform isometric piping drawings into structured Material Take-Off (MTO) reports using AI. Extract pipes, fittings, flanges, valves, gaskets, and bolts automatically.',
  keywords: ['isometric drawing', 'MTO', 'material take-off', 'piping', 'engineering', 'AI extraction'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {/* Navigation Header */}
        <header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 50,
            background: 'rgba(10, 14, 26, 0.85)',
            backdropFilter: 'blur(16px)',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <nav
            style={{
              maxWidth: '1400px',
              margin: '0 auto',
              padding: '0 24px',
              height: '64px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <a
              href="/"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              {/* Logo icon */}
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'var(--gradient-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 16px rgba(59, 130, 246, 0.3)',
                }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="12 2 2 7 12 12 22 7 12 2" />
                  <polyline points="2 17 12 22 22 17" />
                  <polyline points="2 12 12 17 22 12" />
                </svg>
              </div>
              <div>
                <span
                  style={{
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    letterSpacing: '-0.01em',
                  }}
                >
                  <span className="gradient-text">Iso</span>
                  <span style={{ color: 'var(--text-primary)' }}>MTO</span>
                </span>
                <span
                  style={{
                    fontSize: '0.65rem',
                    color: 'var(--text-muted)',
                    display: 'block',
                    marginTop: '-2px',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                  }}
                >
                  Material Take-Off
                </span>
              </div>
            </a>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  background: 'var(--bg-glass)',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)',
                }}
              >
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: 'var(--accent-emerald)',
                    boxShadow: '0 0 6px var(--accent-emerald)',
                  }}
                />
                AI Engine
              </div>
            </div>
          </nav>
          {/* Gradient underline */}
          <div
            style={{
              height: '1px',
              background:
                'linear-gradient(90deg, transparent, rgba(59, 130, 246, 0.5), rgba(139, 92, 246, 0.5), transparent)',
            }}
          />
        </header>

        {/* Main content */}
        <main style={{ minHeight: 'calc(100vh - 64px - 60px)' }}>{children}</main>

        {/* Footer */}
        <footer
          style={{
            borderTop: '1px solid var(--border-color)',
            padding: '20px 24px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              maxWidth: '1400px',
              margin: '0 auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '24px',
              flexWrap: 'wrap',
            }}
          >
            <span
              style={{
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              Built with
              <span style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: 'var(--bg-tertiary)',
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    color: 'var(--text-secondary)',
                  }}
                >
                  Next.js 14
                </span>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: 'var(--bg-tertiary)',
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    color: 'var(--text-secondary)',
                  }}
                >
                  FastAPI
                </span>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: 'var(--bg-tertiary)',
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    color: 'var(--text-secondary)',
                  }}
                >
                  GPT-4 Vision
                </span>
              </span>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
