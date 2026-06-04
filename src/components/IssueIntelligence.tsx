import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, Brain, Cpu, Headphones, Play, Pause, Zap, Check, 
  MessageSquare, Users, Building2, Tag, ChevronUp, ChevronDown, ListPlus, Volume2,
  Minimize2, Maximize2
} from 'lucide-react';

// Type Definitions for the component
export type IntelligenceState = 'processing' | 'ready' | 'context' | 'podcast';

interface IssueIntelligenceProps {
  currentPage: number;
  totalPages: number;
  magazineTitle?: string;
  isVoiceActive?: boolean;
  voiceStatus?: string;
  isChatStreaming?: boolean;
  showBriefing?: boolean; // Represents podcast active
  onSubmitAIChat?: (text: string) => void;
  onToggleSidebar?: () => void;
}

// Helper to synthesize high-end chime/pulse sounds in browser without external asset fetch dependencies
const playSynthAudio = (type: 'pulse' | 'chime' | 'shimmer' | 'completion' | 'click') => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    
    const now = ctx.currentTime;
    
    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === 'pulse') {
      // Deep elegant bass synth pulse
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.15);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === 'chime') {
      // Perfect crystal chime
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.frequency.setValueAtTime(523.25, now); // C5
      osc2.frequency.setValueAtTime(1046.50, now); // C6
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.5);
      osc2.stop(now + 0.5);
    } else if (type === 'shimmer') {
      // Airy high-frequency sweep
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.linearRampToValueAtTime(1760, now + 0.5);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    } else if (type === 'completion') {
      // Luxury triple-harmony chime (E5 -> G#5 -> B5 -> E6)
      const frequencies = [659.25, 830.61, 987.77, 1318.51];
      frequencies.forEach((f, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + index * 0.08);
        gain.gain.setValueAtTime(0.08, now + index * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.08 + 0.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + index * 0.08);
        osc.stop(now + index * 0.08 + 0.9);
      });
    }
  } catch (e) {
    console.warn('Web Audio Context blocked:', e);
  }
};

