import React from 'react';

export interface ArtworkProps {
  src: string;
  alt: string;
  size?: number;
  variant?: 'square' | 'card' | 'circle';
  className?: string;
}

export const Artwork: React.FC<ArtworkProps> = ({
  src,
  alt,
  size = 40,
  variant = 'square',
  className = '',
}) => {
  const radius =
    variant === 'circle'
      ? '50%'
      : variant === 'card'
        ? 'var(--radius-art-md)'
        : 'var(--radius-art-sm)';

  return (
    <span
      className={`ytm-artwork ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
      }}
    >
      <img src={src} alt={alt} loading="lazy" decoding="async" />
    </span>
  );
};
