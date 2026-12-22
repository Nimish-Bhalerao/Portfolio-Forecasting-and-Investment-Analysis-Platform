import React from 'react';

const StatCard = ({ title, value, subtext, icon: Icon, color = 'var(--primary)', badge }) => {
  const badgeClass =
    badge?.type === 'danger'
      ? 'badge-danger'
      : badge?.type === 'warning'
      ? 'badge-warning'
      : badge?.type === 'info'
      ? 'badge-info'
      : 'badge-success';

  return (
    <div className="stat-card">
      <div style={{ minWidth: 0 }}>
        <div className="stat-title">{title}</div>
        <div className="stat-value tabular-nums">{value}</div>
        {subtext && <div className="stat-subtext">{subtext}</div>}
        {badge && (
          <div style={{ marginTop: '0.5rem' }}>
            <span className={`badge ${badgeClass}`}>{badge.text}</span>
          </div>
        )}
      </div>

      {Icon && (
        <div className="stat-icon" style={{ backgroundColor: `${color}15`, color }}>
          <Icon size={21} />
        </div>
      )}
    </div>
  );
};

export default StatCard;
