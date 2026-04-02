import React from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'small' | 'medium' | 'large';
}

const heights = { small: 28, medium: 36, large: 48 };

export default function Logo({ variant = 'light', size = 'medium' }: LogoProps) {
  const src = variant === 'dark' ? '/logo-main.png' : '/logo-light.png';
  const h = heights[size];

  return (
    <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
      <img src={src} alt="GoEmu" height={h} style={{ display: 'block' }} />
    </Link>
  );
}
