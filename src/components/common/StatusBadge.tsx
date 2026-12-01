import React from 'react';
import type { TrackingStatus } from '../../types/domain';

const STATUS_LABELS: Record<TrackingStatus, string> = {
  active: 'Tracking Active',
  paused: 'Tracking Paused',
  incognito_paused: 'Private Window Paused',
  muted: 'Silenced / Muted',
  ad_break: 'Ad Break Skipped',
  idle: 'No Active Tab',
};

export const EqualizerBars: React.FC<{ color?: string }> = ({ color = 'currentColor' }) => (
  <span className="ytm-eq" aria-hidden="true" style={{ color }}>
    <span className="ytm-eq__bar" />
    <span className="ytm-eq__bar" />
    <span className="ytm-eq__bar" />
  </span>
);

export const StatusBadge: React.FC<{ status: TrackingStatus; compact?: boolean }> = ({
  status,
  compact = false,
}) => {
  return (
    <span className={`ytm-status-pill ytm-status-pill--${status}`}>
      {status === 'active' ? (
        <span style={{ color: 'var(--status-active)', display: 'inline-flex', alignItems: 'center' }}>
          <EqualizerBars />
        </span>
      ) : (
        <span className="ytm-status-pill__dot" aria-hidden="true" />
      )}
      <span>{compact && status === 'active' ? 'Live' : STATUS_LABELS[status]}</span>
    </span>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div className="ytm-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="ytm-modal ytm-animate-pop">
        <h3 id="confirm-title" style={{ margin: '0 0 8px', fontFamily: 'var(--font-display)', fontSize: 18 }}>
          {title}
        </h3>
        <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: 14 }}>{description}</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="ytm-pill-btn ytm-pill-btn--secondary" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className={`ytm-pill-btn ${danger ? 'ytm-pill-btn--danger' : 'ytm-pill-btn--primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
