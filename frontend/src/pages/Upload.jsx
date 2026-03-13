import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Package, DollarSign, MapPin, Weight, Languages, ArrowRight, Globe } from 'lucide-react';
import FileUploader from '../components/FileUploader';
import { useDocument } from '../components/DocumentContext';

// Language code → flag emoji
const FLAG_MAP = {
  zh: '🇨🇳', de: '🇩🇪', ja: '🇯🇵', ko: '🇰🇷', fr: '🇫🇷', es: '🇪🇸',
  ar: '🇸🇦', ru: '🇷🇺', pt: '🇧🇷', it: '🇮🇹', nl: '🇳🇱', en: '🇺🇸',
  tr: '🇹🇷', hi: '🇮🇳', th: '🇹🇭', vi: '🇻🇳', id: '🇮🇩', pl: '🇵🇱',
};

export default function Upload() {
  const [loading, setLoading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [extractedData, setExtractedData] = useState(null);
  const [activeTranslationTab, setActiveTranslationTab] = useState('side-by-side');
  const { saveDocument } = useDocument();

  const handleFileSelect = async (files) => {
    if (!files || files.length === 0) {
      setUploadedFile(null);
      setExtractedData(null);
      return;
    }

    setLoading(true);
    const formData = new FormData();
    files.forEach(f => formData.append('files', f));

    try {
      const res = await fetch('/api/upload-batch', { method: 'POST', body: formData });
      const json = await res.json();
      if (json.success) {
        setUploadedFile(files.length > 1 ? `${files.length} files` : files[0].name);
        setExtractedData(json.data); // this is now an array
        saveDocument(json.data);
      }
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setLoading(false);
    }
  };

  // Batch calculations
  const docs = Array.isArray(extractedData) ? extractedData : (extractedData ? [extractedData] : []);
  const d = docs.length > 0 ? docs[0] : null; 
  const isBatch = docs.length > 1;
  const totalInvoices = docs.length;
  const totalItemsCount = docs.reduce((acc, doc) => acc + (doc.items?.length || 0), 0);
  const combinedTotalValue = docs.reduce((acc, doc) => acc + (doc.total_value || 0), 0);
  const combinedTotalWeight = docs.reduce((acc, doc) => acc + (doc.total_weight_kg || 0), 0);
  const isTranslated = docs.some(doc => doc.is_translated);
  const langFlag = FLAG_MAP[d?.detected_language] || '🌐';

  return (
    <div>
      <div className="page-header">
        <h1>Document Upload & Batch Extraction</h1>
        <p>Upload single or multiple shipping documents for AI-powered OCR extraction</p>
      </div>

      <FileUploader onFileSelect={handleFileSelect} loading={loading} uploadedFile={uploadedFile} />

      {docs.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: '24px' }}>

          {/* ═══ Batch Summary ═══ */}
          {isBatch && (
            <div className="glass-card mb-24" style={{ 
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05), rgba(59, 130, 246, 0.05))',
              borderColor: 'rgba(16, 185, 129, 0.2)' 
            }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Package size={20} color="var(--success)" /> Batch Summary
              </h3>
              <div className="grid-4">
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Documents</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{totalInvoices}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Total Line Items</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{totalItemsCount}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Combined Total Value</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                    ${combinedTotalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Combined Weight</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{combinedTotalWeight.toLocaleString()} kg</div>
                </div>
              </div>
            </div>
          )}

          {/* ═══ Document Iteration (Shows first document layout but iteratively) ═══ */}
          {docs.map((doc, docIdx) => {
            const docTranslated = doc.is_translated;
            const docLangFlag = FLAG_MAP[doc.detected_language] || '🌐';
            
            return (
              <div key={docIdx} style={{ marginBottom: docIdx < docs.length - 1 ? '40px' : '0' }}>
                {isBatch && (
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '16px', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                    Document {docIdx + 1}: <span style={{ color: 'var(--text-muted)' }}>{doc.source_filename || doc.invoice_number || 'Unknown'}</span>
                  </h3>
                )}

                {/* ═══ Language Badge ═══ */}
                {docTranslated && (
                  <div
                    className="glass-card-static mb-16"
                    style={{
                      padding: '12px 20px',
                      background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(139,92,246,0.06))',
                      border: '1px solid rgba(99,102,241,0.2)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: '8px',
                        padding: '4px 12px', borderRadius: '20px',
                        background: 'rgba(99,102,241,0.15)',
                        border: '1px solid rgba(99,102,241,0.25)',
                      }}>
                        <Languages size={14} color="var(--accent-primary)" />
                        <span style={{ fontWeight: 700, fontSize: '0.8rem' }}>Auto-Translated</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
                        <span style={{ fontSize: '1.1rem' }}>{docLangFlag}</span>
                        <span style={{ fontWeight: 600 }}>{doc.detected_language_name}</span>
                        <ArrowRight size={14} color="var(--accent-primary)" />
                        <span style={{ fontSize: '1.1rem' }}>🇺🇸</span>
                        <span style={{ fontWeight: 600 }}>English</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* ═══ Document Info + Parties ═══ */}
                <div className="grid-2 mb-16">
                  <div className="glass-card-static">
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <FileText size={16} color="var(--accent-primary)" /> Document Info
                    </h3>
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {[
                        ['Document Type', doc.document_type?.replace('_', ' ').toUpperCase()],
                        ['Invoice #', doc.invoice_number],
                        ['Date', doc.invoice_date],
                        ['Incoterm', doc.incoterm],
                        ['Currency', doc.currency],
                      ].map(([lbl, val], i) => (
                        <div key={i} className="flex justify-between" style={{ padding: '6px 0', borderBottom: '1px solid var(--border-color)' }}>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{lbl}</span>
                          <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>{val || '-'}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="glass-card-static">
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MapPin size={16} color="var(--accent-secondary)" /> Parties
                    </h3>
                    <div style={{ marginBottom: '12px' }}>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Exporter / Seller</div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{doc.exporter_name}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>{doc.exporter_address}</div>
                      <span className="badge badge-neutral" style={{ marginTop: '4px' }}>{doc.exporter_country}</span>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Importer / Buyer</div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{doc.importer_name}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>{doc.importer_address}</div>
                      <span className="badge badge-neutral" style={{ marginTop: '4px' }}>{doc.importer_country}</span>
                    </div>
                  </div>
                </div>

                {/* ═══ Line Items ═══ */}
                <div className="glass-card-static mb-16">
                  <div className="flex items-center justify-between mb-12">
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Package size={16} color="var(--accent-primary)" /> Extracted Line Items
                    </h3>
                    <span className="badge badge-info">{doc.items?.length || 0} items</span>
                  </div>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th style={{ padding: '8px' }}>#</th>
                        <th style={{ padding: '8px' }}>Description {docTranslated && '(English)'}</th>
                        <th style={{ padding: '8px' }}>Qty</th>
                        <th style={{ padding: '8px' }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {doc.items?.map((item, i) => (
                        <tr key={i}>
                          <td style={{ padding: '8px' }}><span className="font-mono text-xs">{item.item_number}</span></td>
                          <td style={{ padding: '8px', maxWidth: '300px' }}>
                            <div style={{ fontSize: '0.85rem' }}>{item.description}</div>
                            {docTranslated && (
                              <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', fontStyle: 'italic', marginTop: '2px' }}>
                                {item.description_original || item.description}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '8px' }} className="font-mono">{item.quantity} {item.unit}</td>
                          <td style={{ padding: '8px' }} className="font-mono font-bold">${item.total_value?.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* ═══ Confidence ═══ */}
                <div className="glass-card-static" style={{ padding: '16px' }}>
                  <div className="flex items-center gap-12">
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: doc.confidence > 0.9 ? 'var(--success)' : 'var(--warning)' }}>
                      {(doc.confidence * 100).toFixed(1)}%
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      Extraction confidence score
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}
