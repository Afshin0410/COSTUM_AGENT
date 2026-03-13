import React from 'react';
import { AlertTriangle, AlertCircle, Info, CheckCircle } from 'lucide-react';

const iconMap = {
  info: Info,
  warning: AlertTriangle,
  error: AlertCircle,
  critical: AlertCircle,
  success: CheckCircle,
};

const classMap = {
  info: 'alert-info',
  warning: 'alert-warning',
  error: 'alert-error',
  critical: 'alert-error',
  success: 'alert-success',
};

export default function ComplianceAlert({ severity = 'info', title, message, suggestion }) {
  const Icon = iconMap[severity] || Info;
  const cls = classMap[severity] || 'alert-info';

  return (
    <div className={`alert ${cls}`}>
      <Icon size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
      <div>
        {title && <div className="alert-title">{title}</div>}
        <div className="alert-message">{message}</div>
        {suggestion && (
          <div className="alert-message" style={{ marginTop: '4px', opacity: 0.7, fontStyle: 'italic' }}>
            💡 {suggestion}
          </div>
        )}
      </div>
    </div>
  );
}
