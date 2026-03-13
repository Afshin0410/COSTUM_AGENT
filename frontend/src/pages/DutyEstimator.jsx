import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calculator, Plus, Trash2, DollarSign, Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useDocument } from '../components/DocumentContext';
import NoDocument from '../components/NoDocument';

export default function DutyEstimator() {
  const { documentList, getDutyItems, getDocumentPayload } = useDocument();

  if (!documentList || documentList.length === 0) {
    return <NoDocument title="Duty & Tax Estimator" />;
  }

  const payload = getDocumentPayload();
  const [destination, setDestination] = useState(payload?.destination_country || 'US');
  const [destinations, setDestinations] = useState([]);
  const [items, setItems] = useState(getDutyItems() || []);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/duty-destinations')
      .then(r => r.json())
      .then(res => { if (res.success) setDestinations(res.data); })
      .catch(() => {});

    if (documentList && documentList.length > 0) {
      setItems(getDutyItems());
      const p = getDocumentPayload();
      if (p?.destination_country) setDestination(p.destination_country);
    }
  }, [documentList, getDutyItems, getDocumentPayload]);

  const addItem = () => {
    setItems([...items, { description: '', hs_code: '', declared_value: 0 }]);
  };

  const removeItem = (idx) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const updateItem = (idx, field, value) => {
    const updated = [...items];
    updated[idx][field] = field === 'declared_value' ? parseFloat(value) || 0 : value;
    setItems(updated);
  };

  const handleEstimate = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/estimate-duty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, destination, currency: 'USD' }),
      });
      const json = await res.json();
      if (json.success) setResult(json.data);
    } catch (err) {
      console.error('Estimation failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const chartData = result?.items?.map((it, i) => ({
    name: it.description.substring(0, 20) + (it.description.length > 20 ? '...' : ''),
    duty: it.duty_amount,
    vat: it.vat_amount,
  })) || [];

  return (
    <div>
      <div className="page-header">
        <h1>Duty & Tax Estimator</h1>
        <p>Calculate estimated import duties and VAT based on HS codes and destination country</p>
      </div>

      <div className="glass-card-static mb-24">
        <div className="flex items-center justify-between mb-16">
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calculator size={18} color="var(--accent-primary)" /> Shipment Items
          </h3>
          <div className="flex gap-8">
            <button className="btn btn-secondary btn-sm" onClick={addItem}><Plus size={14} /> Add Item</button>
          </div>
        </div>

        <div className="form-group">
          <label>Destination Country</label>
          <select className="select" value={destination} onChange={e => setDestination(e.target.value)} style={{ maxWidth: '300px' }}>
            {destinations.map(d => (
              <option key={d.code} value={d.code}>{d.name} ({d.code})</option>
            ))}
          </select>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Description</th>
              <th>HS Code</th>
              <th>Declared Value (USD)</th>
              <th>Source Invoice</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={i}>
                <td><input className="input" value={item.description} onChange={e => updateItem(i, 'description', e.target.value)} placeholder="Product description" /></td>
                <td><input className="input font-mono" value={item.hs_code} onChange={e => updateItem(i, 'hs_code', e.target.value)} placeholder="0000.00" style={{ width: '120px' }} /></td>
                <td><input className="input font-mono" type="number" value={item.declared_value} onChange={e => updateItem(i, 'declared_value', e.target.value)} style={{ width: '140px' }} /></td>
                <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{item.source_invoice || 'Unknown'}</td>
                <td><button className="btn btn-danger btn-sm" onClick={() => removeItem(i)} style={{ padding: '4px 8px' }}><Trash2 size={14} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ marginTop: '16px', textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={async () => {
            const res = await fetch('/api/export/duty/excel', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ items, destination, currency: 'USD', ...result })
            });
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `duty_estimate.xlsx`;
            a.click();
          }} disabled={!result}>
            <Download size={16} /> Export Excel
          </button>
          <button className="btn btn-primary" onClick={handleEstimate} disabled={loading}>
            {loading ? 'Calculating...' : <><DollarSign size={16} /> Estimate Duties</>}
          </button>
        </div>
      </div>

      {result && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="grid-4 mb-24">
            {[
              { label: 'Subtotal Value', value: `$${result.subtotal_value?.toLocaleString()}`, color: 'var(--text-primary)' },
              { label: 'Total Duty', value: `$${result.total_duty?.toLocaleString()}`, color: 'var(--warning)' },
              { label: 'Total VAT', value: `$${result.total_vat?.toLocaleString()}`, color: 'var(--info)' },
              { label: 'Landed Cost', value: `$${result.total_landed_cost?.toLocaleString()}`, color: 'var(--accent-primary)' },
            ].map((s, i) => (
              <div key={i} className="glass-card text-center">
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>{s.label}</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: s.color }}>{s.value}</div>
              </div>
            ))}
          </div>

          <div className="grid-2 mb-24">
            <div className="glass-card-static">
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '16px' }}>Duty & VAT Breakdown</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData}>
                  <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: 'rgba(17,24,39,0.95)', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '0.8rem' }} />
                  <Bar dataKey="duty" name="Duty" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="vat" name="VAT" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-card-static">
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '16px' }}>Line Item Details</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {result.items?.map((it, i) => (
                  <div key={i} style={{ padding: '10px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-glass)', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '4px' }}>{it.description}</div>
                    <div className="flex justify-between text-xs text-muted">
                      <span>HS: {it.hs_code}</span>
                      <span>Duty: {it.duty_rate}% (${it.duty_amount})</span>
                      <span>VAT: {it.vat_rate}% (${it.vat_amount})</span>
                      <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>${it.total_landed}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
