import React, { useState, useEffect, useRef } from "react";
import { 
  ArrowLeft, Send, Sparkles, AlertCircle, ChevronLeft, ChevronRight,
  Menu, X, MessageSquare, Mic, BookOpen, FileText, Volume2, VolumeX,
  HelpCircle, Maximize2, Brain, Layout, Eye, Search, Layers, Command, Loader2, Cpu,
  PlayCircle, Music, Activity, Zap, Bookmark, BookmarkCheck, PenTool, Eraser, Sliders, Check, Languages
} from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import { motion, AnimatePresence } from "motion/react";
import CanvasDraw from "react-canvas-draw";
import type { MagazineDetails } from "../types";
import NeuralBriefingPlayer from "./NeuralBriefingPlayer";
import MagazineFlipbook from "./MagazineFlipbook";
import OrbWithMenu from "./OrbWithMenu";
import { safeReadJsonResponse } from "../lib/utils";
import { usePageContent } from "../contexts/PageContentContext";

// PDF.js worker setup
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

function ThoughtAccordion({ thought, isThinking }: { thought: string; isThinking?: boolean }) {
  const [isOpen, setIsOpen] = useState(true);
  
  return (
    <div className="mb-4 w-full rounded-2xl border border-indigo-100 bg-indigo-50/50 overflow-hidden transition-all duration-300">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-[10px] font-bold text-indigo-600 hover:bg-indigo-100/50 transition-colors select-none cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Brain className={`w-4 h-4 ${isThinking ? "animate-pulse" : ""}`} />
          <span className="uppercase tracking-widest text-[9px]">Neural Thread</span>
        </div>
        <span className="text-[8px] opacity-60 uppercase font-black tracking-tighter">
          {isOpen ? "Collapse" : "Trace"}
        </span>
      </button>
      {isOpen && (
        <motion.div 
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          className="px-4 pb-4 pt-1 text-[11px] text-slate-500 leading-relaxed font-medium bg-white/50 border-t border-indigo-100/50 max-h-48 overflow-y-auto whitespace-pre-wrap select-text selection:bg-indigo-100"
        >
          {thought}
          {isThinking && <span className="inline-block w-1.5 h-3.5 ml-1 bg-indigo-400 animate-pulse rounded-full" />}
        </motion.div>
      )}
    </div>
  );
}

// Downsample floating point audio channel data from inputSampleRate to 16000Hz and map to 16-bit Int16 PCM
function downsampleAndEncodePCM(buffer: Float32Array, inputSampleRate: number): string {
  const targetSampleRate = 16000;
  const ratio = inputSampleRate / targetSampleRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Int16Array(newLength);
  
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    const sample = count > 0 ? accum / count : 0;
    const s = Math.max(-1, Math.min(1, sample));
    result[offsetResult] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }

  // Convert array to binary string and base64 encode
  const bytes = new Uint8Array(result.buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Convert Little Endian signed 16-bit PCM base64 string back into Float32Array
function base64ToPCMFloat32(base64: string): Float32Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const numSamples = len / 2;
  const float32 = new Float32Array(numSamples);
  const view = new DataView(new ArrayBuffer(len));
  
  for (let i = 0; i < len; i++) {
    view.setUint8(i, binaryString.charCodeAt(i));
  }
  
  for (let i = 0; i < numSamples; i++) {
    const int16 = view.getInt16(i * 2, true);
    float32[i] = int16 / 32768;
  }
  return float32;
}

