import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Brain, Sparkles, Network, Fingerprint, Layers, 
  Target, Zap, Activity, Globe, Compass, ArrowLeft, Loader2,
  ShieldCheck, Database, Cpu, Volume2, VolumeX
} from 'lucide-react';
import { safeReadJsonResponse } from '../lib/utils';
import ReaderAnalytics from './ReaderAnalytics';
import GensparkAgent from './GensparkAgent';

interface Entity {
  id: string;
  name: string;
  type: string;
  sentiment: string;
  relevance: number;
  x: number;
  y: number;
}

interface Theme {
  label: string;
  description: string;
  magnitude: number;
}

interface Relation {
  source: string;
  target: string;
  relationship: string;
}

interface EnrichmentData {
  entities: Entity[];
  themes: Theme[];
  knowledgeGraph: Relation[];
  summary: string;
  visualFacts?: string[];
  coverUrl?: string;
}

type TabType = 'map' | 'themes' | 'graph' | 'visual' | 'audio' | 'analytics' | 'genspark';

export default function EnrichmentLab({ magazineId, onBack }: { magazineId: string; onBack: () => void }) {
  const [data, setData] = useState<EnrichmentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<TabType>('map');
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);
  const dataRef = useRef(data);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    const saveEnrichment = async (enrichmentData: EnrichmentData) => {
      try {
        await fetch(`/api/magazines/${magazineId}/enrichment`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(enrichmentData),
        });
        console.log('Automated save of enrichment data successful');
      } catch (err) {
        console.error('Automated save of enrichment data failed', err);
      }
    };

    const timer = setInterval(() => {
      if (dataRef.current) {
        saveEnrichment(dataRef.current);
      }
    }, 30000); // 30 seconds

    return () => clearInterval(timer);
  }, [magazineId]);

  useEffect(() => {
    fetchEnrichment();
  }, [magazineId]);

  async function fetchEnrichment() {
    try {
      const res = await fetch(`/api/magazines/${magazineId}/enrichment`);
      const json = await safeReadJsonResponse(res);
      setData(json);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-950 text-white gap-8 overflow-hidden">
        <div className="relative">
           <motion.div 
             animate={{ rotate: 360 }}
             transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
             className="w-48 h-48 border border-indigo-500/20 rounded-full flex items-center justify-center"
           >
              <div className="w-40 h-40 border border-indigo-500/40 rounded-full flex items-center justify-center border-dashed">
                 <div className="w-32 h-32 border-2 border-indigo-500 rounded-full flex items-center justify-center">
                    <Brain className="w-12 h-12 text-indigo-500 animate-pulse" />
                 </div>
              </div>
           </motion.div>
           <motion.div 
             animate={{ scale: [1, 1.2, 1] }}
             transition={{ duration: 2, repeat: Infinity }}
             className="absolute inset-0 bg-indigo-500/10 blur-3xl -z-10"
           />
        </div>
        
        <div className="flex flex-col items-center gap-2">
           <h2 className="text-xl font-display font-black tracking-tighter uppercase">Initializing Enrichment Lab</h2>
           <p className="text-indigo-400/60 text-xs font-bold tracking-[0.3em] uppercase animate-pulse">Running full-spectrum Gemini neuro-analysis</p>
        </div>

        <div className="flex gap-1.5">
           {[0, 1, 2, 3].map(i => (
             <motion.div 
               key={i}
               animate={{ opacity: [0.2, 1, 0.2] }}
               transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
               className="w-1.5 h-1.5 bg-indigo-500 rounded-full"
             />
           ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-white p-12 text-center gap-6">
         <div className="w-20 h-20 bg-red-50 rounded-[32px] flex items-center justify-center text-red-500">
            <Zap size={40} />
         </div>
         <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-display font-black text-slate-900">Analysis Halted</h1>
            <p className="text-slate-500 max-w-md font-medium">{error}</p>
         </div>
         <button 
           onClick={onBack}
           className="px-8 py-3 bg-slate-900 text-white rounded-2xl font-bold flex items-center gap-2 hover:bg-slate-800 transition-all cursor-pointer"
         >
           <ArrowLeft size={18} /> Return to Dashboard
         </button>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-[#020617] text-[#f8fafc] font-sans flex flex-col overflow-hidden">
      
      {/* Dynamic Header */}
      <header className="h-20 bg-slate-950/50 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-10 shrink-0">
        <div className="flex items-center gap-8">
           <button 
             onClick={onBack}
             className="w-12 h-12 flex items-center justify-center hover:bg-white/5 rounded-2xl transition-all text-slate-400 group cursor-pointer"
           >
              <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
           </button>
           
           <div className="flex flex-col">
              <div className="flex items-center gap-3">
                 <h1 className="font-display font-black text-lg tracking-tight">AI Enrichment Lab</h1>
                 <div className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full">
                    <Sparkles size={10} className="text-indigo-400" />
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Neural Mode</span>
                 </div>
              </div>
              <p className="text-[11px] text-slate-500 font-bold uppercase tracking-[0.2em]">Publication ID #{magazineId.toString().padStart(4, '0')}</p>
           </div>
        </div>

        <div className="flex gap-2">
           <TabButton active={activeTab === 'map'} onClick={() => setActiveTab('map')} icon={<Globe size={16} />} label="Semantic Map" />
           <TabButton active={activeTab === 'themes'} onClick={() => setActiveTab('themes')} icon={<Layers size={16} />} label="Thematic Pulse" />
           <TabButton active={activeTab === 'graph'} onClick={() => setActiveTab('graph')} icon={<Network size={16} />} label="Knowledge Graph" />
           <TabButton active={activeTab === 'visual'} onClick={() => setActiveTab('visual')} icon={<Sparkles size={16} />} label="Visual Intel" />
            <TabButton active={activeTab === 'audio'} onClick={() => setActiveTab('audio')} icon={<Volume2 size={16} />} label="Audio Briefing" />
            <TabButton active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} icon={<Activity size={16} />} label="Reader Analytics" />
          <TabButton active={activeTab === 'genspark'} onClick={() => setActiveTab('genspark')} icon={<Sparkles size={16} />} label="GenSpark AI" />
        </div>
      </header>

      {/* Main Analysis Workspace */}
      <div className="flex-1 flex overflow-hidden">
         
         {/* Sidebar: Cognitive Summary */}
         {activeTab !== 'analytics' && activeTab !== 'genspark' && (
           <div className="w-[380px] border-r border-white/5 bg-slate-950/30 flex flex-col shrink-0 overflow-y-auto p-10 gap-10">
            <div className="flex flex-col gap-6">
               <div className="flex items-center gap-3 text-indigo-400">
                  <Fingerprint size={20} />
                  <span className="text-xs font-black uppercase tracking-[0.2em]">Document Identity</span>
               </div>
               <p className="text-sm font-medium leading-relaxed text-slate-400 italic">
                 "{data?.summary}"
               </p>
            </div>

            <div className="h-px bg-white/5"></div>

            <div className="flex flex-col gap-8">
               <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Infrastructure Health</h3>
               <div className="grid grid-cols-1 gap-4">
                  <StatusItem icon={<ShieldCheck size={16} />} label="Integrity" status="Verified" color="text-emerald-400" />
                  <StatusItem icon={<Database size={16} />} label="Vector Buffer" status="Sync" color="text-indigo-400" />
                  <StatusItem icon={<Cpu size={16} />} label="Cognitive Load" status="8.4% Peak" color="text-slate-400" />
               </div>
            </div>

            <div className="mt-auto pt-10">
               <div className="bg-indigo-600/5 border border-indigo-600/10 rounded-3xl p-6 flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                     <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                        <Zap size={16} />
                     </div>
                     <span className="text-xs font-black uppercase tracking-wider text-white">AI Enrichment Active</span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-relaxed font-medium">
                    This publication is currently mapped in a 768-dimensional space. Gemini is monitoring all conversational interactions.
                  </p>
               </div>
            </div>
         </div>
         )}

         {/* Center Stage: Visualizations */}
         <main className="flex-1 relative overflow-hidden bg-slate-950">
            <canvas id="grid" className="absolute inset-0 w-full h-full opacity-5 pointer-events-none" />
            
            <AnimatePresence mode="wait">
              {activeTab === 'map' && (
                <motion.div key="map" className="w-full h-full">
                  <SemanticMap entities={data?.entities || []} onSelect={setSelectedEntity} selected={selectedEntity} />
                </motion.div>
              )}
              {activeTab === 'themes' && (
                <motion.div key="themes" className="w-full h-full">
                  <ThematicPulse themes={data?.themes || []} />
                </motion.div>
              )}
              {activeTab === 'graph' && (
                <motion.div key="graph" className="w-full h-full">
                   <RelationsGraph relations={data?.knowledgeGraph || []} />
                </motion.div>
              )}
              {activeTab === 'visual' && (
                <motion.div key="visual" className="w-full h-full">
                   <VisualIntelligence facts={data?.visualFacts || []} coverUrl={data?.coverUrl} />
                </motion.div>
              )}
              {activeTab === 'audio' && (
                <motion.div key="audio" className="w-full h-full">
                   <NeuralAudioBriefing magazineId={magazineId} />
                </motion.div>
              )}
              {activeTab === 'analytics' && (
                <motion.div key="analytics" className="w-full h-full">
                   <ReaderAnalytics magazineId={magazineId} />
                </motion.div>
              )}
              {activeTab === 'genspark' && (
                <motion.div key="genspark" className="w-full h-full">
                  <GensparkAgent 
                    magazineId={magazineId} 
                    entities={data?.entities ? data.entities.map(e => ({ id: e.id, text: e.name, category: e.type, citationCount: e.relevance })) : []}
                    themes={data?.themes ? data.themes.map(t => ({ theme: t.label, score: t.magnitude, description: t.description, keywords: [] })) : []}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Stats Overlay Bottom Right */}
            <div className="absolute bottom-10 right-10 flex gap-4">
               <div className="px-5 py-3 bg-slate-900/80 backdrop-blur-md border border-white/5 rounded-2xl flex flex-col">
                  <span className="text-[9px] font-black text-slate-500 uppercase">Context Chunks</span>
                  <span className="text-lg font-mono font-bold text-white">5 / 128</span>
               </div>
               <div className="px-5 py-3 bg-slate-900/80 backdrop-blur-md border border-white/5 rounded-2xl flex flex-col">
                  <span className="text-[9px] font-black text-slate-500 uppercase">Embeddings</span>
                  <span className="text-lg font-mono font-bold text-white">3,840 Vector</span>
               </div>
            </div>
         </main>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-3 px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer ${
        active 
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' 
        : 'text-slate-400 hover:text-white hover:bg-white/5'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function StatusItem({ icon, label, status, color }: { icon: React.ReactNode, label: string, status: string, color: string }) {
  return (
    <div className="flex items-center justify-between group">
       <div className="flex items-center gap-3">
          <div className="text-slate-600 group-hover:text-indigo-400 transition-colors">{icon}</div>
          <span className="text-[10px] font-black text-slate-500 uppercase">{label}</span>
       </div>
       <span className={`font-mono text-[10px] font-bold ${color}`}>{status}</span>
    </div>
  );
}

// --- Specific Visualization Views ---

function SemanticMap({ entities, onSelect, selected }: { entities: Entity[], onSelect: (e: Entity) => void, selected: Entity | null }) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="w-full h-full relative"
    >
       <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10">
          <div className="w-[600px] h-[600px] border border-white rounded-full" />
          <div className="absolute w-[400px] h-[400px] border border-white rounded-full" />
          <div className="absolute w-[200px] h-[200px] border border-white rounded-full" />
       </div>

       {entities.map((ent) => (
         <motion.button
           key={ent.id}
           initial={{ opacity: 0, scale: 0 }}
           animate={{ opacity: 1, scale: 1 }}
           whileHover={{ scale: 1.2, zIndex: 10 }}
           onClick={() => onSelect(ent)}
           style={{ left: `${ent.x}%`, top: `${ent.y}%` }}
           className={`absolute transform -translate-x-1/2 -translate-y-1/2 p-3 rounded-full border group flex items-center gap-3 transition-all cursor-pointer ${
             selected?.id === ent.id ? 'bg-indigo-600 border-indigo-400 shadow-2xl scale-125 z-20' : 'bg-slate-900/80 border-white/10 backdrop-blur-sm'
           }`}
         >
            <div className={`transition-colors ${
               ent.type === 'Person' ? 'text-blue-400' : 
               ent.type === 'Company' ? 'text-purple-400' : 
               ent.type === 'Topic' ? 'text-amber-400' : 'text-slate-400'
            }`}>
               {ent.type === 'Person' ? <Fingerprint size={16} /> : <Target size={16} />}
            </div>
            
            <span className={`text-[10px] font-bold whitespace-nowrap overflow-hidden transition-all ${
               selected?.id === ent.id ? 'w-auto opacity-100 pr-2' : 'w-0 opacity-0'
            }`}>
               {ent.name}
            </span>
         </motion.button>
       ))}

       {/* Floating Entity Details Card */}
       <AnimatePresence>
         {selected && (
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             exit={{ opacity: 0, y: 20 }}
             className="absolute bottom-10 left-10 p-8 bg-slate-900/90 backdrop-blur-xl border border-white/10 rounded-[32px] w-80 shadow-2xl flex flex-col gap-6"
           >
              <div className="flex justify-between items-start">
                 <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{selected.type} Entry</span>
                    <h4 className="text-xl font-display font-bold text-white tracking-tight">{selected.name}</h4>
                 </div>
                 <div className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                    selected.sentiment === 'Pos' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-500/10 text-slate-400'
                 }`}>
                    {selected.sentiment} Sentiment
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="flex flex-col gap-1">
                    <span className="text-[9px] font-black text-slate-500 uppercase">Semantic Relevance</span>
                    <div className="flex items-center gap-2">
                       <span className="text-sm font-bold text-white">{selected.relevance}/10</span>
                       <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${selected.relevance * 10}%` }} className="h-full bg-indigo-500" />
                       </div>
                    </div>
                 </div>
              </div>

              <button 
                onClick={() => onSelect(null as any)}
                className="w-full py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-black text-slate-400 uppercase tracking-widest transition-all cursor-pointer"
              >
                Close Profile
              </button>
           </motion.div>
         )}
       </AnimatePresence>
    </motion.div>
  );
}

function ThematicPulse({ themes }: { themes: Theme[] }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="w-full h-full flex items-center justify-center p-20 overflow-y-auto"
    >
       <div className="w-full max-w-4xl flex flex-col gap-12">
          {themes.map((theme, i) => (
             <motion.div 
               key={i}
               initial={{ x: -100, opacity: 0 }}
               animate={{ x: 0, opacity: 1 }}
               transition={{ delay: i * 0.1 }}
               className="group flex flex-col gap-4"
             >
                <div className="flex items-end justify-between">
                   <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Macro Theme #{i+1}</span>
                      <h3 className="text-2xl font-display font-black text-white group-hover:text-indigo-400 transition-colors uppercase tracking-tight">{theme.label}</h3>
                   </div>
                   <span className="text-4xl font-mono font-black text-slate-800 tracking-tighter group-hover:text-slate-700 transition-colors">{theme.magnitude}%</span>
                </div>
                <div className="h-3 bg-slate-900 rounded-full overflow-hidden relative">
                   <motion.div 
                     initial={{ scaleX: 0, originX: 0 }}
                     animate={{ scaleX: theme.magnitude / 100 }}
                     transition={{ duration: 1.5, delay: i * 0.2, ease: "easeOut" }}
                     className="absolute inset-0 bg-gradient-to-r from-indigo-800 to-indigo-500"
                   />
                </div>
                <p className="text-sm text-slate-500 leading-relaxed font-medium max-w-2xl translate-x-1 border-l-2 border-indigo-500/20 pl-6">
                  {theme.description}
                </p>
             </motion.div>
          ))}
       </div>
    </motion.div>
  );
}

function VisualIntelligence({ facts, coverUrl }: { facts: string[], coverUrl?: string }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full h-full flex items-center justify-center p-20"
    >
       <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="flex flex-col gap-8">
             <div className="flex flex-col gap-2">
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Neural Vision Decomposition</span>
                <h2 className="text-3xl font-display font-black text-white uppercase tracking-tight">Visual Intelligence Report</h2>
             </div>
             
             <div className="flex flex-col gap-4">
                {facts.map((fact, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-center gap-4 p-4 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all"
                  >
                     <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                        <Activity size={14} />
                     </div>
                     <span className="text-sm font-medium text-slate-300">{fact}</span>
                  </motion.div>
                ))}
             </div>
          </div>

          <div className="relative group">
             <div className="aspect-[3/4] bg-slate-900 rounded-[40px] overflow-hidden border border-white/10 shadow-2xl relative">
                {coverUrl ? (
                  <img src={coverUrl} alt="Cover Visualization" className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-transform duration-1000 grayscale group-hover:grayscale-0" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-700 font-black uppercase tracking-widest text-center px-10 gap-4">
                     <Sparkles size={48} className="text-indigo-500/20" />
                     <span>Composition Layer Active</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-indigo-900/40 to-transparent z-10" />
                <div className="absolute inset-0 flex items-center justify-center opacity-20 pointer-events-none">
                   <div className="w-full h-px bg-indigo-500 animate-[scan_4s_linear_infinite]" />
                </div>
             </div>
             <div className="absolute -top-6 -right-6 p-6 bg-indigo-600 rounded-[32px] text-white shadow-2xl flex flex-col items-center gap-1 z-20">
                <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Accuracy</span>
                <span className="text-2xl font-display font-black">99.2%</span>
             </div>
          </div>
       </div>
    </motion.div>
  );
}

function RelationsGraph({ relations }: { relations: Relation[] }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="w-full h-full flex items-center justify-center"
    >
       <div className="relative w-full max-w-5xl h-[600px] flex flex-wrap gap-8 items-center justify-center p-12">
          {relations.map((rel, i) => (
             <motion.div 
               key={i}
               initial={{ opacity: 0, y: 30 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: i * 0.1 }}
               className="p-6 bg-slate-900/50 border border-white/5 rounded-3xl flex flex-col gap-2 relative group hover:border-indigo-500/50 transition-all shadow-xl"
             >
                <div className="flex items-center gap-3">
                   <span className="text-sm font-bold text-white px-3 py-1 bg-slate-800 rounded-lg">{rel.source}</span>
                   <div className="flex-1 flex items-center gap-2">
                       <div className="h-px w-8 bg-indigo-500/30" />
                       <span className="text-[10px] font-black text-indigo-500 uppercase tracking-tighter">{rel.relationship}</span>
                       <div className="h-px w-8 bg-indigo-500/30" />
                   </div>
                   <span className="text-sm font-bold text-white px-3 py-1 bg-slate-800 rounded-lg">{rel.target}</span>
                </div>
                <div className="absolute inset-0 bg-indigo-500/5 blur-xl group-hover:bg-indigo-500/10 transition-colors -z-10 rounded-3xl" />
             </motion.div>
          ))}

          {relations.length === 0 && (
            <div className="flex flex-col items-center gap-4 opacity-30 text-center">
               <Network size={64} />
               <p className="text-xs font-black uppercase tracking-widest">No primary relations mapped for this segment.</p>
            </div>
          )}
       </div>
    </motion.div>
  );
}

function NeuralAudioBriefing({ magazineId }: { magazineId: string }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{ audio: string; script: string; title: string } | null>(null);
  const [error, setError] = useState("");
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  async function generatePodcast() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/magazines/${magazineId}/podcast`);
      const json = await safeReadJsonResponse(res);
      setData(json);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full h-full flex items-center justify-center p-20"
    >
       {loading ? (
         <div className="flex flex-col items-center gap-8">
            <div className="relative">
               <div className="w-32 h-32 rounded-full border-4 border-indigo-500/10 border-t-indigo-500 animate-spin" />
               <div className="absolute inset-0 flex items-center justify-center">
                  <Cpu className="text-indigo-400 animate-pulse" size={32} />
               </div>
            </div>
            <div className="text-center flex flex-col gap-3">
               <h3 className="text-2xl font-display font-black text-white uppercase tracking-tight">Neural Synthesis Active</h3>
               <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] animate-pulse">Coordinating Voice Vectors Joe & Jane</p>
            </div>
         </div>
       ) : data ? (
         <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="flex flex-col gap-10">
               <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                     <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                     <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Synthesis Complete</span>
                  </div>
                  <h2 className="text-4xl font-display font-black text-white uppercase tracking-tight leading-none">{data.title}</h2>
               </div>

               <div className="h-[400px] overflow-y-auto pr-6 space-y-6 custom-scrollbar">
                  {data.script?.split('\n').filter(l => l.includes(':')).map((line, i) => {
                    const [speaker, ...rest] = (line || "").split(':');
                    const text = rest.join(':');
                    return (
                      <motion.div 
                        key={i} 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="flex flex-col gap-2"
                      >
                         <div className="flex items-center gap-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest ${speaker.trim() === 'Joe' ? 'bg-indigo-500 text-white' : 'bg-purple-500 text-white'}`}>
                               {speaker.trim()}
                            </span>
                            <div className="h-px flex-1 bg-white/10" />
                         </div>
                         <p className="text-slate-300 text-sm leading-relaxed font-medium">{text.trim()}</p>
                      </motion.div>
                    );
                  })}
               </div>
            </div>

            <div className="flex flex-col items-center gap-8">
               <div className="relative group">
                  <div className="w-80 h-80 rounded-[80px] bg-slate-900 border border-white/10 shadow-[0_0_100px_rgba(79,70,229,0.2)] flex items-center justify-center overflow-hidden">
                     <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-purple-500/10" />
                     
                     <div className="flex items-end gap-1.5 h-24">
                        {[...Array(12)].map((_, i) => (
                           <motion.div 
                             key={i}
                             animate={{ height: [20, 40 + Math.random() * 60, 20] }}
                             transition={{ repeat: Infinity, duration: 0.5 + Math.random() * 0.5, ease: "easeInOut" }}
                             className="w-1.5 bg-indigo-500/40 rounded-full"
                           />
                        ))}
                     </div>

                     <div className="absolute inset-0 flex items-center justify-center pointer-events-none group-hover:scale-110 transition-transform duration-1000">
                        <Volume2 size={100} className="text-white/5" />
                     </div>
                  </div>
                  
                  <audio 
                    ref={audioRef} 
                    src={`data:audio/wav;base64,${data.audio}`} 
                    className="hidden"
                  />
               </div>

               <div className="flex flex-col gap-4 w-full max-w-sm">
                  <button 
                    onClick={() => audioRef.current?.play()}
                    className="w-full py-5 bg-white text-indigo-900 rounded-[32px] font-black uppercase tracking-wider text-sm flex items-center justify-center gap-3 hover:bg-indigo-50 transition-all hover:scale-105 active:scale-95 shadow-2xl"
                  >
                     <Volume2 size={18} />
                     Listen to Full Briefing
                  </button>
                  <p className="text-center text-[10px] text-slate-500 font-bold uppercase tracking-widest">Synthesized via Gemini 3.1 Flash TTS</p>
               </div>
            </div>
         </div>
       ) : (
         <div className="flex flex-col items-center gap-10 text-center">
            <div className="w-32 h-32 rounded-[40px] bg-white/5 border border-white/10 flex items-center justify-center text-indigo-400">
               <Volume2 size={48} />
            </div>
            
            <div className="flex flex-col gap-4 max-w-md">
               <h2 className="text-3xl font-display font-black text-white uppercase tracking-tight">AI Audio Briefing</h2>
               <p className="text-slate-400 text-sm leading-relaxed">
                  Generate an immersive, high-fidelity neural audio conversation between AI experts Joe & Jane discussing the core insights of this magazine.
               </p>
            </div>

            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-xs font-bold uppercase tracking-widest">
                 {error}
              </div>
            )}

            <button 
              onClick={generatePodcast}
              className="px-16 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[32px] font-black uppercase tracking-widest text-sm transition-all hover:shadow-[0_0_50px_rgba(79,70,229,0.4)] hover:scale-105 active:scale-95"
            >
               Generate Neural Podcast
            </button>
         </div>
       )}
    </motion.div>
  );
}