export default function IssueIntelligence({
  currentPage,
  totalPages,
  magazineTitle = "Neural Edition",
  isVoiceActive = false,
  voiceStatus = "Offline",
  isChatStreaming = false,
  showBriefing = false,
  onSubmitAIChat,
  onToggleSidebar
}: IssueIntelligenceProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [demoStateMode, setDemoStateMode] = useState<'auto' | IntelligenceState>('auto');
  
  // Simulated processing progress variables (for Demo State 1)
  const [simulationProgress, setSimulationProgress] = useState(34);
  const [isSimulatingAnalysis, setIsSimulatingAnalysis] = useState(false);
  const milestonesRef = useRef<Set<number>>(new Set());

  // Determine active intelligence state based on either Auto detection or Manual user override selection
  const activeState: IntelligenceState = demoStateMode === 'auto' 
    ? (showBriefing ? 'podcast' : (isVoiceActive || isChatStreaming ? 'context' : 'ready'))
    : demoStateMode;

  // Track milestones during active simulated analysis
  useEffect(() => {
    if (activeState === 'processing' && isSimulatingAnalysis) {
      const interval = setInterval(() => {
        setSimulationProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsSimulatingAnalysis(false);
            // Trigger 100% completion chime!
            playSynthAudio('completion');
            return 100;
          }
          const nextVal = prev + Math.floor(Math.random() * 8) + 2;
          const cappedVal = Math.min(nextVal, 100);

          // Audio triggers on milestones
          if (cappedVal >= 25 && !milestonesRef.current.has(25)) {
            milestonesRef.current.add(25);
            playSynthAudio('pulse');
          }
          if (cappedVal >= 50 && !milestonesRef.current.has(50)) {
            milestonesRef.current.add(50);
            playSynthAudio('chime');
          }
          if (cappedVal >= 75 && !milestonesRef.current.has(75)) {
            milestonesRef.current.add(75);
            playSynthAudio('shimmer');
          }

          return cappedVal;
        });
      }, 250);
      return () => clearInterval(interval);
    }
  }, [activeState, isSimulatingAnalysis]);

  // Restart simulation helper
  const handleTriggerAnalysisRestart = () => {
    playSynthAudio('click');
    milestonesRef.current.clear();
    setSimulationProgress(0);
    setIsSimulatingAnalysis(true);
  };

  // Curated premium high-end metadata mapped dynamically by page index to feel highly customized & real
  const pageMagazineInsights = [
    {
      title: "The Frontier of Ingest Model Pipelines",
      readTime: "8 Min Read",
      topics: ["Technology", "Neural Ingestion"],
      hasInsight: true,
    },
    {
      title: "Architectural Symmetry in Space Design",
      readTime: "14 Min Read",
      topics: ["Architecture", "Design Systems"],
      hasInsight: false,
    },
    {
      title: "The Way of the Shadow",
      readTime: "12 Min Read",
      topics: ["Leadership", "Entrepreneurship"],
      hasInsight: true,
    },
    {
      title: "Resonant Binaural Audio Vectoring",
      readTime: "10 Min Read",
      topics: ["Sensory Engineering", "Audio Synth"],
      hasInsight: true,
    },
    {
      title: "Cognitive Load of Auditory Media Streams",
      readTime: "11 Min Read",
      topics: ["Neuroscience", "Education"],
      hasInsight: true,
    },
    {
      title: "Silicon Co-pilots: Human-Machine Hybrids",
      readTime: "15 Min Read",
      topics: ["Artificial Intelligence", "Futures"],
      hasInsight: true,
    }
  ];

  // Fallback dynamic generator if page goes beyond curated elements
  const currentArticle = pageMagazineInsights[currentPage % pageMagazineInsights.length];

  // Knowledge entity chips data for tap expansion drawer
  const keyEntities = {
    people: [
      { name: "Elon Musk", role: "Tesla / xAI" },
      { name: "Sam Altman", role: "OpenAI CEO" },
      { name: "Demis Hassabis", role: "Google DeepMind" },
      { name: "Yann LeCun", role: "Meta Scientist" }
    ],
    companies: [
      { name: "Tesla", glow: "hover:shadow-[0_0_15px_rgba(244,63,94,0.4)] hover:border-red-500/30 text-rose-300" },
      { name: "OpenAI", glow: "hover:shadow-[0_0_15px_rgba(16,185,129,0.4)] hover:border-emerald-500/30 text-emerald-300" },
      { name: "Google", glow: "hover:shadow-[0_0_15px_rgba(59,130,246,0.4)] hover:border-blue-500/30 text-blue-300" },
      { name: "Microsoft", glow: "hover:shadow-[0_0_15px_rgba(234,179,8,0.4)] hover:border-yellow-500/30 text-amber-300" }
    ],
    topics: [
      { name: "Venture Capital", class: "bg-gradient-to-r from-emerald-500/10 to-teal-500/10 text-emerald-300 border-emerald-500/20" },
      { name: "AI Scale Limits", class: "bg-gradient-to-r from-blue-500/10 to-purple-500/10 text-blue-300 border-blue-500/20" },
      { name: "Sensory UX", class: "bg-gradient-to-r from-orange-500/10 to-yellow-500/10 text-amber-300 border-amber-500/20" },
      { name: "Leadership", class: "bg-gradient-to-r from-purple-500/10 to-pink-500/10 text-purple-300 border-purple-500/20" }
    ]
  };

  // Chip click handler: automatically emits AI query, triggers synthesized audio pitch, and opens sidebar
  const handleEntityChipClick = (e: React.MouseEvent, type: 'person' | 'company' | 'topic', name: string) => {
    e.stopPropagation(); // Avoid triggering card close/collapse
    playSynthAudio('click');
    
    let userPrompt = "";
    if (type === 'person') {
      userPrompt = `Please synthesize references, quotes or discussions related to ${name} within this issue of ${magazineTitle}, indicating which pages discuss them.`;
    } else if (type === 'company') {
      userPrompt = `What insights are shared about the company "${name}" and what actions or breakthroughs of theirs are highlighted in this ConvoMag publication?`;
    } else {
      userPrompt = `Please distill a deep reasoning summary around the theme of "${name}" as discussed throughout this issue. What are the key takeaways?`;
    }

    if (onSubmitAIChat) {
      onSubmitAIChat(userPrompt);
    }
    // Also toggle/open sidebar if closed
    if (onToggleSidebar) {
      onToggleSidebar();
    }
  };

  // Orb variants for the cinematic custom lighting animations
  const orbGlowMap: any = {
    processing: {
      rotate: 360,
      scale: [1, 1.05, 1],
      boxShadow: "0 0 25px rgba(139,92,246,0.6)",
      transition: {
        rotate: { repeat: Infinity, duration: 4, ease: "linear" },
        scale: { repeat: Infinity, duration: 1.5, ease: "easeInOut" }
      }
    },
    ready: {
      scale: [1, 1.08, 1],
      boxShadow: ["0 0 16px rgba(59,130,246,0.4)", "0 0 28px rgba(59,130,246,0.7)", "0 0 16px rgba(59,130,246,0.4)"],
      transition: { repeat: Infinity, duration: 3.5, ease: "easeInOut" }
    },
    context: {
      scale: [1, 1.12, 1],
      boxShadow: ["0 0 18px rgba(245,158,11,0.5)", "0 0 35px rgba(245,158,11,0.85)", "0 0 18px rgba(245,158,11,0.5)"],
      transition: { repeat: Infinity, duration: 1.6, ease: "easeInOut" }
    },
    podcast: {
      scale: [1, 1.06, 1],
      boxShadow: ["0 0 20px rgba(16,185,129,0.5)", "0 0 32px rgba(16,185,129,0.85)", "0 0 20px rgba(16,185,129,0.5)"],
      transition: { repeat: Infinity, duration: 1.0, ease: "easeInOut" }
    }
  };

  const activeOrbStyle = () => {
    switch(activeState) {
      case 'processing': return 'bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500 shadow-purple-500/50';
      case 'ready': return 'bg-gradient-to-r from-blue-500 to-teal-400 shadow-blue-500/50';
      case 'context': return 'bg-gradient-to-r from-amber-400 via-orange-500 to-yellow-500 shadow-amber-500/50';
      case 'podcast': return 'bg-gradient-to-r from-emerald-400 to-teal-600 shadow-emerald-500/50';
    }
  };

  const getOrbLabel = () => {
    switch(activeState) {
      case 'processing': return 'ANALYZING';
      case 'ready': return 'AI READY';
      case 'context': return 'NEW INSIGHT';
      case 'podcast': return 'LISTENING';
    }
  };

  // Trigger sound feedback when manually toggled
  const handleToggleExpand = () => {
    playSynthAudio('click');
    setIsExpanded(!isExpanded);
  };

  return (
    <div className="relative font-sans select-none pointer-events-auto">
      {/* 
        AESTHETIC BRANDING CAPABILITIES: 
        Premium dynamic Glassmorphism panel utilizing Framer Motion layout transitions
      */}
      <motion.div
        layout
        onClick={handleToggleExpand}
        className={`w-[340px] rounded-3xl backdrop-blur-2xl border border-white/10 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)] cursor-pointer select-none relative overflow-hidden transition-all duration-300 hover:border-white/20
          bg-slate-950/40 before:absolute before:inset-0 before:rounded-[inherit] before:p-[1px] before:bg-gradient-to-b before:from-white/15 before:via-white/5 before:to-transparent before:content-[""] before:pointer-events-none`}
        style={{
          boxShadow: isExpanded 
            ? "0 40px 100px -20px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.15)"
            : "0 20px 48px -10px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)",
        }}
        initial={{ opacity: 0, y: 15 }}
        animate={{ 
          opacity: 1, 
          y: 0,
          scale: isExpanded ? 1.02 : 1
        }}
        transition={{ type: "spring", stiffness: 220, damping: 25 }}
      >
        {/* Soft, exquisite neon backlight bloom peaking under glass */}
        <div className={`absolute top-0 left-1/4 w-1/2 h-44 rounded-full filter blur-[50px] opacity-15 pointer-events-none transition-all duration-1000 ${
          activeState === 'processing' ? 'bg-purple-500' :
          activeState === 'ready' ? 'bg-azure-500' :
          activeState === 'context' ? 'bg-amber-400' : 'bg-emerald-400'
        }`} />

        <div className="p-6 relative z-10 flex flex-col gap-4">
          
          {/* HEADER ROW */}
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div className="flex items-center gap-2">
              <div className={`w-1.5 h-1.5 rounded-full ${
                activeState === 'processing' ? 'bg-purple-400 animate-ping' :
                activeState === 'ready' ? 'bg-cyan-400' :
                activeState === 'context' ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
              }`} />
              <span className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400 font-mono">
                {activeState === 'context' ? 'Current Article' : 'Issue Intelligence'}
              </span>
            </div>
            
            <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
              {/* Subtle manual state trigger indicator block so users can demo flawlessly inside iframe */}
              <button 
                title="Card Detail View Controls"
                className="text-slate-400 hover:text-white p-1 rounded hover:bg-white/5 transition-all"
                onClick={handleToggleExpand}
              >
                {isExpanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>
            </div>
          </div>

          {/* LIVING KNOWLEDGE ORB & STATUS SECTION */}
          <div className="flex items-center gap-5 my-1">
            {/* The 3D Knowledge Orb Element */}
            <div className="relative shrink-0 flex items-center justify-center w-16 h-16 pointer-events-none">
              {/* Dynamic Aura under-glow */}
              <motion.div
                variants={orbGlowMap}
                animate={activeState}
                className={`absolute w-12 h-12 rounded-full filter blur-[10px] opacity-80`}
              />

              {/* Central Sphere */}
              <motion.div
                className={`w-12 h-12 rounded-full relative overflow-hidden flex items-center justify-center border border-white/20 shadow-inner ${activeOrbStyle()}`}
                animate={activeState === 'processing' ? { rotate: 360 } : undefined}
                transition={activeState === 'processing' ? { repeat: Infinity, duration: 6, ease: "linear" } : undefined}
              >
                {/* Mirror flare finish */}
                <div className="absolute top-0.5 left-1 w-10 h-5 bg-gradient-to-b from-white/20 to-transparent rounded-full rotate-[-15deg] pointer-events-none" />
                
                {/* Micro-waveform ripples (only inside podcast live listening state) */}
                {activeState === 'podcast' && (
                  <div className="absolute inset-x-0 bottom-1 flex justify-center items-end gap-0.5 h-4 px-3 opacity-60">
                    <span className="w-0.5 h-full bg-white rounded-full animate-[bounce_0.6s_infinite]" />
                    <span className="w-0.5 h-3/4 bg-white rounded-full animate-[bounce_0.8s_infinite_0.1s]" />
                    <span className="w-0.5 h-1/2 bg-white rounded-full animate-[bounce_0.5s_infinite_0.2s]" />
                  </div>
                )}
                {activeState === 'processing' && (
                  <Cpu className="text-white/80 w-5 h-5 absolute" />
                )}
                {activeState === 'context' && (
                  <Brain className="text-white/90 w-5 h-5 absolute animate-pulse" />
                )}
                {activeState === 'ready' && (
                  <Sparkles className="text-white/80 w-5 h-5 absolute" />
                )}
              </motion.div>
            </div>

            {/* State Typography Description */}
            <div className="flex-1 min-w-0">
              <AnimatePresence mode="wait">
                {activeState === 'processing' && (
                  <motion.div
                    key="processing"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-1.5"
                  >
                    <h3 className="text-xs font-bold text-white tracking-wide uppercase leading-none">Neural Analysis Running...</h3>
                    
                    {/* Synchronized milestones bar */}
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden relative">
                      <motion.div
                        className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full"
                        animate={{ width: `${simulationProgress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                        animate={{ x: ["-100%", "100%"] }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[8px] font-mono font-black text-slate-400 tracking-wider">
                      <span>Building Knowledge Graph</span>
                      <span className="text-purple-400">{simulationProgress}%</span>
                    </div>
                  </motion.div>
                )}

                {activeState === 'ready' && (
                  <motion.div
                    key="ready"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-1 text-slate-300"
                  >
                    <div className="text-[11px] font-medium leading-relaxed font-mono flex flex-col">
                      <span className="flex items-center gap-1.5 text-zinc-300 group-hover:text-white">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        72 Pages Indexed
                      </span>
                      <span>16 Articles Analyzed</span>
                      <span>4 Interviews Identified</span>
                      <span>1 Podcast Generated</span>
                    </div>
                    <span className="text-[9px] font-black tracking-widest text-[#22d3ee] uppercase block pt-1 font-mono">
                      ● READY
                    </span>
                  </motion.div>
                )}

                {activeState === 'context' && (
                  <motion.div
                    key="context"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-1"
                  >
                    <h4 className="text-xs font-black text-white leading-tight font-display tracking-tight truncate">
                      {currentArticle.title}
                    </h4>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-mono text-zinc-400">{currentArticle.readTime}</span>
                      <div className="flex gap-1">
                        {currentArticle.topics.map(t => (
                          <span key={t} className="text-[8px] font-bold bg-white/5 border border-white/5 rounded-full px-1.5 text-amber-300">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="text-[8px] text-amber-400 font-extrabold uppercase tracking-widest block pt-0.5">
                      ✨ AI Insight Available
                    </span>
                  </motion.div>
                )}

                {activeState === 'podcast' && (
                  <motion.div
                    key="podcast"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-1.5 text-slate-300"
                  >
                    <h3 className="text-xs font-bold text-emerald-400 tracking-wide uppercase leading-none">Editorial Audio Active</h3>
                    
                    <div className="flex items-center gap-2">
                      <Headphones size={11} className="text-emerald-400 rotate-[-12deg]" />
                      <span className="text-[10px] font-mono font-black text-white tracking-widest">
                        24:18 / 42:11
                      </span>
                    </div>

                    <div className="text-[8px] text-slate-400 font-bold uppercase tracking-widest leading-none">
                      AI Notes Available
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* TAP-EXPANDED KNOWLEDGE GRAPH DRAWER PANEL (KILLER FEATURE) */}
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="overflow-hidden border-t border-white/5 pt-4 mt-2 space-y-4"
                onClick={e => e.stopPropagation()} // Avoid closing immediately when tapping details inside
              >
                {/* Summary counters section */}
                <div className="grid grid-cols-2 gap-2 text-center">
                  {[
                    { label: "72 Pages", sub: "Indexed Nodes", icon: "✓" },
                    { label: "16 Articles", sub: "Dense Graphs", icon: "✦" },
                    { label: "4 Interviews", sub: "Key Profiles", icon: "✉" },
                    { label: "1 Podcast", sub: "8D Audiocast", icon: "🎧" }
                  ].map((stat, i) => (
                    <div key={i} className="bg-white/[0.02] border border-white/5 rounded-xl p-2.5 flex flex-col justify-center items-center">
                      <div className="flex items-center gap-1">
                        <span className="text-indigo-400 text-[10px] font-bold">{stat.icon}</span>
                        <span className="text-xs font-black text-white">{stat.label}</span>
                      </div>
                      <span className="text-[8px] uppercase tracking-wider text-slate-500 font-mono mt-0.5">{stat.sub}</span>
                    </div>
                  ))}
                </div>

                {/* Subtitle instructions */}
                <div className="text-[9px] text-slate-400 leading-normal bg-indigo-500/5 px-3 py-2 rounded-xl border border-indigo-500/10 text-center">
                  💡 <strong>Interactive Index:</strong> Tap any person, company, or topic chip to query the AI Synapse Companion directly!
                </div>

                {/* People Mentioned */}
                <div className="space-y-1.5 text-left">
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 font-mono block">People Mentioned</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {keyEntities.people.map(p => (
                      <button
                        key={p.name}
                        onClick={e => handleEntityChipClick(e, 'person', p.name)}
                        className="p-2 rounded-xl bg-white/[0.03] hover:bg-indigo-600/10 border border-white/5 hover:border-indigo-500/30 text-left transition-all group flex flex-col justify-center cursor-pointer"
                      >
                        <span className="text-[11px] font-medium text-slate-200 group-hover:text-indigo-300 leading-none mb-0.5">{p.name}</span>
                        <span className="text-[8px] text-zinc-500 font-mono leading-none">{p.role}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Companies Mentioned */}
                <div className="space-y-1.5 text-left">
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 font-mono block">Companies Mentioned</span>
                  <div className="flex flex-wrap gap-1.5">
                    {keyEntities.companies.map(c => (
                      <button
                        key={c.name}
                        onClick={e => handleEntityChipClick(e, 'company', c.name)}
                        className={`px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/5 text-[9px] font-black uppercase tracking-wider cursor-pointer duration-300 transition-all ${c.glow}`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Important Topics */}
                <div className="space-y-1.5 text-left">
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 font-mono block">Featured Topics</span>
                  <div className="flex flex-wrap gap-1.5">
                    {keyEntities.topics.map(t => (
                      <button
                        key={t.name}
                        onClick={e => handleEntityChipClick(e, 'topic', t.name)}
                        className={`px-3 py-1 rounded-full border text-[9px] font-bold cursor-pointer transition-all hover:scale-105 active:scale-95 text-center ${t.class}`}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Action button inside expanded state */}
                {activeState === 'processing' ? (
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      handleTriggerAnalysisRestart();
                    }}
                    disabled={isSimulatingAnalysis}
                    className="w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all text-center flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                  >
                    <Zap size={12} className={isSimulatingAnalysis ? "animate-spin" : ""} />
                    {isSimulatingAnalysis ? `Processing: ${simulationProgress}%` : "Re-Run Synthesized Analysis"}
                  </button>
                ) : (
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      handleTriggerAnalysisRestart();
                      setDemoStateMode('processing');
                    }}
                    className="w-full py-2 bg-gradient-to-r from-[#0f172a] to-slate-900 text-indigo-300 border border-indigo-500/20 rounded-xl text-[9px] font-black uppercase tracking-widest hover:border-indigo-400 hover:text-white active:scale-95 transition-all text-center flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ListPlus size={11} />
                    Reset & Sync Core Graph
                  </button>
                )}

              </motion.div>
            )}
          </AnimatePresence>

          {/* DEMO-ONLY CLASSY PILL CONTROLS FOR CONVOMAG SEAMLESS PRESENTATION / TESTING */}
          <div 
            className="border-t border-white/5 pt-3.5 flex flex-col gap-2 cursor-default select-none group"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-[8px] font-mono font-black tracking-widest text-[#a855f7]/70 uppercase leading-none">
              <span>DEMO PRESENTATION CONTROLS</span>
              <span className="text-[7px] text-zinc-500">CLICK TO PREVIEW STATES</span>
            </div>
            
            <div className="grid grid-cols-5 gap-1 text-[8px] text-center font-bold tracking-tighter uppercase font-mono">
              <button
                onClick={() => { playSynthAudio('click'); setDemoStateMode('auto'); }}
                className={`py-1 rounded border transition-all cursor-pointer ${
                  demoStateMode === 'auto' 
                    ? "bg-indigo-600 border-indigo-600 text-white shadow-md" 
                    : "bg-white/5 border-white/5 text-slate-400 hover:text-white"
                }`}
              >
                Auto
              </button>
              <button
                onClick={() => { 
                  playSynthAudio('click'); 
                  setDemoStateMode('processing'); 
                  handleTriggerAnalysisRestart();
                }}
                className={`py-1 rounded border transition-all cursor-pointer ${
                  demoStateMode === 'processing' 
                    ? "bg-purple-600 border-purple-600 text-white shadow-md" 
                    : "bg-white/5 border-white/5 text-slate-400 hover:text-white"
                }`}
              >
                State 1
              </button>
              <button
                onClick={() => { playSynthAudio('click'); setDemoStateMode('ready'); }}
                className={`py-1 rounded border transition-all cursor-pointer ${
                  demoStateMode === 'ready' 
                    ? "bg-blue-600 border-blue-600 text-white shadow-md" 
                    : "bg-white/5 border-white/5 text-slate-400 hover:text-white"
                }`}
              >
                State 2
              </button>
              <button
                onClick={() => { playSynthAudio('click'); setDemoStateMode('context'); }}
                className={`py-1 rounded border transition-all cursor-pointer ${
                  demoStateMode === 'context' 
                    ? "bg-amber-500 border-amber-500 text-white shadow-md" 
                    : "bg-white/5 border-white/5 text-slate-400 hover:text-white"
                }`}
              >
                State 3
              </button>
              <button
                onClick={() => { playSynthAudio('click'); setDemoStateMode('podcast'); }}
                className={`py-1 rounded border transition-all cursor-pointer ${
                  demoStateMode === 'podcast' 
                    ? "bg-emerald-600 border-emerald-600 text-white" 
                    : "bg-white/5 border-white/5 text-slate-400 hover:text-white"
                }`}
              >
                State 4
              </button>
            </div>
          </div>

        </div>
      </motion.div>
    </div>
  );
}
