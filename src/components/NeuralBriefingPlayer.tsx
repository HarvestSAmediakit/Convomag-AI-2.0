import React, { useState, useEffect, useRef, useMemo } from "react";
import { 
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Loader2, 
  Music, Sparkles, ChevronLeft, ChevronRight, X, Headphones, 
  Send, FileText, Check, Globe, HelpCircle, AlertCircle, Compass, RefreshCw
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { safeReadJsonResponse, cn } from "../lib/utils";
import { Magazine, Chunk } from "../types";

interface NeuralBriefingPlayerProps {
  magazineId: string;
  onClose: () => void;
}

interface TranscriptLine {
  id: string;
  speaker: string;
  content: string;
  startPct: number;
  endPct: number;
}

interface AIInsightMarker {
  id: string;
  pct: number;
  title: string;
  description: string;
  relatedArticles: string[];
}

export default function NeuralBriefingPlayer({ magazineId, onClose }: NeuralBriefingPlayerProps) {
  // Main state
  const [loading, setLoading] = useState(true);
  const [magazine, setMagazine] = useState<Magazine | null>(null);
  const [pages, setPages] = useState<Chunk[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [rawScript, setRawScript] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);

  // Layout preference
  const [layoutMode, setLayoutMode] = useState<"immersive" | "hybrid">("immersive");

  // Premium Features state
  const [spatialAudio, setSpatialAudio] = useState(true);
  const [activeInsight, setActiveInsight] = useState<AIInsightMarker | null>(null);
  const [showInsightPanel, setShowInsightPanel] = useState(false);
  const [visitedInsights, setVisitedInsights] = useState<string[]>([]);

  // AI Editorial Studio chatbot state
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiChatLog, setAiChatLog] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    { role: 'assistant', text: "Hello, I am ConvoMag's AI Editor. While you listen, I can break down terminology, extract core bulleted takeaways, translate dialogues, or write synthesized reference notes. Ask me anything!" }
  ]);
  const [aiGenerating, setAiGenerating] = useState(false);

  // Web Audio Context refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const pannerNodeRef = useRef<StereoPannerNode | null>(null);
  const animationFrameId = useRef<number | null>(null);

  // Canvas visualizer refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 400, height: 100 });

  // Floating particles mock frequency for fallback
  const simulatedFrequency = useRef<number[]>(new Array(32).fill(0).map(() => Math.random() * 50));

  // --- 1. MOUNTING & METADATA LOADER ---
  useEffect(() => {
    loadMetadataAndBriefing();
    return () => {
      // Cleanup Web Audio and Animation Frame
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, [magazineId]);

  async function loadMetadataAndBriefing() {
    setLoading(true);
    try {
      // T1: Fetch full magazine details to create premium living artwork poster
      const magRes = await fetch(`/api/magazines/${magazineId}`);
      if (magRes.ok) {
        const magJson = await safeReadJsonResponse(magRes);
        setMagazine(magJson.magazine || null);
        setPages(magJson.pages || []);
      }

      // T2: Fetch synthesized neural audio podcast representation
      const briefingRes = await fetch("/api/podcast-briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ magazineId })
      });
      const briefingData = await safeReadJsonResponse(briefingRes);
      
      if (briefingData.audio) {
        if (briefingData.audio.startsWith("http")) {
          setAudioUrl(briefingData.audio);
        } else {
          const blob = await (await fetch(`data:audio/mp3;base64,${briefingData.audio}`)).blob();
          setAudioUrl(URL.createObjectURL(blob));
        }
        setRawScript(briefingData.script || "");
      }
    } catch (err) {
      console.error("ConvoMag Player loading error:", err);
    } finally {
      setLoading(false);
    }
  }

  // Handle speed rates dynamically
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Handle volumes dynamically
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  // --- 2. ADVANCED TRANSCRIPT PARSER ---
  const transcriptLines = useMemo<TranscriptLine[]>(() => {
    if (!rawScript) return [];
    const rawLines = rawScript.split("\n").filter(l => l.trim().length > 0);
    return rawLines.map((lineText, idx) => {
      let speaker = "Narrator";
      let content = lineText;

      // Extract bracketed speakers e.g. [Liam] or colon separated e.g. "Liam: Hello"
      const bracketMatch = lineText.match(/^\[([^\]]+)\]\s*(.*)/);
      const colonMatch = lineText.match(/^([^:]+):\s*(.*)/);

      if (bracketMatch) {
        speaker = bracketMatch[1].trim();
        content = bracketMatch[2].trim();
      } else if (colonMatch) {
        // Exclude inline references to avoid false matches
        if (colonMatch[1].length < 25) {
          speaker = colonMatch[1].trim();
          content = colonMatch[2].trim();
        }
      }

      return {
        id: `line-${idx}`,
        speaker,
        content,
        startPct: idx / rawLines.length,
        endPct: (idx + 1) / rawLines.length
      };
    });
  }, [rawScript]);

  // Determine active speaker line
  const activeLineIndex = useMemo(() => {
    if (transcriptLines.length === 0) return -1;
    const progress = currentTime / (duration || 1);
    const index = transcriptLines.findIndex(line => progress >= line.startPct && progress < line.endPct);
    return index !== -1 ? index : (currentTime > 0 ? transcriptLines.length - 1 : 0);
  }, [transcriptLines, currentTime, duration]);

  const activeLine = activeLineIndex !== -1 ? transcriptLines[activeLineIndex] : null;

  // Active speaker name
  const currentSpeaker = activeLine ? activeLine.speaker : "Idle";

  // --- 3. HARDWARE ACCELERATED WEB AUDIO COUPLER ---
  const initAudioPipeline = () => {
    if (!audioRef.current || audioContextRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64; // Small fft for fast reactive orb calculations
      analyserRef.current = analyser;

      let panner: StereoPannerNode | null = null;
      if (ctx.createStereoPanner) {
        panner = ctx.createStereoPanner();
        panner.pan.value = 0;
        pannerNodeRef.current = panner;
      }

      const source = ctx.createMediaElementSource(audioRef.current);
      sourceNodeRef.current = source;

      if (panner) {
        source.connect(panner);
        panner.connect(analyser);
      } else {
        source.connect(analyser);
      }
      analyser.connect(ctx.destination);
    } catch (err) {
      console.error("Failed to construct high fidelity AudioContext pipeline:", err);
    }
  };

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        // Resume context under browser gestures
        if (audioContextRef.current && audioContextRef.current.state === "suspended") {
          audioContextRef.current.resume();
        }
        audioRef.current.play().then(() => {
          initAudioPipeline();
          setIsPlaying(true);
        }).catch(err => {
          console.error("Audio playback gesture blocked:", err);
        });
      }
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 1);

      // Trigger automatic AI highlights as playhead rolls
      const progress = audioRef.current.currentTime / (audioRef.current.duration || 1);
      aiInsights.forEach(insight => {
        if (Math.abs(progress - insight.pct) < 0.015 && !visitedInsights.includes(insight.id)) {
          setVisitedInsights(prev => [...prev, insight.id]);
          setActiveInsight(insight);
          setShowInsightPanel(true);
        }
      });
    }
  };

  // Seek safely
  const seekToPercentage = (pct: number) => {
    if (audioRef.current && duration) {
      audioRef.current.currentTime = pct * duration;
      setCurrentTime(pct * duration);
    }
  };

  // --- 4. PRELOADED SECURE EDITORIAL AI INSIGHTS ---
  const aiInsights = useMemo<AIInsightMarker[]>(() => [
    {
      id: "insight-1",
      pct: 0.18,
      title: "The Shift in Digital Literacy",
      description: "Hosts trace how physical luxury magazines maintain layout value while screens require reactive responsive vector grids.",
      relatedArticles: ["Responsive Material Design", "Typography Kerning Under Chrome Vectoring", "The Psychology of Luxury Layouts"]
    },
    {
      id: "insight-2",
      pct: 0.48,
      title: "Audio Synthesis and Attention Spans",
      description: "Discussion on how high-fidelity AI-generated voice dialogues retain reader attention 4x longer than standard reading sheets.",
      relatedArticles: ["TTS Emotional Nuance Modeling", "Human and Machine Voice Conversational Hybridization", "Cognitive Load of Auditory Media"]
    },
    {
      id: "insight-3",
      pct: 0.76,
      title: "Spatial Immersion in Virtual Reading",
      description: "The crew debates the rise of binaural reading environments and why Apple Vision headsets require spatial ambient sound vectors.",
      relatedArticles: ["Spatial Binaural Auditory Filters", "Virtual Screen Spatial Anchors", "User Interface Fluidity benchmarks"]
    }
  ], []);

  // --- 5. SPATIAL AUDIO INTERFACE DRIVER ---
  useEffect(() => {
    if (!pannerNodeRef.current) return;
    if (!spatialAudio) {
      pannerNodeRef.current.pan.value = 0;
      return;
    }

    // Determine speaker channel
    const speaker = currentSpeaker.toLowerCase();
    let targetPan = 0;
    if (speaker.includes("host a") || speaker.includes("liam") || speaker.includes("joe") || speaker.includes("alloy")) {
      targetPan = -0.75; // Far left
    } else if (speaker.includes("host b") || speaker.includes("emma") || speaker.includes("jane") || speaker.includes("puck")) {
      targetPan = 0.75; // Far right
    } else {
      targetPan = 0; // Center narrator
    }

    // Ramp elegantly
    if (audioContextRef.current) {
      pannerNodeRef.current.pan.setValueAtTime(pannerNodeRef.current.pan.value, audioContextRef.current.currentTime);
      pannerNodeRef.current.pan.linearRampToValueAtTime(targetPan, audioContextRef.current.currentTime + 0.5);
    }
  }, [currentSpeaker, spatialAudio]);

  // --- 6. RESIZABLE CANVAS GLASS WAVEFORM VISUALIZER ---
  useEffect(() => {
    const handleResize = () => {
      if (canvasContainerRef.current) {
        setCanvasSize({
          width: canvasContainerRef.current.clientWidth,
          height: canvasContainerRef.current.clientHeight || 100
        });
      }
    };

    const observer = new ResizeObserver(handleResize);
    if (canvasContainerRef.current) {
      observer.observe(canvasContainerRef.current);
    }
    handleResize();

    return () => {
      observer.disconnect();
    };
  }, []);

  // Liquid light rendering math inside RAF
  useEffect(() => {
    let active = true;
    const ctx = canvasRef.current?.getContext("2d");

    const renderLoop = () => {
      if (!active || !ctx || !canvasRef.current) return;

      const w = canvasRef.current.width;
      const h = canvasRef.current.height;
      ctx.clearRect(0, 0, w, h);

      // Extract frequency levels
      const levels: number[] = [];
      const count = 32;

      if (analyserRef.current && isPlaying) {
        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyserRef.current.getByteFrequencyData(dataArray);

        for (let i = 0; i < count; i++) {
          levels.push(dataArray[i * 2] || 0);
        }
      } else {
        // Fluid simulation if paused or mock stream
        const time = Date.now() * 0.003;
        for (let i = 0; i < count; i++) {
          const baseWave = Math.sin(i * 0.2 + time) * 12 + Math.cos(i * 0.5 - time) * 8;
          const playFactor = isPlaying ? 1.5 : 0.2;
          simulatedFrequency.current[i] += (baseWave * playFactor - simulatedFrequency.current[i]) * 0.1;
          levels.push(Math.max(2, simulatedFrequency.current[i] + 15));
        }
      }

      // 1. Render Fluid Liquid Light Gradient Waveform (Beneath the Glass)
      const gradient = ctx.createLinearGradient(0, h, w, 0);
      gradient.addColorStop(0, "rgba(99, 102, 241, 0.45)"); // Indigo
      gradient.addColorStop(0.5, "rgba(168, 85, 247, 0.35)"); // Purple
      gradient.addColorStop(1, "rgba(16, 185, 129, 0.35)");    // Emerald

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(0, h);

      for (let i = 0; i < count; i++) {
        const x = (i / (count - 1)) * w;
        const scaleVal = h * 0.7;
        const value = (levels[i] / 255) * scaleVal;
        const y = h - Math.max(8, value);

        if (i === 0) {
          ctx.lineTo(x, y);
        } else {
          const prevX = ((i - 1) / (count - 1)) * w;
          const prevVal = (levels[i - 1] / 255) * scaleVal;
          const prevY = h - Math.max(8, prevVal);
          const cx = (prevX + x) / 2;
          ctx.quadraticCurveTo(prevX, prevY, cx, (prevY + y) / 2);
        }
      }
      ctx.lineTo(w, h);
      ctx.fill();

      // 2. Render Secondary Glass Reflection Filament Layer
      ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();

      for (let i = 0; i < count; i++) {
        const x = (i / (count - 1)) * w;
        const scaleVal = h * 0.55;
        const value = (levels[i] / 255) * scaleVal;
        const y = h - Math.max(5, value) - 5;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          const prevX = ((i - 1) / (count - 1)) * w;
          const prevVal = (levels[i - 1] / 255) * scaleVal;
          const prevY = h - Math.max(5, prevVal) - 5;
          const cx = (prevX + x) / 2;
          ctx.quadraticCurveTo(prevX, prevY, cx, (prevY + y) / 2);
        }
      }
      ctx.stroke();

      // 3. Render Fluid Energy Particles
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      levels.forEach((lvl, idx) => {
        if (lvl > 40 && Math.random() > 0.85) {
          const px = (idx / count) * w + (Math.random() - 0.5) * 15;
          const py = h - (lvl / 255) * h * 0.6 - Math.random() * 20;
          ctx.beginPath();
          ctx.arc(px, py, Math.random() * 2 + 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      animationFrameId.current = requestAnimationFrame(renderLoop);
    };

    renderLoop();
    return () => {
      active = false;
    };
  }, [canvasRef, isPlaying]);

  // Audio frequency amplitude for voice reactive properties in high-fidelity
  const activeAmplitude = useMemo(() => {
    if (transcriptLines.length === 0 || !isPlaying) return 1.0;
    const progress = currentTime / (duration || 1);
    const lineIndex = transcriptLines.findIndex(line => progress >= line.startPct && progress < line.endPct);
    if (lineIndex === -1) return 1.0;
    
    // Simulate speech amplitude spikes
    const hash = (lineIndex * 41 + Math.floor(currentTime * 4)) % 10;
    return 1.0 + (hash / 20); // Scale multiplier between 1.0 and 1.45
  }, [currentTime, duration, isPlaying, transcriptLines]);

  // --- 7. SIGNATURE FEATURE: AI EDITORIAL STUDIO ASSISTANT ---
  const triggerAiAction = async (action: 'explain' | 'summarize' | 'translate' | 'notes' | 'ask', customText?: string) => {
    setAiGenerating(true);
    
    // Grab text from the magazine's active visual page or transcript line context
    let activeContextText = "";
    if (layoutMode === "hybrid" && pages.length > 0) {
      const activePageIndex = Math.min(Math.floor(currentTime / duration * pages.length), pages.length - 1);
      activeContextText = pages[activePageIndex]?.content || "";
    }
    if (!activeContextText && activeLine) {
      activeContextText = activeLine.content;
    }
    if (!activeContextText && magazine) {
      activeContextText = magazine.title + ": Editorial Insight Digest Segment.";
    }

    const actionText = customText || aiQuestion;
    
    // Append user question/action to chat UI
    let userPromptMessage = "";
    if (action === "explain") userPromptMessage = "Explain what the hosts mean by this paragraph.";
    else if (action === "summarize") userPromptMessage = "Summarize the key takeaways of this section.";
    else if (action === "translate") userPromptMessage = "Translate this discussed segment.";
    else if (action === "notes") userPromptMessage = "Turn this section into study bullet notes.";
    else userPromptMessage = actionText;

    setAiChatLog(prev => [...prev, { role: 'user', text: userPromptMessage }]);
    setAiQuestion("");

    try {
      const companionRes = await fetch("/api/companion-insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: action === "notes" ? "summarize" : action,
          text: activeContextText,
          customQuestion: action === "ask" ? actionText : undefined
        })
      });

      const companionResult = await safeReadJsonResponse(companionRes);
      setAiChatLog(prev => [...prev, { role: 'assistant', text: companionResult.output || "Error: The AI Curator oracle returned empty data." }]);
    } catch (err: any) {
      console.error("AI Editorial Studio error:", err);
      setAiChatLog(prev => [...prev, { role: 'assistant', text: `Sorry, I encountered an issue: ${err.message || "Failed to reach AI reasoning pipelines."}` }]);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleAiQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    triggerAiAction('ask');
  };

  // Convert seconds to clean display string
  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Sections or chapters for publication jumping
  const publicationChapters = [
    { title: "INTRODUCTION", start: 0.0, label: "0:00" },
    { title: "ARTICLE DIALOGUE", start: 0.25, label: "Briefing" },
    { title: "DEEP INJECTION", start: 0.55, label: "Core Argument" },
    { title: "KEY RESOLUTION", start: 0.82, label: "Synthesis" }
  ];

  return (
    <div className="flex flex-col w-full h-full max-w-7xl mx-auto overflow-hidden text-slate-100 font-sans">
      
      {/* HEADER RAIL */}
      <header className="flex items-center justify-between py-5 px-6 border-b border-white/10 z-20 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-tr from-amber-400 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <Headphones size={18} className="text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#d97706]">ConvoMag Studio</span>
              <span className="bg-white/10 text-white/80 text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-bold">Premium Player</span>
            </div>
            <h1 className="text-sm font-bold font-display tracking-tight text-white leading-none">Luxury Editorial Cinema</h1>
          </div>
        </div>

        {/* Tab Toggle: Immersive Capsule vs Hybrid Reader */}
        <div className="bg-white/5 p-1 rounded-xl flex gap-1 border border-white/10 relative z-20">
          <button 
            onClick={() => setLayoutMode("immersive")}
            className={cn(
              "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer",
              layoutMode === "immersive" ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25" : "text-slate-400 hover:text-white"
            )}
          >
            <Compass size={12} />
            <span>Immersive Orb</span>
          </button>
          <button 
            onClick={() => setLayoutMode("hybrid")}
            className={cn(
              "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer",
              layoutMode === "hybrid" ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25" : "text-slate-400 hover:text-white"
            )}
          >
            <FileText size={12} />
            <span>Hybrid Reader</span>
          </button>
        </div>

        <button 
          onClick={onClose} 
          className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-all cursor-pointer"
        >
          <X size={16} />
        </button>
      </header>

      {/* CORE FRAME LAYOUT */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* HYBRID MODE LEFT COLUMN: SYNCHRONIZED ARTICLE EXCERPTS */}
        <AnimatePresence>
          {layoutMode === "hybrid" && (
            <motion.div 
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "45%", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="hidden lg:flex flex-col border-r border-white/10 h-full overflow-hidden shrink-0 bg-black/20"
            >
              <div className="p-5 border-b border-white/10 flex items-center justify-between shrink-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                  <FileText size={12} className="text-indigo-400" />
                  <span>Interactive Reading Sheet</span>
                </span>
                <span className="text-[9px] font-mono text-indigo-400 font-bold uppercase bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">Synced Layout</span>
              </div>

              {/* Page Contents Scroll container */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar scroll-smooth">
                {pages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center py-20 text-slate-500 text-xs font-mono">
                    <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mb-2" />
                    <span>DECODING PUBLICATION CHUNKS...</span>
                  </div>
                ) : (
                  pages.map((page, pIdx) => {
                    const activePageIndex = Math.min(Math.floor(currentTime / (duration || 1) * pages.length), pages.length - 1);
                    const isPageActive = activePageIndex === pIdx;
                    
                    return (
                      <motion.div 
                        key={pIdx}
                        className={cn(
                          "p-6 rounded-2xl border transition-all duration-500",
                          isPageActive 
                            ? "bg-indigo-600/10 border-indigo-500/30 shadow-[0_4px_30px_rgba(99,102,241,0.05)] shadow-inner" 
                            : "bg-white/[0.02] border-white/5"
                        )}
                        animate={{ scale: isPageActive ? 1.01 : 1.0 }}
                      >
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-[10px] font-bold tracking-widest text-[#f59e0b] bg-[#f59e0b]/10 px-2.5 py-0.5 rounded border border-[#f59e0b]/20">PAGE {pIdx + 1}</span>
                          {isPageActive && (
                            <span className="text-[8px] tracking-wider uppercase font-black text-indigo-400 animate-pulse flex items-center gap-1.5 bg-indigo-500/10 px-2 py-0.5 rounded">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 inline-block animate-ping" />
                              <span>Hosts Discussing</span>
                            </span>
                          )}
                        </div>

                        {/* Page content split into paragraphs */}
                        <div className="text-sm font-medium text-slate-300 leading-relaxed space-y-3 font-sans">
                          {page.content.split("\n\n").map((para, paraIdx) => {
                            // Highlighting individual paragraphs based on exact time calculations
                            const paragraphsCount = page.content.split("\n\n").length;
                            const isParaActive = isPageActive && Math.min(Math.floor((currentTime / (duration || 1) * pages.length - pIdx) * paragraphsCount), paragraphsCount - 1) === paraIdx;

                            return (
                              <p 
                                key={paraIdx}
                                className={cn(
                                  "transition-all duration-700 p-2 rounded-lg cursor-pointer hover:bg-white/5",
                                  isParaActive 
                                    ? "text-white bg-indigo-500/20 border-l-2 border-indigo-500 font-semibold" 
                                    : "opacity-60"
                                )}
                                onClick={() => {
                                  // Jump audio to this page's relative proportion
                                  const targetPct = (pIdx + (paraIdx / paragraphsCount)) / pages.length;
                                  seekToPercentage(targetPct);
                                }}
                              >
                                {para}
                              </p>
                            );
                          })}
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* PRIMARY PLAYER CANVAS (Floating Crystal Glass) */}
        <div className="flex-1 flex flex-col justify-center items-center p-6 lg:p-10 relative overflow-hidden">
          
          {/* Subtle Ambient Shift Glow Balls behind the player */}
          <div className="absolute top-[20%] left-[30%] w-60 h-60 bg-indigo-600/15 rounded-full filter blur-[100px] pointer-events-none z-0 select-none animate-pulse" />
          <div className="absolute bottom-[20%] right-[30%] w-72 h-72 bg-emerald-500/10 rounded-full filter blur-[120px] pointer-events-none z-0 select-none" />

          {loading ? (
            <div className="flex flex-col items-center gap-4 z-10 py-16">
              <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
              <div className="text-center">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Assembling Audio Channels...</p>
                <p className="text-[10px] text-slate-500 font-medium mt-1 uppercase">Stitching Magazine Chunks in Full-Scale Space</p>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-xl bg-white/[0.04] backdrop-blur-2xl rounded-[36px] p-6 lg:p-8 border border-white/10 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.6)] relative overflow-hidden z-10 flex flex-col gap-6 lg:gap-8 self-center">
              
              {/* Refraction Lighting Shine overlay */}
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-white/[0.02] via-transparent to-white/[0.06]" />

              {/* ARTWORK POSTER + BRIEFING METADATA */}
              <div className="flex gap-5 items-stretch relative">
                
                {/* Visual Artwork Poster - Living Canvas */}
                <motion.div 
                  className="w-24 h-24 lg:w-28 lg:h-28 rounded-2xl overflow-hidden shadow-2xl relative flex-shrink-0 border border-white/10 bg-gradient-to-b from-indigo-950 via-purple-950 to-emerald-950 flex flex-col items-center justify-center p-3 text-center"
                  animate={{ scale: isPlaying ? [1, 1.02, 1] : 1 }}
                  transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
                >
                  <div className="absolute inset-0 opacity-20 bg-radial bg-gradient-to-tr from-emerald-500 to-indigo-500 filter blur-sm" />
                  
                  {/* Title overlay */}
                  <div className="relative z-10 flex flex-col items-center justify-between h-full">
                    <span className="text-[7px] font-black uppercase tracking-[0.3em] text-[#d97706] mb-1">CONVOMAG</span>
                    <div className="flex-1 flex flex-col justify-center">
                      <span className="text-[9px] font-display font-medium text-slate-400 capitalize block leading-none">Issue 17</span>
                      <p className="text-[9px] font-sans font-extrabold uppercase leading-[1.1] tracking-tighter text-white mt-1 break-words line-clamp-3">
                        {magazine?.title || "THE WAY OF SHADOW"}
                      </p>
                    </div>
                    <span className="text-[6px] font-mono leading-none tracking-widest text-[#34d399] uppercase mt-1">AI Podcast</span>
                  </div>

                  {/* Pulsing micro indicators */}
                  {isPlaying && (
                    <div className="absolute bottom-1 right-2 flex items-end gap-0.5">
                      <span className="w-0.5 h-1.5 bg-emerald-400 animate-[bounce_1s_infinite]" />
                      <span className="w-0.5 h-2.5 bg-emerald-400 animate-[bounce_1.3s_infinite_0.2s]" />
                      <span className="w-0.5 h-1 bg-emerald-400 animate-[bounce_0.8s_infinite_0.4s]" />
                    </div>
                  )}
                </motion.div>

                {/* Typography info + Hosts speaker stats */}
                <div className="flex-1 flex flex-col justify-between py-1 relative">
                  <div>
                    <span className="text-[9px] font-black uppercase text-[#34d399] tracking-widest label-glow mb-1 inline-block">AI Generated Briefing</span>
                    <h2 className="text-lg lg:text-xl font-display font-black tracking-tight text-white line-clamp-1 leading-tight">
                      {magazine?.title || "Editorial Audio Briefing"}
                    </h2>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed line-clamp-1">
                      Synthesized Dialogues on {magazine ? new Date(magazine.created_at).toLocaleDateString() : "Present date"}
                    </p>
                  </div>

                  {/* Professional Multi-Host speaker bulbs */}
                  <div className="flex items-center gap-4 border-t border-white/5 pt-2 mt-2">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "w-2 h-2 rounded-full transition-all duration-500",
                        isPlaying && currentSpeaker.toLowerCase().includes("host a") || currentSpeaker.toLowerCase().includes("liam") || currentSpeaker.toLowerCase().includes("alloy")
                          ? "bg-[#34d399] shadow-[0_0_8px_#34d399] scale-125" 
                          : "bg-slate-500"
                      )} />
                      <span className="text-[9px] font-mono font-bold uppercase text-slate-400">LIAM</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "w-2 h-2 rounded-full transition-all duration-500",
                        isPlaying && currentSpeaker.toLowerCase().includes("host b") || currentSpeaker.toLowerCase().includes("emma") || currentSpeaker.toLowerCase().includes("jane") || currentSpeaker.toLowerCase().includes("puck")
                          ? "bg-[#a855f7] shadow-[0_0_8px_#a855f7] scale-125" 
                          : "bg-slate-500"
                      )} />
                      <span className="text-[9px] font-mono font-bold uppercase text-slate-400">EMMA</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "w-2 h-2 rounded-full transition-all duration-500",
                        isPlaying && currentSpeaker.toLowerCase().includes("narrator")
                          ? "bg-[#d97706] shadow-[0_0_8px_#d97706] scale-125" 
                          : "bg-slate-500"
                      )} />
                      <span className="text-[9px] font-mono font-bold uppercase text-slate-400">NARRATOR</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* MOUNTED HEADSET SPATIAL AUDIO CONTROLLER */}
              <div className="bg-white/[0.02] border border-white/5 rounded-2xl px-4 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-tr from-indigo-500/10 to-indigo-600/20 rounded-xl">
                    <Headphones size={18} className="text-indigo-400 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5 leading-none mb-1">
                      <span>Binaural Headphones Mode</span>
                      <span className="text-[7px] font-bold uppercase bg-[#34d399]/20 text-[#34d399] px-2 py-0.5 rounded tracking-wide border border-[#34d399]/30">8D Studio</span>
                    </h3>
                    <p className="text-[10px] text-slate-400 leading-relaxed">Liam pans left, Emma pans right. Authentic depth.</p>
                  </div>
                </div>
                
                {/* Push Switch */}
                <button 
                  onClick={() => setSpatialAudio(!spatialAudio)}
                  className={cn(
                    "w-11 h-6 rounded-full p-0.5 transition-all outline-none duration-300 cursor-pointer",
                    spatialAudio ? "bg-indigo-600 shadow-[0_0_8px_rgba(99,102,241,0.5)]" : "bg-white/10"
                  )}
                >
                  <div className={cn(
                    "bg-white w-5 h-5 rounded-full shadow transition-all duration-300",
                    spatialAudio ? "translate-x-5" : "translate-x-0"
                  )} />
                </button>
              </div>

              {/* CRYSTAL INTELLIGENT AUDIO ORB & PREVALENT WAVE CONTROLS */}
              <div className="flex flex-col items-center gap-6 py-2 relative bg-white/[0.01] rounded-3xl border border-white/5 p-4">
                
                {/* Audio Orb Centerpiece */}
                <div className="relative flex items-center justify-center w-28 h-28 select-none">
                  
                  {/* Concentric waves pulsing when active */}
                  <AnimatePresence>
                    {isPlaying && (
                      <>
                        <motion.div 
                          className="absolute inset-0 rounded-full bg-gradient-to-tr from-indigo-500/15 to-purple-500/15 pointer-events-none z-0 border border-indigo-500/10"
                          initial={{ scale: 1, opacity: 1 }}
                          animate={{ scale: 1.6, opacity: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ repeat: Infinity, duration: 1.5, ease: "easeOut" }}
                        />
                        <motion.div 
                          className="absolute inset-0 rounded-full bg-gradient-to-tr from-emerald-500/10 to-indigo-500/10 pointer-events-none z-0 border border-emerald-500/10"
                          initial={{ scale: 1, opacity: 1 }}
                          animate={{ scale: 2.1, opacity: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ repeat: Infinity, duration: 2.2, ease: "easeOut", delay: 0.4 }}
                        />
                      </>
                    )}
                  </AnimatePresence>

                  {/* Physical Glowing Orb Orb Button */}
                  <motion.button
                    onClick={togglePlay}
                    className="w-16 h-16 rounded-full flex items-center justify-center p-0.5 pointer-events-auto cursor-pointer z-10 bg-gradient-to-tr from-[#111827] to-[#1f2937] border border-white/20 hover:border-white/40 active:scale-95 transition-all shadow-2xl relative"
                    style={{ scale: activeAmplitude }}
                  >
                    {/* Living gradient fluid center core */}
                    <div className={cn(
                      "absolute inset-0.5 rounded-full bg-gradient-to-tr transition-all duration-1000 opacity-80",
                      isPlaying 
                        ? "from-indigo-500 via-purple-600 to-emerald-500 hover:opacity-100" 
                        : "from-slate-700 to-slate-800 hover:opacity-100"
                    )} />
                    
                    {/* Inner icon overlay */}
                    <div className="relative z-10 text-white">
                      {isPlaying ? (
                        <Pause size={24} fill="currentColor" />
                      ) : (
                        <Play size={24} fill="currentColor" className="ml-1" />
                      )}
                    </div>
                  </motion.button>

                  {/* Speaker visualizer tags floating alongside */}
                  <div className="absolute top-1/2 -translate-y-1/2 left-0 font-mono text-[9px] font-bold tracking-widest text-[#34d399]/75 uppercase">
                    {/* Wave lines */}
                    {isPlaying && currentSpeaker.toLowerCase().includes("host a") ? "● ◉ )))" : "●"}
                  </div>
                  <div className="absolute top-1/2 -translate-y-1/2 right-0 font-mono text-[9px] font-bold tracking-widest text-[#a855f7]/75 uppercase">
                    {/* Wave lines */}
                    {isPlaying && currentSpeaker.toLowerCase().includes("host b") ? "((( ◉ ●" : "●"}
                  </div>
                </div>

                {/* PRECISE LIQUID WAVEFORM VISUALIZER UNDER GLASS */}
                <div 
                  ref={canvasContainerRef}
                  className="w-full h-12 bg-black/45 rounded-2xl relative overflow-hidden border border-white/5 shadow-inner"
                >
                  <canvas 
                    ref={canvasRef}
                    width={canvasSize.width}
                    height={canvasSize.height}
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  />
                  
                  {/* Frosted Layer Overlay representing react-under-glass */}
                  <div className="absolute inset-0 bg-white/[0.02] backdrop-blur-[0.5px] pointer-events-none" />

                  {/* Visualizer scale tags */}
                  <span className="absolute top-1.5 left-2.5 text-[8px] font-mono text-slate-500 font-bold uppercase tracking-widest leading-none z-10">Liquid Light Studio spectrum</span>
                  <span className="absolute bottom-1.5 right-2.5 text-[8px] font-mono text-slate-500 font-bold uppercase z-10">24kHz Wave</span>
                </div>

                {/* SEEK TIMELINE INJECTED WITH GLOWING AI INSIGHT MARKERS */}
                <div className="w-full space-y-2 relative px-1">
                  
                  {/* Slider bar container */}
                  <div className="relative pt-3 pb-2 z-10 group/slider">
                    
                    {/* Traditional seek slide */}
                    <input 
                      type="range"
                      min="0"
                      max="1"
                      step="0.001"
                      value={currentTime / (duration || 1)}
                      onChange={(e) => seekToPercentage(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400 transition-all outline-none"
                    />

                    {/* Dynamic progress highlight track */}
                    <div 
                      className="absolute left-0 top-[18px] h-1.5 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full pointer-events-none shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                      style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                    />

                    {/* Glowing AI Inside Marks sitting directly on track */}
                    {aiInsights.map(insight => {
                      const isVisited = visitedInsights.includes(insight.id);
                      return (
                        <button
                          key={insight.id}
                          className={cn(
                            "absolute w-3.5 h-3.5 rounded-full -translate-y-1.5 hover:scale-125 transition-all cursor-pointer border flex items-center justify-center z-20",
                            isVisited 
                              ? "bg-amber-400 border-amber-500 shadow-[0_0_10px_#f59e0b]" 
                              : "bg-indigo-600/60 border-indigo-400"
                          )}
                          style={{ left: `calc(${insight.pct * 100}% - 7px)`, top: "14px" }}
                          title={insight.title}
                          onClick={() => {
                            setActiveInsight(insight);
                            setShowInsightPanel(true);
                          }}
                        >
                          <span className="text-[6px] font-black text-slate-950">✨</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Milliseconds progress details */}
                  <div className="flex justify-between text-[10px] font-bold text-slate-500 font-mono">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                </div>

                {/* PREMIUM MILESTONE CHAPTERS LIST */}
                <div className="relative w-full border-t border-white/5 pt-3 mt-1.5">
                  <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
                    <span>Publication Chapters</span>
                    <span>Milestone</span>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-1.5">
                    {publicationChapters.map((chapter, index) => {
                      const isActive = (currentTime / (duration || 1)) >= chapter.start && 
                        (index === publicationChapters.length - 1 || (currentTime / (duration || 1)) < publicationChapters[index + 1].start);
                      
                      return (
                        <button
                          key={chapter.title}
                          onClick={() => seekToPercentage(chapter.start)}
                          className={cn(
                            "px-1.5 py-2 text-[8px] rounded-lg border font-sans font-black transition-all text-center leading-none flex flex-col justify-center items-center gap-1 cursor-pointer",
                            isActive 
                              ? "bg-white/10 border-indigo-500 text-white shadow-inner" 
                              : "bg-white/[0.01] border-white/5 text-slate-500 hover:border-white/10 hover:text-slate-300"
                          )}
                        >
                          <span className="truncate max-w-full">{chapter.title}</span>
                          <span className="text-[7.5px] font-mono font-bold text-indigo-400">{chapter.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* TRANSCRIPT TEXT SCREEN WITH CLICK TO SEEK CAPABILITIES */}
              <div className="space-y-3 relative">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Live Transcript (Click to seek)</span>
                  <span className="text-[8px] font-mono text-indigo-400 font-bold uppercase bg-indigo-500/10 px-1.5 py-0.5 rounded">Realtime</span>
                </div>

                {/* Scroller details */}
                <div className="h-28 overflow-y-auto pr-1 text-xs font-semibold text-slate-400 leading-relaxed custom-scrollbar border border-white/5 rounded-2xl p-4 bg-black/15 scroll-smooth relative">
                  {transcriptLines.length === 0 ? (
                    <p className="text-slate-500 italic font-medium">Briefing conversation dialogues currently preparing...</p>
                  ) : (
                    transcriptLines.map((line, idx) => {
                      const isActive = idx === activeLineIndex;
                      return (
                        <motion.div 
                          key={line.id} 
                          className={cn(
                            "mb-3 p-1.5 rounded transition-all duration-300 cursor-pointer text-left",
                            isActive 
                              ? "text-white bg-indigo-500/10 border-l border-indigo-400 font-black" 
                              : "opacity-40 hover:opacity-75"
                          )}
                          onClick={() => seekToPercentage(line.startPct)}
                          animate={{ scale: isActive ? 1.01 : 1.0 }}
                        >
                          <span className="font-mono text-[9px] font-black text-[#f59e0b] uppercase mr-2">{line.speaker}:</span>
                          <span>{line.content}</span>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>
          )}
        </div>

        {/* AI EDITORIAL STUDIO ASSISTANT PANEL */}
        <div className="w-[30%] border-l border-white/10 h-full hidden xl:flex flex-col relative shrink-0 bg-black/10">
          
          <div className="p-5 border-b border-white/10 flex items-center justify-between bg-black/25 shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-amber-400 animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">AI Editorial Assistant</span>
            </div>
            <span className="text-[8.5px] font-mono uppercase bg-[#f59e0b]/20 text-[#f59e0b] px-2 py-0.5 rounded font-black border border-[#f59e0b]/20">Grounded</span>
          </div>

          {/* Dialog Log */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
            {aiChatLog.map((chat, idx) => (
              <div 
                key={idx} 
                className={cn(
                  "p-3.5 rounded-2xl text-xs flex flex-col gap-1 text-left",
                  chat.role === 'user' 
                    ? "bg-indigo-600/20 border border-indigo-500/10 self-end ml-10 text-indigo-100" 
                    : "bg-white/[0.03] border border-white/5 mr-8 text-slate-300"
                )}
              >
                <div className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-slate-400 mb-0.5">
                  <span>{chat.role === 'user' ? "Reader Question" : "AI CURATOR ORACLE"}</span>
                  {chat.role === 'assistant' && <Sparkles size={10} className="text-amber-400" />}
                </div>
                <div className="leading-relaxed font-medium whitespace-pre-wrap">{chat.text}</div>
              </div>
            ))}

            {aiGenerating && (
              <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl mr-8 self-start flex items-center gap-3">
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                <span className="text-[10.5px] font-mono font-black tracking-widest uppercase text-slate-500 animate-pulse">Consulting editorial nodes...</span>
              </div>
            )}
          </div>

          {/* AI CURATE TOOLS DIRECT KEY ACTIONS */}
          <div className="p-4 border-t border-white/10 shrink-0 space-y-2 bg-black/15">
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block text-left">Quick Editorial Requests:</span>
            <div className="grid grid-cols-2 gap-1.5">
              <button 
                onClick={() => triggerAiAction('explain')}
                disabled={aiGenerating || loading}
                className="p-2 bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-white/25 rounded-xl text-[9px] font-semibold text-slate-300 uppercase transition-all flex items-center justify-center gap-1 w-full shrink-0 select-none cursor-pointer"
              >
                <HelpCircle size={11} className="text-amber-400" />
                <span>Explain Terminology</span>
              </button>
              <button 
                onClick={() => triggerAiAction('notes')}
                disabled={aiGenerating || loading}
                className="p-2 bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-white/25 rounded-xl text-[9px] font-semibold text-slate-300 uppercase transition-all flex items-center justify-center gap-1 w-full shrink-0 select-none cursor-pointer"
              >
                <FileText size={11} className="text-indigo-400" />
                <span>Draft Context Notes</span>
              </button>
              <button 
                onClick={() => triggerAiAction('summarize')}
                disabled={aiGenerating || loading}
                className="p-2 bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-white/25 rounded-xl text-[9px] font-semibold text-slate-300 uppercase transition-all flex items-center justify-center gap-1 w-full shrink-0 select-none cursor-pointer"
              >
                <Check size={11} className="text-emerald-400" />
                <span>Takeaways</span>
              </button>
              <button 
                onClick={() => triggerAiAction('translate')}
                disabled={aiGenerating || loading}
                className="p-2 bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-white/25 rounded-xl text-[9px] font-semibold text-slate-300 uppercase transition-all flex items-center justify-center gap-1 w-full shrink-0 select-none cursor-pointer"
              >
                <Globe size={11} className="text-blue-400" />
                <span>Translate Dialogue</span>
              </button>
            </div>
          </div>

          {/* Form ask field */}
          <form onSubmit={handleAiQuestionSubmit} className="p-4 border-t border-white/10 bg-black/25 flex gap-2 items-center">
            <input 
              type="text" 
              placeholder="Ask Oracle about this section..." 
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              disabled={aiGenerating || loading}
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500/50 transition-all font-sans font-medium"
            />
            <button 
              type="submit" 
              disabled={aiGenerating || !aiQuestion.trim()}
              className="w-9 h-9 shrink-0 bg-indigo-600 text-white rounded-xl flex items-center justify-center hover:bg-indigo-700 active:scale-90 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              <Send size={14} />
            </button>
          </form>

        </div>

      </div>

      {/* FLOAT SLIDE UP AI INSIGHT BOARD DRAWER PANEL */}
      <AnimatePresence>
        {activeInsight && showInsightPanel && (
          <div className="fixed inset-0 z-50 flex items-end justify-center pointer-events-none p-6">
            
            {/* Soft click out blocking curtain backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#0f172a]/55 backdrop-blur-xs pointer-events-auto"
              onClick={() => setShowInsightPanel(false)}
            />

            {/* Glowing Frosted Glass Drawer Board */}
            <motion.div 
              initial={{ y: "150%" }}
              animate={{ y: 0 }}
              exit={{ y: "150%" }}
              transition={{ type: "spring", damping: 25, stiffness: 180 }}
              className="w-full max-w-lg bg-[#0f172a]/95 backdrop-blur-3xl rounded-[32px] p-6 border border-white/10 shadow-[0_40px_100px_rgba(0,0,0,0.8)] pointer-events-auto flex flex-col gap-4 relative"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b] animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#f59e0b]">Active AI Curated Insight</span>
                </div>
                <button 
                  onClick={() => setShowInsightPanel(false)}
                  className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer transition-all"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="space-y-2 text-left">
                <h4 className="text-base font-bold font-display tracking-tight text-white">{activeInsight.title}</h4>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">{activeInsight.description}</p>
              </div>

              {/* Related reference articles */}
              <div className="border-t border-white/5 pt-3.5 space-y-2 text-left">
                <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block">Related Research Documents:</span>
                <div className="space-y-1.5">
                  {activeInsight.relatedArticles.map((article, index) => (
                    <div 
                      key={index}
                      className="p-2.5 bg-white/[0.02] border border-white/5 rounded-xl text-[11px] font-semibold text-slate-300 flex items-center justify-between hover:bg-white/[0.05] transition-all cursor-pointer"
                      onClick={() => {
                        // Ground chat assistant to this related article to inquire
                        triggerAiAction('ask', `Can you explain more about this related paper: "${article}"?`);
                        setShowInsightPanel(false);
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <FileText size={11} className="text-indigo-400" />
                        <span className="truncate">{article}</span>
                      </div>
                      <span className="text-[9px] font-bold text-slate-500 uppercase flex items-center gap-1 font-mono">
                        <span>Research Reference</span>
                        <ChevronRight size={10} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

          </div>
        )}
      </AnimatePresence>

      {/* HIDDEN SOUND UTILITY LAYER */}
      {audioUrl && (
        <audio 
          ref={audioRef} 
          src={audioUrl} 
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleTimeUpdate}
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />
      )}

    </div>
  );
}
