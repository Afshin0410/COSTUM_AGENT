import React from 'react';
import { FileWarning, Upload, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function NoDocument({ title }) {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1>{title}</h1>
        <p>This module requires extracted document data.</p>
      </div>
      <div className="glass-card-static text-center" style={{ padding: '80px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{
          width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(239,68,68,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px'
        }}>
          <FileWarning size={40} color="var(--error)" />
        </div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '12px', color: 'var(--text-primary)' }}>Please upload a document first</h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '450px', marginBottom: '32px', lineHeight: 1.6 }}>
          End-to-end data flow is enabled. To proceed with <strong>{title}</strong>, you need to upload a source document so its extracted data can be processed through the pipeline.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/upload')} style={{ height: '44px', padding: '0 24px', fontSize: '1rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Upload size={18} /> Go to Upload <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
