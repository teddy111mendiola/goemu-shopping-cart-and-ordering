import { useState } from 'react';
import { colors } from '../../constants/colors';
import { industries } from '../../data/industries';
import { useIndustryStore } from '../../stores/industryStore';
import { IndustryKey } from '../../types/industry';

export default function IndustrySelector() {
  const { selectedIndustry, setIndustry } = useIndustryStore();
  const [isOpen, setIsOpen] = useState(false);
  const current = industries[selectedIndustry];

  return (
    <>
    <style>{`
      @keyframes fadeIn {
        from { opacity: 0; transform: translateX(-50%) translateY(-6px); }
        to   { opacity: 1; transform: translateX(-50%) translateY(0); }
      }
      @media (max-width: 480px) {
        .industry-bar { padding: 8px 16px !important; }
        .industry-label { display: none; }
      }
    `}</style>
    <div className="industry-bar" style={{
      background: `linear-gradient(135deg, ${colors.charcoal} 0%, ${colors.charcoal}dd 100%)`,
      padding: '12px 24px',
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 200,
      boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
      borderBottom: `2px solid ${colors.ochre}40`,
    }}>
      <div style={{
        maxWidth: '1200px', margin: '0 auto',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', flexWrap: 'wrap',
      }}>
        <span className="industry-label" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '15px', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>
          Viewing content for:
        </span>

        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            style={{
              background: colors.ochre, border: 'none', borderRadius: '100px',
              padding: '10px 20px 10px 16px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '10px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
              transition: 'all 0.2s ease',
            }}
          >
            <span style={{ fontSize: '20px', lineHeight: 1 }}>{current.icon}</span>
            <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '15px', fontWeight: 600, color: colors.white }}>
              {current.name}
            </span>
            <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '12px', color: 'rgba(255,255,255,0.85)', fontWeight: 500 }}>
              Change
            </span>
            <svg width="12" height="8" viewBox="0 0 12 8" fill="none"
              style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
              <path d="M1 1L6 6L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {isOpen && (
            <>
              {/* Backdrop */}
              <div
                onClick={() => setIsOpen(false)}
                style={{ position: 'fixed', inset: 0, zIndex: 290 }}
              />
              <div style={{
                position: 'absolute', top: 'calc(100% + 10px)', left: '50%', transform: 'translateX(-50%)',
                background: colors.white, borderRadius: '16px',
                boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
                padding: '10px', minWidth: '260px', zIndex: 300,
                border: `1px solid ${colors.sandDark}`,
                animation: 'fadeIn 0.15s ease',
              }}>
                {(Object.keys(industries) as IndustryKey[]).map((key) => {
                  const ind = industries[key];
                  const isActive = selectedIndustry === key;
                  return (
                    <button
                      key={key}
                      onClick={() => { setIndustry(key); setIsOpen(false); }}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center', gap: '12px',
                        background: isActive ? `${colors.ochre}15` : 'transparent',
                        border: isActive ? `2px solid ${colors.ochre}` : '2px solid transparent',
                        borderRadius: '10px', padding: '10px 12px', cursor: 'pointer', textAlign: 'left',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <span style={{ fontSize: '20px', lineHeight: 1 }}>{ind.icon}</span>
                      <span style={{
                        fontFamily: "'DM Sans', sans-serif", fontSize: '14px',
                        color: colors.charcoal, fontWeight: isActive ? 600 : 500, flex: 1,
                      }}>
                        {ind.name}
                      </span>
                      {isActive && (
                        <span style={{ color: colors.ochre, fontSize: '14px', fontWeight: 700 }}>✓</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
