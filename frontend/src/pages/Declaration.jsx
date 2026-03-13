import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Code2, FileJson, Upload, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDocument } from '../components/DocumentContext';
import NoDocument from '../components/NoDocument';

export default function Declaration() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('json');
  const { documentList, getDocumentPayload, saveDeclaration } = useDocument();
  const navigate = useNavigate();

  if (!documentList || documentList.length === 0) {
    return <NoDocument title="Declaration Generator" />;
  }

  const [payload, setPayload] = useState(getDocumentPayload());
  const [payloadText, setPayloadText] = useState(() => JSON.stringify(getDocumentPayload(), null, 2));

  useEffect(() => {
    const p = getDocumentPayload();
    if (p) {
      setPayload(p);
      setPayloadText(JSON.stringify(p, null, 2));
    }
  }, [documentList, getDocumentPayload]);

  const [generatedJsonText, setGeneratedJsonText] = useState("");
  const [generatedXmlText, setGeneratedXmlText] = useState("");

  const handleGenerate = async () => {
    setLoading(true);
    let parsedPayload;
    try {
      parsedPayload = JSON.parse(payloadText);
    } catch (e) {
      alert("Invalid JSON format in Source Shipment Data");
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/generate-declaration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsedPayload),
      });
      const json = await res.json();
      if (json.success) {
        setResult(json.data);
        setGeneratedJsonText(JSON.stringify(json.data.json, null, 2));
        setGeneratedXmlText(json.data.xml);
        saveDeclaration(json.data);
      }
    } catch (err) {
      console.error('Generation failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const downloadSourceAsXml = () => {
    try {
      const obj = JSON.parse(payloadText);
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
      handleDownload(xml, 'source_shipment.xml', 'application/xml');
    } catch (e) {
      alert("Invalid JSON format. Cannot convert to XML.");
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

  return (
    <div>
      <div className="page-header">
        <h1>Declaration Generator</h1>
        <p>Generate standardized customs declaration documents in JSON and XML formats</p>
      </div>

      <div className="glass-card-static mb-24">
        <div className="flex items-center justify-between mb-16">
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={18} color="var(--accent-primary)" /> Source Shipment Data
          </h3>
          <div className="flex gap-8">
            <button className="btn btn-secondary btn-sm" onClick={() => handleDownload(payloadText, 'source_shipment.json', 'application/json')}>
              <FileJson size={14} /> Download JSON
            </button>
            <button className="btn btn-secondary btn-sm" onClick={downloadSourceAsXml}>
              <Code2 size={14} /> Download XML
            </button>
            <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>
              {loading ? <><div className="spinner" style={{ width: '16px', height: '16px' }} /> Generating...</> : <><FileText size={16} /> Generate Declaration</>}
            </button>
          </div>
        </div>
        <textarea 
          className="code-block textarea" 
          value={payloadText}
          onChange={(e) => setPayloadText(e.target.value)}
          style={{ width: '100%', minHeight: '180px', resize: 'vertical', display: 'block' }}
          spellCheck="false"
        />
      </div>

      {result && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="glass-card-static">
            <div className="flex items-center justify-between mb-16">
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Generated Declaration</h3>
              <div className="flex gap-8">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleDownload(generatedJsonText, `${result.json?.declaration_id || 'declaration'}.json`, 'application/json')}
                >
                  <FileJson size={14} /> Download JSON
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleDownload(generatedXmlText, `${result.json?.declaration_id || 'declaration'}.xml`, 'application/xml')}
                >
                  <Code2 size={14} /> Download XML
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={async () => {
                    const res = await fetch('/api/export/declaration/pdf', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(result.json)
                    });
                    const blob = await res.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${result.json?.declaration_id || 'declaration'}.pdf`;
                    a.click();
                  }}
                >
                  <Download size={14} /> Download PDF
                </button>
              </div>
            </div>

            <div className="flex items-center gap-16 mb-16" style={{ flexWrap: 'wrap' }}>
              <div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Declaration ID</span>
                <div className="font-mono" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>{result.json?.declaration_id}</div>
              </div>
              <div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Date</span>
                <div style={{ fontWeight: 600 }}>{result.json?.declaration_date}</div>
              </div>
              <div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Status</span>
                <span className="badge badge-warning" style={{ marginLeft: '4px' }}>{result.json?.status}</span>
              </div>
              <div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Route</span>
                <div style={{ fontWeight: 600 }}>{result.json?.origin_country} → {result.json?.destination_country}</div>
              </div>
              <div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Transport</span>
                <div style={{ fontWeight: 600 }}>{result.json?.transport_mode}</div>
              </div>
            </div>

            <div className="tabs">
              <button className={`tab ${activeTab === 'json' ? 'active' : ''}`} onClick={() => setActiveTab('json')}>
                <FileJson size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} /> JSON
              </button>
              <button className={`tab ${activeTab === 'xml' ? 'active' : ''}`} onClick={() => setActiveTab('xml')}>
                <Code2 size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} /> XML
              </button>
              <button className={`tab ${activeTab === 'preview' ? 'active' : ''}`} onClick={() => setActiveTab('preview')}>
                <FileText size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} /> Preview
              </button>
            </div>

            {activeTab === 'json' && (
              <textarea 
                className="code-block textarea" 
                value={generatedJsonText}
                onChange={(e) => setGeneratedJsonText(e.target.value)}
                style={{ width: '100%', minHeight: '300px', resize: 'vertical', display: 'block' }}
                spellCheck="false"
              />
            )}

            {activeTab === 'xml' && (
              <textarea 
                className="code-block textarea" 
                value={generatedXmlText}
                onChange={(e) => setGeneratedXmlText(e.target.value)}
                style={{ width: '100%', minHeight: '300px', resize: 'vertical', display: 'block' }}
                spellCheck="false"
              />
            )}

            {activeTab === 'preview' && (
              <div style={{ padding: '20px' }}>
                <div style={{ textAlign: 'center', marginBottom: '24px', paddingBottom: '16px', borderBottom: '2px solid var(--border-color)' }}>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--accent-primary)' }}>CUSTOMS DECLARATION</h2>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{result.json?.declaration_id}</div>
                </div>
                <div className="grid-2" style={{ gap: '24px', marginBottom: '24px' }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Exporter</div>
                    <div style={{ fontWeight: 600 }}>{result.json?.exporter?.name}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{result.json?.exporter?.address}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Importer</div>
                    <div style={{ fontWeight: 600 }}>{result.json?.importer?.name}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{result.json?.importer?.address}</div>
                  </div>
                </div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th><th>Description</th><th>Qty</th><th>Value</th><th>Weight</th><th>Origin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.json?.items?.map((item, i) => (
                      <tr key={i}>
                        <td>{item.item_number}</td>
                        <td>{item.description}</td>
                        <td className="font-mono">{item.quantity} {item.unit}</td>
                        <td className="font-mono">${item.total_value?.toLocaleString()}</td>
                        <td className="font-mono">{item.weight_kg} kg</td>
                        <td><span className="badge badge-neutral">{item.origin_country}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ marginTop: '20px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {result.json?.declarations?.map((d, i) => (
                    <div key={i} style={{ marginBottom: '4px' }}>• {d}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
