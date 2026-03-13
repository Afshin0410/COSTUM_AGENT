import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Play, CheckCircle2, XCircle, Upload, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ComplianceAlert from '../components/ComplianceAlert';
import ConfidenceBar from '../components/ConfidenceBar';
import { useDocument } from '../components/DocumentContext';
import NoDocument from '../components/NoDocument';

export default function Validation() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const { documentList, getDocumentPayload, saveValidation } = useDocument();
  const navigate = useNavigate();
  const payload = getDocumentPayload();
  const [docData, setDocData] = useState(payload);
  const [docDataText, setDocDataText] = useState(() => JSON.stringify(payload, null, 2));

  if (!documentList || documentList.length === 0) {
    return <NoDocument title="Validation & Compliance" />;
  }

  useEffect(() => {
    const p = getDocumentPayload();
    if (p) {
      setDocData(p);
      setDocDataText(JSON.stringify(p, null, 2));
    }
  }, [documentList, getDocumentPayload]);

  const handleValidate = async () => {
    setLoading(true);
    let parsedData;
    try {
      parsedData = JSON.parse(docDataText);
    } catch (e) {
      alert("Invalid JSON data. Please fix formatting before validating.");
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsedData),
      });
      const json = await res.json();
      if (json.success) {
        setResult(json.data);
        saveValidation(json.data);
      }
    } catch (err) {
      console.error('Validation failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (content, filename, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAsXml = () => {
    try {
      const obj = JSON.parse(docDataText);
      let xml = '<?xml version="1.0" encoding="UTF-8"?>\\n<shipment_data>\\n';
      const toXml = (o, indent = '  ') => {
        let str = '';
        for (const key in o) {
          if (Array.isArray(o[key])) {
            o[key].forEach(item => {
              str += `${indent}<${key}>\\n${typeof item === 'object' ? toXml(item, indent + '  ') : indent + '  ' + item + '\\n'}${indent}</${key}>\\n`;
            });
          } else if (typeof o[key] === 'object' && o[key] !== null) {
            str += `${indent}<${key}>\\n${toXml(o[key], indent + '  ')}${indent}</${key}>\\n`;
          } else {
            str += `${indent}<${key}>${o[key]}</${key}>\\n`;
          }
        }
        return str;
      };
      if(obj) xml += toXml(obj);
      xml += '</shipment_data>';
      handleDownload(xml, 'shipment_data.xml', 'application/xml');
    } catch (e) {
      alert("Invalid JSON format. Cannot convert to XML.");
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Validation & Compliance</h1>
        <p>Cross-document consistency checks, format validation, and regulatory compliance screening</p>
      </div>

      <div className="glass-card-static mb-24">
        <div className="flex items-center justify-between mb-16">
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={18} color="var(--accent-primary)" /> Shipment Data to Validate
          </h3>
          <div className="flex gap-8">
            <button className="btn btn-secondary btn-sm" onClick={() => handleDownload(docDataText, 'shipment_data.json', 'application/json')}>
               Download JSON
            </button>
            <button className="btn btn-secondary btn-sm" onClick={downloadAsXml}>
               Download XML
            </button>
            <button className="btn btn-primary" onClick={handleValidate} disabled={loading}>
              {loading ? <><div className="spinner" style={{ width: '16px', height: '16px' }} /> Validating...</> : <><Play size={16} /> Run Validation</>}
            </button>
          </div>
        </div>
        <textarea 
          className="code-block textarea" 
          value={docDataText}
          onChange={(e) => setDocDataText(e.target.value)}
          style={{ width: '100%', minHeight: '200px', resize: 'vertical', display: 'block' }}
          spellCheck="false"
        />
      </div>

      {result && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="grid-3 mb-24">
            <div className="glass-card" style={{ textAlign: 'center' }}>
              {result.is_valid ? <CheckCircle2 size={36} color="var(--success)" /> : <XCircle size={36} color="var(--error)" />}
              <div style={{ fontSize: '1.2rem', fontWeight: 700, marginTop: '8px' }}>
                {result.is_valid ? 'VALID' : 'ISSUES FOUND'}
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Overall Status</div>
            </div>
            <div className="glass-card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                {result.checks_passed}/{result.checks_total}
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Checks Passed</div>
            </div>
            <div className="glass-card">
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Compliance Score</div>
              <ConfidenceBar value={result.score} showPercent={true} height={10} />
            </div>
          </div>

          {result.flags?.length > 0 && (
            <div className="glass-card-static">
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '16px' }}>
                Compliance Flags ({result.flags.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {result.flags.map((flag, i) => (
                  <ComplianceAlert
                    key={i}
                    severity={flag.severity}
                    title={`${flag.field.replace(/_/g, ' ').toUpperCase()}`}
                    message={flag.message}
                    suggestion={flag.suggestion}
                  />
                ))}
              </div>
            </div>
          )}

          {result.flags?.length === 0 && (
            <div className="glass-card-static text-center" style={{ padding: '40px' }}>
              <CheckCircle2 size={48} color="var(--success)" />
              <h3 style={{ marginTop: '12px', color: 'var(--success)' }}>All Checks Passed</h3>
              <p style={{ color: 'var(--text-muted)' }}>No compliance issues detected. Document is ready for submission.</p>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
