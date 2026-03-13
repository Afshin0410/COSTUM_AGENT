import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Search, Shield, UserX, MapPin, CheckCircle2, XOctagon } from 'lucide-react';
import ConfidenceBar from '../components/ConfidenceBar';
import { useDocument } from '../components/DocumentContext';
import NoDocument from '../components/NoDocument';

export default function Sanctions() {
  const { documentList, getPartyNames, getDocumentPayload } = useDocument();

  if (!documentList || documentList.length === 0) {
    return <NoDocument title="Sanctions Screening" />;
  }

  const payload = getDocumentPayload();
  const [names, setNames] = useState(getPartyNames().join('\n') || '');
  const [destination, setDestination] = useState(payload?.destination_country || '');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (documentList && documentList.length > 0) {
      setNames(getPartyNames().join('\n'));
      const p = getDocumentPayload();
      if (p?.destination_country) setDestination(p.destination_country);
    }
  }, [documentList, getPartyNames, getDocumentPayload]);

  const handleScreen = async () => {
    const namesList = names.split('\n').filter(n => n.trim());
    if (namesList.length === 0) return;
    setLoading(true);
    try {
      const res = await fetch('/api/screen-sanctions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ names: namesList, destination: destination.trim() }),
      });
      const json = await res.json();
      if (json.success) setResult(json.data);
    } catch (err) {
      console.error('Screening failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Sanctions Screening</h1>
        <p>Screen parties against OFAC, EU, and UN restricted party lists with fuzzy name matching</p>
      </div>

      <div className="glass-card-static mb-24">
        <div className="flex items-center justify-between mb-16">
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={18} color="var(--accent-primary)" /> Party Screening
          </h3>
        </div>

        <div className="grid-2" style={{ gap: '16px' }}>
          <div className="form-group">
            <label>Party Names (one per line)</label>
            <textarea
              className="textarea"
              placeholder="Enter party names to screen...&#10;e.g.: Acme Trading Corp&#10;     John Smith Ltd"
              value={names}
              onChange={e => setNames(e.target.value)}
              rows={6}
            />
          </div>
          <div className="form-group">
            <label>Destination Country Code (optional)</label>
            <input
              className="input"
              placeholder="e.g. RU, KP, IR"
              value={destination}
              onChange={e => setDestination(e.target.value.toUpperCase())}
              maxLength={2}
            />
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              Check if a destination country is embargoed or restricted.
            </p>
          </div>
        </div>

        <div style={{ marginTop: '12px', textAlign: 'right' }}>
          <button className="btn btn-primary" onClick={handleScreen} disabled={loading || !names.trim()}>
            {loading ? 'Screening...' : <><Search size={16} /> Screen Parties</>}
          </button>
        </div>
      </div>

      {result && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {result.destination_screening && (
            <div className={`alert ${result.destination_screening.flagged ? 'alert-error' : 'alert-success'} mb-24`}>
              <MapPin size={18} style={{ flexShrink: 0 }} />
              <div>
                <div className="alert-title">Destination Screening: {destination}</div>
                <div className="alert-message">{result.destination_screening.message}</div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {result.party_screening?.map((ps, idx) => {
              const isFlagged = ps.is_flagged;
              return (
                <motion.div
                  key={idx}
                  className="glass-card-static"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  style={{
                    borderLeft: `3px solid ${isFlagged ? 'var(--error)' : 'var(--success)'}`,
                  }}
                >
                  <div className="flex items-center justify-between mb-16">
                    <div className="flex items-center gap-12">
                      {isFlagged ? (
                        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--error-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <XOctagon size={18} color="var(--error)" />
                        </div>
                      ) : (
                        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--success-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <CheckCircle2 size={18} color="var(--success)" />
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '1rem' }}>{ps.screened_name}</div>
                        <span className={`badge ${isFlagged ? 'badge-error' : 'badge-success'}`}>
                          {isFlagged ? `${ps.matches?.length} MATCH${ps.matches?.length > 1 ? 'ES' : ''} FOUND` : 'CLEAR'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {ps.matches?.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {ps.matches.map((m, mi) => (
                        <div key={mi} style={{
                          padding: '12px',
                          borderRadius: 'var(--radius-md)',
                          background: 'rgba(239, 68, 68, 0.05)',
                          border: '1px solid rgba(239, 68, 68, 0.15)',
                        }}>
                          <div className="flex items-center justify-between" style={{ marginBottom: '8px' }}>
                            <div>
                              <span style={{ fontWeight: 600, color: 'var(--error)' }}>{m.entity_name}</span>
                              <span className="badge badge-neutral" style={{ marginLeft: '8px' }}>{m.entity_type}</span>
                              <span className="badge badge-error" style={{ marginLeft: '4px' }}>{m.source}</span>
                            </div>
                            <span className="badge badge-neutral">{m.country}</span>
                          </div>
                          <ConfidenceBar value={m.match_score} label="Match Confidence" />
                          {m.aliases?.length > 0 && (
                            <div style={{ marginTop: '6px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              Known aliases: {m.aliases.join(', ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
}
