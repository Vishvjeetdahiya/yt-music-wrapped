import React from 'react';

export const MediaCard: React.FC<{
  title: string;
  subtitle: string;
  artworkUrl: string;
  badgeText?: string;
  variant?: 'album' | 'artist';
  onClick: () => void;
}> = ({ title, subtitle, artworkUrl, badgeText, variant = 'album', onClick }) => {
  return (
    <button
      type="button"
      className={`ytm-media-card ${variant === 'artist' ? 'ytm-media-card--artist' : ''}`}
      onClick={onClick}
    >
      <div className="ytm-media-card__art-box">
        <img src={artworkUrl} alt={title} loading="lazy" />
        {badgeText && <span className="ytm-media-card__badge tabular">{badgeText}</span>}
      </div>
      <span className="ytm-media-card__title truncate">{title}</span>
      <span className="ytm-media-card__sub truncate">{subtitle}</span>
    </button>
  );
};
