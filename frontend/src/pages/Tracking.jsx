import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  MapPin, Package, Truck, Ship, Plane, Anchor, ShieldCheck, CheckCircle2,
  AlertTriangle, Clock, ChevronRight, ArrowRight, Navigation, AlertOctagon, X
} from 'lucide-react';

const MODE_ICONS = { SEA: Ship, AIR: Plane };

const STATUS_COLORS = {
  booked: '#6366f1', picked_up: '#8b5cf6', in_transit_origin: '#3b82f6',
  customs_origin: '#f59e0b', departed_origin: '#06b6d4', in_transit_sea: '#0ea5e9',
  arrived_destination: '#10b981', customs_destination: '#f59e0b',
  out_for_delivery: '#22c55e', delivered: '#16a34a',
  delayed: '#ef4444', held_customs: '#ef4444',
};

const SEVERITY_STYLES = {
  critical: { bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)', color: '#ef4444', icon: AlertOctagon },
  warning: { bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)', color: '#f59e0b', icon: AlertTriangle },
  info: { bg: 'rgba(59,130,246,0.1)', border: 'rgba(59,130,246,0.3)', color: '#3b82f6', icon: Clock },
};

const formatDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const timeAgo = (iso) => {
  const diff = Date.now() - new Date(iso).getTime();
  const hrs = Math.floor(diff / 3600000);
  if (hrs < 1) return 'Just now';
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

export default function Tracking() {
  const [shipments, setShipments] = useState([]);
  const [stats, setStats] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/tracking').then(r => r.json()),
      fetch('/api/tracking-stats').then(r => r.json()),
    ]).then(([shipRes, statsRes]) => {
      if (shipRes.success) setShipments(shipRes.data);
      if (statsRes.success) setStats(statsRes.data);
    }).finally(() => setLoading(false));
  }, []);

  const openDetail = async (id) => {
    setSelectedId(id);
    setDetailLoading(true);
    const res = await fetch(`/api/tracking/${id}`);
    const json = await res.json();
    if (json.success) setDetail(json.data);
    setDetailLoading(false);
  };

  const closeDetail = () => { setSelectedId(null); setDetail(null); };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div className="spinner" style={{ width: '40px', height: '40px' }} />
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <h1 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Navigation size={28} /> Shipment Tracking
        </h1>
        <p>Real-time tracking, status updates, and delay alerts for all shipments</p>
      </div>

      {/* Stats */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px', marginBottom: '24px' }}>
          {[
            { label: 'Total', value: stats.total_shipments, color: 'var(--accent-primary)' },
            { label: 'In Transit', value: stats.in_transit, color: '#0ea5e9' },
            { label: 'At Customs', value: stats.at_customs, color: '#f59e0b' },
            { label: 'Delivered', value: stats.delivered, color: '#16a34a' },
            { label: 'Delayed', value: stats.delayed, color: '#ef4444' },
            { label: 'Critical', value: stats.critical_alerts, color: '#ef4444' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="glass-card-static" style={{ padding: '14px 16px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{s.label}</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: s.color, marginTop: '2px' }}>{s.value}</div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Shipment Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {shipments.map((s, i) => {
          const ModeIcon = MODE_ICONS[s.mode] || Package;
          const statusColor = STATUS_COLORS[s.status] || '#888';
          return (
            <motion.div key={s.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
              className="glass-card-static" style={{ cursor: 'pointer', transition: 'all 200ms ease', border: s.has_critical ? '1px solid rgba(239,68,68,0.3)' : undefined }}
              onClick={() => openDetail(s.id)}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateX(4px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'translateX(0)'}>
              <div style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', gap: '16px' }}>

                {/* Mode icon */}
                <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: `${statusColor}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <ModeIcon size={22} color={statusColor} />
                </div>

                {/* Route info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{s.id}</span>
                    <span style={{ fontSize: '0.68rem', padding: '2px 8px', borderRadius: '6px', background: `${statusColor}18`, color: statusColor, fontWeight: 600 }}>
                      {s.status_label}
                    </span>
                    {s.has_critical && <span style={{ fontSize: '0.62rem', padding: '2px 6px', borderRadius: '6px', background: 'rgba(239,68,68,0.12)', color: '#ef4444', fontWeight: 700 }}>⚠ CRITICAL</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <span>{s.origin.city}, {s.origin.country}</span>
                    <ArrowRight size={14} color="var(--text-muted)" />
                    <span>{s.destination.city}, {s.destination.country}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '14px', marginTop: '4px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    <span>{s.carrier_logo} {s.carrier}</span>
                    <span>{s.items_summary}</span>
                    <span>{s.currency} {s.value?.toLocaleString()}</span>
                  </div>
                </div>

                {/* ETA & delay */}
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  {s.eta ? (
                    <>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ETA</div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: s.delay_days > 0 ? '#f59e0b' : 'var(--text-primary)' }}>{formatDate(s.eta)}</div>
                      {s.delay_days > 0 && <div style={{ fontSize: '0.68rem', color: '#ef4444', fontWeight: 600 }}>+{s.delay_days}d delayed</div>}
                    </>
                  ) : s.status === 'delivered' ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#16a34a', fontWeight: 600, fontSize: '0.82rem' }}>
                      <CheckCircle2 size={16} /> Delivered
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.75rem', color: '#ef4444', fontWeight: 600 }}>ETA Pending</div>
                  )}
                </div>

                <ChevronRight size={18} color="var(--text-muted)" />
              </div>

              {/* Alert banner */}
              {s.alert_count > 0 && s.has_critical && (
                <div style={{ padding: '8px 22px 12px', borderTop: '1px solid rgba(239,68,68,0.15)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <AlertOctagon size={13} /> {s.alert_count} alert{s.alert_count > 1 ? 's' : ''} — Action required
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Detail Modal */}
      {selectedId && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'flex-end' }}>
          <motion.div initial={{ x: 400 }} animate={{ x: 0 }} transition={{ type: 'spring', damping: 30 }}
            style={{ width: '520px', height: '100vh', overflowY: 'auto', background: 'var(--bg-secondary)', borderLeft: '1px solid var(--border-color)', padding: '28px' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Shipment Details</h2>
              <button onClick={closeDetail} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={16} />
              </button>
            </div>

            {detailLoading ? (
              <div style={{ textAlign: 'center', padding: '40px' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
            ) : detail && (
              <>
                {/* Header */}
                <div className="glass-card-static" style={{ padding: '16px 20px', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                    <span style={{ fontSize: '1rem', fontWeight: 700 }}>{detail.id}</span>
                    <span style={{ fontSize: '0.7rem', padding: '3px 10px', borderRadius: '6px', background: `${detail.status_color}18`, color: detail.status_color, fontWeight: 600 }}>{detail.status_label}</span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {detail.origin.city}, {detail.origin.country} <ArrowRight size={14} /> {detail.destination.city}, {detail.destination.country}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px', fontSize: '0.75rem' }}>
                    <div><span style={{ color: 'var(--text-muted)' }}>Carrier:</span> {detail.carrier_logo} {detail.carrier}</div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Mode:</span> {detail.mode}</div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Tracking #:</span> {detail.tracking_number}</div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Incoterm:</span> {detail.incoterm}</div>
                    {detail.vessel_name && <div><span style={{ color: 'var(--text-muted)' }}>Vessel:</span> {detail.vessel_name}</div>}
                    <div><span style={{ color: 'var(--text-muted)' }}>Value:</span> {detail.currency} {detail.value?.toLocaleString()}</div>
                    {detail.container_numbers?.length > 0 && <div style={{ gridColumn: '1/-1' }}><span style={{ color: 'var(--text-muted)' }}>Containers:</span> {detail.container_numbers.join(', ')}</div>}
                  </div>
                </div>

                {/* Alerts */}
                {detail.alerts?.length > 0 && (
                  <div style={{ marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {detail.alerts.map((alert, i) => {
                      const sev = SEVERITY_STYLES[alert.severity] || SEVERITY_STYLES.info;
                      const SevIcon = sev.icon;
                      return (
                        <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                          style={{ padding: '12px 16px', borderRadius: '10px', background: sev.bg, border: `1px solid ${sev.border}`, display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                          <SevIcon size={16} color={sev.color} style={{ marginTop: '1px', flexShrink: 0 }} />
                          <div>
                            <div style={{ fontSize: '0.78rem', color: sev.color, fontWeight: 600 }}>{alert.message}</div>
                            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '3px' }}>{timeAgo(alert.timestamp)}</div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                {/* Timeline */}
                <h3 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={16} /> Tracking Timeline
                </h3>
                <div style={{ position: 'relative', paddingLeft: '24px' }}>
                  {/* Vertical line */}
                  <div style={{ position: 'absolute', left: '7px', top: '8px', bottom: '8px', width: '2px', background: 'var(--border-color)' }} />

                  {detail.timeline?.slice().reverse().map((event, i) => {
                    const evColor = STATUS_COLORS[event.status] || '#888';
                    const isFirst = i === 0;
                    return (
                      <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                        style={{ position: 'relative', marginBottom: '16px', paddingLeft: '16px' }}>
                        {/* Dot */}
                        <div style={{
                          position: 'absolute', left: '-20px', top: '4px',
                          width: isFirst ? '14px' : '10px', height: isFirst ? '14px' : '10px',
                          borderRadius: '50%', background: evColor,
                          border: isFirst ? '3px solid rgba(255,255,255,0.1)' : 'none',
                          boxShadow: isFirst ? `0 0 10px ${evColor}40` : 'none',
                        }} />
                        <div style={{ fontSize: '0.78rem', fontWeight: isFirst ? 700 : 500, color: isFirst ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                          {event.detail}
                        </div>
                        <div style={{ display: 'flex', gap: '10px', marginTop: '3px', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                          <span>📍 {event.location}</span>
                          <span>{formatDate(event.timestamp)}</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </>
            )}
          </motion.div>
          {/* Click outside to close */}
          <div onClick={closeDetail} style={{ flex: 1 }} />
        </motion.div>
      )}
    </div>
  );
}