// Simple heuristic parser for Cognitive X-Ray Ingest Mode
function parsePageSemantics(content: string = "") {
  if (!content) {
    return {
      summary: "Initializing cluster ingest. Grounding sequence not completed for this index segment.",
      keywords: ["Ingest Node", "Quantum Parsing", "Semantic Alignment"],
      entities: [
        { name: "Cluster Sync", type: "system", weight: 92, count: 1 },
        { name: "Gemini Fabric", type: "platform", weight: 88, count: 1 }
      ],
      difficulty: "Neutral",
      sentiment: "Balanced",
      readingTime: "1 min"
    };
  }

  // Simple heuristic parser
  const cleanText = content.replace(/[#*`_[\]()-]/g, " ").trim();
  const words = cleanText.split(/\s+/).filter(w => w.length > 3);
  
  const totalWords = words.length;
  const readingTime = Math.max(1, Math.ceil(totalWords / 160)) + " min read";

  const entityMap: Record<string, { type: string, count: number }> = {};
  const entityMatches: string[] = cleanText.match(/\b[A-Z][a-zA-Z0-9]{3,}\b(\s+\b[A-Z][a-zA-Z0-9]{2,}\b)*/g) || [];
  
  entityMatches.forEach(entity => {
    const lower = entity.toLowerCase().trim();
    const blacklist = ["the", "this", "that", "with", "from", "each", "they", "then", "there", "their", "will", "what", "when", "where", "your", "more", "also", "some", "many", "most", "about", "been"];
    if (blacklist.includes(lower) || entity.length < 3) return;
    
    let type = "Concept";
    if (/\b(inc|corp|ltd|co|google|stripe|apple|microsoft|amazon|meta|openai|nvidia|tesla|amd|ibm)\b/i.test(lower)) {
      type = "Organization";
    } else if (/\b(john|buena|david|mary|greg|sarah|james|rob|philip|barnes|karen|michael|william|robert|linda|ceo|founder|director|manager)\b/i.test(lower)) {
      type = "Person";
    } else if (/\b(ai|ml|neural|api|pdf|sdk|database|cloud|quantum|cryptography|react|typescript|python|rust|wasm|model|agent|gpt|gemini)\b/i.test(lower)) {
      type = "Tech / Framework";
    }

    if (entityMap[entity]) {
      entityMap[entity].count++;
    } else {
      entityMap[entity] = { type, count: 1 };
    }
  });

  const entities = Object.entries(entityMap)
    .map(([name, val]) => ({
      name,
      type: val.type,
      count: val.count,
      weight: Math.min(100, Math.round(50 + val.count * 12))
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  if (entities.length === 0) {
    const wordFreq: Record<string, number> = {};
    words.forEach(w => {
      const iw = w.toLowerCase();
      if (iw.length > 5 && !["should", "people", "through", "between", "without", "before", "around", "system", "development"].includes(iw)) {
        wordFreq[w] = (wordFreq[w] || 0) + 1;
      }
    });
    
    Object.entries(wordFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .forEach(([name, count]) => {
        entities.push({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          type: "Key Topic",
          count,
          weight: Math.min(100, 30 + count * 15)
        });
      });
  }

  const sentences = content.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 15);
  let summary = "";
  if (sentences.length <= 2) {
    summary = sentences.join(". ") + ".";
  } else {
    const cleanSent = sentences.map(s => s.replace(/[#*`_[\]()]/g, "").trim());
    summary = `${cleanSent[0]}. ${cleanSent[1] || ""}. Analysis indicates a clear focus on strategic outcomes.`;
  }

  const keywords = entities.map(e => e.name).slice(0, 4);
  if (keywords.length < 2) {
    keywords.push("Synthesis Layer", "Grounding Nodes");
  }

  let difficulty = "Medium";
  if (words.length > 250) difficulty = "Advanced";
  else if (words.length < 80) difficulty = "Introductory";

  let sentiment = "Neutral";
  const positiveCount = (content.toLowerCase().match(/(success|profit|growth|optimize|efficient|advanced|secure|elite|perfect|best|leader|top|pioneer|innovat|growth|win|stellar|premium)/g) || []).length;
  const negativeCount = (content.toLowerCase().match(/(fail|error|risk|warn|critical|bad|cost|expense|slow|legacy|issue|deficit|decrease)/g) || []).length;
  if (positiveCount > negativeCount + 2) sentiment = "Highly Positive 📈";
  else if (negativeCount > positiveCount + 1) sentiment = "Risk Alert ⚠️";

  return {
    summary: summary.length > 200 ? summary.substring(0, 200) + "..." : summary,
    keywords,
    entities,
    difficulty,
    sentiment,
    readingTime
  };
}

// --- PHYSICAL PAPER-TURN SOUND SYNTHESIS ENGINE ---
export function playPaperTurnSound(volumeValue = 0.5, soundType = "glossy") {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    // Create master gain
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(volumeValue, ctx.currentTime + 0.05);
    masterGain.connect(ctx.destination);

    if (soundType === "swoosh") {
      const bufferSize = ctx.sampleRate * 0.4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(3.0, ctx.currentTime);
      filter.frequency.setValueAtTime(800, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.35);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      
      noise.start();
    } else if (soundType === "parchment") {
      const bufferSize = ctx.sampleRate * 0.6;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const crackle = Math.random() > 0.96 ? (Math.random() * 0.4 - 0.2) : 0;
        data[i] = (Math.random() * 2 - 1) * 0.15 + crackle;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(1.5, ctx.currentTime);
      filter.frequency.setValueAtTime(450, ctx.currentTime);
      filter.frequency.linearRampToValueAtTime(120, ctx.currentTime + 0.5);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      
      const tapOsc = ctx.createOscillator();
      const tapGain = ctx.createGain();
      tapOsc.type = "sine";
      tapOsc.frequency.setValueAtTime(120, ctx.currentTime + 0.45);
      tapOsc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.55);
      
      tapGain.gain.setValueAtTime(0, ctx.currentTime);
      tapGain.gain.setValueAtTime(0.15, ctx.currentTime + 0.45);
      tapGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      
      tapOsc.connect(tapGain);
      tapGain.connect(masterGain);
      
      noise.start();
      tapOsc.start();
      tapOsc.stop(ctx.currentTime + 0.6);
    } else if (soundType === "whisper") {
      const bufferSize = ctx.sampleRate * 0.3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1200, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.25);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      noise.start();
    } else {
      const bufferSize = ctx.sampleRate * 0.55;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.3;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const rollFilter = ctx.createBiquadFilter();
      rollFilter.type = "bandpass";
      rollFilter.Q.setValueAtTime(2.2, ctx.currentTime);
      rollFilter.frequency.setValueAtTime(1000, ctx.currentTime);
      rollFilter.frequency.exponentialRampToValueAtTime(350, ctx.currentTime + 0.45);

      const volumeEnvelope = ctx.createGain();
      volumeEnvelope.gain.setValueAtTime(0, ctx.currentTime);
      volumeEnvelope.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 0.08);
      volumeEnvelope.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

      const thumpOsc = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thumpOsc.type = "sine";
      thumpOsc.frequency.setValueAtTime(90, ctx.currentTime + 0.32);
      thumpOsc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.48);

      thumpGain.gain.setValueAtTime(0, ctx.currentTime);
      thumpGain.gain.setValueAtTime(0.18, ctx.currentTime + 0.32);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.48);

      noise.connect(rollFilter);
      rollFilter.connect(volumeEnvelope);
      volumeEnvelope.connect(masterGain);

      thumpOsc.connect(thumpGain);
      thumpGain.connect(masterGain);

      noise.start();
      thumpOsc.start();
      thumpOsc.stop(ctx.currentTime + 0.55);
    }
  } catch (err) {
    console.warn("Audio Context fail", err);
  }
}

export default function Reader({ magazineId, onBack, onHome, onEnrich, initialPage = 0 }: { magazineId: string, onBack: () => void, onHome?: () => void, onEnrich: (id: string) => void, initialPage?: number }) {
  const [data, setData] = useState<MagazineDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [numPages, setNumPages] = useState<number>(0);
  const [activeViewMode, setActiveViewMode] = useState<"flip" | "text" | "glass" | "flip3d">("flip");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showBriefing, setShowBriefing] = useState(false);
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [pageDims, setPageDims] = useState<{width: number, height: number} | null>(null);
  const canvasRef = useRef<any>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // --- PREMIUM SENSORY & DUAL PAGE SPREAD VARIABLES ---
  const [spreadMode, setSpreadMode] = useState<boolean>(true);
  const [paperSoundType, setPaperSoundType] = useState<string>("glossy");
  const [soundVolume, setSoundVolume] = useState<number>(0.5);
  const [activeSidebarTab, setActiveSidebarTab] = useState<"ai" | "sensory" | "insight">("sensory");
  const [ambientMusic, setAmbientMusic] = useState<string>("off");
  const [showPaperGloss, setShowPaperGloss] = useState<boolean>(true);
  const [creaseContrast, setCreaseContrast] = useState<number>(0.15);
  const [approvedIdeas, setApprovedIdeas] = useState<Record<string, boolean>>({
    taptic: true,
    truetone: false,
    multiuser: false,
    fontadjust: false
  });

  // --- PREMIUM ULTRA-DPI, ZOOM & PROGRESSIVE LOADING ---
  const [zoomFactor, setZoomFactor] = useState<number>(1.0);
  const [dpiSetting, setDpiSetting] = useState<number>(300); // Luxury default
  const [leftPageLoaded, setLeftPageLoaded] = useState<boolean>(false);
  const [rightPageLoaded, setRightPageLoaded] = useState<boolean>(false);
  const [singlePageLoaded, setSinglePageLoaded] = useState<boolean>(false);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const [spotlightPos, setSpotlightPos] = useState({ x: 40, y: 40 });
  const [isHoveredCover, setIsHoveredCover] = useState<boolean>(false);
  const [paperPulpTexture, setPaperPulpTexture] = useState<boolean>(true);
  const [gradingFilter, setGradingFilter] = useState<"hdr" | "warm" | "natural" | "off">("hdr");

  // Track cursor coordinates dynamically to drive real-time specular angle reflex vectors
  const handleMouseMoveGloss = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setMousePos({ x, y });
  };

  // Automated reset of progressive high-resLoaded switches on turn transition
  useEffect(() => {
    setLeftPageLoaded(false);
    setRightPageLoaded(false);
    setSinglePageLoaded(false);
  }, [currentPage, zoomFactor, spreadMode, dpiSetting]);

  // --- INTEGRATED COFFEE TABLE & AI COMPANION STATES ---
  const [isOpened, setIsOpened] = useState<boolean>(false);
  const [isOpening, setIsOpening] = useState<boolean>(false);

  const handleInitiateOpen = () => {
    if (isOpening || isOpened) return;
    setIsOpening(true);
    if (paperSoundType !== "mute") {
      playPaperTurnSound(soundVolume * 1.5, paperSoundType);
    }
    setTimeout(() => {
      setIsOpened(true);
      setIsOpening(false);
    }, 1500);
  };
  const [selectedText, setSelectedText] = useState<string>("");
  const [selectedRangeRect, setSelectedRangeRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [showHighlightMenu, setShowHighlightMenu] = useState<boolean>(false);

  interface Hotspot {
    id: string;
    type: "explain" | "summarize" | "ask" | "translate" | "listen";
    pageIndex: number;
    text: string;
    title: string;
    content: string;
    audioUrl?: string;
    x: number;
    y: number;
    isGenerating: boolean;
  }
  const [hotspots, setHotspots] = useState<Hotspot[]>([]);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);

  const [customAiQuery, setCustomAiQuery] = useState<string>("");
  const [showAskInput, setShowAskInput] = useState<boolean>(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState<boolean>(false);

  const [activeAudioElement, setActiveAudioElement] = useState<HTMLAudioElement | null>(null);
  const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);

  // Natural local speech synthesis backup engine
  const speakLocally = (textToSpeak: string) => {
    setIsAudioLoading(false);
    const synth = window.speechSynthesis;
    if (!synth) return;
    try {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.rate = 1.05;
      utterance.volume = soundVolume;
      const voices = synth.getVoices();
      const premiumVoice = voices.find(v => v.lang.startsWith("en") && (v.name.includes("Google") || v.name.includes("Natural") || v.name.includes("Premium")));
      if (premiumVoice) utterance.voice = premiumVoice;
      synth.speak(utterance);
    } catch (err) {
      console.warn("Local speech failed:", err);
    }
  };

  useEffect(() => {
    return () => {
      try {
        window.speechSynthesis?.cancel();
        if (activeAudioElement) {
          activeAudioElement.pause();
        }
      } catch (e) {}
    };
  }, [activeAudioElement]);

  const handleSelectionCheck = (event: React.MouseEvent | React.TouchEvent) => {
    setTimeout(() => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) {
        setShowHighlightMenu(false);
        return;
      }

      const text = selection.toString().trim();
      if (text.length > 5) {
        setSelectedText(text);
        try {
          const range = selection.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          const arena = document.getElementById("reader-arena");
          if (arena) {
            const pRect = arena.getBoundingClientRect();
            setSelectedRangeRect({
              left: rect.left - pRect.left + (rect.width / 2),
              top: rect.top - pRect.top,
              width: rect.width,
              height: rect.height
            });
          } else {
            setSelectedRangeRect({
              left: rect.left + rect.width / 2,
              top: rect.top,
              width: rect.width,
              height: rect.height
            });
          }
          setShowHighlightMenu(true);
        } catch (err) {
          console.warn("Selection metrics lookup error:", err);
        }
      } else {
        setShowHighlightMenu(false);
      }
    }, 45);
  };

  const handleCompanionAction = async (
    action: "explain" | "summarize" | "ask" | "translate" | "listen", 
    selectedTextToUse: string, 
    language?: string, 
    customPrompt?: string
  ) => {
    if (!selectedTextToUse || !selectedTextToUse.trim()) return;

    if (paperSoundType !== "mute") {
      playPaperTurnSound(soundVolume, "whisper");
    }

    const uniqueId = `hotspot-${Date.now()}`;
    const arenaBox = document.getElementById("reader-arena");
    let relativeX = 50;
    let relativeY = 50;

    if (selectedRangeRect && arenaBox) {
      const containerRect = arenaBox.getBoundingClientRect();
      relativeX = (selectedRangeRect.left / containerRect.width) * 100;
      relativeY = ((selectedRangeRect.top + (selectedRangeRect.height / 2)) / containerRect.height) * 100;
      // Clamp bounds slightly to keep within viewport
      relativeX = Math.max(10, Math.min(90, relativeX));
      relativeY = Math.max(15, Math.min(85, relativeY));
    } else {
      relativeX = 25 + Math.random() * 50;
      relativeY = 25 + Math.random() * 50;
    }

    const titleMap = {
      explain: "AI Clarified Concept",
      summarize: "AI Perspective Summary",
      ask: "AI Query Consultation",
      translate: `AI Parallel Translatio • ${language || "Spanish"}`,
      listen: "AI Read Aloud Companion"
    };

    const newHotspot: Hotspot = {
      id: uniqueId,
      type: action,
      pageIndex: currentPage,
      text: selectedTextToUse,
      title: titleMap[action],
      content: "Invoking Gemini layout model and reading oracle insights...",
      x: relativeX,
      y: relativeY,
      isGenerating: true
    };

    setHotspots(prev => [...prev, newHotspot]);
    setActiveHotspotId(uniqueId);
    setActiveSidebarTab("insight");
    setIsSidebarOpen(true);
    setShowHighlightMenu(false);
    setShowAskInput(false);
    setShowLanguagePicker(false);

    if (action === "listen") {
      setIsAudioLoading(true);
      try {
        const res = await fetch("/api/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: selectedTextToUse })
        });
        const ansJson = await safeReadJsonResponse(res);
        if (ansJson.localFallback) {
          setHotspots(prev => prev.map(h => h.id === uniqueId ? { ...h, isGenerating: false, content: "Locally synthesizing selected passage text recitation." } : h));
          speakLocally(selectedTextToUse);
        } else if (ansJson.audio) {
          const blobPath = `data:audio/mp3;base64,${ansJson.audio}`;
          const currentAudio = new Audio(blobPath);
          setActiveAudioElement(currentAudio);
          currentAudio.volume = soundVolume;
          currentAudio.play();
          setHotspots(prev => prev.map(h => h.id === uniqueId ? { ...h, isGenerating: false, content: "Playing natural-sounding text recitation.", audioUrl: blobPath } : h));
          setIsAudioLoading(false);
        } else {
          throw new Error("TTS response empty");
        }
      } catch (err: any) {
        console.warn("Text audio synthesis failed, fallback local synth:", err);
        setHotspots(prev => prev.map(h => h.id === uniqueId ? { ...h, isGenerating: false, content: "Synthesizing text using offline local voice synth." } : h));
        speakLocally(selectedTextToUse);
      }
      return;
    }

    try {
      const response = await fetch("/api/companion-insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          text: selectedTextToUse,
          language,
          customQuestion: customPrompt
        })
      });
      const dataJson = await safeReadJsonResponse(response);
      if (response.ok && dataJson.output) {
        setHotspots(prev => prev.map(h => h.id === uniqueId ? { ...h, isGenerating: false, content: dataJson.output } : h));
      } else {
        throw new Error(dataJson.error || "Service did not respond with output.");
      }
    } catch (error: any) {
      console.error("AI companion insight lookup error:", error);
      setHotspots(prev => prev.map(h => h.id === uniqueId ? { ...h, isGenerating: false, content: `Failed to synthesize explanation: ${error.message}` } : h));
    }
  };

  const ambientOscRef = useRef<any[]>([]);
  const ambientOscContextRef = useRef<AudioContext | null>(null);

  const startAmbientSynth = (type: string, volume: number) => {
    stopAmbientSynth();
    if (type === "off") return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      ambientOscContextRef.current = ctx;

      const masterLocGain = ctx.createGain();
      masterLocGain.gain.setValueAtTime(volume * 0.4, ctx.currentTime);
      masterLocGain.connect(ctx.destination);

      if (type === "focus") {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const osc3 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();

        osc1.type = "sine";
        osc1.frequency.setValueAtTime(110, ctx.currentTime);

        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(165, ctx.currentTime);

        osc3.type = "sine";
        osc3.frequency.setValueAtTime(220, ctx.currentTime);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(300, ctx.currentTime);

        const fGain = ctx.createGain();
        fGain.gain.setValueAtTime(0.5, ctx.currentTime);

        osc1.connect(filter);
        osc2.connect(filter);
        osc3.connect(filter);
        filter.connect(fGain);
        fGain.connect(masterLocGain);

        osc1.start();
        osc2.start();
        osc3.start();

        ambientOscRef.current = [osc1, osc2, osc3, fGain, filter, ctx];

        const swingFilter = () => {
          if (!ambientOscContextRef.current || ctx.state === "closed") return;
          try {
            const now = ctx.currentTime;
            filter.frequency.linearRampToValueAtTime(150 + Math.random() * 250, now + 4 + Math.random() * 4);
            const tm = setTimeout(swingFilter, 8000);
            ambientOscRef.current.push(tm);
          } catch (e) {}
        };
        swingFilter();

      } else if (type === "library") {
        const bufferSize = ctx.sampleRate * 2.5;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + (0.02 * white)) / 1.02;
          lastOut = data[i];
          data[i] *= 4.5;
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = "lowpass";
        lowpass.frequency.setValueAtTime(400, ctx.currentTime);

        noise.connect(lowpass);
        lowpass.connect(masterLocGain);
        noise.start();

        ambientOscRef.current = [noise, lowpass, ctx];

        const triggerRustle = () => {
          if (!ambientOscContextRef.current || ctx.state === "closed") return;
          try {
            const now = ctx.currentTime;
            const rustleOsc = ctx.createOscillator();
            const rustleGain = ctx.createGain();
            const rustleFilter = ctx.createBiquadFilter();

            rustleOsc.type = "triangle";
            rustleOsc.frequency.setValueAtTime(200 + Math.random() * 500, now);
            rustleFilter.type = "bandpass";
            rustleFilter.frequency.setValueAtTime(1000 + Math.random() * 1000, now);
            rustleFilter.Q.setValueAtTime(2, now);

            rustleGain.gain.setValueAtTime(0, now);
            rustleGain.gain.linearRampToValueAtTime(0.015 + Math.random() * 0.025, now + 0.1);
            rustleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4 + Math.random() * 0.6);

            rustleOsc.connect(rustleFilter);
            rustleFilter.connect(rustleGain);
            rustleGain.connect(masterLocGain);

            rustleOsc.start();
            rustleOsc.stop(now + 1.2);
          } catch (e) {}

          const nextTimeout = 3000 + Math.random() * 10000;
          const tm = setTimeout(triggerRustle, nextTimeout);
          if (ambientOscRef.current) ambientOscRef.current.push(tm);
        };
        triggerRustle();

      } else if (type === "rain") {
        const bufferSize = ctx.sampleRate * 2.0;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const rainFilter = ctx.createBiquadFilter();
        rainFilter.type = "bandpass";
        rainFilter.frequency.setValueAtTime(1500, ctx.currentTime);
        rainFilter.Q.setValueAtTime(0.8, ctx.currentTime);

        const rGain = ctx.createGain();
        rGain.gain.setValueAtTime(0.4, ctx.currentTime);

        noise.connect(rainFilter);
        rainFilter.connect(rGain);
        rGain.connect(masterLocGain);
        noise.start();

        ambientOscRef.current = [noise, rainFilter, rGain, ctx];

        const triggerPatter = () => {
          if (!ambientOscContextRef.current || ctx.state === "closed") return;
          try {
            const now = ctx.currentTime;
            const clickGain = ctx.createGain();
            clickGain.gain.setValueAtTime(0, now);
            clickGain.gain.linearRampToValueAtTime(0.04 * (Math.random() * 0.6 + 0.4), now + 0.002);
            clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02 + Math.random() * 0.03);

            const clickOsc = ctx.createOscillator();
            clickOsc.type = "sine";
            clickOsc.frequency.setValueAtTime(3000 + Math.random() * 4000, now);

            clickOsc.connect(clickGain);
            clickGain.connect(masterLocGain);

            clickOsc.start();
            clickOsc.stop(now + 0.06);
          } catch (e) {}

          const nextTimeout = 30 + Math.random() * 220;
          const tm = setTimeout(triggerPatter, nextTimeout);
          if (ambientOscRef.current) ambientOscRef.current.push(tm);
        };
        triggerPatter();
      }
    } catch (e) {
      console.warn("Ambient synthesis crash", e);
    }
  };

  const stopAmbientSynth = () => {
    try {
      if (ambientOscRef.current) {
        ambientOscRef.current.forEach(node => {
          if (typeof node === "number") {
            clearTimeout(node);
          } else {
            try { node.stop(); } catch (e) {}
            try { node.disconnect(); } catch (e) {}
          }
        });
      }
      if (ambientOscContextRef.current) {
        ambientOscContextRef.current.close();
      }
    } catch (e) {}
    ambientOscRef.current = [];
    ambientOscContextRef.current = null;
  };

  useEffect(() => {
    startAmbientSynth(ambientMusic, soundVolume);
    return () => {
      stopAmbientSynth();
    };
  }, [ambientMusic, soundVolume]);
  
  const { setPages, getCachedPages } = usePageContent();

  const totalPages = numPages || (data?.pages?.length || 1);

  const HEYZINE_DOMAIN = "https://heyzine.com";

  const getIframeOrigin = () => {
    if (data?.magazine?.url) {
      try {
        const parsed = new URL(data.magazine.url);
        return parsed.origin;
      } catch (e) {
        return HEYZINE_DOMAIN;
      }
    }
    return HEYZINE_DOMAIN;
  };

  const syncPageToIframe = (pageNum: number) => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      const payload = JSON.stringify({
        type: "gotoPage",
        page: pageNum + 1
      });
      const targetOrigin = getIframeOrigin();
      iframeRef.current.contentWindow.postMessage(payload, targetOrigin);
    }
  };

  const handleSetPage = (pageNum: number) => {
    const total = totalPages;
    const safePage = Math.max(0, Math.min(total - 1, pageNum));
    
    if (paperSoundType !== "mute") {
      playPaperTurnSound(soundVolume, paperSoundType);
    }
    
    setCurrentPage(safePage);
    syncPageToIframe(safePage);
  };

  const [query, setQuery] = useState("");
  const [isThinkingMode, setIsThinkingMode] = useState(false);
  const [chatLog, setChatLog] = useState<{ role: "user" | "ai", text: string, thought?: string, isThinking?: boolean, citations?: number[] }[]>([]);
  const [chatStreaming, setChatStreaming] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // --- Real-time Gemini Live Voice System Integration ---
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string>("Disconnected");
  const [isMuted, setIsMuted] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const audioSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<any[]>([]);
  const isMutedRef = useRef<boolean>(false);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    return () => {
      stopVoiceSession();
    };
  }, [magazineId]);

  const clearPlaybackQueue = () => {
    activeSourcesRef.current.forEach(source => {
      try {
        source.stop();
      } catch (e) {}
    });
    activeSourcesRef.current = [];
    nextStartTimeRef.current = 0;
  };

  const playAudioChunk = (audioCtx: AudioContext, base64: string, nextStartRef: React.MutableRefObject<number>) => {
    const float32Data = base64ToPCMFloat32(base64);
    if (float32Data.length === 0) return;
    
    const sampleRate = 24000; // Gemini Live standard output rate
    const buffer = audioCtx.createBuffer(1, float32Data.length, sampleRate);
    buffer.copyToChannel(float32Data, 0);
    
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(audioCtx.destination);
    
    const currentTime = audioCtx.currentTime;
    let playTime = nextStartRef.current;
    if (playTime < currentTime) {
      playTime = currentTime + 0.05; // tiny latency gap to prevent clicks
    }
    
    source.start(playTime);
    activeSourcesRef.current.push(source);
    
    nextStartRef.current = playTime + buffer.duration;
  };

  const stopVoiceSession = () => {
    setIsVoiceActive(false);
    setVoiceStatus("Disconnected");

    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }

    clearPlaybackQueue();

    if (audioProcessorRef.current) {
      try {
        audioProcessorRef.current.disconnect();
      } catch (e) {}
      audioProcessorRef.current = null;
    }

    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.disconnect();
      } catch (e) {}
      audioSourceRef.current = null;
    }

    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
      } catch (e) {}
      mediaStreamRef.current = null;
    }

    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (e) {}
      audioContextRef.current = null;
    }
  };

  const startVoiceSession = async () => {
    try {
      setVoiceStatus("Connecting...");
      setIsVoiceActive(true);

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/live?magazineId=${magazineId}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtxClass({ sampleRate: 16000 });
      audioContextRef.current = audioCtx;
      nextStartTimeRef.current = 0;
      activeSourcesRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      mediaStreamRef.current = stream;

      const source = audioCtx.createMediaStreamSource(stream);
      audioSourceRef.current = source;

      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      audioProcessorRef.current = processor;

      source.connect(processor);
      processor.connect(audioCtx.destination);

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current) return;
        if (ws.readyState !== WebSocket.OPEN) return;

        const inputData = e.inputBuffer.getChannelData(0);
        const sampleRate = audioCtx.sampleRate;
        const base64Audio = downsampleAndEncodePCM(inputData, sampleRate);
        
        ws.send(JSON.stringify({ audio: base64Audio }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          
          if (msg.status === "connected") {
            setVoiceStatus("Listening");
            setChatLog(prev => [...prev, { role: "ai", text: `🎤 Voice Oracle Connected! ${msg.msg}` }]);
          } else if (msg.status === "error") {
            setVoiceStatus(`Error: ${msg.error}`);
            stopVoiceSession();
          } else if (msg.audio) {
            setVoiceStatus("Speaking...");
            playAudioChunk(audioCtx, msg.audio, nextStartTimeRef);
          } else if (msg.interrupted) {
            const wasSpeaking = voiceStatus === "Speaking...";
            setVoiceStatus("Interrupted");
            clearPlaybackQueue();
            setTimeout(() => {
              if (wsRef.current?.readyState === WebSocket.OPEN) {
                setVoiceStatus("Listening");
              }
            }, 800);
          }
        } catch (err) {
          console.error("Error parsing WebSocket message:", err);
        }
      };

      ws.onerror = (err) => {
        console.error("Live WebSocket error:", err);
        setVoiceStatus("Connection Error");
      };

      ws.onclose = () => {
        setVoiceStatus("Disconnected");
        stopVoiceSession();
      };

    } catch (err: any) {
      console.error("Failed to start voice session:", err);
      setVoiceStatus("Access Error");
      setIsVoiceActive(false);
      alert("Microphone connection failed. Please ensure microphone access is granted on this browser tab.");
    }
  };

  // Load magazine layout on startup or id change
  useEffect(() => {
    if (window.innerWidth < 1024) setIsSidebarOpen(false);
    loadData();
  }, [magazineId]);

  // Handle cross-origin messages from Heyzine iframe securely
  useEffect(() => {
    const receiveMessage = (event: MessageEvent) => {
      const allowedOrigins = [
        window.location.origin,
        HEYZINE_DOMAIN,
        "https://reader.convomag.ai",
        "https://aflip.in",
        "https://hflip.co"
      ];

      // Dynamically extract and whitelist custom domain configured on CNAME
      if (data?.magazine?.url) {
        try {
          const customOrigin = new URL(data.magazine.url).origin;
          if (!allowedOrigins.includes(customOrigin)) {
            allowedOrigins.push(customOrigin);
          }
        } catch (e) {}
      }

      if (!allowedOrigins.includes(event.origin)) {
        console.warn("SYNAPSE_BLOCKED: Unauthorized cross-origin event detected from", event.origin);
        return;
      }
      
      try {
        const payload = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (payload.type === 'pageChanged' && typeof payload.page === 'number') {
           setCurrentPage(payload.page - 1);
        }
      } catch (e) {
        if (typeof event.data === 'string' && event.data.startsWith('page_sync:')) {
          const parts = event.data.split(':');
          const pageNum = parts.length > 1 ? parseInt(parts[1], 10) : NaN;
          if (!isNaN(pageNum)) setCurrentPage(pageNum - 1);
        }
      }
    };

    window.addEventListener("message", receiveMessage, false);
    return () => window.removeEventListener("message", receiveMessage);
  }, [data]);

  async function loadData() {
    try {
      const res = await fetch(`/api/magazines/${magazineId}`);
      const json = await safeReadJsonResponse(res);
      setData(json);
      setPages(json.pages);
    } catch(err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatLog, chatStreaming]);

  async function handleChatSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim() || chatStreaming) return;
    
    const userText = query.trim();
    setQuery("");
    setChatLog(prev => [...prev, { role: "user", text: userText }]);
    setChatStreaming(true);
 
    try {
      const cachedPages = getCachedPages();
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          magazineId,
          query: userText,
          currentPage: currentPage,
          thinking: isThinkingMode,
          contextChunks: cachedPages
        })
      });
 
      if (!res.ok) {
        const text = await res.text();
        if (text.trim().startsWith("<html") || text.includes("<head>")) {
          throw new Error(`Chat API error: Expected server stream but received HTML page [Status ${res.status}]`);
        }
        try {
          const parsed = JSON.parse(text);
          throw new Error(parsed.error || `Chat API error: status ${res.status}`);
        } catch {
          throw new Error(text || `Chat API failure (status ${res.status})`);
        }
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("Missing response buffer");

      const decoder = new TextDecoder();
      let aiResponseText = "";
      setChatLog(prev => [...prev, { role: "ai", text: "" }]);

      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (value) buffer += decoder.decode(value, { stream: !done });

        const lines = (buffer || "").split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6).trim();
            if (dataStr === "[DONE]") { setChatStreaming(false); return; }
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.text) {
                aiResponseText += parsed.text;
                const thoughtStart = aiResponseText.indexOf("<thought>");
                const thoughtEnd = aiResponseText.indexOf("</thought>");
                
                let currentThought = "";
                let currentCleanText = aiResponseText;
                let isThinking = false;
                
                if (thoughtStart !== -1) {
                  if (thoughtEnd !== -1) {
                    currentThought = aiResponseText.substring(thoughtStart + 9, thoughtEnd).trim();
                    currentCleanText = (aiResponseText.substring(0, thoughtStart) + aiResponseText.substring(thoughtEnd + 10)).trim();
                  } else {
                    currentThought = aiResponseText.substring(thoughtStart + 9).trim();
                    currentCleanText = aiResponseText.substring(0, thoughtStart).trim();
                    isThinking = true;
                  }
                }

                setChatLog(prev => {
                  const newLog = [...prev];
                  newLog[newLog.length - 1].text = currentCleanText;
                  newLog[newLog.length - 1].thought = currentThought || undefined;
                  newLog[newLog.length - 1].isThinking = isThinking;
                  if (parsed.citations) {
                    newLog[newLog.length - 1].citations = parsed.citations;
                  }
                  return newLog;
                });
              }
            } catch(e) {}
          }
        }
        if (done) break;
      }
    } catch(err: any) {
      setChatLog(prev => [...prev, { role: "ai", text: `Error: ${err.message}` }]);
    } finally {
      setChatStreaming(false);
    }
  }

  async function handleToggleBookmark() {
    if (!data) return;
    const isBookmarked = data.magazine.bookmarks?.some(b => b.pageIndex === currentPage);
    const title = `Page ${currentPage + 1}`;
    
    try {
      if (isBookmarked) {
        const res = await fetch(`/api/magazines/${magazineId}/bookmarks/${currentPage}`, { method: "DELETE" });
        const resData = await safeReadJsonResponse(res);
        setData(prev => prev ? { ...prev, magazine: { ...prev.magazine, bookmarks: resData.bookmarks } } : prev);
      } else {
        const res = await fetch(`/api/magazines/${magazineId}/bookmarks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pageIndex: currentPage, title })
        });
        const resData = await safeReadJsonResponse(res);
        setData(prev => prev ? { ...prev, magazine: { ...prev.magazine, bookmarks: resData.bookmarks } } : prev);
      }
    } catch(err) {
      console.error("Bookmark toggle failed", err);
    }
  }

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
  }

  if (loading) return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-[#0f172a] text-white overflow-hidden">
       <div className="relative">
          <div className="w-24 h-24 border-b-2 border-indigo-500 rounded-full animate-spin"></div>
          <Zap className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-400 w-8 h-8 animate-pulse" />
       </div>
       <div className="mt-8 flex flex-col items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-[0.4em] text-indigo-400">Synchronizing Grounding Node</span>
          <span className="text-slate-500 font-mono text-[9px]">HASH: {magazineId.slice(0, 12)}</span>
       </div>
    </div>
  );
  
  if (error || !data) return <div className="p-12 text-red-600 bg-red-50 h-screen font-display font-black text-2xl uppercase">Critical Error: {error}</div>;

  return (
    <div className="h-screen w-full flex flex-col bg-navy-900 text-slate-200 font-sans selection:bg-azure-500/30 overflow-hidden">
      
      {/* Immersive Glass Header */}
      <OrbWithMenu 
        status={chatStreaming ? 'thinking' : (isVoiceActive ? (voiceStatus === 'Speaking...' ? 'responding' : 'listening') : 'idle')}
        context="reading"
        onNavigate={(view) => {                
          console.log(`Navigating to ${view}`);
          if (view === 'dashboard' || view === 'home') {
            onHome?.();
          } else if (view === 'ask' || view === 'chat') {
            setIsSidebarOpen(!isSidebarOpen);
          } else if (view === 'listen') {
            if (isVoiceActive) {
              stopVoiceSession();
            } else {
              startVoiceSession();
            }
          } else if (view === 'share') {
            setShowBriefing(true);
          }
        }} />
      <header className="h-20 glass-panel border-b glass-border flex items-center px-8 shrink-0 justify-between z-50 relative">
         <div className="flex items-center gap-6">
            <button 
              onClick={onBack} 
              className="w-12 h-12 flex items-center justify-center bg-white/5 hover:bg-white/10 rounded-2xl transition-all text-slate-400 cursor-pointer active:scale-90 glass-border"
              title="Return to Studio"
            >
               <ArrowLeft size={22} />
            </button>
            
            <div className="h-8 w-px bg-white/10"></div>

            <div className="flex flex-col">
               <div className="flex items-center gap-2">
                  <h1 className="font-display font-medium text-lg text-white truncate max-w-xs tracking-tight">{data.magazine.title}</h1>
                  <span className="bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-md text-[8px] font-bold uppercase tracking-widest border border-amber-500/20">PRO</span>
               </div>
               <div className="flex items-center gap-2 mt-0.5">
                  <Activity size={10} className="text-emerald-500 animate-pulse" />
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Neural Fabric Ingested • {new Date(data.magazine.created_at).toLocaleDateString()}</span>
               </div>
            </div>
         </div>

         <div className="flex items-center gap-4">
            <div className="hidden lg:flex bg-white/5 p-1 rounded-2xl gap-1 border border-white/5">
               {[
                 { id: "flip", label: "Smart Flip", icon: <BookOpen size={14} /> },
                 { id: "flip3d", label: "3D Blueprint", icon: <Layers size={14} /> },
                 { id: "glass", label: "X-Ray Ingest", icon: <Eye size={14} /> },
                 { id: "text", label: "Raw Grounding", icon: <Layers size={14} /> }
               ].map((mode) => (
                 <button 
                   key={mode.id}
                   onClick={() => setActiveViewMode(mode.id as any)}
                   className={`px-6 py-2 rounded-xl text-[10px] font-bold uppercase tracking-[0.1em] transition-all flex items-center gap-2 ${activeViewMode === mode.id ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                 >
                   {mode.icon}
                   <span>{mode.label}</span>
                 </button>
               ))}
            </div>
            
            <button
               onClick={() => setShowBriefing(true)}
               className="hidden sm:flex items-center gap-3 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl transition-all cursor-pointer shadow-xl shadow-indigo-600/20 active:scale-95"
            >
               <Volume2 size={16} />
               <span>Briefing</span>
            </button>

            {activeViewMode === "flip" && data.magazine.pdf_url && (
              <>
                <button
                   onClick={() => setIsDrawingMode(!isDrawingMode)}
                   className={`w-12 h-12 flex items-center justify-center rounded-2xl transition-all border shrink-0 cursor-pointer shadow-lg active:scale-90 ${
                     isDrawingMode
                     ? "bg-amber-100 border-amber-300 text-amber-600 shadow-amber-500/10"
                     : "bg-white border-slate-200 text-slate-500 hover:border-amber-400 hover:text-amber-500"
                   }`}
                   title="Toggle Highlight Mode"
                >
                   <PenTool size={20} />
                </button>
                {isDrawingMode && (
                  <button
                     onClick={() => canvasRef.current?.clear()}
                     className="w-12 h-12 flex items-center justify-center rounded-2xl transition-all border shrink-0 cursor-pointer shadow-lg active:scale-90 bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                     title="Clear Highlights"
                  >
                     <Eraser size={20} />
                  </button>
                )}
              </>
            )}

            <button
               onClick={handleToggleBookmark}
               className={`w-12 h-12 flex items-center justify-center rounded-2xl transition-all border shrink-0 cursor-pointer shadow-lg active:scale-90 ${
                 data.magazine.bookmarks?.some(b => b.pageIndex === currentPage)
                 ? "bg-amber-100 border-amber-200 text-amber-600 shadow-amber-500/10"
                 : "bg-white border-slate-200 text-slate-500 hover:border-amber-400 hover:text-amber-500"
               }`}
               title="Bookmark Page"
            >
               {data.magazine.bookmarks?.some(b => b.pageIndex === currentPage) ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
            </button>

            <button
               onClick={() => setIsSidebarOpen(!isSidebarOpen)}
               className={`w-12 h-12 flex items-center justify-center rounded-2xl transition-all border shrink-0 cursor-pointer shadow-lg active:scale-90 ${
                 isSidebarOpen
                 ? "bg-slate-900 border-slate-900 text-white shadow-slate-900/10"
                 : "bg-white border-slate-200 text-slate-500 hover:border-indigo-600 hover:text-indigo-600"
               }`}
            >
               <Sparkles size={20} className={isSidebarOpen ? "animate-pulse" : ""} />
            </button>
         </div>
      </header>

      {/* Workspace Arena */}
      <div className="flex-1 flex overflow-hidden bg-[#f0f2f5] relative">
        
        {/* The Reader Arena */}
        <div 
          id="reader-arena"
          onMouseUp={handleSelectionCheck}
          onTouchEnd={handleSelectionCheck}
          className="flex-grow flex flex-col relative overflow-hidden h-full min-w-0 bg-[#f1f3f6]"
        >
           {/* IMMERSIVE 3D COFFEE TABLE EXPERIENCE OVERLAY */}
           {!isOpened && (
             <div className="absolute inset-0 bg-gradient-to-br from-[#12151e] via-[#090b10] to-[#020305] flex flex-col items-center justify-center z-50 overflow-hidden select-none">
               {/* Ambient library focal lighting spot projection */}
               <div className="absolute top-0 inset-x-0 h-[65vh] bg-[radial-gradient(circle_at_center_50%_40%,rgba(99,102,241,0.2),transparent_70%)] pointer-events-none z-10" />
               <div className="absolute top-[82%] left-1/2 -translate-x-1/2 w-[650px] h-[150px] bg-black/60 rounded-full filter blur-3xl pointer-events-none z-10" />

               {/* Elegant Header branding details */}
               <div className="text-center mb-8 relative z-20 space-y-2.5">
                 <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full text-indigo-400">
                   <Sparkles className="w-3 h-3 animate-pulse" />
                   <span className="text-[8px] font-black uppercase tracking-[0.25em] text-indigo-200">Bespoke Immersive Experience</span>
                 </div>
                 <h1 className="text-5xl font-display font-light text-white tracking-[0.12em] leading-none">
                   {data?.magazine?.title?.toUpperCase() || "CONVOMAG CONSOLE"}
                 </h1>
                 <p className="text-[10px] font-mono text-zinc-400 uppercase tracking-[0.3em]">
                   neural edition • issue #{(data?.magazine?.id || "17").slice(0, 3).toUpperCase()}
                 </p>
               </div>

               {/* 3D-PERSPECTIVE TABLE SURFACE */}
               <div className="absolute bottom-0 inset-x-0 h-[42vh] pointer-events-none z-10 [perspective:2000px] overflow-hidden">
                 {/* Table Plate */}
                 <div className="absolute inset-0 bg-gradient-to-b from-[#1b1e2c] via-[#0b0c13] to-[#030406] border-t border-white/10 [transform:rotateX(55deg)] [transform-origin:center_top] shadow-[inset_0_30px_90px_rgba(255,255,255,0.03),0_40px_100px_rgba(0,0,0,0.9)]">
                   {/* Radial warm lighting glow on table surface */}
                   <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(129,140,248,0.09),transparent_60%)]" />
                   
                   {/* Reflected Specular Highlight Line along table back border */}
                   <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-indigo-500/20 to-transparent" />
                   
                   {/* Highly polished slate wood grain or reflection mesh pattern */}
                   <div className="absolute inset-0 opacity-[0.03] bg-repeat [background-image:radial-gradient(rgba(255,255,255,0.4)_1px,transparent_1px)] [background-size:12px_12px]" />
                 </div>
               </div>

               {/* Scene Container with camera perspective */}
               <div className="relative z-20 flex flex-col items-center justify-center [perspective:2500px]">
                 
                 {/* Shadows that respond to hover state */}
                 <motion.div 
                   animate={{
                     scale: isOpening ? [1.02, 0.9, 0] : (isHoveredCover ? 1.08 : 1.0),
                     opacity: isOpening ? 0 : (isHoveredCover ? 0.95 : 0.75),
                     y: isHoveredCover ? 25 : 0,
                     filter: isHoveredCover ? "blur(32px)" : "blur(20px)"
                   }}
                   transition={{ duration: 0.6, ease: "easeOut" }}
                   className="absolute -bottom-6 w-[400px] h-[30px] bg-black/90 rounded-full pointer-events-none z-0"
                 />

                 {/* Mirror Reflex Silhouette underneath on the polished table */}
                 <motion.div
                   animate={{
                     scaleY: -1,
                     opacity: isOpening ? 0 : (isHoveredCover ? 0.15 : 0.08),
                     y: isHoveredCover ? 80 : 60,
                     rotateX: isHoveredCover ? 26 : 14,
                     rotateY: isHoveredCover ? -12 : -5,
                     rotateZ: isHoveredCover ? -4 : -2,
                   }}
                   style={{
                     transformStyle: "preserve-3d",
                   }}
                   transition={{ duration: 0.7, ease: "easeOut" }}
                   className="absolute top-[102%] w-[380px] h-[530px] blur-[3px] pointer-events-none z-0 overflow-hidden rounded-b-3xl brightness-50 contrast-125"
                 >
                   <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent to-[#050608] z-10" />
                   {/* Cloned Backing for Reflection */}
                   {data?.magazine?.cover_url ? (
                     <img 
                       src={data.magazine.cover_url} 
                       alt="Reflected artwork" 
                       referrerPolicy="no-referrer"
                       className="w-full h-full object-cover opacity-60"
                     />
                   ) : (
                     <div className="w-full h-full bg-gradient-to-b from-[#101322] to-black" />
                   )}
                 </motion.div>

                 {/* Click target wrapper hosting interactive specular spotlight coordinates */}
                 <div
                   onClick={handleInitiateOpen}
                   onMouseMove={(e) => {
                     const rect = e.currentTarget.getBoundingClientRect();
                     const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
                     const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
                     setMousePos({ x, y });
                     setSpotlightPos({ x: 30 + x * 0.4, y: 35 + y * 0.3 });
                   }}
                   onMouseEnter={() => setIsHoveredCover(true)}
                   onMouseLeave={() => {
                     setIsHoveredCover(false);
                     setMousePos({ x: 50, y: 50 });
                   }}
                   style={{ 
                     "--mouse-x": mousePos.x,
                     "--mouse-y": mousePos.y,
                     "--spot-x": `${spotlightPos.x}%`,
                     "--spot-y": `${spotlightPos.y}%`,
                     transformStyle: "preserve-3d",
                   } as React.CSSProperties}
                   className="relative w-[380px] h-[530px] cursor-pointer group"
                 >
                   
                   {/* 3D RIG FOR THE ENTIRE MAGAZINE UNIT WITH FLIGHT & LEVITATION */}
                   <motion.div
                     animate={isOpening ? "opening" : "normal"}
                     variants={{
                       normal: {
                         rotateX: isHoveredCover ? 22 : 14,
                         rotateY: isHoveredCover ? -12 : -5,
                         rotateZ: isHoveredCover ? -4 : -2,
                         y: isHoveredCover ? -22 : 0,
                         z: isHoveredCover ? 45 : 0,
                         scale: isHoveredCover ? 1.02 : 1,
                       },
                       opening: {
                         rotateX: [14, 25, 0],
                         rotateY: [-5, -20, 0],
                         rotateZ: [-2, -6, 0],
                         y: [0, -35, 10],
                         z: [0, 80, 250],
                         scale: [1, 1.04, 1.15],
                         transition: { duration: 1.5, ease: [0.25, 1, 0.5, 1] }
                       }
                     }}
                     style={{
                       transformStyle: "preserve-3d",
                     }}
                     transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                     className="w-full h-full relative"
                   >
                     
                     {/* BINDING/SPINE FLEXING SEGMENT (Lefthand Side Backbone) */}
                     <motion.div
                       variants={{
                         normal: {
                           rotateY: 0,
                           scaleX: 1,
                           x: 0,
                         },
                         opening: {
                           rotateY: [0, 35, 0],
                           scaleX: [1, 1.45, 1],
                           x: [0, -10, 0],
                           transition: { duration: 1.5, ease: "easeInOut" }
                         }
                       }}
                       style={{ transformStyle: "preserve-3d" }}
                       className="absolute right-full top-0 bottom-0 w-[14px] bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 origin-right border-y border-l border-white/10 z-30 flex items-center justify-center"
                     >
                       {/* Subtle spine foil lettering */}
                       <div className="text-[7px] text-[#d4af37]/40 tracking-[0.3em] font-black [writing-mode:vertical-lr] uppercase origin-center select-none rotate-180">
                         CONVOMAG CONSOLE
                       </div>
                     </motion.div>

                     {/* REVEALABLE SNEAK-PEEK INTERNAL INSIDE PAGES STACK */}
                     <div 
                       style={{ transform: "translateZ(1px)" }}
                       className="absolute inset-0 w-full h-full bg-[#faf9f6] rounded-r-2xl border border-black/30 overflow-hidden p-8 flex flex-col justify-between"
                     >
                       <div className="space-y-4">
                         <div className="border-b border-zinc-200 pb-3 flex justify-between items-center">
                           <span className="text-[8px] font-black uppercase text-indigo-600 tracking-wider">Premium Edition Ingest</span>
                           <span className="text-[8px] font-mono text-zinc-400">PAGE #01</span>
                         </div>
                         <h3 className="text-xl font-display font-medium text-zinc-900 tracking-tight leading-snug">
                           {data?.magazine?.title}
                         </h3>
                         <div className="w-12 h-1 bg-indigo-500 rounded" />
                         <p className="text-[11px] text-zinc-500 font-sans leading-relaxed">
                           Welcome to isomorphically rendered digital luxury print. Inside this issue, the AI curators dismantle high-fidelity spatial visual patterns, responsive vector layout grids, and binaural soundscapes designed to maximize content comprehension...
                         </p>
                       </div>
                       <div className="flex items-center justify-between border-t border-zinc-200 pt-3">
                         <span className="text-[7px] font-mono text-zinc-400">© CONVOMAG STUDIO INT.</span>
                         <span className="text-[7.5px] font-bold text-emerald-600 uppercase">Synchronized Workspace Grid</span>
                       </div>
                     </div>

                     {/* THE DYNAMIC ROTATING FRONT COVER SHEET (Turns around origin-left) */}
                     <motion.div
                       variants={{
                         normal: {
                           rotateY: 0,
                         },
                         opening: {
                           rotateY: -180,
                           transition: { duration: 1.5, ease: [0.25, 1, 0.5, 1] }
                         }
                       }}
                       style={{
                         originX: 0,
                         transformStyle: "preserve-3d",
                         backfaceVisibility: "hidden",
                       }}
                       className="absolute inset-0 w-full h-full bg-[#0d0d0d] rounded-r-2xl overflow-hidden border border-white/10 select-none page-edge-lighting z-20"
                     >
                       <div className="absolute inset-0 z-10 bg-slate-950 flex flex-col justify-between p-10 overflow-hidden">
                         {data?.magazine?.cover_url ? (
                           <>
                             <img 
                               src={data.magazine.cover_url} 
                               alt="Magazine Cover Art"
                               referrerPolicy="no-referrer"
                               className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105 cinematic-hdr" 
                             />
                             {/* Embossed Custom Golden Logo Overlay for Image Covers */}
                             <div className="absolute inset-x-6 top-14 z-30 flex flex-col items-center">
                               <span className="text-[8px] font-black tracking-[0.45em] text-[#d4af37] letterpress-text select-none text-center bg-black/55 px-3 py-1 rounded border border-amber-500/20 mb-3.5 backdrop-blur-sm">
                                 ESTABLISHED COLLECTION
                               </span>
                               <h2 className="text-3xl font-heading font-black text-center select-none luxury-foil tracking-tight uppercase leading-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.95)]">
                                 {data.magazine.title}
                               </h2>
                             </div>
                           </>
                         ) : (
                           // THE LUXURY GOLDEN FOIL VELVET COVER ART
                           <div className="absolute inset-0 bg-gradient-to-br from-zinc-950 via-[#101322] to-zinc-950 flex flex-col justify-between text-center p-10 border border-amber-500/10">
                             <div className="absolute inset-4 border border-[#d4af37]/20 pointer-events-none z-20" />
                             <div className="absolute inset-5 border border-[#d4af37]/10 pointer-events-none z-20" />
                             
                             <span className="text-[9px] font-black tracking-[0.45em] text-[#d4af37] letterpress-text z-20 mt-2">
                                BESPOKE CONSOLE INGEST
                             </span>
                             
                             <div className="space-y-6 z-20">
                               <h2 className="text-4xl sm:text-5xl font-heading font-black tracking-[0.05em] uppercase leading-none select-none luxury-foil filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)] py-2">
                                 {data.magazine.title}
                               </h2>
                               <div className="w-16 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4af37] to-transparent mx-auto opacity-75" />
                               <p className="text-[11px] text-[#f3e5ab]/90 font-heading italic leading-relaxed max-w-[240px] mx-auto letterpress-text">
                                 "Discovering structural symmetry layers mapped seamlessly into digital luxury stock layouts."
                               </p>
                             </div>
                             
                             <div className="flex flex-col items-center justify-center space-y-1.5 z-20 mb-2">
                                <div className="w-10 h-10 rounded-full border border-[#d4af37]/35 flex items-center justify-center bg-amber-500/5 backdrop-blur-md shadow-inner text-[#d4af37]">
                                   <Sparkles size={16} className="text-amber-300 animate-pulse" />
                                </div>
                                <span className="text-[8px] font-mono text-[#aa7c11] tracking-widest uppercase font-bold">AUTUMN COLLECTION • ISSUE V</span>
                              </div>
                            </div>
                          )}

                          <div className="reflective-coating" />
                          {showPaperGloss && <div className="specular-glare" />}
                          <div className="spotlight-sweeper" />
                          {paperPulpTexture && <div className="paper-texture" />}

                          <div className="absolute inset-4 border border-white/5 pointer-events-none z-20" />
                          <div className="absolute bottom-0 left-0 top-0 w-6 bg-gradient-to-r from-black/50 via-black/15 to-transparent z-30" />
                        </div>

                        {/* Highly tactile 3D paper stack lines on the edge of the turning page sleeve */}
                        <div className="absolute right-0 bottom-0 top-0 w-[8px] bg-gradient-to-r from-slate-200 via-slate-300 to-slate-400 border-l border-white/15 z-20" style={{ transform: "rotateY(90deg) translateZ(4px)" }} />
                        <div className="absolute right-0 bottom-0 left-0 h-[8px] bg-gradient-to-t from-slate-200 via-slate-300 to-slate-400 border-t border-white/15 z-20" style={{ transform: "rotateX(90deg) translateZ(4px)" }} />
                      </motion.div>

                    </motion.div>

                    {/* Tap core flash indicator when not opening */}
                    {!isOpening && (
                      <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 text-center pointer-events-none">
                        <span className="inline-flex h-2.5 w-2.5 rounded-full bg-indigo-400 animate-ping absolute -top-5 left-1/2 -translate-x-1/2" />
                        <p className="text-[9px] font-black uppercase text-indigo-200 tracking-[0.2em]">TAP COVER TO OPEN</p>
                        <p className="text-[8px] font-mono text-zinc-500 mt-1 uppercase tracking-widest">Polished Walnut Slate Top</p>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            )}

           {/* FLOOR GLOWING COMPANION HOTSPOTS OVERLAY */}
           {isOpened && hotspots.filter(h => h.pageIndex === currentPage).map(h => (
             <div
               key={h.id}
               style={{ left: `${h.x}%`, top: `${h.y}%` }}
               className="absolute -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-auto group cursor-pointer"
               onClick={(e) => {
                 e.stopPropagation();
                 setActiveHotspotId(h.id);
                 setActiveSidebarTab("insight");
                 setIsSidebarOpen(true);
               }}
             >
               <span className="absolute inline-flex h-8 w-8 rounded-full bg-indigo-500/25 animate-ping opacity-75" />
               <div className={`relative w-8 h-8 rounded-full flex items-center justify-center border border-white shadow-2xl transition-all duration-300 ${
                 activeHotspotId === h.id 
                 ? "bg-indigo-600 text-white scale-110 ring-4 ring-indigo-500/15" 
                 : h.isGenerating 
                    ? "bg-indigo-500 text-white animate-spin" 
                    : "bg-white text-indigo-600 hover:bg-indigo-50 hover:scale-105"
               }`}>
                 <Sparkles size={13} className={h.isGenerating ? "animate-spin" : ""} />
               </div>

               {/* Dynamic floating tooltip badge */}
               <div className="absolute top-10 left-1/2 -translate-x-1/2 scale-0 group-hover:scale-100 bg-slate-950 text-white text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded shadow-2xl transition-all duration-200 z-50 whitespace-nowrap">
                 AI: {h.type === "explain" ? "Clarified Insight" : h.type}
               </div>
             </div>
           ))}

           {/* GLASS FLOATING SELECTION BUBBLE ACTION PILL */}
           {showHighlightMenu && selectedRangeRect && (
             <motion.div
               initial={{ opacity: 0, scale: 0.85, y: 15 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.85, y: 15 }}
               style={{ 
                 left: `${selectedRangeRect.left}px`, 
                 top: `${selectedRangeRect.top - 65}px` 
               }}
               className="absolute -translate-x-1/2 z-50 pointer-events-auto flex items-center gap-1.5 p-1.5 bg-slate-950/95 backdrop-blur-xl border border-white/10 rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.55)] select-none"
             >
               <button
                 onClick={() => handleCompanionAction("explain", selectedText)}
                 className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-white/10 text-white text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer"
               >
                 <Sparkles size={11} className="text-indigo-400" />
                 <span>Explain</span>
               </button>

               <div className="w-px h-3.5 bg-white/15" />

               <button
                 onClick={() => handleCompanionAction("summarize", selectedText)}
                 className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-white/10 text-white text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer"
               >
                 <FileText size={11} className="text-emerald-400" />
                 <span>Summarize</span>
               </button>

               <div className="w-px h-3.5 bg-white/15" />

               <button
                 onClick={() => {
                   setShowAskInput(!showAskInput);
                   setShowLanguagePicker(false);
                 }}
                 className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-white/10 text-white text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer ${
                   showAskInput ? "bg-white/15 text-indigo-300" : ""
                 }`}
               >
                 <MessageSquare size={11} className="text-amber-400" />
                 <span>Ask AI</span>
               </button>

               <div className="w-px h-3.5 bg-white/15" />

               <button
                 onClick={() => handleCompanionAction("listen", selectedText)}
                 className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-white/10 text-white text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer"
               >
                 {isAudioLoading ? (
                   <Loader2 size={11} className="text-cyan-400 animate-spin" />
                 ) : (
                   <Volume2 size={11} className="text-cyan-400" />
                 )}
                 <span>Listen</span>
               </button>

               <div className="w-px h-3.5 bg-white/15" />

               <button
                 onClick={() => {
                   setShowLanguagePicker(!showLanguagePicker);
                   setShowAskInput(false);
                 }}
                 className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-white/10 text-white text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer ${
                   showLanguagePicker ? "bg-white/15 text-indigo-300" : ""
                 }`}
               >
                 <Languages size={11} className="text-purple-400" />
                 <span>Translate</span>
               </button>

               {/* NESTED INPUT: Ask Custom AI Prompt */}
               {showAskInput && (
                 <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-80 bg-slate-900 border border-white/10 p-3 rounded-2xl shadow-3xl flex flex-col gap-2 pointer-events-auto">
                   <span className="text-[8px] font-black uppercase tracking-widest text-[#6366f1] block">Query Editorial Companion</span>
                   <div className="flex gap-2">
                     <input
                       type="text"
                       placeholder="E.g., How does this tie to chapter two?"
                       value={customAiQuery}
                       onChange={e => setCustomAiQuery(e.target.value)}
                       onKeyDown={e => {
                         if (e.key === "Enter") {
                           handleCompanionAction("ask", selectedText, undefined, customAiQuery);
                         }
                       }}
                       className="flex-1 bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-indigo-500 transition-colors"
                     />
                     <button
                       onClick={() => handleCompanionAction("ask", selectedText, undefined, customAiQuery)}
                       className="px-3 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-colors"
                     >
                       Ask
                     </button>
                   </div>
                 </div>
               )}

               {/* NESTED INPUT: Translators language selectors */}
               {showLanguagePicker && (
                 <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 bg-slate-900 border border-white/10 p-2.5 rounded-2xl shadow-3xl w-60 grid grid-cols-2 gap-1.5 pointer-events-auto">
                   {[
                     { label: "Spanish", value: "Spanish" },
                     { label: "French", value: "French" },
                     { label: "Japanese", value: "Japanese" },
                     { label: "German", value: "German" },
                     { label: "Mandarin", value: "Chinese" },
                     { label: "Italian", value: "Italian" }
                   ].map(lang => (
                     <button
                       key={lang.value}
                       onClick={() => handleCompanionAction("translate", selectedText, lang.value)}
                       className="px-3 py-1.5 hover:bg-white/10 text-left text-white text-[9px] font-black uppercase tracking-widest rounded-lg transition-colors cursor-pointer"
                     >
                       {lang.label}
                     </button>
                   ))}
                 </div>
               )}
             </motion.div>
           )}

           <div className="flex-1 flex justify-center items-center overflow-auto p-8 h-full">
              <AnimatePresence mode="wait">
                {activeViewMode === "flip3d" && data.magazine.pdf_url ? (
                  <motion.div 
                    key="flip3d"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.02 }}
                    className="w-full h-full flex flex-col items-center justify-center p-8 max-w-7xl mx-auto"
                  >
                    <MagazineFlipbook pdfUrl={data.magazine.pdf_url} />
                  </motion.div>
                ) : activeViewMode === "flip" ? (
                  <motion.div 
                    key="flip"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.02 }}
                    className="w-full h-full flex flex-col items-center justify-center gap-6"
                  >
                     {/* Desk Wrapper for Premium Physical Aspect */}
                     <div className="relative group w-full max-w-6xl h-full flex items-center justify-center px-4">
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.div 
                             key={currentPage}
                             initial={{ rotateY: 12, opacity: 0, scale: 0.97 }}
                             animate={{ rotateY: 0, opacity: 1, scale: 1 }}
                             exit={{ rotateY: -12, opacity: 0, scale: 1.03 }}
                             transition={{ type: "spring", damping: 26, stiffness: 85 }}
                             style={{ perspective: 2500 }}
                             className="w-full h-full flex items-center justify-center p-4 select-none"
                          >
                             {/* The Physical Book Board Deck */}
                             <div className="relative bg-white rounded-2xl shadow-[0_50px_100px_-20px_rgba(15,23,42,0.22)] border border-slate-200/60 overflow-hidden flex flex-col w-full max-w-5xl h-[70vh] min-h-[500px]">
                                
                                {data.magazine.pdf_url ? (
                                   <div className="flex-1 flex items-center justify-center overflow-auto relative bg-[#f1f5f9]">
                                      
                                      {/* Stacked sheet multi-borders for paper width thick texture */}
                                      {spreadMode && currentPage > 0 && (
                                         <>
                                            {/* Left stack border stack */}
                                            <div className="absolute top-2 bottom-2 left-1 w-2 bg-gradient-to-r from-slate-300 via-slate-100 to-white border-l border-y border-slate-300 rounded-l shadow-[1px_0_1px_rgba(0,0,0,0.08),2px_0_2px_rgba(0,0,0,0.06),3px_0_3px_rgba(0,0,0,0.04)] pointer-events-none" />
                                            {/* Right stack border stack */}
                                            <div className="absolute top-2 bottom-2 right-1 w-2 bg-gradient-to-l from-slate-300 via-slate-100 to-white border-r border-y border-slate-300 rounded-r shadow-[-1px_0_1px_rgba(0,0,0,0.08),-2px_0_2px_rgba(0,0,0,0.06),-3px_0_3px_rgba(0,0,0,0.04)] pointer-events-none" />
                                         </>
                                      )}

                                      {/* Realistic Spine Shadows & Gutter Overlay */}
                                      {spreadMode && currentPage > 0 && (
                                         <>
                                            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-12 bg-gradient-to-r from-black/20 via-black/5 to-black/20 pointer-events-none z-30" style={{ opacity: creaseContrast * 3.5 }} />
                                            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-[0.5px] w-[1px] bg-black/35 pointer-events-none z-30" />
                                         </>
                                      )}

                                      {/* Mirror Cover Spinal Binder overlay */}
                                      {spreadMode && currentPage === 0 && (
                                         <div className="absolute top-0 bottom-0 left-4 w-4 bg-gradient-to-r from-black/25 via-black/5 to-transparent pointer-events-none z-30" style={{ opacity: creaseContrast * 2 }} />
                                      )}

                                      {/* Gloss Reflection Overlay */}
                                      {showPaperGloss && (
                                         <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none mix-blend-overlay z-40" />
                                      )}

                                      <Document
                                        file={data.magazine.pdf_url}
                                        onLoadSuccess={onDocumentLoadSuccess}
                                        loading={<Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />}
                                        className="h-full w-full flex items-center justify-center p-4"
                                      >
                                        {spreadMode && currentPage > 0 ? (
                                          // SIDE-BY-SIDE SPREAD RENDERING
                                          <div className="flex flex-row w-full h-full divide-x divide-slate-100 items-center justify-center relative select-text">
                                             {/* Left Page (Current Page) */}
                                             <div 
                                                className="w-1/2 h-full flex flex-col items-center justify-center p-3 relative bg-white overflow-auto group/page-hdr animate-fade-in"
                                                onMouseMove={handleMouseMoveGloss}
                                                style={{
                                                  "--mouse-x": mousePos.x,
                                                  "--mouse-y": mousePos.y
                                                } as React.CSSProperties}
                                              >
                                                 {/* Crease fold shadow sheet */}
                                                 <div className="absolute right-0 top-0 bottom-0 w-[8px] pointer-events-none z-10" 
                                                      style={{
                                                        background: `linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,${creaseContrast * 1.5}) 70%, rgba(0,0,0,${creaseContrast * 2.5}) 100%)`
                                                      }} 
                                                 />

                                                 <div className="absolute top-4 left-6 flex items-center gap-2 z-20">
                                                    <span className="text-[9px] font-black uppercase text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">Page {currentPage}</span>
                                                    {!leftPageLoaded && (
                                                      <span className="text-[8px] font-mono font-bold text-indigo-400 animate-pulse bg-indigo-50 px-1.5 py-0.5 rounded">Retina Vectoring...</span>
                                                    )}
                                                 </div>

                                                 <div className="relative shadow-2xl rounded-sm overflow-hidden border border-slate-100 max-w-full">
                                                    {/* Blur low-res loader */}
                                                    {!leftPageLoaded && (
                                                      <div className="absolute inset-0 z-10 filter blur-xs bg-slate-50 select-none pointer-events-none">
                                                         <Page 
                                                            pageNumber={currentPage} 
                                                            width={Math.min(typeof window !== "undefined" ? window.innerWidth * 0.28 : 360, 480) * (zoomFactor > 1 ? zoomFactor : 1)}
                                                            scale={0.15}
                                                            renderTextLayer={false}
                                                            renderAnnotationLayer={false}
                                                         />
                                                      </div>
                                                    )}

                                                    {/* Crispy vector overlay */}
                                                    <div className={`transition-all duration-700 ease-out ${leftPageLoaded ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"}`}>
                                                      <div className={`relative ${gradingFilter === "hdr" ? "cinematic-hdr" : gradingFilter === "warm" ? "deep-chroma" : gradingFilter === "natural" ? "desaturate contrast-[1.04]" : ""}`}>
                                                         <Page 
                                                            pageNumber={currentPage} 
                                                            width={Math.min(typeof window !== "undefined" ? window.innerWidth * 0.28 : 360, 480) * (zoomFactor > 1 ? zoomFactor : 1)}
                                                            scale={(dpiSetting / 72)}
                                                            renderTextLayer={true}
                                                            renderAnnotationLayer={false}
                                                            onRenderSuccess={() => setLeftPageLoaded(true)}
                                                            className="kerning-premium"
                                                         />

                                                         {showPaperGloss && <div className="specular-glare" />}
                                                         {showPaperGloss && <div className="reflective-coating" />}
                                                         {paperPulpTexture && <div className="paper-texture" />}
                                                      </div>
                                                    </div>
                                                 </div>
                                              </div>
                                             {/* Right Page (Next Page) */}
                                             <div 
                                                className="w-1/2 h-full flex flex-col items-center justify-center p-3 relative bg-white overflow-auto group/page-hdr animate-fade-in"
                                                onMouseMove={handleMouseMoveGloss}
                                                style={{
                                                  "--mouse-x": mousePos.x,
                                                  "--mouse-y": mousePos.y
                                                } as React.CSSProperties}
                                              >
                                                 {/* Spine Crease Shadow overlay */}
                                                 <div className="absolute left-0 top-0 bottom-0 w-[8px] pointer-events-none z-10" 
                                                      style={{
                                                        background: `linear-gradient(to left, rgba(0,0,0,0) 0%, rgba(0,0,0,${creaseContrast * 1.5}) 70%, rgba(0,0,0,${creaseContrast * 2.5}) 100%)`
                                                      }} 
                                                 />

                                                 <div className="absolute top-4 right-6 flex items-center gap-2 z-20">
                                                    <span className="text-[9px] font-black uppercase text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">Page {currentPage + 1}</span>
                                                    {currentPage + 1 <= totalPages && !rightPageLoaded && (
                                                      <span className="text-[8px] font-mono font-bold text-indigo-400 animate-pulse bg-indigo-50 px-1.5 py-0.5 rounded">Retina Vectoring...</span>
                                                    )}
                                                 </div>
                                                 
                                                 {currentPage + 1 <= totalPages ? (
                                                    <div className="relative shadow-2xl rounded-sm overflow-hidden border border-slate-100 max-w-full">
                                                       {/* Progressive blur placeholder */}
                                                       {!rightPageLoaded && (
                                                         <div className="absolute inset-0 z-10 filter blur-xs bg-slate-50 select-none pointer-events-none">
                                                            <Page 
                                                               pageNumber={currentPage + 1} 
                                                               width={Math.min(typeof window !== "undefined" ? window.innerWidth * 0.28 : 360, 480) * (zoomFactor > 1 ? zoomFactor : 1)}
                                                               scale={0.15}
                                                               renderTextLayer={false}
                                                               renderAnnotationLayer={false}
                                                            />
                                                         </div>
                                                       )}

                                                       {/* Crisp canvas text vector overlay */}
                                                       <div className={`transition-all duration-700 ease-out ${rightPageLoaded ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"}`}>
                                                         <div className={`relative ${gradingFilter === "hdr" ? "cinematic-hdr" : gradingFilter === "warm" ? "deep-chroma" : gradingFilter === "natural" ? "desaturate contrast-[1.04]" : ""}`}>
                                                            <Page 
                                                               pageNumber={currentPage + 1} 
                                                               width={Math.min(typeof window !== "undefined" ? window.innerWidth * 0.28 : 360, 480) * (zoomFactor > 1 ? zoomFactor : 1)}
                                                               scale={(dpiSetting / 72)}
                                                               renderTextLayer={true}
                                                               renderAnnotationLayer={false}
                                                               onRenderSuccess={() => setRightPageLoaded(true)}
                                                               className="kerning-premium px-1 shadow-md"
                                                            />

                                                            {/* Specular highlights properties */}
                                                            {showPaperGloss && <div className="specular-glare" />}
                                                            {showPaperGloss && <div className="reflective-coating" />}
                                                            {paperPulpTexture && <div className="paper-texture" />}
                                                         </div>
                                                       </div>
                                                    </div>
                                                 ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-300 font-mono text-xs select-none">
                                                       [ End of Magazine Back Cover ]
                                                    </div>
                                                 )}
                                              </div>
                                          </div>
                                        ) : (
                                          // SINGLE PAGE MODE / COVER PAGE
                                          <div 
                                            className="relative bg-white w-full h-full flex flex-col items-center justify-center p-3 select-text overflow-auto"
                                            onMouseMove={handleMouseMoveGloss}
                                            style={{
                                              "--mouse-x": mousePos.x,
                                              "--mouse-y": mousePos.y
                                            } as React.CSSProperties}
                                          >
                                             <div className="absolute top-4 left-6 flex items-center gap-2 z-20">
                                                <span className="text-[9px] font-black uppercase text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">Page {currentPage + 1}</span>
                                                {!singlePageLoaded && (
                                                  <span className="text-[8px] font-mono font-bold text-indigo-400 animate-pulse bg-indigo-50 px-1.5 py-0.5 rounded">Retina Vectoring...</span>
                                                )}
                                             </div>

                                             <div className="relative shadow-2xl rounded-sm overflow-hidden border border-slate-100 max-w-full">
                                                {/* Blurred blur sheet */}
                                                {!singlePageLoaded && (
                                                  <div className="absolute inset-0 z-10 filter blur-xs bg-slate-50 select-none pointer-events-none">
                                                     <Page 
                                                        pageNumber={currentPage + 1} 
                                                        width={Math.min(typeof window !== 'undefined' ? window.innerWidth * 0.45 : 620, 620) * (zoomFactor > 1 ? zoomFactor : 1)}
                                                        scale={0.15}
                                                        renderTextLayer={false}
                                                        renderAnnotationLayer={false}
                                                     />
                                                  </div>
                                                )}

                                                {/* Final render layer */}
                                                <div className={`transition-all duration-700 ease-out ${singlePageLoaded ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"}`}>
                                                  <div className={`relative ${gradingFilter === "hdr" ? "cinematic-hdr" : gradingFilter === "warm" ? "deep-chroma" : gradingFilter === "natural" ? "desaturate contrast-[1.04]" : ""}`}>
                                                     <Page 
                                                        pageNumber={currentPage + 1} 
                                                        width={Math.min(typeof window !== 'undefined' ? window.innerWidth * 0.45 : 620, 620) * (zoomFactor > 1 ? zoomFactor : 1)}
                                                        scale={(dpiSetting / 72)}
                                                        renderTextLayer={true}
                                                        renderAnnotationLayer={false}
                                                        onRenderSuccess={() => setSinglePageLoaded(true)}
                                                        onLoadSuccess={page => {
                                                          const vp = page.getViewport({ scale: 1 });
                                                          setPageDims({ width: vp.width, height: vp.height });
                                                        }}
                                                        className="kerning-premium"
                                                     />

                                                     {/* Gloss sheets and textures overlays */}
                                                     {showPaperGloss && <div className="specular-glare" />}
                                                     {showPaperGloss && <div className="reflective-coating" />}
                                                     {paperPulpTexture && <div className="paper-texture" />}
                                                  </div>
                                                </div>
                                             </div>

                                             {pageDims && (
                                                <div 
                                                  key={`canvas-${currentPage}`}
                                                  className="absolute top-0 left-0 w-full h-full flex items-center justify-center pointer-events-none z-10" 
                                                >
                                                   <div className="relative" style={{ width: Math.min(typeof window !== 'undefined' ? window.innerWidth * 0.45 : 620, 620) * (zoomFactor > 1 ? zoomFactor : 1), height: Math.min(typeof window !== 'undefined' ? window.innerWidth * 0.45 : 620, 620) * (zoomFactor > 1 ? zoomFactor : 1) * (pageDims.height / pageDims.width) }}>
                                                      <div className="absolute inset-0 pointer-events-auto" style={{ pointerEvents: isDrawingMode ? "auto" : "none" }}>
                                                         <CanvasDraw
                                                           ref={canvasRef}
                                                           brushColor="rgba(250, 204, 21, 0.4)"
                                                           brushRadius={10}
                                                           lazyRadius={0}
                                                           hideGrid={true}
                                                           canvasWidth={Math.min(typeof window !== 'undefined' ? window.innerWidth * 0.45 : 620, 620) * (zoomFactor > 1 ? zoomFactor : 1)}
                                                           canvasHeight={Math.min(typeof window !== 'undefined' ? window.innerWidth * 0.45 : 620, 620) * (zoomFactor > 1 ? zoomFactor : 1) * (pageDims.height / pageDims.width)}
                                                           disabled={!isDrawingMode}
                                                           backgroundColor="transparent"
                                                         />
                                                      </div>
                                                   </div>
                                                </div>
                                             )}
                                          </div>
                                        )}
                                      </Document>
                                   </div>
                                ) : data.magazine.url ? (
                                   <div className="flex-1 w-full h-full relative overflow-hidden bg-white">
                                      <iframe 
                                         ref={iframeRef}
                                         src={data.magazine.url}
                                         className="w-full h-full border-0"
                                         allowFullScreen
                                         title="Flipbook Experience"
                                      />
                                   </div>
                                ) : (
                                   // TEXT FALLBACK LUXURY BOOK DESIGN
                                   <div className="flex-1 flex overflow-hidden relative bg-[#fafafa]">
                                      {spreadMode && currentPage > 0 && (
                                         <>
                                            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-10 bg-gradient-to-r from-black/15 via-transparent to-black/15 pointer-events-none z-30" style={{ opacity: creaseContrast * 3 }} />
                                            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-[0.5px] w-[1px] bg-black/15 pointer-events-none z-30" />
                                         </>
                                      )}
                                      {spreadMode && currentPage > 0 ? (
                                         <div className="flex flex-row w-full h-full divide-x divide-slate-100">
                                            {/* Text Left Page */}
                                            <div className="w-1/2 p-12 overflow-y-auto space-y-6 bg-white selection:bg-indigo-600 selection:text-white">
                                               <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">CHAPTER {currentPage}</span>
                                               <h3 className="text-xl font-display font-black text-slate-900 leading-tight">Fragment Index {currentPage}</h3>
                                               <div className="h-0.5 bg-indigo-500 w-12 rounded"></div>
                                               <p className="text-sm text-slate-600 leading-relaxed font-serif whitespace-pre-wrap">
                                                  {data.pages[currentPage - 1]?.content || "This segment is dedicated to notes or ambient workspace bookmarks."}
                                               </p>
                                            </div>
                                            {/* Text Right Page */}
                                            <div className="w-1/2 p-12 overflow-y-auto space-y-6 bg-white selection:bg-indigo-600 selection:text-white">
                                               {currentPage < totalPages ? (
                                                  <>
                                                     <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">CHAPTER {currentPage + 1}</span>
                                                     <h3 className="text-xl font-display font-black text-slate-900 leading-tight">Fragment Index {currentPage + 1}</h3>
                                                     <div className="h-0.5 bg-indigo-500 w-12 rounded"></div>
                                                     <p className="text-sm text-slate-600 leading-relaxed font-serif whitespace-pre-wrap">
                                                        {data.pages[currentPage]?.content || "This segment is ready to be written."}
                                                     </p>
                                                  </>
                                               ) : (
                                                  <div className="h-full flex items-center justify-center text-slate-300 font-mono text-xs">
                                                     [ End of Leafed Chapters ]
                                                  </div>
                                               )}
                                            </div>
                                         </div>
                                      ) : (
                                         <div className="w-full p-16 overflow-y-auto max-w-2xl mx-auto space-y-6 bg-white selection:bg-indigo-600 selection:text-white">
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">CHAPTER {currentPage + 1}</span>
                                            <h3 className="text-2xl font-display font-black text-slate-900 leading-tight">Fragment Index {currentPage + 1}</h3>
                                            <div className="h-0.5 bg-indigo-500 w-16 rounded"></div>
                                            <p className="text-base text-slate-600 leading-relaxed font-serif whitespace-pre-wrap">
                                               {data.pages[currentPage]?.content}
                                            </p>
                                         </div>
                                      )}
                                   </div>
                                )}
                             </div>
                          </motion.div>
                        </AnimatePresence>

                        {/* Navigation Overlay Buttons */}
                        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-2 pointer-events-none z-20">
                           <button 
                             onClick={() => handleSetPage(currentPage === 1 ? 0 : currentPage - 2)}
                             disabled={currentPage === 0}
                             className="w-14 h-14 bg-slate-900/90 text-white hover:bg-indigo-600 hover:scale-105 active:scale-95 border border-slate-700/50 rounded-full flex items-center justify-center shadow-xl transition-all disabled:opacity-0 translate-x-[-150%] group-hover:translate-x-0 pointer-events-auto cursor-pointer"
                           >
                              <ChevronLeft size={28} />
                           </button>
                           <button 
                             onClick={() => handleSetPage(currentPage === 0 ? 1 : currentPage + 2)}
                             disabled={currentPage >= totalPages - 1}
                             className="w-14 h-14 bg-slate-900/90 text-white hover:bg-indigo-600 hover:scale-105 active:scale-95 border border-slate-700/50 rounded-full flex items-center justify-center shadow-xl transition-all disabled:opacity-0 translate-x-[150%] group-hover:translate-x-0 pointer-events-auto cursor-pointer"
                           >
                              <ChevronRight size={28} />
                           </button>
                        </div>
                     </div>
                  </motion.div>
                ) : activeViewMode === "glass" ? (
                  <motion.div 
                    key="glass"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    className="w-full h-full max-w-5xl bg-slate-950/90 backdrop-blur-3xl border border-cyan-500/20 rounded-[50px] shadow-2xl overflow-hidden flex flex-col p-10 space-y-6 text-white text-left relative"
                  >
                     {/* Glass Header */}
                     <div className="flex items-center justify-between border-b border-white/5 pb-6">
                        <div className="flex items-center gap-4 text-left">
                           <div className="w-12 h-12 bg-gradient-to-tr from-cyan-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-[0_0_20px_rgba(6,182,212,0.4)]">
                             <Eye size={24} />
                           </div>
                           <div className="flex flex-col text-left">
                              <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400 leading-none mb-1 text-left">AI Cognitive Layer</span>
                              <span className="text-xl font-display font-black text-white tracking-tight text-left">X-Ray Neural Ingest</span>
                           </div>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] font-mono font-black text-cyan-300 tracking-tighter bg-cyan-950/40 border border-cyan-800/30 px-4 py-2 rounded-xl text-left">
                           <Activity size={12} className="text-cyan-400 animate-pulse" />
                           COGNITIVE_GRID_OK
                        </div>
                     </div>

                     {/* Main Content Area */}
                     <div className="flex-grow grid grid-cols-1 lg:grid-cols-12 gap-8 overflow-hidden min-h-0 text-left">
                        
                        {/* Page Preview */}
                        <div className="lg:col-span-12 xl:col-span-5 flex flex-col gap-4 overflow-hidden h-full text-left">
                           <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-left">Target Segment Ingest</span>
                           
                           <div className="flex-1 min-h-[300px] bg-slate-900 border border-white/10 rounded-3xl overflow-hidden relative flex items-center justify-center p-4">
                              {data.magazine.pdf_url ? (
                                 <div className="w-full h-full flex items-center justify-center overflow-auto max-h-[380px] custom-scrollbar">
                                    <Document
                                      file={data.magazine.pdf_url}
                                      onLoadSuccess={onDocumentLoadSuccess}
                                      loading={<Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />}
                                    >
                                      <Page 
                                        pageNumber={currentPage + 1} 
                                        width={320}
                                        renderTextLayer={false}
                                        renderAnnotationLayer={false}
                                        className="shadow-2xl border border-white/5"
                                      />
                                    </Document>
                                 </div>
                              ) : (
                                 <div className="w-full p-6 text-slate-400 text-xs font-medium max-h-[380px] overflow-y-auto whitespace-pre-wrap select-none leading-relaxed text-left">
                                    {data.pages[currentPage]?.content || "GROUNDING_ERROR: Segment unrecoverable."}
                                 </div>
                              )}
                              
                              <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_10px_#22d3ee] animate-[bounce_3s_infinite]" />
                           </div>
                        </div>

                        {/* Semantic Analyzer */}
                        <div className="lg:col-span-12 xl:col-span-7 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar text-left">
                           
                           <div className="grid grid-cols-3 gap-4 text-left">
                              <div className="bg-white/5 border border-white/5 p-4 rounded-2xl flex flex-col text-left">
                                 <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-left">READING SPEED</span>
                                 <span className="text-sm font-bold text-cyan-400 mt-1 text-left">{parsePageSemantics(data.pages[currentPage]?.content).readingTime}</span>
                              </div>
                              <div className="bg-white/5 border border-white/5 p-4 rounded-2xl flex flex-col text-left">
                                 <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-left">INDEX DENSITY</span>
                                 <span className="text-sm font-bold text-cyan-400 mt-1 text-left">{parsePageSemantics(data.pages[currentPage]?.content).difficulty}</span>
                              </div>
                              <div className="bg-white/5 border border-white/5 p-4 rounded-2xl flex flex-col text-left">
                                 <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-left">SENTIMENT WAVE</span>
                                 <span className="text-xs font-bold text-emerald-400 mt-1 truncate text-left">{parsePageSemantics(data.pages[currentPage]?.content).sentiment}</span>
                              </div>
                           </div>

                           <div className="bg-gradient-to-br from-cyan-950/20 to-slate-900/50 border border-cyan-500/10 p-6 rounded-3xl flex flex-col gap-2 relative overflow-hidden text-left font-sans">
                              <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-xl animate-pulse" />
                              <div className="flex items-center gap-2 text-left">
                                 <Brain className="w-4 h-4 text-cyan-400 animate-pulse" />
                                 <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400 text-left">Executive Insight Brief</span>
                              </div>
                              <p className="text-slate-300 text-sm font-medium leading-relaxed mt-1 text-left">
                                 {parsePageSemantics(data.pages[currentPage]?.content).summary}
                              </p>
                           </div>

                           <div className="flex flex-col gap-3 text-left">
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1 text-left">Extracted Cognitive Entities</span>
                              
                              <div className="flex flex-col gap-2.5 text-left">
                                 {parsePageSemantics(data.pages[currentPage]?.content).entities.map((ent, idx) => (
                                    <div key={idx} className="bg-white/5 hover:bg-white/10 border border-white/5 hover:border-cyan-500/20 px-5 py-4 rounded-2xl flex flex-col gap-2 transition-all group cursor-default text-left">
                                       <div className="flex items-center justify-between text-left">
                                          <div className="flex items-center gap-2.5 text-left text-white">
                                             <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_#22d3ee]" />
                                             <span className="text-sm font-bold group-hover:text-cyan-300 transition-colors text-left">{ent.name}</span>
                                          </div>
                                          <span className="bg-cyan-950/50 text-cyan-300 border border-cyan-800/20 px-2 py-0.5 rounded-md text-[8px] font-mono tracking-widest uppercase">
                                             {ent.type}
                                          </span>
                                       </div>
                                       
                                       <div className="flex items-center gap-3 text-left">
                                          <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden text-left font-sans">
                                             <div className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500" style={{ width: `${ent.weight}%` }} />
                                          </div>
                                          <span className="text-[9px] font-mono text-slate-500 font-bold">{ent.weight}% Weight</span>
                                       </div>
                                    </div>
                                 ))}
                              </div>
                           </div>

                        </div>
                     </div>

                     {/* Navigation controls footer */}
                     <div className="pt-6 border-t border-white/5 flex justify-between items-center shrink-0">
                        <button 
                          onClick={() => handleSetPage(currentPage - 1)}
                          disabled={currentPage === 0}
                          className="flex items-center gap-3 px-6 py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-20 text-[10px] font-black uppercase tracking-widest text-slate-300 hover:text-white transition-all cursor-pointer font-sans"
                        >
                          <ChevronLeft size={16} /> Previous Node
                        </button>
                        <div className="px-6 py-2 bg-gradient-to-r from-cyan-900 to-indigo-900 text-white rounded-full font-mono text-[11px] font-bold shadow-lg border border-cyan-500/20 tracking-widest text-cyan-300">
                           NODE {currentPage + 1} OF {totalPages}
                        </div>
                        <button 
                          onClick={() => handleSetPage(currentPage + 1)}
                          disabled={currentPage === totalPages - 1}
                          className="flex items-center gap-3 px-6 py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-20 text-[10px] font-black uppercase tracking-widest text-slate-300 hover:text-white transition-all cursor-pointer font-sans"
                        >
                          Next Node <ChevronRight size={16} />
                        </button>
                     </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="text"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="w-full h-full max-w-4xl bg-white border border-slate-300 rounded-[50px] shadow-2xl overflow-hidden flex flex-col p-12 space-y-10"
                  >
                     <div className="flex items-center justify-between border-b border-slate-100 pb-8">
                        <div className="flex items-center gap-4">
                           <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                             <Layers size={24} />
                           </div>
                           <div className="flex flex-col">
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 leading-none mb-1">Index Grounding Node</span>
                              <span className="text-xl font-display font-black text-slate-900 tracking-tight">Active Context Layer</span>
                           </div>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] font-black text-slate-400 font-mono tracking-tighter bg-slate-50 px-4 py-2 rounded-xl">
                           <Activity size={12} className="text-emerald-500" />
                           CLUSTER_SYNC_OK
                        </div>
                     </div>
                     
                     <div className="flex-1 overflow-y-auto pr-6 space-y-8 text-slate-600 font-medium leading-loose text-lg whitespace-pre-wrap custom-scrollbar selection:bg-slate-900 selection:text-white">
                        {data.pages[currentPage]?.content || "GROUNDING_ERROR: Segment unrecoverable."}
                     </div>

                     <div className="pt-10 border-t border-slate-100 flex justify-between items-center shrink-0">
                        <button 
                          onClick={() => handleSetPage(currentPage - 1)}
                          disabled={currentPage === 0}
                          className="flex items-center gap-3 px-6 py-2.5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-20 text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer"
                        >
                          <ChevronLeft size={16} /> Segment Prev
                        </button>
                        <div className="px-6 py-2 bg-slate-900 text-white rounded-full font-mono text-[11px] font-bold shadow-lg shadow-slate-900/20 tracking-widest">
                           {currentPage + 1} / {data.pages.length}
                        </div>
                        <button 
                          onClick={() => handleSetPage(currentPage + 1)}
                          disabled={currentPage === data.pages.length - 1}
                          className="flex items-center gap-3 px-6 py-2.5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-20 text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer"
                        >
                          Segment Next <ChevronRight size={16} />
                        </button>
                     </div>
                  </motion.div>
                )}
              </AnimatePresence>
           </div>

           {/* Elegant Global Interactive Reading Progress Bar with Segment Markers e.g. Bookmarks & Tooltips */}
           <div className="bg-white/80 backdrop-blur-xl border-t border-slate-200/80 px-8 py-4 flex flex-col gap-2 shrink-0 select-none shadow-[0_-4px_24px_rgba(0,0,0,0.02)] z-30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-3.5 h-3.5 text-[#0f172a]" />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#0f172a]">
                    Reading Progress
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-indigo-600 font-mono text-xs font-bold bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                    Page {currentPage + 1} of {totalPages}
                  </span>
                  <span className="text-slate-400 font-mono text-[10px] uppercase font-black tracking-widest">
                    {Math.round(((currentPage + 1) / totalPages) * 100)}% Complete
                  </span>
                </div>
              </div>

              {/* Segmented Progress Track */}
              <div className="relative flex items-center h-5 w-full">
                <div className="absolute inset-y-2 left-0 right-0 bg-slate-100 border border-slate-200 rounded-full overflow-hidden flex">
                  {/* Progress color fill trail */}
                  <motion.div
                    className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full"
                    animate={{ width: `${((currentPage + 1) / totalPages) * 100}%` }}
                    transition={{ type: "spring", stiffness: 80, damping: 15 }}
                  />
                </div>

                {/* Individual interactive segments/ticks for each page */}
                <div className="absolute inset-x-0 inset-y-0 flex items-center justify-between gap-1.5 px-0.5">
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const isPassed = idx <= currentPage;
                    const isCurrent = idx === currentPage;
                    const hasBookmarkOnPage = data.magazine.bookmarks?.some(b => b.pageIndex === idx);

                    return (
                      <button
                        key={idx}
                        onClick={() => handleSetPage(idx)}
                        className="group relative flex-1 h-3 flex items-center justify-center cursor-pointer focus:outline-none transition-all"
                        title={`Go to Page ${idx + 1}`}
                      >
                        {/* Segment highlight tick visually updated depending on status */}
                        <div
                          className={`w-full h-1.5 rounded-full transition-all duration-300 group-hover:h-3 ${
                            isCurrent
                              ? "bg-indigo-600 ring-4 ring-indigo-200 scale-y-125"
                              : isPassed
                              ? "bg-indigo-400 group-hover:bg-indigo-500"
                              : "bg-slate-200 group-hover:bg-slate-300"
                          } relative`}
                        />

                        {/* Interactive dynamic bookmark flag visually embedded inside progress track segments */}
                        {hasBookmarkOnPage && (
                          <div className="absolute -top-1 w-2.5 h-2.5 rounded-full border border-white bg-amber-500 shadow-md animate-pulse" />
                        )}

                        {/* Interactive Float-Up Tooltip on segment hover */}
                        <div className="absolute bottom-6 opacity-0 scale-95 pointer-events-none group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 z-50 flex flex-col items-center">
                          <div className="bg-slate-900 text-white text-[9px] font-bold px-3 py-1.5 rounded-lg whitespace-nowrap shadow-xl flex items-center gap-1.5 relative border border-slate-800">
                            {hasBookmarkOnPage && <BookmarkCheck size={10} className="text-amber-400" />}
                            <span>Page {idx + 1}</span>
                            {isCurrent && <span className="text-indigo-300 text-[8px] uppercase tracking-tighter">(Current)</span>}
                          </div>
                          {/* Chevron arrowhead tip pointing downwards */}
                          <div className="w-1.5 h-1.5 bg-slate-900 border-r border-b border-slate-900 rotate-45 -mt-1" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
           </div>
        </div>

        {/* Neural AI Sidebar */}
        <div className={`flex flex-col bg-navy-900/50 backdrop-blur-2xl border-l border-white/5 shrink-0 transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-2xl relative z-40
           ${isSidebarOpen ? "w-[440px] opacity-100 translate-x-0" : "w-0 opacity-0 translate-x-20 pointer-events-none"}`}>
            <div className="h-full flex flex-col relative overflow-hidden bg-white">
               <div className="h-20 border-b border-slate-100 flex items-center justify-between px-6 shrink-0 bg-slate-50/80">
                  <div className="flex bg-slate-200/60 p-1 rounded-xl w-[320px]">
                     <button
                        onClick={() => setActiveSidebarTab("ai")}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-tight transition-all cursor-pointer ${
                           activeSidebarTab === "ai" ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600"
                        }`}
                     >
                        <Sparkles size={11} fill={activeSidebarTab === "ai" ? "currentColor" : "none"} />
                        Oracle AI
                     </button>
                     <button
                        onClick={() => setActiveSidebarTab("insight")}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-tight transition-all cursor-pointer ${
                           activeSidebarTab === "insight" ? "bg-white text-slate-[#6366f1] shadow-sm font-black ring-1 ring-slate-200/50" : "text-slate-400 hover:text-slate-600"
                        }`}
                     >
                        <Brain size={11} />
                        AI Insight
                     </button>
                     <button
                        onClick={() => setActiveSidebarTab("sensory")}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-tight transition-all cursor-pointer ${
                           activeSidebarTab === "sensory" ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600"
                        }`}
                     >
                        <Sliders size={11} />
                        Sensory
                     </button>
                  </div>
                  <button onClick={() => setIsSidebarOpen(false)} className="w-8 h-8 flex items-center justify-center hover:bg-slate-200 rounded-lg text-slate-500 transition-all cursor-pointer shrink-0">
                     <X size={16} />
                  </button>
               </div>

               {activeSidebarTab === "sensory" ? (
                  <div className="flex-1 overflow-y-auto p-8 space-y-8 scroll-smooth custom-scrollbar">
                     {/* Subsection 1: Layout Realism */}
                     <div className="space-y-4">
                        <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-display">DISPLAY & LAYOUT</span>
                        
                        <div className="bg-slate-50 border border-slate-100 p-5 rounded-2xl space-y-5">
                           {/* Spread Toggle */}
                           <div className="flex items-center justify-between">
                              <div className="flex flex-col">
                                 <span className="text-xs font-bold text-slate-800">Double-Page Spread</span>
                                 <span className="text-[9px] text-slate-400 mt-0.5 leading-relaxed">Dual side-by-side pages on wide viewports</span>
                              </div>
                              <button 
                                 onClick={() => setSpreadMode(!spreadMode)} 
                                 className={`w-11 h-6 rounded-full p-0.5 transition-all outline-none duration-300 cursor-pointer ${
                                    spreadMode ? "bg-indigo-600" : "bg-slate-300"
                                 }`}
                              >
                                 <div className={`bg-white w-5 h-5 rounded-full shadow transition-all duration-300 ${spreadMode ? "translate-x-5" : ""}`} />
                              </button>
                           </div>

                           {/* Gloss Reflection Overlay */}
                           <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                              <div className="flex flex-col">
                                 <span className="text-xs font-bold text-slate-800">Gloss Glare Overlay</span>
                                 <span className="text-[9px] text-slate-400 mt-0.5 leading-relaxed">High-gloss sheen lighting reflection</span>
                              </div>
                              <button 
                                 onClick={() => setShowPaperGloss(!showPaperGloss)} 
                                 className={`w-11 h-6 rounded-full p-0.5 transition-all outline-none duration-300 cursor-pointer ${
                                    showPaperGloss ? "bg-indigo-600" : "bg-slate-300"
                                 }`}
                              >
                                 <div className={`bg-white w-5 h-5 rounded-full shadow transition-all duration-300 ${showPaperGloss ? "translate-x-5" : ""}`} />
                              </button>
                           </div>

                           {/* Spine Crease contrast */}
                           <div className="border-t border-slate-100 pt-4 space-y-2">
                              <div className="flex items-center justify-between">
                                 <span className="text-xs font-bold text-slate-800">Spine Shadow Gutter</span>
                                 <span className="text-xs font-black text-indigo-500">{Math.round(creaseContrast * 400)}%</span>
                              </div>
                              <input 
                                 type="range" 
                                 min="0.05" 
                                 max="0.4" 
                                 step="0.02" 
                                 value={creaseContrast} 
                                 onChange={e => setCreaseContrast(parseFloat(e.target.value))}
                                 className="w-full accent-indigo-600 cursor-pointer h-1 bg-slate-200 rounded-lg appearance-none"
                              />
                           </div>

                           {/* Interactive Zoom Magnification */}
                           <div className="border-t border-slate-100 pt-4 space-y-2">
                              <div className="flex items-center justify-between">
                                 <span className="text-xs font-bold text-slate-800">Interactive Zoom</span>
                                 <span className="text-xs font-black text-indigo-500">{Math.round(zoomFactor * 100)}%</span>
                              </div>
                              <input 
                                 type="range" 
                                 min="1" 
                                 max="4" 
                                 step="0.25" 
                                 value={zoomFactor} 
                                 onChange={e => {
                                   const nextZoom = parseFloat(e.target.value);
                                   setZoomFactor(nextZoom);
                                   // Reset loaded indicators so high resolution zooms reconstruct cleanly
                                   setLeftPageLoaded(false);
                                   setRightPageLoaded(false);
                                   setSinglePageLoaded(false);
                                 }}
                                 className="w-full accent-indigo-600 cursor-pointer h-1 bg-slate-200 rounded-lg appearance-none"
                              />
                           </div>

                           {/* Texture Resolution & Rendering Pipeline DPI */}
                           <div className="border-t border-slate-100 pt-4 space-y-2.5">
                              <div className="flex items-center justify-between">
                                 <span className="text-xs font-bold text-slate-800">Vector Render Pipeline</span>
                                 <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">{dpiSetting} DPI</span>
                              </div>
                              <div className="grid grid-cols-4 gap-1">
                                 {[
                                    { dpi: 72, label: "Web", desc: "72 DPI Screen" },
                                    { dpi: 150, label: "Retina", desc: "150 DPI Double" },
                                    { dpi: 300, label: "UHD", desc: "300 DPI Fine" },
                                    { dpi: 600, label: "Bespoke", desc: "600 DPI Studio" }
                                 ].map(item => (
                                    <button
                                       key={item.dpi}
                                       onClick={() => {
                                          setDpiSetting(item.dpi);
                                          setLeftPageLoaded(false);
                                          setRightPageLoaded(false);
                                          setSinglePageLoaded(false);
                                       }}
                                       className={`px-1 py-2 text-[10px] rounded-lg transition-all font-sans font-bold border ${
                                          dpiSetting === item.dpi 
                                             ? "bg-slate-900 border-slate-900 text-white shadow-inner" 
                                             : "bg-white border-slate-200 text-slate-500 hover:border-slate-300"
                                       }`}
                                       title={item.desc}
                                    >
                                       {item.label}
                                    </button>
                                 ))}
                              </div>
                           </div>

                           {/* Paper Fiber Pulps Tactile Surface */}
                           <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                              <div className="flex flex-col">
                                 <span className="text-xs font-bold text-slate-800">Tactile Vellum Pulps</span>
                                 <span className="text-[9px] text-slate-400 mt-0.5 leading-relaxed">Visible high-end paper wood fibers</span>
                              </div>
                              <button 
                                 onClick={() => setPaperPulpTexture(!paperPulpTexture)} 
                                 className={`w-11 h-6 rounded-full p-0.5 transition-all outline-none duration-300 cursor-pointer ${
                                    paperPulpTexture ? "bg-indigo-600" : "bg-slate-300"
                                 }`}
                              >
                                 <div className={`bg-white w-5 h-5 rounded-full shadow transition-all duration-300 ${paperPulpTexture ? "translate-x-5" : ""}`} />
                              </button>
                           </div>

                           {/* Wide-Gamut Cinematic Color Grades */}
                           <div className="border-t border-slate-100 pt-4 space-y-2.5">
                              <span className="text-xs font-bold text-slate-800 block">Cinematic Grading Palette</span>
                              <div className="grid grid-cols-2 gap-1.5">
                                 {[
                                    { id: "natural", label: "Film Slate Matte", emoji: "🎞️" },
                                    { id: "warm", label: "Editorial Amber", emoji: "📜" },
                                    { id: "hdr", label: "Wide Gamut HDR", emoji: "✨" },
                                    { id: "none", label: "Pure Raw Screen", emoji: "📺" }
                                 ].map(filterItem => (
                                    <button
                                       key={filterItem.id}
                                       onClick={() => setGradingFilter(filterItem.id as any)}
                                       className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all text-left ${
                                          gradingFilter === filterItem.id 
                                             ? "bg-indigo-50/50 border-indigo-200 text-indigo-700 font-bold" 
                                             : "bg-white border-slate-150 text-slate-600 hover:border-slate-300"
                                       }`}
                                    >
                                       <span className="text-xs">{filterItem.emoji}</span>
                                       <span className="text-[10px] leading-tight">{filterItem.label}</span>
                                    </button>
                                 ))}
                              </div>
                           </div>
                        </div>
                     </div>

                     {/* Subsection 2: Acoustic feedback engine */}
                     <div className="space-y-4">
                        <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-display">Acoustic Feedback</span>
                        
                        <div className="bg-slate-50 border border-slate-100 p-5 rounded-2xl space-y-6">
                           {/* Preset Selector */}
                           <div className="space-y-2.5">
                              <span className="text-xs font-bold text-slate-800 block">Page Swing Sound Preset</span>
                              <div className="grid grid-cols-2 gap-2">
                                 {[
                                    { id: "glossy", label: "Smart Glossy", desc: "Default slide paper", icon: "📕" },
                                    { id: "parchment", label: "Linen Antique", desc: "Acoustic rustle", icon: "📜" },
                                    { id: "swoosh", label: "Air Swoosh", desc: "Whip brush", icon: "🍃" },
                                    { id: "whisper", label: "Quiet Whisper", desc: "Ultra-soft wind", icon: "🤫" },
                                 ].map(p => (
                                    <button
                                       key={p.id}
                                       onClick={() => {
                                          setPaperSoundType(p.id);
                                          playPaperTurnSound(soundVolume, p.id);
                                       }}
                                       className={`p-3 rounded-xl border text-left flex flex-col transition-all cursor-pointer ${
                                          paperSoundType === p.id 
                                          ? "bg-white border-indigo-600 shadow-sm ring-2 ring-indigo-600/5 text-indigo-600" 
                                          : "bg-white/40 border-slate-200/60 hover:bg-white text-slate-600"
                                       }`}
                                    >
                                       <span className="text-base">{p.icon}</span>
                                       <span className="text-[10px] font-black text-slate-800 mt-1 uppercase tracking-tight">{p.label}</span>
                                       <span className="text-[8px] text-slate-400 mt-0.5 leading-none">{p.desc}</span>
                                    </button>
                                 ))}
                              </div>
                           </div>

                           {/* Test & Trigger button */}
                           <div className="flex items-center gap-3">
                              <button
                                 onClick={() => playPaperTurnSound(soundVolume, paperSoundType)}
                                 className="flex-1 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-650 border border-indigo-200/50 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-2"
                              >
                                 <Volume2 size={13} />
                                 Test Trigger
                              </button>
                              <button
                                 onClick={() => {
                                    setPaperSoundType("mute");
                                 }}
                                 className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all cursor-pointer flex items-center justify-center ${
                                    paperSoundType === "mute" 
                                    ? "bg-rose-50 border-rose-200 text-rose-500 shadow-inner" 
                                    : "bg-white border-slate-200 hover:bg-slate-50 text-slate-400"
                                 }`}
                                 title="Mute turn sounds"
                              >
                                 <VolumeX size={14} />
                              </button>
                           </div>

                           {/* Volume Slider */}
                           <div className="space-y-2 border-t border-slate-100 pt-4">
                              <div className="flex items-center justify-between">
                                 <span className="text-xs font-bold text-slate-800">Sensory Volume Level</span>
                                 <span className="text-xs font-black text-indigo-500">{Math.round(soundVolume * 100)}%</span>
                              </div>
                              <input 
                                 type="range" 
                                 min="0.0" 
                                 max="1.0" 
                                 step="0.05" 
                                 value={soundVolume} 
                                 onChange={e => setSoundVolume(parseFloat(e.target.value))}
                                 className="w-full accent-indigo-600 cursor-pointer h-1 bg-slate-200 rounded-lg appearance-none"
                              />
                           </div>
                        </div>
                     </div>

                     {/* Subsection 3: Background soundscapes (procedural synthesizers) */}
                     <div className="space-y-4">
                        <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-display">Ambient Ambiance Drone</span>
                        <div className="bg-slate-50 border border-slate-100 p-5 rounded-2xl whitespace-normal break-words">
                           <span className="text-xs font-bold text-slate-800 block mb-2">Procedural Ambient Synthesizers</span>
                           <div className="space-y-2">
                              {[
                                 { id: "off", name: "Silent room", desc: "No procedural wave generation", icon: "⏹️" },
                                 { id: "focus", name: "Zen Focus Drone", desc: "Resonant clean binaural oscillations", icon: "🍵" },
                                 { id: "library", name: "Historic Gothic Library", desc: "Deep acoustic rustle cracks", icon: "⛪" },
                                 { id: "rain", name: "Rain Precipitation", desc: "Warm precipitation patter synthesizer", icon: "🌧️" }
                              ].map(m => (
                                 <button
                                    key={m.id}
                                    onClick={() => setAmbientMusic(m.id)}
                                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                                       ambientMusic === m.id 
                                       ? "bg-white border-indigo-600 shadow-md ring-2 ring-indigo-600/5 text-indigo-100%" 
                                       : "bg-white/40 border-slate-200/60 hover:bg-white text-slate-700"
                                    }`}
                                 >
                                    <div className="flex items-center gap-3">
                                       <span className="text-lg">{m.icon}</span>
                                       <div className="flex flex-col text-left">
                                          <span className="text-[11px] font-black uppercase tracking-tight leading-none text-slate-800">{m.name}</span>
                                          <span className="text-[8px] text-slate-400 mt-1">{m.desc}</span>
                                       </div>
                                    </div>
                                    {ambientMusic === m.id && (
                                       <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-ping" />
                                    )}
                                 </button>
                              ))}
                           </div>
                        </div>
                     </div>

                     {/* Subsection 4: Creative Upgrade Roadmap Ideas */}
                     <div className="space-y-4">
                        <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-display">PREMIUM DESIGN ROADMAP</span>
                        <div className="bg-gradient-to-tr from-slate-900 to-slate-800 border border-slate-800 p-5 rounded-2xl text-white space-y-4 shadow-xl whitespace-normal break-words">
                           <div>
                              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block">SENSORY SUITE ROADMAP</span>
                              <h4 className="text-xs font-bold mt-1 text-slate-100 leading-snug">Review more high quality premium ideas to approve:</h4>
                           </div>
                           <div className="space-y-3.5">
                              {[
                                 { id: "taptic", label: "Taptic Page Pull", desc: "Light trigger frequency clicks on pull-drag" },
                                 { id: "truetone", label: "TrueTone Display Ambient", desc: "Warmer yellow page filtering in dark hours" },
                                 { id: "multiuser", label: "Co-Reading Hub (Workspace)", desc: "Invite colleagues to scroll pages in real-time sync" },
                                 { id: "fontadjust", label: "Ink-Spread Liquid Typography", desc: "Ramp weight vectors selectively when zooming" }
                              ].map(idea => (
                                 <div 
                                    key={idea.id} 
                                    onClick={() => setApprovedIdeas({...approvedIdeas, [idea.id]: !approvedIdeas[idea.id]})}
                                    className="flex items-start gap-3 cursor-pointer group"
                                 >
                                    <div className={`w-4 h-4 rounded mt-0.5 border flex items-center justify-center transition-all ${
                                       approvedIdeas[idea.id] 
                                       ? "bg-indigo-500 border-indigo-500 text-white" 
                                       : "border-slate-500 group-hover:border-slate-400"
                                    }`}>
                                       {approvedIdeas[idea.id] && <Check size={10} strokeWidth={4} />}
                                    </div>
                                    <div className="flex flex-col text-left">
                                       <span className="text-[10px] font-black uppercase tracking-tight text-indigo-300 leading-none">{idea.label}</span>
                                       <span className="text-[8px] text-slate-400 mt-1 leading-normal">{idea.desc}</span>
                                    </div>
                                 </div>
                              ))}
                           </div>
                        </div>
                     </div>
                  </div>
               ) : activeSidebarTab === "insight" ? (
                   <div className="flex-1 overflow-y-auto p-8 space-y-6 scroll-smooth custom-scrollbar bg-[#fcfdfe]">
                     <div className="space-y-1">
                       <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-100 text-indigo-600 text-[8px] font-black tracking-widest uppercase">
                         <Sparkles size={8} />
                         <span>Neural Ingest layer</span>
                       </div>
                       <h3 className="text-lg font-display font-medium text-slate-900 tracking-tight">Active AI Companion Insight</h3>
                       <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Dynamic context overlay on page {currentPage}</p>
                     </div>

                     <AnimatePresence mode="popLayout" initial={false}>
                       {(() => {
                         const currentHotspot = hotspots.find(h => h.id === activeHotspotId);
                         if (!currentHotspot) {
                           return (
                             <motion.div
                               initial={{ opacity: 0, y: 10 }}
                               animate={{ opacity: 1, y: 0 }}
                               className="bg-slate-50 border border-slate-101 p-8 rounded-2xl text-center space-y-4"
                             >
                               <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-indigo-505">
                                 <Brain size={18} />
                               </div>
                               <div className="space-y-1 max-w-[240px] mx-auto text-center">
                                 <h4 className="text-xs font-bold text-slate-700">No active hotspot selected</h4>
                                 <p className="text-[10px] text-slate-400 leading-relaxed text-center">
                                   Highlight any text passage on the magazine page and tap <strong className="text-slate-600 font-bold">Explain</strong>, <strong className="text-slate-600 font-bold">Ask AI</strong> or <strong className="text-slate-600 font-bold">Translate</strong> to reveal context.
                                 </p>
                               </div>
                             </motion.div>
                           );
                         }

                         return (
                           <motion.div
                             key={currentHotspot.id}
                             initial={{ opacity: 0, x: 20 }}
                             animate={{ opacity: 1, x: 0 }}
                             exit={{ opacity: 0, x: -20 }}
                             className="space-y-5"
                           >
                             <div className="bg-slate-900 text-white p-5 rounded-2xl space-y-4 shadow-xl border border-slate-800 relative overflow-hidden">
                               <div className="absolute top-0 right-0 p-3">
                                 <span className="text-[8px] font-mono text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                                   {currentHotspot.type}
                                 </span>
                               </div>

                               <div className="space-y-1 text-left">
                                 <span className="text-[8px] font-mono text-slate-400 tracking-widest uppercase font-black">ORIGINAL PASSAGE:</span>
                                 <blockquote className="border-l border-indigo-400/50 pl-3 text-slate-300 italic font-serif text-[10.5px] leading-relaxed max-h-24 overflow-y-auto custom-scrollbar">
                                   "{currentHotspot.text}"
                                 </blockquote>
                               </div>
                             </div>

                             <div className="bg-white border border-slate-100 p-6 rounded-2xl space-y-4 shadow-sm text-left">
                               <div className="flex items-center justify-between">
                                 <span className="text-[9px] font-black uppercase text-indigo-600 tracking-widest font-display">COMPANION ANALYSIS</span>
                                 <button
                                   onClick={() => {
                                     if (paperSoundType !== "mute") playPaperTurnSound(soundVolume, "whisper");
                                     handleCompanionAction("listen", currentHotspot.text);
                                   }}
                                   className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors pointer-events-auto cursor-pointer text-[9px] font-bold text-slate-600"
                                 >
                                   <Volume2 size={10} className="text-indigo-500" />
                                   <span>Narrate Selected Passage</span>
                                 </button>
                               </div>

                               {currentHotspot.isGenerating ? (
                                 <div className="space-y-3 py-2">
                                   <div className="h-3 w-full bg-slate-100 animate-pulse rounded" />
                                   <div className="h-3 w-5/6 bg-slate-100 animate-pulse rounded" />
                                   <div className="h-3 w-4/5 bg-slate-100 animate-pulse rounded" />
                                   <div className="flex items-center gap-2 pt-2">
                                     <Loader2 size={12} className="text-indigo-500 animate-spin" />
                                     <span className="text-[9px] font-mono text-indigo-505 animate-pulse uppercase tracking-wider">Gathering cross-references...</span>
                                   </div>
                                 </div>
                               ) : (
                                 <div className="text-xs text-slate-705 font-sans leading-relaxed space-y-2 whitespace-pre-wrap select-text">
                                   {currentHotspot.content}
                                 </div>
                               )}
                             </div>
                           </motion.div>
                         );
                       })()}
                     </AnimatePresence>

                     {/* Annotation journal log history */}
                     {hotspots.length > 0 && (
                       <div className="pt-6 border-t border-slate-100 space-y-3.5 text-left">
                         <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 font-display">Insight Journal ({hotspots.length})</span>
                         <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                           {hotspots.map((h, i) => (
                             <button
                               key={h.id}
                               onClick={() => {
                                 setActiveHotspotId(h.id);
                                 if (h.pageIndex !== currentPage) {
                                   setCurrentPage(h.pageIndex);
                                 }
                               }}
                               className={`w-full p-3.5 rounded-xl text-left border flex items-start gap-3 transition-all cursor-pointer ${
                                 activeHotspotId === h.id 
                                 ? "bg-indigo-50/50 border-indigo-200 shadow-sm animate-pulse" 
                                 : "bg-white border-slate-101 hover:border-slate-205"
                               }`}
                             >
                               <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-650 shrink-0">
                                 <Sparkles size={11} />
                               </div>
                               <div className="flex-1 min-w-0 space-y-0.5 text-left">
                                 <div className="flex items-center justify-between">
                                   <span className="text-[8px] font-black uppercase tracking-widest text-[#6366f1]">
                                     {h.type} • {h.title}
                                   </span>
                                   <span className="text-[8px] text-slate-400 font-mono">Page {h.pageIndex}</span>
                                 </div>
                                 <p className="text-[10px] text-slate-600 truncate font-sans">
                                   "{h.text}"
                                 </p>
                               </div>
                             </button>
                           ))}
                         </div>
                       </div>
                     )}
                   </div>
                ) : (
                   <>
                     {/* Mode Control */}
              <div className="p-8 bg-slate-50/50 border-b border-slate-100 gap-4 flex shrink-0 justify-stretch">
                  <button
                    onClick={() => setIsThinkingMode(!isThinkingMode)}
                    className={`flex-1 flex items-center justify-center gap-3 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 transition-all cursor-pointer shadow-sm ${
                      isThinkingMode ? "bg-[#0f172a] text-white border-[#0f172a] shadow-xl shadow-slate-900/20" : "bg-white text-slate-400 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                     <Cpu size={16} className={isThinkingMode ? "text-indigo-400" : ""} />
                     {isThinkingMode ? "Deep Reasoning" : "Fast Ingest"}
                  </button>
              </div>

              {/* Premium Voice Interaction Panel */}
              <div className="px-8 py-5 bg-gradient-to-r from-indigo-50/40 via-indigo-50/20 to-transparent border-b border-slate-100 flex flex-col gap-3 shrink-0 select-none">
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-inner transition-all ${
                         isVoiceActive ? "bg-indigo-600 text-white animate-pulse" : "bg-slate-100 text-slate-400"
                      }`}>
                         <Mic size={14} className={isVoiceActive && !isMuted ? "animate-bounce" : ""} />
                      </div>
                      <div className="flex flex-col">
                         <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest leading-none">Voice Oracle</span>
                         <span className="text-[9px] font-bold text-indigo-500 mt-1">
                            {isVoiceActive ? `${voiceStatus}` : "Session Offline"}
                         </span>
                      </div>
                   </div>
                   
                   {!isVoiceActive ? (
                      <button
                        onClick={startVoiceSession}
                        className="px-5 py-2 bg-[#0f172a] hover:bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest rounded-full transition-all duration-300 shadow-lg shadow-indigo-900/10 cursor-pointer active:scale-95"
                      >
                         Connect Voice
                      </button>
                   ) : (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setIsMuted(!isMuted)}
                          className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                             isMuted ? "bg-rose-50 border-rose-200 text-rose-500" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                          }`}
                          title={isMuted ? "Unmute Mic" : "Mute Mic"}
                        >
                           {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                        </button>
                        <button
                          onClick={stopVoiceSession}
                          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase tracking-widest rounded-full transition-all cursor-pointer shadow-lg shadow-rose-900/10 active:scale-95"
                        >
                           Disconnect
                        </button>
                      </div>
                   )}
                </div>

                {/* Animated Voice Equalizer Wave while Voice Session is Active and Streaming */}
                {isVoiceActive && (
                   <div className="h-6 flex items-center justify-center gap-1 bg-slate-50 rounded-xl px-4 py-1.5 border border-slate-100 overflow-hidden">
                      <span className="text-[8px] font-black text-indigo-500 uppercase tracking-widest mr-2">{voiceStatus}</span>
                      {voiceStatus === "Listening" && !isMuted ? (
                         <div className="flex items-center gap-1 h-3.5">
                            <div className="w-1.5 h-full rounded-full bg-emerald-500 animate-[bounce_0.8s_infinite] [animation-duration:0.6s]" />
                            <div className="w-1.5 h-full rounded-full bg-emerald-400 animate-[bounce_0.5s_infinite_0.15s] [animation-duration:0.4s]" />
                            <div className="w-1.5 h-full rounded-full bg-emerald-500 animate-[bounce_0.7s_infinite_0.3s] [animation-duration:0.5s]" />
                            <div className="w-1.5 h-full rounded-full bg-emerald-400 animate-[bounce_0.6s_infinite_0.1s] [animation-duration:0.7s]" />
                         </div>
                      ) : voiceStatus === "Speaking..." ? (
                         <div className="flex items-center gap-1 h-3.5">
                            <div className="w-1.5 h-full rounded-full bg-indigo-600 animate-[bounce_0.6s_infinite]" />
                            <div className="w-1.5 h-full rounded-full bg-indigo-500 animate-[bounce_0.8s_infinite_0.2s]" />
                            <div className="w-1.5 h-full rounded-full bg-indigo-400 animate-[bounce_0.5s_infinite_0.1s]" />
                            <div className="w-1.5 h-full rounded-full bg-indigo-300 animate-[bounce_0.7s_infinite_0.3s]" />
                         </div>
                      ) : (
                         <div className="flex gap-1 items-center">
                            <div className="w-1.5 h-1 rounded-full bg-slate-200" />
                            <div className="w-1.5 h-1 rounded-full bg-slate-200" />
                            <div className="w-1.5 h-1 rounded-full bg-slate-200" />
                            <div className="w-1.5 h-1 rounded-full bg-slate-200" />
                         </div>
                      )}
                   </div>
                )}
              </div>

              {/* Dynamic Transcript Area */}
              <div className="flex-1 overflow-y-auto p-10 space-y-8 scroll-smooth custom-scrollbar">
                  {chatLog.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-40 gap-8 mt-[-60px]">
                       <div className="w-24 h-24 bg-slate-100 rounded-[40px] flex items-center justify-center text-slate-300 border border-slate-200 rotate-12">
                         <MessageSquare size={48} />
                       </div>
                       <div className="space-y-3">
                          <p className="text-[11px] font-black text-slate-900 uppercase tracking-[0.3em]">Synapse Ready</p>
                          <p className="text-xs text-slate-400 font-medium max-w-[200px] leading-relaxed">The oracle is grounded in the full volume context. How can I assist your reading experience?</p>
                       </div>
                       <div className="grid grid-cols-1 gap-2 w-full">
                          {["Summarize this page", "Key takeaways from the issue"].map(q => (
                             <button key={q} onClick={() => { setQuery(q); }} className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all cursor-pointer">
                               {q}
                             </button>
                          ))}
                       </div>
                    </div>
                  ) : (
                    chatLog.map((log, i) => (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        key={i} 
                        className={`flex flex-col ${log.role === 'user' ? 'items-end' : 'items-start'}`}
                      >
                         <div className={`max-w-[100%] rounded-[30px] px-6 py-4 text-sm leading-relaxed shadow-sm flex flex-col gap-1 ${
                           log.role === 'user' 
                           ? 'bg-slate-900 text-white rounded-br-none shadow-xl shadow-slate-900/10 font-medium' 
                           : 'bg-white text-slate-700 border border-slate-200 rounded-bl-none'
                         }`}>
                           {log.role === "ai" && log.thought && (
                             <ThoughtAccordion thought={log.thought} isThinking={log.isThinking} />
                           )}
                           <div className="whitespace-pre-wrap font-medium">{log.text}</div>
                           
                           {log.role === "ai" && log.citations && log.citations.length > 0 && (
                             <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                               {log.citations.map((p) => (
                                 <button 
                                   key={p} 
                                   onClick={() => handleSetPage(p)}
                                   className="px-3 py-1 bg-slate-50 hover:bg-slate-900 hover:text-white rounded-xl text-[9px] font-black text-slate-400 uppercase tracking-widest transition-all cursor-pointer"
                                 >
                                   Ref Node {p + 1}
                                 </button>
                               ))}
                             </div>
                           )}
                         </div>
                      </motion.div>
                    ))
                  )}
                  {chatStreaming && (
                    <div className="flex items-center gap-1.5 px-6">
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-duration:0.6s]"></div>
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-duration:0.6s] [animation-delay:0.1s]"></div>
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-duration:0.6s] [animation-delay:0.2s]"></div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
              </div>

              {/* Neural Input System */}
              <div className="p-8 border-t border-slate-100 bg-white">
                 <form onSubmit={handleChatSubmit} className="relative">
                    <input 
                      type="text"
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      disabled={chatStreaming}
                      placeholder="ConvoMag Direct Link..."
                      className="w-full bg-slate-50 border-2 border-slate-100 rounded-[28px] pl-6 pr-16 py-5 text-sm font-bold focus:outline-none focus:ring-8 focus:ring-indigo-600/5 focus:border-indigo-600 transition-all placeholder:text-slate-300 shadow-sm"
                    />
                    <button 
                      type="submit"
                      disabled={!query.trim() || chatStreaming}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-12 h-12 bg-[#0f172a] hover:bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-2xl transition-all active:scale-90 disabled:opacity-10 cursor-pointer"
                    >
                      <Send size={20} className={chatStreaming ? "animate-spin" : ""} />
                    </button>
                 </form>
                 <div className="mt-4 flex items-center justify-center gap-4 text-[9px] font-black uppercase tracking-[0.2em] text-slate-300">
                    <div className="flex items-center gap-1.5">
                       <Mic size={10} /> Voice Ready
                    </div>
                    <span>•</span>
                    <div className="flex items-center gap-1.5">
                       <Activity size={10} /> 128 Token Buffer
                    </div>
                 </div>
              </div>
              </>
              )}
           </div>

        </div>

        {/* Neural Briefing Modal Overlay */}
        <AnimatePresence>
           {showBriefing && (
             <div className="fixed inset-0 z-[100] flex items-center justify-center p-10">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowBriefing(false)}
                  className="absolute inset-0 bg-[#0f172a]/80 backdrop-blur-3xl"
                />
                <NeuralBriefingPlayer magazineId={magazineId} onClose={() => setShowBriefing(false)} />
             </div>
           )}
        </AnimatePresence>

      </div>
    </div>
  );
}
