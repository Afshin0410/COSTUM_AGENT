import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Tags, Search, CheckCircle, AlertTriangle, Eye, Upload, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ConfidenceBar from '../components/ConfidenceBar';
import { useDocument } from '../components/DocumentContext';
import NoDocument from '../components/NoDocument';

export default function Classification() {
  const [descriptions, setDescriptions] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const { documentList, getItemDescriptions, saveClassification } = useDocument();
  const navigate = useNavigate();

  if (!documentList || documentList.length === 0) {
    return <NoDocument title="HS Code Classification" />;
  }

  // Auto-load items from uploaded documents
  useEffect(() => {
    const items = getItemDescriptions();
    if (items.length > 0) {
      setDescriptions(items.join('\n'));
    }
  }, [documentList, getItemDescriptions]);

  const handleClassify = async () => {
    if (!descriptions.trim()) return;
    setLoading(true);
    const items = descriptions.split('\n').filter(d => d.trim()).map(d => ({ description: d.trim() }));
    try {
      const res = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      const json = await res.json();
      if (json.success) {
        setResults(json.data);
        saveClassification(json.data);
      }
    } catch (err) {
      console.error('Classification failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>HS Code Classification</h1>
        <p>AI-powered Harmonized System code assignment with softmax confidence scores</p>
      </div>

      <div className="glass-card-static mb-24">
        <div className="flex items-center justify-between mb-16">
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Tags size={18} color="var(--accent-primary)" /> Product Descriptions
          </h3>
        </div>
        <textarea
          className="textarea"
          placeholder="Enter product descriptions, one per line...&#10;e.g.: Stainless Steel Bolts M10&#10;     Wireless Bluetooth Headphones"
          value={descriptions}
          onChange={e => setDescriptions(e.target.value)}
          rows={6}
        />
        <div className="flex justify-between items-center" style={{ marginTop: '12px' }}>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
            {descriptions.split('\n').filter(d => d.trim()).length} items to classify
          </span>
          <button className="btn btn-primary" onClick={handleClassify} disabled={loading || !descriptions.trim()}>
            {loading ? <><div className="spinner" style={{ width: '16px', height: '16px' }} /> Classifying...</> : <><Search size={16} /> Classify Items</>}
          </button>
        </div>
      </div>

      {results.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {results.map((result, idx) => (
            <motion.div
              key={idx}
              className="glass-card-static"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <div className="flex items-center justify-between mb-16">
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Item #{idx + 1}</div>
                  <div style={{ fontSize: '1rem', fontWeight: 600, marginTop: '2px' }}>{result.item_description}</div>
                </div>
                {result.needs_review ? (
                  <span className="badge badge-warning"><AlertTriangle size={12} /> Needs Review</span>
                ) : (
                  <span className="badge badge-success"><CheckCircle size={12} /> Auto-Approved</span>
                )}
              </div>

              <div style={{ display: 'grid', gap: '12px' }}>
                {result.suggestions?.map((s, si) => (
                  <div key={si} style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    background: si === 0 ? 'rgba(99, 102, 241, 0.08)' : 'var(--bg-glass)',
                    border: `1px solid ${si === 0 ? 'rgba(99, 102, 241, 0.2)' : 'var(--border-color)'}`,
                  }}>
                    <div className="flex items-center justify-between" style={{ marginBottom: '8px' }}>
                      <div className="flex items-center gap-8">
                        <span style={{
                          fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.95rem',
                          color: si === 0 ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        }}>
                          {s.code}
                        </span>
                        {si === 0 && <span className="badge badge-info">Best Match</span>}
                        <span className="badge badge-neutral">Ch. {s.chapter} · Sec. {s.section}</span>
                      </div>
                      <div className="flex items-center gap-8">
                        <button className="btn btn-success btn-sm" style={{ padding: '4px 12px', fontSize: '0.7rem' }}>
                          <CheckCircle size={12} /> Accept
                        </button>
                        <button className="btn btn-secondary btn-sm" style={{ padding: '4px 12px', fontSize: '0.7rem' }}>
                          <Eye size={12} /> Override
                        </button>
                      </div>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                      {s.description}
                    </div>
                    <ConfidenceBar value={s.confidence} label="Softmax Confidence" />
                    {s.explanation && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px', fontStyle: 'italic' }}>
                        💡 {s.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {result.softmax_scores?.length > 0 && (
                <div style={{ marginTop: '12px', padding: '10px', background: 'var(--bg-glass)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                    Softmax Distribution: σ(z_i) = e^(z_i) / Σ(e^(z_j))
                  </div>
                  <div className="flex gap-12">
                    {result.softmax_scores.map((score, si) => (
                      <span key={si} className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--accent-tertiary)' }}>
                        P{si + 1} = {(score * 100).toFixed(2)}%
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
