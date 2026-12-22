import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

const ErrorMessage = ({ message, hint, onRetry }) => {
  return (
    <div
      style={{
        backgroundColor: 'var(--danger-bg)',
        border: '1px solid var(--danger-border)',
        borderRadius: 'var(--radius-md)',
        padding: '1rem 1.25rem',
        color: 'var(--danger)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        margin: '0.75rem 0 1.25rem',
        animation: 'fadeSlideUp 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flex: 1, minWidth: '240px' }}>
        <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
        <div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>
            {message || 'Failed to load data. Please check your backend connection.'}
          </div>
          {hint && (
            <div style={{ fontSize: '0.78rem', color: 'var(--danger-hint)', marginTop: '0.25rem' }}>{hint}</div>
          )}
        </div>
      </div>

      {onRetry && (
        <button onClick={onRetry} className="btn btn-danger btn-sm">
          <RefreshCw size={14} />
          Retry
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;
