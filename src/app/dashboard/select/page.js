'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthManager } from '@/lib/auth-manager';
import { SectionManager, SECTION_CONFIG, SECTIONS } from '@/lib/section-manager';

export default function SelectSectionPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [hoveredSection, setHoveredSection] = useState(null);

  useEffect(() => {
    if (!AuthManager.isAuthenticated()) {
      router.push('/login');
      return;
    }
    setUser(AuthManager.getUser());
  }, [router]);

  const handleSelect = (sectionKey) => {
    SectionManager.setSection(sectionKey);
    router.push('/dashboard');
  };

  const sections = Object.values(SECTION_CONFIG);

  return (
    <div className="select-page">
      {/* Decorative background */}
      <div className="select-bg-blob blob-1" />
      <div className="select-bg-blob blob-2" />
      <div className="select-bg-blob blob-3" />

      <div className="select-wrapper">
        {/* Header */}
        <div className="select-header">
          <div className="select-brand">
            <div className="select-brand-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <span className="select-brand-name">SuperAdmin</span>
          </div>

          <div className="select-welcome">
            <h1 className="select-title">
              Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}! 👋
            </h1>
            <p className="select-subtitle">
              Choose a section to manage. You can switch sections anytime from the dashboard.
            </p>
          </div>
        </div>

        {/* Section Cards */}
        <div className="select-grid">
          {sections.map((section) => {
            const isHovered = hoveredSection === section.key;
            return (
              <button
                key={section.key}
                id={`section-btn-${section.key}`}
                className={`select-card ${isHovered ? 'select-card--hovered' : ''}`}
                onClick={() => handleSelect(section.key)}
                onMouseEnter={() => setHoveredSection(section.key)}
                onMouseLeave={() => setHoveredSection(null)}
                style={{
                  '--card-color': section.color,
                  '--card-gradient': section.gradient,
                  '--card-bg-light': section.bgLight,
                }}
              >
                {/* Badge */}
                <span className="select-card-badge">{section.badge}</span>

                {/* Icon */}
                <div className="select-card-icon-wrap">
                  <div className="select-card-icon">{section.icon}</div>
                </div>

                {/* Content */}
                <div className="select-card-body">
                  <h2 className="select-card-title">{section.label}</h2>
                  <p className="select-card-desc">{section.description}</p>
                </div>

                {/* Arrow */}
                <div className="select-card-arrow">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>

                {/* Hover glow */}
                <div className="select-card-glow" />
              </button>
            );
          })}
        </div>

        <p className="select-footer">
          Signed in as <strong>{user?.email || 'Super Admin'}</strong> ·{' '}
          <button
            className="select-logout-link"
            onClick={async () => {
              const { logout } = await import('@/lib/authApi');
              await logout();
              router.push('/login');
            }}
          >
            Sign out
          </button>
        </p>
      </div>

      <style jsx>{`
        .select-page {
          min-height: 100vh;
          background: linear-gradient(135deg, #f8f9ff 0%, #f3f0ff 50%, #f0f9ff 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 24px;
          position: relative;
          overflow: hidden;
          font-family: var(--font-geist-sans), system-ui, sans-serif;
        }

        .select-bg-blob {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          pointer-events: none;
          opacity: 0.3;
        }
        .blob-1 {
          width: 600px; height: 600px;
          background: radial-gradient(circle, #c7d2fe, transparent);
          top: -200px; left: -200px;
        }
        .blob-2 {
          width: 500px; height: 500px;
          background: radial-gradient(circle, #bae6fd, transparent);
          bottom: -150px; right: -150px;
        }
        .blob-3 {
          width: 300px; height: 300px;
          background: radial-gradient(circle, #d9f99d, transparent);
          top: 60%; left: 60%;
        }

        .select-wrapper {
          position: relative;
          z-index: 10;
          width: 100%;
          max-width: 860px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 40px;
          animation: fadeUp 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Header */
        .select-header {
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }
        .select-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 4px;
        }
        .select-brand-icon {
          width: 40px; height: 40px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          box-shadow: 0 6px 16px rgba(99, 102, 241, 0.3);
        }
        .select-brand-name {
          font-size: 16px;
          font-weight: 700;
          color: #374151;
          letter-spacing: -0.2px;
        }
        .select-title {
          font-size: 28px;
          font-weight: 800;
          color: #111827;
          letter-spacing: -0.5px;
          margin: 0;
        }
        .select-subtitle {
          font-size: 15px;
          color: #6b7280;
          margin: 0;
          max-width: 420px;
          line-height: 1.6;
        }

        /* Cards Grid */
        .select-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          width: 100%;
        }

        @media (max-width: 680px) {
          .select-grid { grid-template-columns: 1fr; }
        }

        /* Card */
        .select-card {
          position: relative;
          background: #ffffff;
          border: 1.5px solid rgba(0,0,0,0.07);
          border-radius: 20px;
          padding: 28px 24px 24px;
          cursor: pointer;
          text-align: left;
          display: flex;
          flex-direction: column;
          gap: 14px;
          overflow: hidden;
          transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1),
                      box-shadow 0.22s ease,
                      border-color 0.22s ease;
          box-shadow: 0 1px 4px rgba(0,0,0,0.05), 0 4px 16px rgba(0,0,0,0.04);
        }
        .select-card:hover {
          transform: translateY(-6px) scale(1.01);
          border-color: var(--card-color);
          box-shadow:
            0 0 0 1px var(--card-color),
            0 20px 48px rgba(0,0,0,0.1),
            0 8px 24px color-mix(in srgb, var(--card-color) 20%, transparent);
        }

        /* Badge */
        .select-card-badge {
          display: inline-block;
          padding: 3px 10px;
          border-radius: 99px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.3px;
          background: var(--card-bg-light);
          color: var(--card-color);
          width: fit-content;
          text-transform: uppercase;
        }

        /* Icon */
        .select-card-icon-wrap {
          width: 56px; height: 56px;
          border-radius: 16px;
          background: var(--card-gradient);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 8px 24px color-mix(in srgb, var(--card-color) 30%, transparent);
          flex-shrink: 0;
        }
        .select-card-icon {
          font-size: 26px;
          line-height: 1;
        }

        /* Body */
        .select-card-body { flex: 1; }
        .select-card-title {
          font-size: 17px;
          font-weight: 700;
          color: #111827;
          margin: 0 0 6px;
          letter-spacing: -0.2px;
        }
        .select-card-desc {
          font-size: 13px;
          color: #6b7280;
          line-height: 1.6;
          margin: 0;
        }

        /* Arrow */
        .select-card-arrow {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 36px; height: 36px;
          border-radius: 50%;
          background: var(--card-bg-light);
          color: var(--card-color);
          align-self: flex-end;
          transition: transform 0.2s ease, background 0.2s;
          flex-shrink: 0;
        }
        .select-card:hover .select-card-arrow {
          background: var(--card-gradient);
          color: white;
          transform: translateX(3px);
        }

        /* Hover glow overlay */
        .select-card-glow {
          position: absolute;
          inset: 0;
          border-radius: 20px;
          background: var(--card-gradient);
          opacity: 0;
          transition: opacity 0.22s ease;
          pointer-events: none;
        }
        .select-card:hover .select-card-glow { opacity: 0.04; }

        /* Footer */
        .select-footer {
          font-size: 13px;
          color: #9ca3af;
          margin: 0;
        }
        .select-footer strong { color: #6b7280; font-weight: 600; }
        .select-logout-link {
          background: none;
          border: none;
          cursor: pointer;
          color: #6366f1;
          font-size: 13px;
          font-weight: 500;
          padding: 0;
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        .select-logout-link:hover { color: #4f46e5; }
      `}</style>
    </div>
  );
}
