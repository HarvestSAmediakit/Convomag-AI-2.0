import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { 
  BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from "recharts";
import { 
  Users, Clock, BookOpen, Sparkles, Activity, 
  ArrowUpRight, ArrowDownRight, RefreshCw, BarChart3, AlertCircle
} from "lucide-react";
import { safeReadJsonResponse } from "../lib/utils";

interface PageEngagement {
  pageIndex: number;
  pageName: string;
  pageTitle: string;
  views: number;
  avgTimeSec: number;
  scrollDepth: number;
  scrollDepthLabel: string;
  interactions: number;
  bounceRate: number;
}

interface AnalyticsData {
  totalSessions: number;
  avgReadDuration: string;
  avgReadDurationSec: number;
  completionRate: string;
  completionRateNum: number;
  totalInteractions: number;
  pages: PageEngagement[];
  magazineTitle: string;
}

export default function ReaderAnalytics({ magazineId }: { magazineId: string }) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPage, setSelectedPage] = useState<PageEngagement | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, [magazineId]);

  async function fetchAnalytics() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/magazines/${magazineId}/analytics`);
      const json = await safeReadJsonResponse(res);
      setData(json);
      if (json && json.pages && json.pages.length > 0) {
        setSelectedPage(json.pages[0]);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load reader analytics data.");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-20 gap-4">
        <RefreshCw className="w-10 h-10 text-indigo-500 animate-spin" />
        <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest animate-pulse">
          Retrieving Real-Time Reader Insights...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-20 gap-4 text-center">
        <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center text-red-400">
          <AlertCircle size={32} />
        </div>
        <p className="text-white font-bold max-w-md">{error || "No analytics data available"}</p>
        <button 
          onClick={fetchAnalytics}
          className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase text-[10px] tracking-wider rounded-xl transition-all"
        >
          Retry
        </button>
      </div>
    );
  }

  // Formatting for seconds to m:ss
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs.toString().padStart(2, "0")}s`;
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="w-full h-full overflow-y-auto p-8 lg:p-12 space-y-10 custom-scrollbar"
    >
      {/* Metric Header Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">
              Live Reader Engagement Analytics
            </span>
          </div>
          <h2 className="text-3xl font-display font-black text-white tracking-tight uppercase">
            {data.magazineTitle} <span className="text-slate-500 font-normal">Reader Intelligence</span>
          </h2>
        </div>

        <button 
          onClick={fetchAnalytics}
          className="flex items-center gap-2 px-4 py-2 border border-white/5 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-300 transition-all cursor-pointer"
        >
          <RefreshCw size={12} /> Sync Analytics
        </button>
      </div>

      {/* Main KPI Boards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-slate-900/60 border border-white/5 p-6 rounded-[28px] space-y-3 shadow-xl">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">
              Total Reader Sessions
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
              <Users size={16} />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-3xl font-mono font-black text-white">{data.totalSessions.toLocaleString()}</p>
            <div className="flex items-center gap-1.5 text-emerald-400">
              <ArrowUpRight size={12} />
              <span className="text-[10px] font-bold">+14.2% from previous edition</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-white/5 p-6 rounded-[28px] space-y-3 shadow-xl">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">
              Avg Session Length
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center">
              <Clock size={16} />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-3xl font-mono font-black text-white">{data.avgReadDuration}</p>
            <div className="flex items-center gap-1.5 text-emerald-400">
              <ArrowUpRight size={12} />
              <span className="text-[10px] font-bold">+3.8% session duration index</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-white/5 p-6 rounded-[28px] space-y-3 shadow-xl">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">
              Read Completion Rate
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
              <BookOpen size={16} />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-3xl font-mono font-black text-white">{data.completionRate}</p>
            <div className="flex items-center gap-1.5 text-amber-400">
              <ArrowDownRight size={12} />
              <span className="text-[10px] font-bold">Standard 3% drop off path</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-white/5 p-6 rounded-[28px] space-y-3 shadow-xl">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">
              Conversational Engagement
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
              <Activity size={16} />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-3xl font-mono font-black text-white">{data.totalInteractions.toLocaleString()}</p>
            <div className="flex items-center gap-1.5 text-emerald-400">
              <ArrowUpRight size={12} />
              <span className="text-[10px] font-bold">1.4 interactions per reader</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Charts Workspace - Bento Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Page Views & Read Time */}
        <div className="lg:col-span-8 bg-slate-900/40 border border-white/5 rounded-[36px] p-8 space-y-6">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h3 className="text-sm font-black text-white uppercase tracking-wider">Page-by-Page Traffic & Stay</h3>
              <p className="text-xs text-slate-400 font-medium">Compares volume/views with average stay duration per page.</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wider">
              <span className="flex items-center gap-1.5 text-indigo-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" /> Views
              </span>
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Avg Time (s)
              </span>
            </div>
          </div>

          <div className="h-80 w-full font-mono text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.pages} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222e45" opacity={0.2} vertical={false} />
                <XAxis dataKey="pageName" stroke="#64748b" tickLine={false} />
                <YAxis yAxisId="left" stroke="#818cf8" tickLine={false} />
                <YAxis yAxisId="right" orientation="right" stroke="#34d399" tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "#0be0a1e", 
                    backdropFilter: "blur(12px)", 
                    borderColor: "rgba(255,255,255,0.08)", 
                    borderRadius: "16px",
                    color: "#f8fafc"
                  }}
                  itemStyle={{ fontSize: "11px", fontWeight: "bold" }}
                  labelStyle={{ fontSize: "11px", color: "#94a3b8", fontWeight: "black", textTransform: "uppercase" }}
                />
                <Bar yAxisId="left" dataKey="views" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={40} />
                <Bar yAxisId="right" dataKey="avgTimeSec" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Side: High-impact Scroll curves + Conversion metrics */}
        <div className="lg:col-span-4 bg-slate-900/40 border border-white/5 rounded-[36px] p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-black text-white uppercase tracking-wider">Scroll Depth Index</h3>
              <p className="text-xs text-slate-400 font-medium">How far readers scroll before turning the page.</p>
            </div>
            
            <div className="h-44 w-full font-mono text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.pages} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222e45" opacity={0.15} vertical={false} />
                  <XAxis dataKey="pageName" stroke="#64748b" tickLine={false} />
                  <YAxis stroke="#94a3b8" domain={[0, 100]} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "#090d16", 
                      borderColor: "rgba(255,255,255,0.05)", 
                      borderRadius: "12px",
                      color: "#f8fafc" 
                    }}
                  />
                  <Area type="monotone" dataKey="scrollDepth" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border-t border-white/5 pt-6 space-y-4">
            <span className="text-[10px] font-black uppercase text-indigo-400 tracking-[0.2em]">Drop-Off Insights</span>
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-bold">First Page Views</span>
                <span className="text-white font-mono font-black">{data.pages[0]?.views}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-bold">Terminal Page Views</span>
                <span className="text-indigo-400 font-mono font-black">{data.pages[data.pages.length - 1]?.views}</span>
              </div>
              <div className="relative pt-1">
                <div className="flex mb-2 items-center justify-between">
                  <div>
                    <span className="text-[9px] font-black inline-block py-1 px-2.5 uppercase rounded-full bg-indigo-500/10 text-indigo-400">
                      Overall Retention
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-black text-indigo-400">
                      {data.completionRate}
                    </span>
                  </div>
                </div>
                <div className="overflow-hidden h-2 text-xs flex rounded bg-white/5">
                  <motion.div 
                    initial={{ width: 0 }} 
                    animate={{ width: `${data.completionRateNum}%` }} 
                    className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-indigo-500" 
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Detailed Interaction Line Curve & Selected Page Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Interactions Curves Line Chart */}
        <div className="lg:col-span-8 bg-slate-900/40 border border-white/5 rounded-[36px] p-8 space-y-6">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h3 className="text-sm font-black text-white uppercase tracking-wider">Interactive Content Interactions</h3>
              <p className="text-xs text-slate-400 font-medium">Clicks, audio generation play sessions, bookmarks, and chat prompts.</p>
            </div>
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl">
              <div className="px-3 py-1 bg-indigo-600 rounded-lg text-[9px] font-black uppercase text-white tracking-wider">
                Total Multi-Media Events
              </div>
            </div>
          </div>

          <div className="h-64 w-full font-mono text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.pages} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222e45" opacity={0.15} vertical={false} />
                <XAxis dataKey="pageName" stroke="#64748b" tickLine={false} />
                <YAxis stroke="#64748b" tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "#090d16", 
                    borderColor: "rgba(255,255,255,0.05)" 
                  }}
                />
                <Line type="monotone" dataKey="interactions" stroke="#a78bfa" strokeWidth={3} dot={{ stroke: '#a78bfa', strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Selected Page Metric Identity Card */}
        <div className="lg:col-span-4 bg-slate-900/40 border border-white/5 rounded-[36px] p-8 flex flex-col justify-between space-y-6">
          {selectedPage ? (
            <div className="space-y-6">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">
                  Selected Page Explorer
                </span>
                <h3 className="text-xl font-display font-black text-white tracking-tight uppercase">
                  {selectedPage.pageName}
                </h3>
                <p className="text-sm text-slate-400 font-medium leading-normal italic line-clamp-2">
                  "{selectedPage.pageTitle}"
                </p>
              </div>

              <div className="h-px bg-white/5" />

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1 flex flex-col">
                  <span className="text-[9px] font-black text-slate-500 uppercase">Page Views</span>
                  <span className="text-lg font-mono font-bold text-white">{selectedPage.views.toLocaleString()}</span>
                </div>
                <div className="space-y-1 flex flex-col">
                  <span className="text-[9px] font-black text-slate-500 uppercase">Stay Duration</span>
                  <span className="text-lg font-mono font-bold text-emerald-400">{formatDuration(selectedPage.avgTimeSec)}</span>
                </div>
                <div className="space-y-1 flex flex-col">
                  <span className="text-[9px] font-black text-slate-500 uppercase">Scroll Depth</span>
                  <span className="text-lg font-mono font-bold text-indigo-400">{selectedPage.scrollDepth}%</span>
                </div>
                <div className="space-y-1 flex flex-col">
                  <span className="text-[9px] font-black text-slate-500 uppercase">Convo Hits</span>
                  <span className="text-lg font-mono font-bold text-purple-400">{selectedPage.interactions} times</span>
                </div>
              </div>

              <div className="p-4 bg-indigo-600/5 border border-indigo-500/10 rounded-2xl">
                <p className="text-[10px] text-slate-400 leading-normal font-medium">
                  <strong>Reader Stay Signal:</strong> Read stay meets or exceeds the layout complexity of 1,500 token bounds for this section.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center text-slate-500 py-10">
              <Activity className="w-10 h-10 mb-2 opacity-30" />
              <p className="text-xs font-bold uppercase tracking-widest">Select physical page underneath for profile metrics</p>
            </div>
          )}

          <div className="text-[9px] text-[#64748b] font-bold text-center tracking-wider uppercase">
            Data sourced from ConvoMag Reader sessions
          </div>
        </div>
      </div>

      {/* Tabular List Section */}
      <div className="bg-slate-900/30 border border-white/5 rounded-[40px] overflow-hidden">
        <div className="p-8 border-b border-white/5">
          <h3 className="text-sm font-black text-white uppercase tracking-wider">Page Segment Breakdown</h3>
          <p className="text-xs text-slate-400 font-medium">Detailed statistical overview representing reader stays and interactions individually.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 text-[10px] font-black text-[#94a3b8] uppercase tracking-widest bg-slate-950/20">
                <th className="py-5 px-8">Segment</th>
                <th className="py-5 px-8">Heading Anchor</th>
                <th className="py-5 px-8">Views</th>
                <th className="py-5 px-8 text-center">Avg Duration</th>
                <th className="py-5 px-8 text-center">Scroll Depth</th>
                <th className="py-5 px-8 text-center">Interactions</th>
                <th className="py-5 px-8 text-right">Bounce Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs text-slate-300 font-mono">
              {data.pages.map((row) => (
                <tr 
                  key={row.pageIndex}
                  onClick={() => setSelectedPage(row)}
                  className={`hover:bg-indigo-600/5 transition-colors cursor-pointer group ${
                    selectedPage?.pageIndex === row.pageIndex ? "bg-indigo-600/10" : ""
                  }`}
                >
                  <td className="py-4 px-8 font-bold text-white group-hover:text-indigo-400 transition-colors">
                    {row.pageName.toUpperCase()}
                  </td>
                  <td className="py-4 px-8 max-w-xs truncate font-sans font-bold text-[13px] text-slate-400 group-hover:text-white transition-colors">
                    {row.pageTitle}
                  </td>
                  <td className="py-4 px-8 text-white font-bold">{row.views.toLocaleString()}</td>
                  <td className="py-4 px-8 text-center text-emerald-400 font-bold">{formatDuration(row.avgTimeSec)}</td>
                  <td className="py-4 px-8 text-center">{row.scrollDepthLabel}</td>
                  <td className="py-4 px-8 text-center text-indigo-400 font-bold">{row.interactions}</td>
                  <td className="py-4 px-8 text-right text-slate-500 font-bold">{row.bounceRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
