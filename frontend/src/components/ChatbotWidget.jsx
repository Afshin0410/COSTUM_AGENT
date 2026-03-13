import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Bot, User, Loader2 } from 'lucide-react';
import { useDocument } from './DocumentContext';

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'model', content: 'Hello! I am ClearanceAI, your customs and trade compliance assistant. How can I help you today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { documentData } = useDocument();
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg = input.trim();
    setInput('');
    const newMessages = [...messages, { role: 'user', content: userMsg }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const payload = {
        message: userMsg,
        history: messages.map(m => ({ role: m.role, content: m.content })),
        context: documentData ? {
          document_type: documentData.document_type,
          exporter: documentData.exporter_name,
          importer: documentData.importer_name,
          items: documentData.items?.map(i => i.description).join(', '),
          total_value: documentData.total_value,
          destination: documentData.importer_country
        } : {}
      };

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const json = await res.json();
      
      if (json.success) {
        setMessages([...newMessages, { role: 'model', content: json.data.reply }]);
      } else {
        setMessages([...newMessages, { role: 'model', content: "Sorry, I couldn't process that right now. Please try again." }]);
      }
    } catch (err) {
      console.error('Chat error:', err);
      setMessages([...newMessages, { role: 'model', content: "A network error occurred. Please check your connection." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSend();
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="glass-card"
            style={{
              position: 'fixed',
              bottom: '85px',
              right: '24px',
              width: '380px',
              height: '520px',
              zIndex: 9999,
              display: 'flex',
              flexDirection: 'column',
              padding: '0',
              overflow: 'hidden',
              boxShadow: '0 8px 32px rgba(10, 14, 26, 0.8), 0 0 0 1px rgba(99, 102, 241, 0.2)'
            }}
          >
            {/* Header */}
            <div style={{ 
              padding: '16px 20px', 
              background: 'var(--accent-gradient)', 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              borderBottom: '1px solid rgba(255,255,255,0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Bot size={22} color="white" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem', color: 'white', fontWeight: 600 }}>ClearanceAI Agent</h3>
                  <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.8)' }}>
                    Gemini-powered Customs Expert
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                style={{ 
                  background: 'none', border: 'none', color: 'white', 
                  cursor: 'pointer', opacity: 0.8, display: 'flex' 
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Messages Area */}
            <div style={{ 
              flex: 1, 
              overflowY: 'auto', 
              padding: '20px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '16px',
              background: 'rgba(10, 14, 26, 0.5)'
            }}>
              {messages.map((msg, i) => (
                <div key={i} style={{ 
                  display: 'flex', 
                  gap: '12px',
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  flexDirection: msg.role === 'user' ? 'row-reverse' : 'row'
                }}>
                  <div style={{ 
                    width: '32px', height: '32px', borderRadius: '50%', 
                    background: msg.role === 'user' ? 'var(--bg-glass-strong)' : 'rgba(99, 102, 241, 0.2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    border: msg.role === 'model' ? '1px solid rgba(99,102,241,0.4)' : '1px solid var(--border-color)'
                  }}>
                    {msg.role === 'user' ? <User size={16} color="var(--text-secondary)" /> : <Bot size={16} color="var(--accent-tertiary)" />}
                  </div>
                  <div style={{ 
                    padding: '12px 14px', 
                    borderRadius: '16px',
                    borderTopRightRadius: msg.role === 'user' ? '4px' : '16px',
                    borderTopLeftRadius: msg.role === 'model' ? '4px' : '16px',
                    background: msg.role === 'user' ? 'var(--accent-gradient)' : 'var(--bg-glass)',
                    color: msg.role === 'user' ? '#fff' : 'var(--text-primary)',
                    fontSize: '0.85rem',
                    lineHeight: 1.5,
                    boxShadow: msg.role === 'user' ? '0 4px 12px rgba(99, 102, 241, 0.2)' : 'none',
                    border: msg.role === 'user' ? 'none' : '1px solid var(--border-color)',
                    whiteSpace: 'pre-wrap'
                  }}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div style={{ display: 'flex', gap: '12px', alignSelf: 'flex-start' }}>
                  <div style={{ 
                    width: '32px', height: '32px', borderRadius: '50%', 
                    background: 'rgba(99, 102, 241, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '1px solid rgba(99,102,241,0.4)'
                  }}>
                    <Bot size={16} color="var(--accent-tertiary)" />
                  </div>
                  <div style={{ padding: '12px 16px', borderRadius: '16px', background: 'var(--bg-glass)', display: 'flex', alignItems: 'center' }}>
                    <Loader2 size={16} className="spinner" style={{ border: 'none', animation: 'spin 1s linear infinite' }} color="var(--accent-primary)"/>
                    <span style={{ fontSize: '0.85rem', marginLeft: '8px', color: 'var(--text-muted)' }}>Thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div style={{ 
              padding: '16px', 
              borderTop: '1px solid var(--border-color)',
              background: 'var(--bg-secondary)',
              display: 'flex',
              gap: '8px'
            }}>
              <input 
                type="text" 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={documentData ? "Ask about your document..." : "Ask a customs question..."}
                style={{ 
                  flex: 1, 
                  background: 'var(--bg-input)', 
                  border: '1px solid var(--border-color)',
                  borderRadius: '24px',
                  padding: '10px 16px',
                  color: 'white',
                  outline: 'none',
                  fontSize: '0.85rem'
                }}
              />
              <button 
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                style={{ 
                  width: '40px', height: '40px', borderRadius: '50%', 
                  background: input.trim() ? 'var(--accent-gradient)' : 'var(--bg-glass-strong)',
                  border: 'none', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: input.trim() ? 'pointer' : 'not-allowed',
                  transition: 'all 0.2s',
                  opacity: isLoading || !input.trim() ? 0.6 : 1
                }}
              >
                <Send size={16} style={{ transform: 'translateX(-1px) translateY(1px)' }} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: 'var(--accent-gradient)',
          border: 'none',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          zIndex: 9999,
          boxShadow: '0 4px 20px rgba(99, 102, 241, 0.4)',
        }}
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
      </motion.button>
    </>
  );
}
