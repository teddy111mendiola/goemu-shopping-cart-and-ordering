import React from 'react';
import { Link } from 'react-router-dom';
import { colors } from '../../constants/colors';
import Logo from './Logo';

const columns = [
  {
    title: 'IT Services',
    links: [
      { name: 'Overview', to: '/it' },
      { name: 'Support Packs', to: '/support' },
    ],
  },
  {
    title: 'Internet',
    links: [{ name: 'NBN Plans', to: '/nbn' }],
  },
  {
    title: 'Mobile',
    links: [
      { name: 'Mobile Plans', to: '/mobile' },
    ],
  },
  {
    title: 'Phone Systems',
    links: [{ name: 'CloudTalk', to: '/cloudtalk' }],
  },
  {
    title: 'Company',
    links: [
      { name: 'Build Your Plan', to: '/bundles' },
      { name: 'Contact', to: '/contact' },
    ],
  },
];

export default function Footer() {
  return (
    <footer style={{ background: colors.charcoal, padding: '64px 24px 32px' }}>
      <style>{`
        .footer-grid {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr 1fr 1fr;
          gap: 48px;
          margin-bottom: 48px;
        }
        .footer-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        @media (max-width: 768px) {
          .footer-grid {
            grid-template-columns: 1fr 1fr 1fr;
            gap: 32px;
          }
        }
        @media (max-width: 480px) {
          .footer-grid {
            grid-template-columns: 1fr 1fr;
            gap: 24px;
          }
          .footer-bottom {
            flex-direction: column;
            gap: 8px;
            text-align: center;
          }
        }
      `}</style>
      <div className="footer-grid" style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Brand column */}
        <div>
          <div style={{ marginBottom: '16px' }}>
            <Logo variant="dark" size="medium" />
          </div>
          <p style={{
            fontFamily: "'DM Sans', sans-serif", fontSize: '14px',
            color: 'rgba(255,255,255,0.6)', lineHeight: 1.7, margin: 0,
          }}>
            Enterprise-grade IT, NBN, mobile, and business phone systems for Australian small businesses.
            Local support, fair pricing.
          </p>
        </div>

        {/* Link columns */}
        {columns.map((col) => (
          <div key={col.title}>
            <h4 style={{
              fontFamily: "'DM Sans', sans-serif", fontSize: '14px', fontWeight: 600,
              color: colors.white, marginBottom: '16px', margin: '0 0 16px 0',
            }}>
              {col.title}
            </h4>
            {col.links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                style={{
                  display: 'block', fontFamily: "'DM Sans', sans-serif", fontSize: '14px',
                  color: 'rgba(255,255,255,0.6)', padding: '5px 0', textDecoration: 'none',
                  transition: 'color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.9)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.6)')}
              >
                {link.name}
              </Link>
            ))}
          </div>
        ))}
      </div>

      {/* Bottom bar */}
      <div className="footer-bottom" style={{
        borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '24px',
        maxWidth: '1200px', margin: '0 auto',
      }}>
        <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '13px', color: 'rgba(255,255,255,0.5)', margin: 0 }}>
          © {new Date().getFullYear()} Go Emu (EmuTel Pty Ltd). All rights reserved.
        </p>
        <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '13px', color: 'rgba(255,255,255,0.5)', margin: 0 }}>
          🇦🇺 Proudly Australian
        </p>
      </div>
    </footer>
  );
}
