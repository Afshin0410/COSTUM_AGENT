import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  History, Search, Filter, Upload, Tags, ShieldCheck, FileText,
  AlertTriangle, Calculator, Leaf, Lock, ChevronLeft, ChevronRight,
  CheckCircle2, XCircle, AlertCircle, Clock, User, Download
} from 'lucide-react';

const CATEGORY_ICONS = {
  upload: Upload, classification: Tags, validation: ShieldCheck,
  declaration: FileText, sanctions: AlertTriangle, duty: Calculator,
  carbon: Leaf, auth: Lock,
};

const STATUS_STYLES = {
  success: { color: 'var(--success)', bg: 'rgba(16,185,129,0.08)', icon: CheckCircle2, label: 'Success' },
  error: { color: 'var(--error)', bg: 'rgba(239,68,68,0.08)', icon: XCircle, label: 'Error' },
  warning: { color: 'var(--warning)', bg: 'rgba(245,158,11,0.08)', icon: AlertCircle, label: 'Warning' },
};

const ACTION_LABELS = {
  document_uploaded: 'Document Uploaded',
  hs_classified: 'HS Code Classified',
  validation_run: 'Validation Executed',
  declaration_generated: 'Declaration Generated',
  sanctions_screened: 'Sanctions Screening',
  duty_estimated: 'Duty Estimated',
  carbon_calculated: 'Carbon Calculated',
  user_login: 'User Login',
  user_logout: 'User Logout',
};

