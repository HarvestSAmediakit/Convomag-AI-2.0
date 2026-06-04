import React, { useEffect, useRef } from "react";
import { 
  motion, AnimatePresence 
} from "motion/react";
import { 
  Terminal, Sparkles, Cpu, Check, Loader2, AlertCircle, X, Server, Activity, Play, ArrowRight 
} from "lucide-react";

interface PipelineMonitorProps {
  magazine: any;
  onClose: () => void;
  onLaunch: () => void;
}

export default function PipelineMonitor({ magazine, onClose, onLaunch }: PipelineMonitorProps) {
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const [elapsed, setElapsed] = React.useState(0);
  
  const pipeline = magazine.pipeline || {
    current_phase: "INITIALIZING",
    message: "Launching ingestion instance...",
    logs: ["Initializing worker threads..."],
    pages_total: 0,
    pages_completed: 0
  };

  const currentPhase = pipeline.current_phase;
  const logs = pipeline.logs || [];
  const status = magazine.status || "processing";
  const progress = magazine.progress || 0;

  useEffect(() => {
    if (status !== "processing" && status !== "ingesting") {
      setElapsed(0);
      return;
    }
    const updateElapsed = () => {
      const createdTime = magazine.created_at ? new Date(magazine.created_at).getTime() : Date.now();
      const elapsedSec = Math.max(0, Math.floor((Date.now() - createdTime) / 1000));
      setElapsed(elapsedSec);
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [magazine.created_at, status]);

  // Dynamic ETA & Speed parameters based on estimated complexity:
  // Initializing + Extracting takes about ~8s.
  // OCR takes about ~4.2s per page on standard pipeline.
  // Embedding + Saving takes ~5s total.
  const pagesTotal = pipeline.pages_total || 6;
  const estimatedTotalSeconds = Math.round(10 + (pagesTotal * 4.2) + 5);
  const remainingSeconds = status === "ready" ? 0 : Math.max(1, estimatedTotalSeconds - elapsed);
  const formattingMMSS = (seconds: number) => {
    const mm = Math.floor(seconds / 60).toString().padStart(2, "0");
    const ss = (seconds % 60).toString().padStart(2, "0");
    return `${mm}:${ss}`;
  };

  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs]);

  // Stage mapping helper
  const getStageStatus = (stagePhases: string[]) => {
    if (status === "error" || currentPhase === "FAILED") {
      if (stagePhases.includes(currentPhase)) return "failed";
      return "pending";
    }
    if (currentPhase === "COMPLETED" || status === "ready") return "completed";
    
    const activeIndex = STAGE_ORDER.findIndex(p => p.includes(currentPhase));
    const targetIndex = STAGE_ORDER.findIndex(p => p.some(val => stagePhases.includes(val)));
    
    if (activeIndex === targetIndex) return "active";
    if (activeIndex > targetIndex) return "completed";
    return "pending";
  };

  const STAGE_ORDER = [
    ["INITIALIZING"],
    ["EXTRACTING_PDF"],
    ["GEMINI_OCR"],
    ["METADATA_EXTRACTION"],
    ["EMBEDDING"],
    ["SAVING"],
    ["COMPLETED"]
  ];

  const stages = [
    {
      id: "ingest",
      title: "Stream Ingestion",
      desc: "Loading standard binary streams into the isolated buffer memory.",
      phases: ["INITIALIZING", "EXTRACTING_PDF"],
      icon: Server
    },
    {
      id: "ocr",
      title: "OCR & Layout Analytics",
      desc: `Gemini Multimodal parser extracting visual elements, margins, and headers.`,
      phases: ["GEMINI_OCR"],
      info: pipeline.pages_total ? `Page ${pipeline.pages_completed || 0} of ${pipeline.pages_total}` : null,
      icon: Sparkles
    },
    {
      id: "metadata",
      title: "Editorial Indexing",
      desc: "Deep structure scans compiling title, volume edition, and timestamp maps.",
      phases: ["METADATA_EXTRACTION"],
      icon: Cpu
    },
    {
      id: "embedding",
      title: "Vector Synthesis",
      desc: "Passing processed page chunks through Gemini text embeddings to draft semantic clusters.",
      phases: ["EMBEDDING"],
      icon: Activity
    },
    {
      id: "save",
      title: "RAG Memory Commit",
      desc: "Anchoring structured documents and floating-point layouts securely to Firestore.",
      phases: ["SAVING"],
      icon: Check
    }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 15 }}
      className="bg-slate-900 border border-slate-800 rounded-[40px] overflow-hidden text-white shadow-2xl p-6 lg:p-10 space-y-10"
    >
      {/* Upper Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-6 border-b border-slate-800">
         <div className="space-y-1.5 flex-1">
            <div className="flex items-center gap-3">
               <span className={`w-3 h-3 rounded-full animate-ping ${
                 status === "ready" ? "bg-emerald-500" : status === "error" ? "bg-rose-500" : "bg-indigo-500"
               }`} />
               <h2 className="text-sm font-black uppercase tracking-[0.25em] text-indigo-400">AI Compilation Matrix</h2>
            </div>
            <p className="text-xl font-bold font-display tracking-tight text-white flex items-center gap-2">
               Compiling: <span className="text-indigo-200 truncate max-w-sm">{magazine.title}</span>
            </p>
         </div>

         <div className="flex items-center gap-3 shrink-0">
            {status === "ready" ? (
               <button
                 onClick={onLaunch}
                 className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2 shadow-lg shadow-indigo-600/25 active:scale-95 cursor-pointer"
               >
                  <Play size={14} fill="currentColor" /> Launch Publication
               </button>
            ) : status === "error" ? (
               <div className="flex items-center gap-2 px-4 py-2 border border-rose-800/50 bg-rose-950/20 text-rose-400 rounded-xl text-xs font-black uppercase tracking-widest">
                  <AlertCircle size={14} /> Pipeline Failed
               </div>
            ) : (
               <div className="flex items-center gap-3 px-5 py-2.5 bg-slate-800/50 border border-slate-800 rounded-xl text-[10px] font-black uppercase tracking-widest">
                  <Loader2 size={12} className="animate-spin text-indigo-400" /> Grounding Model: text-embedding-004
               </div>
            )}
            
            <button
              onClick={onClose}
              className="w-10 h-10 bg-slate-800 hover:bg-slate-700/80 rounded-xl flex items-center justify-center text-slate-400 hover:text-white transition-all cursor-pointer"
              title="Close Panel"
            >
               <X size={18} />
            </button>
         </div>
      </div>

      {/* Real-time Processing Metrics Map */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 p-6 bg-slate-950/40 border border-slate-800 rounded-3xl">
         <div className="space-y-1">
            <span className="text-[10px] font-black uppercase text-slate-500 tracking-[0.15em]">Time Elapsed</span>
            <p className="text-xl font-mono font-black text-indigo-300">
               {status === "ready" ? "Completed" : status === "error" ? "Halted" : formattingMMSS(elapsed)}
            </p>
         </div>
         <div className="space-y-1">
            <span className="text-[10px] font-black uppercase text-slate-500 tracking-[0.15em]">Estimated Remaining</span>
            <p className="text-xl font-mono font-black text-emerald-400">
               {status === "ready" ? "00:00" : status === "error" ? "--:--" : `~${remainingSeconds}s`}
            </p>
         </div>
         <div className="space-y-1">
            <span className="text-[10px] font-black uppercase text-slate-500 tracking-[0.15em]">Target Est. Duration</span>
            <p className="text-xl font-mono font-black text-indigo-400">
               {status === "error" ? "--:--" : `~${estimatedTotalSeconds}s`}
            </p>
         </div>
         <div className="space-y-1">
            <span className="text-[10px] font-black uppercase text-slate-500 tracking-[0.15em]">Throughput Speed</span>
            <p className="text-xl font-mono font-black text-purple-400">
               ~4.2s / page
            </p>
         </div>
      </div>

      {/* Main Grid: Pipeline visualizer on left, terminal console logs on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
         
         {/* Live Layout Tracks (Col-span-7) */}
         <div className="lg:col-span-7 space-y-6">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Grounding Engine Pipeline</h3>
            
            <div className="space-y-4 relative pl-8 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
               {stages.map((stg, i) => {
                  const state = getStageStatus(stg.phases);
                  const Icon = stg.icon;
                  
                  return (
                     <div key={stg.id} className="relative group">
                        
                        {/* Bullet Icon marker */}
                        <div className={`absolute -left-[33px] top-1 w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                           state === 'completed' 
                              ? "bg-emerald-500 border-emerald-400 text-white shadow-[0_0_15px_rgba(16,185,129,0.3)]" 
                              : state === 'active'
                              ? "bg-indigo-600 border-indigo-400 text-white animate-pulse shadow-[0_0_20px_rgba(99,102,241,0.5)]"
                              : state === 'failed'
                              ? "bg-rose-600 border-rose-500 text-white"
                              : "bg-slate-900 border-slate-800 text-slate-500"
                        }`}>
                           {state === 'completed' ? (
                              <Check size={12} className="stroke-[3.5]" />
                           ) : state === 'failed' ? (
                              <AlertCircle size={12} />
                           ) : (
                              <Icon size={12} className={state === 'active' ? 'animate-bounce' : ''} />
                           )}
                        </div>

                        {/* Title and Detail */}
                        <div className={`p-4 rounded-2xl transition-all duration-300 ${
                           state === 'active' ? "bg-slate-800/40 border border-slate-800" : "border border-transparent"
                        }`}>
                           <div className="flex items-center justify-between">
                              <span className={`text-[13px] font-black uppercase tracking-wider ${
                                 state === 'completed' ? "text-emerald-400" : state === 'active' ? "text-indigo-300" : state === 'failed' ? "text-rose-400" : "text-slate-500"
                              }`}>
                                 {stg.title}
                              </span>
                              
                              {stg.info && state === 'active' && (
                                 <span className="text-[9px] font-black bg-indigo-500/10 border border-indigo-500/25 px-2.5 py-1 rounded-full text-indigo-400 uppercase tracking-widest h-5 flex items-center">
                                    {stg.info}
                                 </span>
                              )}
                           </div>
                           <p className={`text-xs mt-1 leading-relaxed font-semibold ${
                              state === 'pending' ? "text-slate-600 font-medium" : "text-slate-400"
                           }`}>
                              {stg.desc}
                           </p>
                        </div>
                     </div>
                  );
               })}
            </div>
         </div>

         {/* Terminal scroll panel (Col-span-5) */}
         <div className="lg:col-span-5 flex flex-col h-[380px] bg-black/90 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative">
            <div className="h-10 bg-slate-950 border-b border-slate-900 flex items-center justify-between px-5 py-2.5 shrink-0 select-none">
               <div className="flex items-center gap-2">
                  <Terminal size={14} className="text-slate-500" />
                  <span className="font-mono text-[10px] uppercase font-black tracking-widest text-slate-400">System Logs</span>
               </div>
               <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-800" />
               </div>
            </div>

            {/* Logs list */}
            <div className="flex-1 overflow-y-auto p-5 font-mono text-[10px] leading-relaxed space-y-2 text-indigo-200/90 custom-scrollbar scroll-smooth">
               {logs.map((logStr, i) => (
                  <div key={i} className={`flex items-start gap-1 p-0.5 border-l-2 ${
                     logStr.includes("FAILURE") || logStr.includes("ERROR")
                        ? "border-rose-500/50 text-rose-300"
                        : logStr.includes("Completed") || logStr.includes("success") || logStr.includes("completed")
                        ? "border-emerald-500/30 text-emerald-300"
                        : "border-indigo-500/10 text-indigo-200/90"
                  }`}>
                     <span className="text-slate-600 shrink-0 select-none">&gt;</span>
                     <span className="whitespace-pre-wrap">{logStr}</span>
                  </div>
               ))}
               
               {status === "processing" && (
                  <div className="flex items-center gap-1.5 text-indigo-400 h-4 pl-1">
                     <span className="animate-pulse select-none">■</span>
                     <span className="text-[10px] uppercase tracking-wider font-extrabold animate-pulse">Computing segment overlays...</span>
                  </div>
               )}
               <div ref={terminalEndRef} />
            </div>

            {/* Glowing bottom gradient to mimic screen refraction */}
            <div className="absolute bottom-0 left-0 right-0 h-10 pointer-events-none bg-gradient-to-t from-indigo-500/5 to-transparent blur-md" />
         </div>

      </div>

      {/* Progress Footer Panel */}
      <div className="pt-6 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6">
         <div className="w-full md:flex-1 space-y-2.5">
            <div className="flex justify-between items-center text-xs font-mono">
               <span className="text-slate-400 font-bold uppercase tracking-widest">{pipeline.message}</span>
               <span className="text-indigo-400 font-extrabold">{progress}%</span>
            </div>
            
            <div className="w-full h-2.5 bg-slate-950 rounded-full border border-slate-800 overflow-hidden relative">
               <motion.div 
                 initial={{ width: 0 }}
                 animate={{ width: `${progress}%` }}
                 transition={{ duration: 0.3 }}
                 className={`h-full shadow-[0_0_20px_rgba(99,102,241,0.5)] ${
                   status === "ready" 
                    ? "bg-gradient-to-r from-emerald-600 to-emerald-400" 
                    : status === "error" 
                    ? "bg-gradient-to-r from-rose-600 to-rose-400" 
                    : "bg-gradient-to-r from-indigo-600 to-indigo-400"
                 }`}
               />
            </div>
         </div>
      </div>
    </motion.div>
  );
}
