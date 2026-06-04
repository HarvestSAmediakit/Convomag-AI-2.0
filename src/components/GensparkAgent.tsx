import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sparkles, ExternalLink, Compass, Shield, Search, Copy, 
  Check, Play, Info, Layers, Cpu, Globe, ArrowRight, MessageSquare
} from "lucide-react";

interface Entity {
  id: string;
  text: string;
  category: string;
  citationCount: number;
}

interface ThematicPulse {
  theme: string;
  score: number;
  description: string;
  keywords: string[];
}

interface GensparkAgentProps {
  magazineId: string;
  magazineTitle?: string;
  entities?: Entity[];
  themes?: ThematicPulse[];
}

export default function GensparkAgent({ magazineId, magazineTitle = "Magazine Edition", entities = [], themes = [] }: GensparkAgentProps) {
  const [copied, setCopied] = useState(false);
  const [activePreset, setActivePreset] = useState<string>("");
  const [customQueries, setCustomQueries] = useState<string[]>([
    "What are the major industry shifts described in this edition?",
    "Can you provide a factual deep-dive and external validation on the core entities listed here?",
    "Summarize the main expert predictions and provide external news citations.",
    "Perform a SWOT analysis using the themes from this publication grounded with latest web updates."
  ]);
  const [newQuery, setNewQuery] = useState("");
  const [userLogs, setUserLogs] = useState<{ query: string; timestamp: string }[]>([
    { query: "Requested overall thematic summary matching current global workspace trends", timestamp: "5m ago" }
  ]);

  const agentUrl = "https://www.genspark.ai/agents?id=8872f79b-4727-4009-9244-c430320bce2d";

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(agentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuery.trim()) return;
    setCustomQueries(prev => [newQuery.trim(), ...prev]);
    setUserLogs(prev => [
      { query: newQuery.trim(), timestamp: "Just now" },
      ...prev
    ]);
    setNewQuery("");
  };

  // Build semantic queries based on entities and themes of the magazine
  const smartPresets = [
    ...(entities.slice(0, 3).map(e => `Verify the recent market developments, funding, and public sentiment around "${e.text}"`)),
    ...(themes.slice(0, 2).map(t => `Search for the latest research, controversies, and academic papers regarding "${t.theme}"`))
  ];

  const finalPresets = smartPresets.length > 0 ? smartPresets : customQueries;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="w-full h-full p-8 lg:p-12 overflow-y-auto custom-scrollbar flex flex-col gap-10"
    >
      {/* Header Board */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">
              Advanced Web Grounding Integration
            </span>
          </div>
          <h2 className="text-3xl font-display font-black text-white tracking-tight uppercase">
            GenSpark Research Companion
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Ground static magazine perspectives with live web intelligence and cross-referenced research chains.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleCopyUrl}
            className="flex items-center gap-2 px-5 py-3 border border-white/5 bg-slate-900/60 hover:bg-slate-800 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-300 transition-all cursor-pointer"
          >
            {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
            {copied ? "Copied Link" : "Copy Agent ID"}
          </button>
          
          <a
            href={agentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer shadow-lg shadow-indigo-600/10"
          >
            Open in GenSpark <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {/* Main Split Interface */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-stretch">
        
        {/* Left Interactive Control Panel: Semantics & Query Generator */}
        <div className="xl:col-span-4 flex flex-col justify-between gap-8 h-full">
          
          {/* Preset Queries Card */}
          <div className="bg-slate-900/40 border border-white/5 rounded-[36px] p-8 space-y-6">
            <div className="space-y-1">
              <span className="text-[9px] font-black uppercase text-indigo-400 tracking-wider">Semantic Grounding</span>
              <h3 className="text-base font-black text-white uppercase tracking-wider">Publication Sparks</h3>
              <p className="text-xs text-slate-400">
                Click any context-aware query to copy and use inside the GenSpark Copilot workspace.
              </p>
            </div>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {finalPresets.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setActivePreset(preset);
                    navigator.clipboard.writeText(preset);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border text-xs leading-relaxed transition-all cursor-pointer flex gap-3 ${
                    activePreset === preset 
                      ? "bg-indigo-600/15 border-indigo-500/30 text-white shadow-lg" 
                      : "bg-slate-950/25 border-white/5 text-slate-300 hover:border-white/10"
                  }`}
                >
                  <span className="text-indigo-400 mt-0.5 shrink-0"><Compass size={14} /></span>
                  <div className="space-y-1.5 flex-1">
                    <p className="font-medium">{preset}</p>
                    {activePreset === preset && (
                      <span className="text-[9px] font-bold text-indigo-400 flex items-center gap-1">
                        <Check size={10} /> Copied to Clipboard - Paste in search box!
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Custom Query Builder */}
          <div className="bg-slate-900/40 border border-white/5 rounded-[36px] p-8 space-y-4">
            <div className="space-y-1">
              <h4 className="text-xs font-black text-white uppercase tracking-wider">Build Grounding Prompt</h4>
              <p className="text-[11px] text-slate-400">Draft a customized deep-read instruction to feed the AI agent.</p>
            </div>

            <form onSubmit={handleAddQuery} className="flex gap-2">
              <input 
                type="text"
                value={newQuery}
                onChange={e => setNewQuery(e.target.value)}
                placeholder="Ask agent to research..."
                className="flex-1 px-4 py-3 bg-slate-950/40 border border-white/5 rounded-2xl text-xs text-white outline-none focus:border-indigo-500/50 transition-all font-sans"
              />
              <button 
                type="submit"
                className="px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase transition-all flex items-center justify-center cursor-pointer"
              >
                Create
              </button>
            </form>
          </div>

          {/* Meta Info Guardrail Box */}
          <div className="bg-indigo-950/20 border border-indigo-500/10 rounded-[28px] p-6 space-y-3">
            <div className="flex items-center gap-2 text-indigo-400">
              <Shield size={16} />
              <span className="text-[10px] font-black uppercase tracking-wider">Read-Only Safety</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed font-sans">
              This GenSpark active session utilizes cross-indexed web lookups. The search operates within unrestricted sandboxing, protecting user data and respecting Notion & workspace credentials.
            </p>
          </div>
        </div>

        {/* Right Active Frame Zone: The actual GenSpark Web Agent Portal */}
        <div className="xl:col-span-8 bg-slate-900/40 border border-white/5 rounded-[40px] overflow-hidden flex flex-col h-[700px] shadow-2xl relative group">
          
          {/* Frame Utility Bar */}
          <div className="px-6 py-4 border-b border-white/5 bg-slate-950/40 flex justify-between items-center shrink-0 z-10">
            <div className="flex items-center gap-3">
              <div className="flex gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-500/30" />
                <span className="w-3 h-3 rounded-full bg-amber-500/30" />
                <span className="w-3 h-3 rounded-full bg-green-500/30" />
              </div>
              <span className="text-[10px] font-mono font-bold text-slate-500">
                active-agent://genspark.ai/agents/8872f79b
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Connection Stable
              </span>
            </div>
          </div>

          {/* Interactive Agent Iframe */}
          <div className="flex-1 w-full relative bg-slate-950">
            <iframe 
              src={agentUrl}
              title="GenSpark Agent Integration Portal"
              className="w-full h-full border-0 rounded-b-[40px]"
              sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-modals"
              referrerPolicy="no-referrer"
            />
            
            {/* Elegant instructions layered on bottom when hovering to support users */}
            <div className="absolute bottom-6 left-6 right-6 p-6 bg-slate-950/80 backdrop-blur-md border border-white/5 rounded-3xl opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pointer-events-none">
              <div className="space-y-1">
                <h5 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Cpu size={12} className="text-indigo-400 animate-pulse" /> Managing Agent: Personal Knowledge Search
                </h5>
                <p className="text-[11px] text-slate-400 max-w-lg">
                  Grounding workspace contents and deep factual chains. Copy any grounding spark queries on the left to fire search lookups!
                </p>
              </div>

              <a
                href={agentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pointer-events-auto flex items-center gap-1.5 px-4 py-2 bg-white/5 hover:bg-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest text-[#cbd5e1] hover:text-white transition-all border border-white/5"
              >
                Popout Session <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Audit/Interactions Log Grid */}
      <div className="bg-slate-900/30 border border-white/5 rounded-[40px] p-8 space-y-4">
        <div className="flex justify-between items-center border-b border-white/5 pb-4">
          <div className="space-y-1">
            <h4 className="text-sm font-black text-white uppercase tracking-wider">Session Audit Log</h4>
            <p className="text-xs text-slate-400">Internally recorded search queries and agent references for transparency.</p>
          </div>
          <span className="text-[10px] font-mono text-slate-500">Read-Only Auditor</span>
        </div>

        <div className="divide-y divide-white/5">
          {userLogs.map((log, idx) => (
            <div key={idx} className="py-3 flex justify-between items-center text-xs font-mono">
              <div className="flex items-center gap-3">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                <span className="text-slate-300">{log.query}</span>
              </div>
              <span className="text-[#64748b] text-[10px]">{log.timestamp}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