export default function AuditHistory() {
  const [entries, setEntries] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const limit = 20;

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit, offset: page * limit });
      if (selectedCategory) params.set('category', selectedCategory);
      if (selectedStatus) params.set('status', selectedStatus);
      if (searchTerm) params.set('search', searchTerm);
      const res = await fetch(`/api/audit/history?${params}`);
      const json = await res.json();
      if (json.success) {
        setEntries(json.data.entries);
        setTotal(json.data.total);
      }
    } catch (err) {
      console.error('Failed to load audit history:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/audit/stats');
      const json = await res.json();
      if (json.success) setStats(json.data);
    } catch (err) { /* ignore */ }
  };

  useEffect(() => { fetchHistory(); }, [page, selectedCategory, selectedStatus]);
  useEffect(() => { fetchStats(); }, []);
  useEffect(() => {
    const timer = setTimeout(fetchHistory, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const totalPages = Math.ceil(total / limit);

  const formatTime = (ts) => {
    const d = new Date(ts);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDays = Math.floor(diffHr / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTimeFull = (ts) => new Date(ts).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });

  const categories = ['upload', 'classification', 'validation', 'declaration', 'sanctions', 'duty', 'carbon', 'auth'];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <History size={28} /> Audit Trail & History
          </h1>
          <p>Complete log of all system actions for compliance tracking and accountability</p>
        </div>
        <button className="btn btn-secondary" onClick={async () => {
          const params = new URLSearchParams();
          if (selectedCategory) params.set('category', selectedCategory);
          if (selectedStatus) params.set('status', selectedStatus);
          if (searchTerm) params.set('search', searchTerm);
          const res = await fetch(`/api/export/audit/excel?${params}`);
          const blob = await res.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `audit_history.xlsx`;
          a.click();
        }}>
          <Download size={16} /> Export to Excel
        </button>
      </div>

      {/* Stats Overview */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
          {[
            { label: 'Total Actions', value: stats.total_actions, color: 'var(--accent-primary)' },
            { label: 'Successful', value: stats.by_status?.success || 0, color: 'var(--success)' },
            { label: 'Warnings', value: stats.by_status?.warning || 0, color: 'var(--warning)' },
            { label: 'Errors', value: stats.by_status?.error || 0, color: 'var(--error)' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card-static" style={{ padding: '16px 20px' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{s.label}</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: s.color, marginTop: '4px' }}>{s.value}</div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="glass-card-static mb-24" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: '1 1 250px' }}>
            <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text" placeholder="Search actions, users, details..."
              value={searchTerm} onChange={e => { setSearchTerm(e.target.value); setPage(0); }}
              style={{
                width: '100%', padding: '8px 12px 8px 36px', borderRadius: '8px',
                border: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.03)',
                color: 'var(--text-primary)', fontSize: '0.82rem', outline: 'none',
              }}
            />
          </div>

          {/* Category filter */}
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            <button onClick={() => { setSelectedCategory(''); setPage(0); }} style={{
              padding: '6px 12px', borderRadius: '6px', border: '1px solid var(--border-color)',
              background: !selectedCategory ? 'var(--accent-primary)' : 'transparent',
              color: !selectedCategory ? 'white' : 'var(--text-muted)',
              cursor: 'pointer', fontSize: '0.72rem', fontWeight: 600,
            }}>All</button>
            {categories.map(cat => {
              const Icon = CATEGORY_ICONS[cat] || Filter;
              return (
                <button key={cat} onClick={() => { setSelectedCategory(cat === selectedCategory ? '' : cat); setPage(0); }} style={{
                  padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--border-color)',
                  background: selectedCategory === cat ? 'var(--accent-primary)' : 'transparent',
                  color: selectedCategory === cat ? 'white' : 'var(--text-muted)',
                  cursor: 'pointer', fontSize: '0.72rem', fontWeight: 600,
                  display: 'flex', alignItems: 'center', gap: '4px',
                }}>
                  <Icon size={12} /> {cat}
                </button>
              );
            })}
          </div>

          {/* Status filter */}
          <select value={selectedStatus} onChange={e => { setSelectedStatus(e.target.value); setPage(0); }} style={{
            padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-color)',
            background: 'rgba(255,255,255,0.03)', color: 'var(--text-primary)', fontSize: '0.82rem',
          }}>
            <option value="">All Statuses</option>
            <option value="success">✅ Success</option>
            <option value="warning">⚠️ Warning</option>
            <option value="error">❌ Error</option>
          </select>
        </div>
      </div>

      {/* Entries list */}
      <div className="glass-card-static">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <div className="spinner" style={{ margin: '0 auto' }} />
            <div style={{ marginTop: '12px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>Loading audit trail...</div>
          </div>
        ) : entries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <History size={40} color="var(--text-muted)" style={{ marginBottom: '12px', opacity: 0.4 }} />
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No audit entries found</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '4px' }}>
              Actions will appear here as you use the system
            </div>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {entries.map((entry, i) => {
                const CatIcon = CATEGORY_ICONS[entry.category] || Filter;
                const statusStyle = STATUS_STYLES[entry.status] || STATUS_STYLES.success;
                const StatusIcon = statusStyle.icon;
                return (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.02 }}
                    style={{
                      padding: '14px 20px',
                      borderBottom: i < entries.length - 1 ? '1px solid var(--border-color)' : 'none',
                      display: 'flex', alignItems: 'center', gap: '14px',
                      transition: 'background 200ms ease',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    {/* Category icon */}
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '10px',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: statusStyle.bg, flexShrink: 0,
                    }}>
                      <CatIcon size={16} color={statusStyle.color} />
                    </div>

                    {/* Main content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                          {ACTION_LABELS[entry.action] || entry.action.replace(/_/g, ' ')}
                        </span>
                        <span className="badge" style={{
                          fontSize: '0.6rem', padding: '2px 6px',
                          background: statusStyle.bg, color: statusStyle.color, border: 'none',
                        }}>
                          {statusStyle.label}
                        </span>
                      </div>

                      {/* Details row */}
                      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {entry.entity_id && (
                          <span>📋 {entry.entity_id}</span>
                        )}
                        {entry.details?.filename && (
                          <span>📁 {entry.details.filename}</span>
                        )}
                        {entry.details?.top_code && entry.details.top_code !== 'none' && (
                          <span>🏷️ HS {entry.details.top_code} ({entry.details.confidence}%)</span>
                        )}
                        {entry.details?.description && (
                          <span style={{ maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {entry.details.description}
                          </span>
                        )}
                        {entry.details?.language && entry.details.language !== 'English' && (
                          <span>🌐 {entry.details.language}</span>
                        )}
                        {entry.details?.flagged === true && (
                          <span style={{ color: 'var(--error)' }}>🚨 Sanctions flagged</span>
                        )}
                      </div>
                    </div>

                    {/* User */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      <User size={13} color="var(--text-muted)" />
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {entry.user_name || entry.user_email}
                      </span>
                    </div>

                    {/* Timestamp */}
                    <div style={{ textAlign: 'right', flexShrink: 0, minWidth: '80px' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                        {formatTime(entry.timestamp)}
                      </div>
                      <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>
                        {formatTimeFull(entry.timestamp)}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{
                padding: '14px 20px', borderTop: '1px solid var(--border-color)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Showing {page * limit + 1}–{Math.min((page + 1) * limit, total)} of {total} entries
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                    style={{
                      padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--border-color)',
                      background: 'transparent', color: page === 0 ? 'var(--text-muted)' : 'var(--text-primary)',
                      cursor: page === 0 ? 'default' : 'pointer', fontSize: '0.75rem',
                      display: 'flex', alignItems: 'center', gap: '4px', opacity: page === 0 ? 0.4 : 1,
                    }}
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>
                  <span style={{ padding: '6px 12px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {page + 1} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                    style={{
                      padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--border-color)',
                      background: 'transparent', color: page >= totalPages - 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                      cursor: page >= totalPages - 1 ? 'default' : 'pointer', fontSize: '0.75rem',
                      display: 'flex', alignItems: 'center', gap: '4px', opacity: page >= totalPages - 1 ? 0.4 : 1,
                    }}
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
