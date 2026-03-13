import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Target, Clock, Shield, TrendingUp, Activity } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import StatsCard from '../components/StatsCard';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/analytics')
      .then(r => r.json())
      .then(res => { setData(res.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="empty-state">
        <div className="spinner" style={{ margin: '0 auto' }} />
        <h3 style={{ marginTop: '16px' }}>Loading Dashboard...</h3>
      </div>
    );
  }

  if (!data) {
    return <div className="empty-state"><h3>Could not load analytics data</h3><p>Make sure the backend is running on port 8000</p></div>;
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
      return (
        <div style={{ background: 'rgba(17,24,39,0.95)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '10px 14px', fontSize: '0.8rem' }}>
          <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>{label}</div>
          {payload.map((p, i) => (
            <div key={i} style={{ color: p.color, fontWeight: 600 }}>{p.name}: {p.value}</div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div>
      <div className="page-header">
        <h1>Analytics Dashboard</h1>
        <p>Real-time overview of customs declaration operations and AI performance</p>
      </div>

      <div className="grid-4 mb-24">
        <StatsCard icon={BarChart3} label="Total Declarations" value={data.total_declarations?.toLocaleString()} trend={12} trendLabel="vs last month" color="#6366f1" />
        <StatsCard icon={Target} label="AI Accuracy Rate" value={`${data.accuracy_rate}%`} trend={3.2} trendLabel="improving" color="#10b981" />
        <StatsCard icon={Clock} label="Avg Clearance Time" value={`${data.avg_clearance_hours}h`} trend={-18} trendLabel="faster than before" color="#f59e0b" />
        <StatsCard icon={Shield} label="Compliance Score" value={`${data.compliance_score}%`} trend={1.5} trendLabel="above target" color="#8b5cf6" />
      </div>

      <div className="grid-2 mb-24">
        <motion.div className="glass-card-static" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="flex items-center gap-8 mb-16">
            <TrendingUp size={18} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Declaration Volume Trends</h3>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={data.monthly_trend}>
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="declarations" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: '#6366f1', r: 4 }} name="Declarations" />
              <Line type="monotone" dataKey="accuracy" stroke="#10b981" strokeWidth={2} dot={false} name="Accuracy %" />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div className="glass-card-static" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="flex items-center gap-8 mb-16">
            <Activity size={18} color="var(--accent-secondary)" />
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>HS Code Distribution</h3>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={data.hs_distribution}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                dataKey="count"
                nameKey="category"
                stroke="none"
              >
                {data.hs_distribution.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginTop: '8px' }}>
            {data.hs_distribution.map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: item.color }} />
                {item.category}
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <motion.div className="glass-card-static" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '16px' }}>Recent Activity</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Type</th>
              <th>Shipment</th>
              <th>Status</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {data.recent_activity.map((a, i) => (
              <tr key={i}>
                <td><span className="font-mono text-xs" style={{ color: 'var(--accent-primary)' }}>{a.id}</span></td>
                <td>{a.type}</td>
                <td style={{ color: 'var(--text-secondary)' }}>{a.shipment}</td>
                <td>
                  <span className={`badge ${a.status === 'cleared' ? 'badge-success' : a.status === 'flagged' ? 'badge-error' : a.status === 'error' ? 'badge-error' : 'badge-warning'}`}>
                    {a.status.replace('_', ' ')}
                  </span>
                </td>
                <td style={{ color: 'var(--text-muted)' }}>{a.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </motion.div>
    </div>
  );
}
