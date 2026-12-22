import React from 'react';

export const SkeletonBox = ({ width = '100%', height = '16px', style = {} }) => (
  <div className="skeleton" style={{ width, height, ...style }} />
);

export const DashboardSkeleton = () => (
  <div className="page-enter">
    <div className="stats-grid">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="stat-card" style={{ flexDirection: 'column', gap: '0.75rem' }}>
          <SkeletonBox width="50%" height="12px" />
          <SkeletonBox width="75%" height="28px" />
          <SkeletonBox width="60%" height="12px" />
        </div>
      ))}
    </div>

    <div className="charts-grid">
      {[1, 2].map((i) => (
        <div key={i} className="card">
          <SkeletonBox width="40%" height="18px" style={{ marginBottom: '1rem' }} />
          <SkeletonBox width="100%" height="220px" />
        </div>
      ))}
    </div>

    <div className="card">
      <SkeletonBox width="30%" height="18px" style={{ marginBottom: '1rem' }} />
      {[1, 2, 3].map((row) => (
        <SkeletonBox key={row} width="100%" height="44px" style={{ marginBottom: '0.6rem' }} />
      ))}
    </div>
  </div>
);

export const CardGridSkeleton = ({ count = 3 }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="card">
        <SkeletonBox width="60px" height="22px" style={{ marginBottom: '0.9rem' }} />
        <SkeletonBox width="70%" height="22px" style={{ marginBottom: '0.6rem' }} />
        <SkeletonBox width="45%" height="14px" style={{ marginBottom: '1.5rem' }} />
        <SkeletonBox width="100%" height="38px" />
      </div>
    ))}
  </div>
);
