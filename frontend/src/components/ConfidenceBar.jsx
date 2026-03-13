import React, { useEffect, useState } from 'react';

export default function ConfidenceBar({ value, label, showPercent = true, height = 8 }) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setWidth(Math.min(value, 100)), 100);
    return () => clearTimeout(timer);
  }, [value]);

  const getColor = (v) => {
    if (v >= 85) return 'linear-gradient(90deg, #10b981, #34d399)';
    if (v >= 60) return 'linear-gradient(90deg, #f59e0b, #fbbf24)';
    return 'linear-gradient(90deg, #ef4444, #f87171)';
  };

  return (
    <div style={{ width: '100%' }}>
      {(label || showPercent) && (
        <div className="flex justify-between items-center" style={{ marginBottom: '6px' }}>
          {label && <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{label}</span>}
          {showPercent && <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)' }}>{value.toFixed(1)}%</span>}
        </div>
      )}
      <div className="progress-bar" style={{ height: `${height}px` }}>
        <div
          className="progress-bar-fill"
          style={{
            width: `${width}%`,
            background: getColor(value),
          }}
        />
      </div>
    </div>
  );
}
