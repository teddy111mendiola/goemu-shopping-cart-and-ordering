import { Link } from 'react-router-dom';
import { colors } from '../constants/colors';
import { useIndustryStore } from '../stores/industryStore';
import { industries } from '../data/industries';

const services: Array<{
  key: string;
  name: string;
  icon: string;
  to: string;
  pitchKey: 'itPitch' | 'nbnPitch' | 'mobilePitch' | 'cloudTalkPitch';
  ctaLabel: string;
  accentColor: string;
}> = [
  {
    key: 'it',
    name: 'IT Services',
    icon: '🖥️',
    to: '/it',
    pitchKey: 'itPitch',
    ctaLabel: 'Explore IT Services',
    accentColor: colors.eucalyptus,
  },
  {
    key: 'nbn',
    name: 'Internet (NBN)',
    icon: '📡',
    to: '/nbn',
    pitchKey: 'nbnPitch',
    ctaLabel: 'View Internet Plans',
    accentColor: colors.ochre,
  },
  {
    key: 'mobile',
    name: 'Mobile',
    icon: '📱',
    to: '/mobile',
    pitchKey: 'mobilePitch',
    ctaLabel: 'View Mobile Plans',
    accentColor: '#3B7DD8',
  },
  {
    key: 'cloudtalk',
    name: 'CloudTalk',
    icon: '☎️',
    to: '/cloudtalk',
    pitchKey: 'cloudTalkPitch',
    ctaLabel: 'Explore CloudTalk',
    accentColor: '#7B5EA7',
  },
];

