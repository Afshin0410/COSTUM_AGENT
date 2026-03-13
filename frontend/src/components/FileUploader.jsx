import React, { useRef, useState } from 'react';
import { Upload, FileText, CheckCircle } from 'lucide-react';

export default function FileUploader({ onFileSelect, loading = false, uploadedFile = null }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) onFileSelect(files);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleClick = () => {
    if (!loading) inputRef.current?.click();
  };

  const handleChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) onFileSelect(files);
  };

  if (uploadedFile) {
    const isBatch = Array.isArray(uploadedFile) || uploadedFile.includes(" files");
    const displayLabel = isBatch ? uploadedFile : uploadedFile;
    
    return (
      <div className="glass-card" style={{ textAlign: 'center', padding: '32px' }}>
        <CheckCircle size={40} color="var(--success)" style={{ marginBottom: '12px' }} />
        <h3 style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>
          {isBatch ? 'Batch Upload Successful' : 'File Uploaded Successfully'}
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
          <FileText size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
          {displayLabel}
        </p>
        <button className="btn btn-secondary" style={{ marginTop: '16px' }} onClick={() => { onFileSelect(null); }}>
          Upload New Document(s)
        </button>
      </div>
    );
  }

  return (
    <div
      className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
      onClick={handleClick}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,.xlsx,.csv,.txt"
        onChange={handleChange}
        style={{ display: 'none' }}
      />
      {loading ? (
        <>
          <div className="spinner" style={{ margin: '0 auto 16px' }} />
          <h3>Processing Document...</h3>
          <p>Running AI extraction pipeline</p>
        </>
      ) : (
        <>
          <div className="upload-icon">
            <Upload size={28} />
          </div>
          <h3>Drop shipping documents here</h3>
          <p>or click to browse · Supports batch upload (up to 20 files)</p>
          <p style={{ marginTop: '12px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Commercial Invoices · Packing Lists · Certificates of Origin
          </p>
        </>
      )}
    </div>
  );
}
