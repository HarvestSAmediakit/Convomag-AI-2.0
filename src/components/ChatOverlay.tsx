import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function ChatOverlay({ magazineId }: { magazineId?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{sender: 'bot'|'user', text: string}[]>([
    { sender: 'bot', text: 'Welcome to ConvoMag AI Assistant! Ready to analyze layouts, retrieve real-time facts, or discuss this document. How can I help you today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;
    
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ message: userMsg, magazineId })
      });
      if (!res.ok) {
         setMessages(prev => [...prev, { sender: 'bot', text: 'Sorry, I encountered an error connecting to the AI knowledge base.' }]);
         setIsLoading(false);
         return;
      }
      
      const text = await res.text();
      const lines = text.split('\n');
      let fullResponse = "";
      for (const line of lines) {
         if (line.startsWith('data: ')) {
           const json = line.slice(6);
           if (json === '[DONE]') break;
           try {
             const parsed = JSON.parse(json);
             fullResponse += parsed.text || "";
           } catch(e) {}
         }
      }
      setMessages(prev => [...prev, { sender: 'bot', text: fullResponse || "Thinking process completed." }]);
    } catch(err) {
      setMessages(prev => [...prev, { sender: 'bot', text: 'Connection failed.' }]);
    }
    setIsLoading(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end font-sans">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 40 }}
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
            className="bg-navy-950/95 backdrop-blur-2xl rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 w-80 sm:w-96 h-[500px] mb-4 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-azure-600/20 to-indigo-600/20 px-6 py-4 border-b border-white/5 flex justify-between items-center">
              <div>
                <h3 className="font-display font-black text-white text-base tracking-tight flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-azure-500 animate-pulse"></span>
                  ConvoMag Assistant
                </h3>
                <p className="text-slate-400 text-xs text-left">Cognitive grounding node active</p>
              </div>
              <button 
                onClick={() => setIsOpen(false)} 
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                id="close-chat-overlay"
              >
                <X size={18} />
              </button>
            </div>
            
            {/* Message Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-navy-950/40">
              {messages.map((msg, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={i} 
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed ${
                    msg.sender === 'user' 
                      ? 'bg-gradient-to-br from-azure-600 to-indigo-600 text-white rounded-tr-sm shadow-[0_4px_12px_rgba(59,130,246,0.25)]' 
                      : 'bg-white/5 border border-white/10 text-slate-200 rounded-tl-sm backdrop-blur-md'
                  }`}>
                    {msg.text}
                  </div>
                </motion.div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white/5 border border-white/5 rounded-2xl rounded-tl-sm p-4 flex gap-1.5 items-center">
                     <span className="animate-bounce w-2 h-2 bg-azure-400 rounded-full"></span>
                     <span className="animate-bounce w-2 h-2 bg-azure-400 rounded-full [animation-delay:0.2s]"></span>
                     <span className="animate-bounce w-2 h-2 bg-azure-400 rounded-full [animation-delay:0.4s]"></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSend} className="p-4 bg-navy-900/60 border-t border-white/5 flex gap-2">
              <input 
                type="text" 
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Ask intelligence agent..."
                className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl outline-none focus:ring-2 focus:ring-azure-500/20 focus:border-azure-500 transition-all text-sm text-slate-100 placeholder:text-slate-500"
              />
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="submit" 
                disabled={!input.trim() || isLoading}
                className="bg-azure-600 hover:bg-azure-500 disabled:opacity-30 disabled:scale-100 text-white w-11 h-11 rounded-xl flex items-center justify-center transition-all shadow-lg shadow-azure-600/20"
                id="send-chat-message"
              >
                <Send size={18} />
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
      
      {!isOpen && (
        <motion.button 
          whileHover={{ scale: 1.1, rotate: 5 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsOpen(true)}
          className="bg-gradient-to-tr from-azure-500 to-indigo-600 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-2xl shadow-azure-500/30 border border-white/20"
          id="open-chat-overlay"
        >
          <MessageCircle size={24} />
        </motion.button>
      )}
    </div>
  );
}