export default function HomePage() {
  const { selectedIndustry } = useIndustryStore();
  const industry = industries[selectedIndustry];

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @keyframes industryFadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Hero Section */}
      <section
        style={{
          background: `linear-gradient(135deg, ${colors.sand} 0%, ${colors.sandDark} 100%)`,
          padding: '80px 24px 96px',
        }}
      >
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
          <div key={selectedIndustry} style={{ animation: 'industryFadeIn 0.3s ease' }}>
          <h1
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: 'clamp(36px, 5vw, 64px)',
              fontWeight: 700,
              color: colors.charcoal,
              lineHeight: 1.15,
              marginBottom: '20px',
            }}
          >
            {industry.hero.headline}
          </h1>
          <p
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 'clamp(16px, 2vw, 20px)',
              color: colors.slate,
              maxWidth: '680px',
              margin: '0 auto 40px',
              lineHeight: 1.6,
            }}
          >
            {industry.hero.subheadline}
          </p>
          </div>
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              to="/bundles"
              style={{
                background: colors.ochre,
                color: colors.white,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '16px',
                fontWeight: 600,
                padding: '14px 32px',
                borderRadius: '10px',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                transition: 'opacity 0.15s ease',
              }}
            >
              Build Your Bundle
            </Link>
            <Link
              to="/contact"
              style={{
                background: 'transparent',
                color: colors.charcoal,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '16px',
                fontWeight: 500,
                padding: '14px 32px',
                borderRadius: '10px',
                border: `1.5px solid ${colors.sandDark}`,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
              }}
            >
              Talk to Us
            </Link>
          </div>
        </div>
      </section>

      {/* Pain Points → Benefits */}
      {industry.painPoints && industry.benefits && (
        <section key={selectedIndustry} style={{ background: colors.white, padding: '64px 24px', animation: 'industryFadeIn 0.3s ease' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '32px',
                alignItems: 'center',
              }}
            >
              <div>
                <h2
                  style={{
                    fontFamily: "'Fraunces', serif",
                    fontSize: '28px',
                    fontWeight: 700,
                    color: colors.charcoal,
                    marginBottom: '16px',
                  }}
                >
                  Sound familiar?
                </h2>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {industry.painPoints.map((point, i) => (
                    <li
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        fontFamily: "'DM Sans', sans-serif",
                        fontSize: '15px',
                        color: colors.slate,
                      }}
                    >
                      <span style={{ color: '#E53E3E', fontSize: '18px' }}>✕</span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2
                  style={{
                    fontFamily: "'Fraunces', serif",
                    fontSize: '28px',
                    fontWeight: 700,
                    color: colors.charcoal,
                    marginBottom: '16px',
                  }}
                >
                  Here&apos;s how we help.
                </h2>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {industry.benefits.map((benefit, i) => (
                    <li
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        fontFamily: "'DM Sans', sans-serif",
                        fontSize: '15px',
                        color: colors.charcoal,
                        fontWeight: 500,
                      }}
                    >
                      <span style={{ color: colors.eucalyptus, fontSize: '18px' }}>✓</span>
                      {benefit}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Services Grid */}
      <section style={{ background: colors.sand, padding: '80px 24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: '36px',
              fontWeight: 700,
              color: colors.charcoal,
              textAlign: 'center',
              marginBottom: '8px',
            }}
          >
            Everything you need, bundled together.
          </h2>
          <p
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '16px',
              color: colors.slate,
              textAlign: 'center',
              marginBottom: '48px',
            }}
          >
            One provider. One bill. Local support.
          </p>

          <div
            key={selectedIndustry}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '24px',
              animation: 'industryFadeIn 0.3s ease',
            }}
          >
            {services.map((svc) => {
              const pitch = industry[svc.pitchKey];
              return (
                <div
                  key={svc.key}
                  style={{
                    background: colors.white,
                    borderRadius: '16px',
                    padding: '28px 24px',
                    boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
                    border: `1px solid ${colors.sandDark}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span
                      style={{
                        fontSize: '28px',
                        background: `${svc.accentColor}15`,
                        borderRadius: '10px',
                        width: '48px',
                        height: '48px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {svc.icon}
                    </span>
                    <h3
                      style={{
                        fontFamily: "'DM Sans', sans-serif",
                        fontSize: '18px',
                        fontWeight: 700,
                        color: colors.charcoal,
                        margin: 0,
                      }}
                    >
                      {svc.name}
                    </h3>
                  </div>
                  <p
                    style={{
                      fontFamily: "'DM Sans', sans-serif",
                      fontSize: '14px',
                      color: colors.slate,
                      lineHeight: 1.6,
                      margin: 0,
                      flex: 1,
                    }}
                  >
                    {pitch || `Reliable ${svc.name.toLowerCase()} solutions for your business.`}
                  </p>
                  <Link
                    to={svc.to}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontFamily: "'DM Sans', sans-serif",
                      fontSize: '14px',
                      fontWeight: 600,
                      color: svc.accentColor,
                      textDecoration: 'none',
                    }}
                  >
                    {svc.ctaLabel}
                    <span style={{ fontSize: '16px' }}>→</span>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section
        style={{
          background: `linear-gradient(135deg, ${colors.charcoal} 0%, ${colors.charcoal}cc 100%)`,
          padding: '80px 24px',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: '640px', margin: '0 auto' }}>
          <h2
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: '36px',
              fontWeight: 700,
              color: colors.white,
              marginBottom: '16px',
            }}
          >
            Ready to simplify your tech?
          </h2>
          <p
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '16px',
              color: 'rgba(255,255,255,0.75)',
              marginBottom: '36px',
              lineHeight: 1.6,
            }}
          >
            Build a custom bundle or talk to our team — no lock-in, no pressure.
          </p>
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              to="/bundles"
              style={{
                background: colors.ochre,
                color: colors.white,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '16px',
                fontWeight: 600,
                padding: '14px 32px',
                borderRadius: '10px',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
              }}
            >
              Build Your Plan
            </Link>
            <Link
              to="/contact"
              style={{
                background: 'transparent',
                color: colors.white,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '16px',
                fontWeight: 500,
                padding: '14px 32px',
                borderRadius: '10px',
                border: '1.5px solid rgba(255,255,255,0.3)',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
              }}
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
