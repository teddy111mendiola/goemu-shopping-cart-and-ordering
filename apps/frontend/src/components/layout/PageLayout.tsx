import React from 'react';
import IndustrySelector from './IndustrySelector';
import Navigation from './Navigation';
import Footer from './Footer';

interface PageLayoutProps {
  children: React.ReactNode;
}

export default function PageLayout({ children }: PageLayoutProps) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <IndustrySelector />
      <Navigation />
      <main style={{ flex: 1, paddingTop: '160px' }}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
