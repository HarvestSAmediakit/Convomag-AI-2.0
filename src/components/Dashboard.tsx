import React, { useState, useEffect } from "react";
import {
  Upload,
  BookOpen,
  Clock,
  Loader2,
  AlertCircle,
  Link as LinkIcon,
  Cpu,
  Coins,
  Terminal,
  Sliders,
  Database,
  Code,
  Sparkles,
  ChevronDown,
  Check,
  LayoutGrid,
  Info,
  Server,
  HelpCircle,
  ArrowRight,
  Copy,
  Search,
  MoreHorizontal,
  FileText,
  Activity,
  Zap,
  Play,
  Bookmark,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import type { Magazine } from "../types";
import PipelineMonitor from "./PipelineMonitor";
import FeatureCards from "./FeatureCards";
import OrbWithMenu from "./OrbWithMenu";
import DigitalCollections from "./DigitalCollections";
import AnthropicAgentWorkbench from "./AnthropicAgentWorkbench";
import RadialOrbitalTimeline from "./RadialOrbitalTimeline";
import ReaderAnalytics from "./ReaderAnalytics";
import { safeReadJsonResponse } from "../lib/utils";

export default function Dashboard({
  onSelectMag,
  onMagazinesLoaded,
  onLaunch,
}: {
  onSelectMag: (id: string) => void;
  onMagazinesLoaded?: (mags: Magazine[]) => void;
  onLaunch?: (id: string, page: number) => void;
}) {
  const [magazines, setMagazines] = useState<Magazine[]>([]);
  const [loading, setLoading] = useState(true);
  const [ingesting, setIngesting] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  const [ingestMode, setIngestMode] = useState<"file" | "url">("file");
  const [url, setUrl] = useState("");

  const [activeTab, setActiveTab] = useState<
    "library" | "analytics" | "blueprint" | "collections" | "agents"
  >("library");
  const [searchQuery, setSearchQuery] = useState("");
  const [activePipelineId, setActivePipelineId] = useState<string | null>(null);
  const [selectedAnalyticsMagId, setSelectedAnalyticsMagId] =
    useState<string>("");
  const currentAnalyticsMagId =
    selectedAnalyticsMagId || (magazines.length > 0 ? magazines[0].id : "");

  useEffect(() => {
    fetchMagazines();
  }, []);

  useEffect(() => {
    // Poll frequently (1.5 seconds) for fluid, real-time log scrolling & percentage tracker
    const interval = setInterval(() => {
      const needsPolling =
        magazines.some(
          (m) => m.status === "processing" || m.status === "ingesting",
        ) ||
        (activePipelineId &&
          magazines.find((m) => m.id === activePipelineId)?.status ===
            "processing");
      if (needsPolling) {
        fetchMagazines(true);
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [magazines, activePipelineId]);

  // Auto-track active compilation if a processing item is in play
  useEffect(() => {
    const processing = magazines.find((m) => m.status === "processing");
    if (processing && !activePipelineId) {
      setActivePipelineId(processing.id);
    }
  }, [magazines, activePipelineId]);

  const activePipelineMag = magazines.find((m) => m.id === activePipelineId);

  async function fetchMagazines(silent = false) {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/magazines");
      const data = await safeReadJsonResponse(res);
      setMagazines(data);
      if (onMagazinesLoaded) onMagazinesLoaded(data);
    } catch (err: any) {
      setError(err.message || "Network or API error");
    } finally {
      if (!silent) setLoading(false);
    }
  }

  async function handleIngest(e: React.FormEvent) {
    e.preventDefault();
    if (ingestMode === "file" && !file) return;
    if (ingestMode === "url" && !url.trim()) return;

    setIngesting(true);
    setError("");

    try {
      let res;
      if (ingestMode === "file") {
        const formData = new FormData();
        formData.append("file", file!);
        if (title) formData.append("title", title);
        res = await fetch("/api/upload", { method: "POST", body: formData });
      } else {
        res = await fetch("/api/ingest-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: url.trim(),
            title: title.trim() || undefined,
          }),
        });
      }

      const data = await safeReadJsonResponse(res);

      setFile(null);
      setUrl("");
      setTitle("");
      if (data.magazineId) {
        setActivePipelineId(data.magazineId);
      }
      fetchMagazines();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIngesting(false);
    }
  }

  const filteredMags = magazines.filter(
    (m) =>
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.edition &&
        m.edition.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  return (
    <>
      {/* Nebula Background Effect */}
      <div className="absolute inset-0 z-0">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-azure-900/20 blur-[150px]" />
        <div className="absolute top-[20%] right-[5%] w-[30%] h-[30%] rounded-full bg-indigo-900/20 blur-[150px]" />
        <div className="absolute -bottom-[10%] left-[20%] w-[35%] h-[35%] rounded-full bg-blue-900/20 blur-[150px]" />
      </div>

      <div className="relative z-10">
        {/* Studio Header */}
        <nav className="h-20 border-b border-white/10 bg-navy-950/80 backdrop-blur-xl sticky top-0 z-[60] flex items-center justify-between px-10 shadow-sm">
          <div className="flex items-center gap-12">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-azure-600 rounded-xl flex items-center justify-center text-white shadow-xl shadow-azure-600/30">
                <Zap size={22} fill="currentColor" />
              </div>
              <div className="flex flex-col">
                <span className="font-display font-black text-xl tracking-tight text-white leading-none">
                  ConvoMagAI
                </span>
                <span className="text-[10px] font-black text-azure-400 uppercase tracking-widest mt-1">
                  AI Studio
                </span>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-2">
              {[
                "library",
                "analytics",
                "blueprint",
                "collections",
                "agents",
              ].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as any)}
                  className={`px-6 py-2 rounded-xl text-sm font-bold transition-all capitalize ${activeTab === tab ? "bg-gradient-to-r from-azure-500 to-indigo-600 text-white shadow-xl shadow-azure-600/30" : "text-slate-400 hover:text-white hover:bg-white/10"}`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-6"></div>
        </nav>

        <main className="flex-1 max-w-7xl mx-auto w-full p-8 lg:p-12 space-y-12">
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-red-950/50 border border-red-900/50 text-red-100 p-6 rounded-3xl flex items-center gap-4"
              >
                <AlertCircle className="w-6 h-6 border-red-200" />
                <p className="font-bold text-sm tracking-tight">{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Feature Cards Integration */}
          {activeTab !== "collections" &&
            activeTab !== "agents" &&
            activeTab !== "blueprint" &&
            activeTab !== "analytics" && <FeatureCards />}

          {activeTab === "agents" ? (
            <AnthropicAgentWorkbench />
          ) : activeTab === "collections" ? (
            <DigitalCollections
              magazines={magazines.map((m) => ({
                id: m.id,
                title: m.title,
                coverUrl:
                  m.cover_url ||
                  `https://picsum.photos/seed/mag-${m.id}/800/1200`,
              }))}
            />
          ) : activeTab === "blueprint" ? (
            <RadialOrbitalTimeline timelineData={[]} />
          ) : activeTab === "analytics" ? (
            <div className="space-y-8 animate-fade-in w-full">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-[30px] p-6">
                <div>
                  <h2 className="text-xl font-display font-black text-white tracking-tight">Publications Analytics</h2>
                  <p className="text-slate-400 text-xs mt-1">Select an active publication volume to review real-time generative engagement and interaction telemetry.</p>
                </div>
                {magazines.length > 0 ? (
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest font-mono">Select Issue:</span>
                    <select
                      value={currentAnalyticsMagId}
                      onChange={(e) => setSelectedAnalyticsMagId(e.target.value)}
                      className="bg-slate-950 border border-white/15 text-slate-200 text-xs font-bold rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-azure-500/50 cursor-pointer"
                    >
                      {magazines.map((mag) => (
                        <option key={mag.id} value={mag.id} className="bg-slate-950 text-slate-100">
                          {mag.title}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="text-xs font-mono text-slate-500">No telemetry nodes found</div>
                )}
              </div>
              {currentAnalyticsMagId ? (
                <ReaderAnalytics magazineId={currentAnalyticsMagId} />
              ) : (
                <div className="flex flex-col items-center justify-center py-24 bg-slate-900/40 backdrop-blur-md rounded-[60px] border border-white/10 border-dashed space-y-6">
                  <div className="w-20 h-20 bg-white/5 rounded-[32px] flex items-center justify-center text-slate-500 border border-white/10">
                    <Activity size={40} className="text-indigo-400" />
                  </div>
                  <div className="text-center space-y-2">
                    <p className="text-lg font-bold text-white">No Telemetry Ingested</p>
                    <p className="text-slate-400 text-sm font-medium">Please ingest a publication volume to populate analytics.</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* ... Rest of Dashboard Content (slightly updated for dark mode) ... (truncated for brevity in actual tool call) */}

              {/* Ingestion Hub or Live Pipeline Monitor */}
              {activePipelineMag ? (
                <PipelineMonitor
                  magazine={activePipelineMag}
                  onClose={() => setActivePipelineId(null)}
                  onLaunch={() => onSelectMag(activePipelineMag.id)}
                />
              ) : (
                <section className="bg-slate-900/40 backdrop-blur-md border border-white/10 shadow-2xl shadow-azure-950/20 rounded-[45px] p-10 space-y-10">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                    <div className="space-y-1">
                      <h2 className="text-sm font-black text-azure-400 uppercase tracking-[0.2em]">
                        Ingestion Pipeline
                      </h2>
                      <p className="text-slate-400 text-sm font-medium">
                        Neural indexing automatically detects layout and
                        semantic structure.
                      </p>
                    </div>

                    <div className="flex bg-white/5 border border-white/5 p-1.5 rounded-2xl gap-1">
                      {["file", "url"].map((mode) => (
                        <button
                          key={mode}
                          onClick={() => setIngestMode(mode as any)}
                          className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${ingestMode === mode ? "bg-white/10 text-azure-300 shadow-xl border border-white/10" : "text-slate-400 hover:text-white"}`}
                        >
                          {mode === "file" ? "Direct PDF" : "URL Ingest"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="h-px bg-white/10 w-full"></div>

                  <form
                    onSubmit={handleIngest}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end"
                  >
                    <div className="lg:col-span-4 space-y-3">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                        Asset Identity
                      </label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. June Issue - Tech Brief"
                        className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-5 py-4 text-sm font-bold focus:outline-none focus:ring-4 focus:ring-azure-500/10 focus:border-azure-500 transition-all placeholder:font-medium placeholder:text-slate-500"
                      />
                    </div>

                    <div className="lg:col-span-5 space-y-3">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                        {ingestMode === "file"
                          ? "PDF DATA STREAM"
                          : "REMOTE ENDPOINT URL"}
                      </label>
                      {ingestMode === "file" ? (
                        <div className="relative group">
                          <input
                            type="file"
                            required
                            accept="application/pdf"
                            onChange={(e) =>
                              setFile(e.target.files?.[0] || null)
                            }
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          />
                          <div className="flex items-center gap-4 bg-white/5 border border-white/10 border-dashed rounded-2xl px-5 py-4 text-sm text-slate-400 transition-all group-hover:border-azure-500 group-hover:bg-azure-950/20 group-hover:text-azure-300">
                            <Upload className="w-5 h-5" />
                            <span className="truncate font-bold tracking-tight">
                              {file
                                ? file.name
                                : "Select PDF for Vectorization"}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="relative">
                          <LinkIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                          <input
                            type="url"
                            required
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="https://..."
                            className="w-full bg-white/5 border border-white/10 text-white rounded-2xl pl-14 pr-5 py-4 text-sm font-bold focus:outline-none focus:ring-4 focus:ring-azure-500/10 focus:border-azure-500 transition-all placeholder:text-slate-500"
                          />
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-3">
                      <button
                        type="submit"
                        disabled={
                          ingesting || (ingestMode === "file" ? !file : !url)
                        }
                        className="w-full h-14 bg-azure-600 hover:bg-azure-500 text-white rounded-2xl text-sm font-black uppercase tracking-widest shadow-2xl shadow-azure-600/20 transition-all active:scale-95 disabled:opacity-30 flex items-center justify-center gap-3 cursor-pointer group"
                      >
                        {ingesting ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Sparkles className="w-5 h-5 group-hover:text-indigo-400 transition-colors" />
                        )}
                        {ingesting ? "Initializing..." : "Start Pipeline"}
                      </button>
                    </div>
                  </form>
                </section>
              )}

              {/* Library Grid */}
              <div className="space-y-8">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                  <h2 className="text-3xl font-display font-black text-white tracking-tight">
                    Active Publications
                  </h2>

                  <div className="relative w-full sm:w-80">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Filter Library..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 text-white rounded-2xl pl-12 pr-5 py-3 text-sm font-bold focus:outline-none focus:ring-4 focus:ring-azure-500/10 focus:border-azure-500 transition-all shadow-sm placeholder:text-slate-500"
                    />
                  </div>
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-[400px] bg-slate-900/30 border border-white/10 rounded-[40px] animate-pulse flex flex-col overflow-hidden"
                      >
                        <div className="h-48 bg-white/5"></div>
                        <div className="p-8 space-y-4">
                          <div className="h-6 w-3/4 bg-white/10 rounded-full"></div>
                          <div className="h-4 w-1/2 bg-white/5 rounded-full"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredMags.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 bg-slate-900/40 backdrop-blur-md rounded-[60px] border border-white/10 border-dashed space-y-6">
                    <div className="w-20 h-20 bg-white/5 rounded-[32px] flex items-center justify-center text-slate-500 border border-white/10">
                      <BookOpen size={40} />
                    </div>
                    <div className="text-center space-y-2">
                      <p className="text-lg font-bold text-white">
                        Zero Volumes Ingested
                      </p>
                      <p className="text-slate-400 text-sm font-medium">
                        Upload your first PDF to launch your neural experience.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                    <AnimatePresence mode="popLayout">
                      {filteredMags.map((mag) => (
                        <motion.article
                          key={mag.id}
                          layout
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="group bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-[40px] overflow-hidden flex flex-col transition-all hover:border-azure-500/40 hover:shadow-[0_32px_64px_-12px_rgba(59,130,246,0.15)] hover:-translate-y-2 cursor-pointer relative text-white"
                          onClick={() =>
                            mag.status === "ready"
                              ? onSelectMag(mag.id)
                              : setActivePipelineId(mag.id)
                          }
                        >
                          <div className="aspect-[16/10] bg-slate-950 relative overflow-hidden flex items-center justify-center">
                            <img
                              src={
                                mag.cover_url ||
                                `https://picsum.photos/seed/mag-${mag.id}/800/1200`
                              }
                              alt="Cover"
                              className={`w-full h-full object-cover transition-all duration-700 ${mag.status === "ready" ? "opacity-60 group-hover:opacity-100 group-hover:scale-110" : "opacity-20 blur-md"}`}
                            />

                            {/* Live Status Overlay */}
                            <div className="absolute inset-0 flex items-center justify-center">
                              {mag.status === "processing" ? (
                                <div className="flex flex-col items-center gap-4 px-8 w-full">
                                  <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
                                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                    <motion.div
                                      initial={{ width: 0 }}
                                      animate={{
                                        width: `${mag.progress || 0}%`,
                                      }}
                                      className="h-full bg-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.5)]"
                                    />
                                  </div>
                                  <span className="text-[10px] font-black text-white uppercase tracking-[0.2em]">
                                    {mag.progress || 0}% Vectorizing
                                  </span>
                                </div>
                              ) : mag.status === "ready" ? (
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-3 bg-gradient-to-r from-azure-500 to-indigo-600 text-white px-6 py-3 rounded-full font-black text-xs uppercase tracking-widest shadow-2xl border border-white/20">
                                  <Play size={16} fill="currentColor" /> Launch
                                  Studio
                                </div>
                              ) : null}
                            </div>

                            <div className="absolute top-6 left-6">
                              <div
                                className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm border ${
                                  mag.status === "ready"
                                    ? "bg-emerald-500 text-white border-emerald-400"
                                    : "bg-amber-500 text-white border-amber-400"
                                }`}
                              >
                                {mag.status === "ready"
                                  ? "Asset Ready"
                                  : "Neural Processing"}
                              </div>
                            </div>

                            <div className="absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-all translate-x-4 group-hover:translate-x-0">
                              <button className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center text-white hover:bg-white/40 transition-all">
                                <MoreHorizontal size={20} />
                              </button>
                            </div>
                          </div>

                          <div className="p-8 space-y-6 flex-1 flex flex-col">
                            <div className="space-y-2">
                              <h3 className="text-2xl font-display font-black text-white leading-tight group-hover:text-azure-400 transition-colors">
                                {mag.title}
                              </h3>
                              <div className="flex items-center gap-3 text-slate-400 font-bold text-[11px] uppercase tracking-widest">
                                <Activity
                                  size={14}
                                  className="text-indigo-400"
                                />
                                <span>
                                  Grounding Cluster #{mag.id.slice(0, 6)}
                                </span>
                                <span className="w-1 h-1 bg-white/20 rounded-full"></span>
                                <span>
                                  {new Date(
                                    mag.created_at,
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {mag.edition && (
                                <span className="px-3 py-1.5 bg-white/5 text-slate-300 text-[10px] font-black rounded-xl uppercase tracking-widest border border-white/10">
                                  {mag.edition}
                                </span>
                              )}
                              <span className="px-3 py-1.5 bg-azure-950/40 text-azure-300 text-[10px] font-black rounded-xl uppercase tracking-widest border border-azure-900/30">
                                Gemini-04-Flash
                              </span>
                              {mag.bookmarks &&
                                mag.bookmarks.length > 0 &&
                                mag.bookmarks.map((bm) => (
                                  <button
                                    key={bm.pageIndex}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onLaunch &&
                                        onLaunch(mag.id, bm.pageIndex);
                                    }}
                                    className="px-3 py-1.5 flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 text-[10px] font-black rounded-xl uppercase tracking-widest border border-amber-200 transition-all shadow-sm"
                                    title={`Go to ${bm.title}`}
                                  >
                                    <Bookmark size={10} /> {bm.title}
                                  </button>
                                ))}
                            </div>

                            <div className="flex-1"></div>

                            <div className="flex items-center justify-between pt-6 border-t border-white/5">
                              <button className="flex items-center gap-3 text-white hover:text-azure-400 font-black text-[11px] uppercase tracking-widest group/btn transition-all">
                                <span>Neural Briefing</span>
                                <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-2 transition-transform" />
                              </button>
                              <div className="flex -space-x-3">
                                {[1, 2, 3].map((i) => (
                                  <div
                                    key={i}
                                    className={`w-8 h-8 rounded-full border-2 border-slate-900 bg-slate-800 flex items-center justify-center overflow-hidden`}
                                  >
                                    <img
                                      src={`https://api.dicebear.com/7.x/avataaars/svg?seed=Reader${i}`}
                                      alt="reader"
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </motion.article>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </>
          )}
        </main>

        <footer className="h-20 border-t border-white/10 bg-navy-950/80 backdrop-blur-xl flex items-center justify-between px-12 text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">
          <div className="flex items-center gap-10">
            <div className="flex items-center gap-2 text-emerald-500">
              <Server size={14} />
              <span>Cluster Node 12: Optimal</span>
            </div>
            <div className="flex items-center gap-2">
              <Database size={14} />
              <span>Vector Store Latency: 42ms</span>
            </div>
          </div>
          <div className="flex items-center gap-10">
            <span>© 2026 ConvoMag Protocol</span>
            <div className="flex items-center gap-6">
              <a href="#" className="hover:text-indigo-600 transition-colors">
                Compliance
              </a>
              <a href="#" className="hover:text-indigo-600 transition-colors">
                API Keys
              </a>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
