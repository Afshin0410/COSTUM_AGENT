import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Leaf, Ship, Plane, Truck, TrainFront, Zap } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { useDocument } from '../components/DocumentContext';
import NoDocument from '../components/NoDocument';

const modeIcons = {
  SEA: Ship,
  AIR: Plane,
  ROAD: Truck,
  RAIL: TrainFront,
  MULTIMODAL: Zap,
};

const modeColors = {
  SEA: '#3b82f6',
  AIR: '#ef4444',
  ROAD: '#f59e0b',
  RAIL: '#10b981',
  MULTIMODAL: '#8b5cf6',
};

export default function CarbonFootprint() {
  const { documentList, getDocumentPayload } = useDocument();

  if (!documentList || documentList.length === 0) {
    return <NoDocument title="Carbon Footprint Calculator" />;
  }

  const payload = getDocumentPayload();
  const [form, setForm] = useState({
    weight_kg: payload?.total_weight_kg || 1000,
    origin: payload?.exporter_country || 'CN',
    destination: payload?.importer_country || 'US',
    transport_mode: payload?.transport_mode || 'SEA',
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (documentList && documentList.length > 0) {
      const p = getDocumentPayload();
      setForm(prev => ({
        ...prev,
        weight_kg: p?.total_weight_kg || prev.weight_kg,
        origin: p?.exporter_country || prev.origin,
        destination: p?.importer_country || prev.destination,
        transport_mode: p?.transport_mode || prev.transport_mode,
      }));
    }
  }, [documentList, getDocumentPayload]);

  const handleCalculate = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/calculate-carbon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.success) setResult(json.data);
    } catch (err) {
      console.error('Calculation failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const breakdownData = result?.breakdown
    ? Object.entries(result.breakdown).map(([key, value]) => ({
        name: key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        value: value,
      }))
    : [];

  const breakdownColors = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd'];

  return (
    <div>
      <div className="page-header">
        <h1>Carbon Footprint Calculator</h1>
        <p>Estimate CO₂ emissions for international shipments by weight, distance, and transport mode</p>
      </div>

      <div className="glass-card-static mb-24">
        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Leaf size={18} color="var(--success)" /> Shipment Details
        </h3>

        <div className="grid-2" style={{ gap: '16px' }}>
          <div className="form-group">
            <label>Weight (kg)</label>
            <input className="input" type="number" value={form.weight_kg} onChange={e => setForm({ ...form, weight_kg: parseFloat(e.target.value) || 0 })} />
          </div>
          <div className="form-group">
            <label>Transport Mode</label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {Object.entries(modeIcons).map(([mode, Icon]) => (
                <button
                  key={mode}
                  onClick={() => setForm({ ...form, transport_mode: mode })}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    padding: '8px 16px', borderRadius: 'var(--radius-md)',
                    border: `1px solid ${form.transport_mode === mode ? modeColors[mode] : 'var(--border-color)'}`,
                    background: form.transport_mode === mode ? `${modeColors[mode]}22` : 'var(--bg-glass)',
                    color: form.transport_mode === mode ? modeColors[mode] : 'var(--text-secondary)',
                    cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600,
                    fontFamily: 'var(--font-family)',
                    transition: 'all 200ms ease',
                  }}
                >
                  <Icon size={16} /> {mode}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label>Origin Country Code</label>
            <input className="input" value={form.origin} onChange={e => setForm({ ...form, origin: e.target.value.toUpperCase() })} placeholder="e.g. CN" maxLength={2} />
          </div>
          <div className="form-group">
            <label>Destination Country Code</label>
            <input className="input" value={form.destination} onChange={e => setForm({ ...form, destination: e.target.value.toUpperCase() })} placeholder="e.g. US" maxLength={2} />
          </div>
        </div>

        <div style={{ marginTop: '16px', textAlign: 'right' }}>
          <button className="btn btn-primary" onClick={handleCalculate} disabled={loading}>
            {loading ? 'Calculating...' : <><Leaf size={16} /> Calculate CO₂</>}
          </button>
        </div>
      </div>

      {result && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="grid-3 mb-24">
            <div className="glass-card text-center">
              <div style={{ fontSize: '2.5rem', fontWeight: 800, background: 'linear-gradient(135deg, #10b981, #34d399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                {result.co2_kg < 1 ? result.co2_kg.toFixed(3) : result.co2_kg.toFixed(1)}
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>kg CO₂ emitted</div>
            </div>
            <div className="glass-card text-center">
              <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                {result.distance_km?.toLocaleString()}
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>km distance</div>
            </div>
            <div className="glass-card text-center">
              <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                {result.emission_factor}
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>kg CO₂/tonne-km ({result.transport_mode})</div>
            </div>
          </div>

          <div className="grid-2 mb-24">
            <div className="glass-card-static">
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '16px' }}>Emission Breakdown</h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={breakdownData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" stroke="none">
                    {breakdownData.map((_, i) => (
                      <Cell key={i} fill={breakdownColors[i % breakdownColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'rgba(17,24,39,0.95)', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '0.8rem' }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginTop: '8px' }}>
                {breakdownData.map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: breakdownColors[i % breakdownColors.length] }} />
                    {item.name}: {item.value} kg
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card-static">
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '16px' }}>Environmental Impact</h3>
              <div style={{ padding: '20px', textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: '8px' }}>🌍</div>
                <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                  {result.equivalence}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  <p>Formula: CO₂ = Weight(t) × Distance(km) × EF</p>
                  <p style={{ marginTop: '8px' }}>
                    = {(result.weight_kg / 1000).toFixed(3)}t × {result.distance_km?.toLocaleString()}km × {result.emission_factor}
                  </p>
                  <p style={{ color: 'var(--accent-primary)', fontWeight: 700, marginTop: '4px' }}>
                    = {result.co2_kg} kg CO₂
                  </p>
                </div>
              </div>

              <div style={{ marginTop: '16px' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Compare by transport mode:</div>
                {Object.entries(modeColors).map(([mode, color]) => {
                  const ef = { SEA: 0.016, AIR: 0.602, ROAD: 0.096, RAIL: 0.028, MULTIMODAL: 0.060 }[mode];
                  const co2 = (result.weight_kg / 1000) * result.distance_km * ef;
                  const Icon = modeIcons[mode];
                  return (
                    <div key={mode} className="flex items-center gap-8" style={{ marginBottom: '6px' }}>
                      <Icon size={14} color={color} />
                      <span style={{ fontSize: '0.75rem', width: '80px', color: mode === result.transport_mode ? color : 'var(--text-muted)' }}>{mode}</span>
                      <div style={{ flex: 1, height: '6px', background: 'var(--bg-glass)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{
                          width: `${Math.min((co2 / ((result.weight_kg / 1000) * result.distance_km * 0.602)) * 100, 100)}%`,
                          height: '100%', background: color, borderRadius: '3px',
                          transition: 'width 600ms ease'
                        }} />
                      </div>
                      <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', width: '70px', textAlign: 'right' }}>
                        {co2.toFixed(1)} kg
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
