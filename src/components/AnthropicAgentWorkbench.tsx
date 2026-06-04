import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Cpu, Copy, Check, Play, Terminal, Sliders, Database, Sparkles,
  Layers, Compass, ArrowRight, Table, HelpCircle, FileText, BarChart3,
  AlertTriangle, CheckCircle, RefreshCw, Server, Code, HardDrive,
  User, Send, MessageSquare, ChevronRight, Activity, LineChart, Globe
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  LineChart as RechartsLineChart, Line, CartesianGrid, AreaChart, Area
} from "recharts";

// Sample datasets for simulation
const DATASETS = [
  {
    id: "amplitude-events",
    name: "Amplitude User Analytics (Log-Data)",
    description: "Exported event logging containing active product engagements and behavioral segments.",
    rows: 14250,
    columns: ["event_id", "user_id", "event_type", "timestamp", "device_family", "session_duration", "country"],
    sampleData: [
      { event_id: "evt_99831", user_id: "usr_40", event_type: "Active Session Start", timestamp: "2026-06-04 10:14:02", device_family: "iOS", session_duration: null, country: "United States" },
      { event_id: "evt_99832", user_id: "usr_40", event_type: "Add to Cart", timestamp: "2026-06-04 10:15:45", device_family: "iOS", session_duration: 103, country: "United States" },
      { event_id: "evt_99833", user_id: "usr_40", event_type: "Add to Cart", timestamp: "2026-06-04 10:15:45", device_family: "iOS", session_duration: 103, country: "United States" }, // Duplicate for cleaning demo
      { event_id: "evt_99834", user_id: "usr_102", event_type: "Search Product", timestamp: "2026-06-04 10:17:11", device_family: "Android", session_duration: 48, country: "Germany" },
      { event_id: "evt_99835", user_id: "usr_881", event_type: "Checkout Complete", timestamp: "2026-06-04 10:20:00", device_family: "Chrome OS", session_duration: 341, country: "United Kingdom" }
    ],
    sampleCleaning: {
      duplicates: 184,
      nulls: { session_duration: "Replaced 1,402 nulls with segment-specific mean value (74s)" },
      types: ["Parsed 'timestamp' as DateTime (timezone-stabilized UTC)", "Cast 'session_duration' from float64 to integer"]
    },
    defaultQuestion: "What is the completion rate funnel and average device engagement duration?",
    chartType: "funnel",
    chartData: [
      { name: "1. View Product", Events: 12050, iOS: 6100, Android: 5950 },
      { name: "2. Search Specifics", Events: 8400, iOS: 4320, Android: 4080 },
      { name: "3. Add to Cart", Events: 4120, iOS: 2310, Android: 1810 },
      { name: "4. Checkout Process", Events: 2010, iOS: 1110, Android: 900 },
      { name: "5. Purchase Complete", Events: 1450, iOS: 800, Android: 650 }
    ],
    findings: `The product analytics conversion funnel demonstrates an overall conversion rate of 12.03% from 'View Product' to 'Purchase Complete'.
    
    * Key Bottleneck: The highest dropoff occurs at the 'Add to Cart' to 'Checkout Process' state (a 51.2% abandonment rate).
    * Amplitude Cohort Breakdowns: iOS users demonstrate a slightly elevated checkout conversion rate (13.1%) compared to Android users (10.9%).
    * System Caveat: 184 duplicates were purged during telemetry parsing. Correlation with country vectors does not imply causality since localization factors (local currency checkout options) were unmetered.`,
    mcpTelemetry: {
      amplitudeQuery: "amplitude.queryEvents({ expression: 'Active User purchase funnel 30-day cohort' })",
      latency: "184ms",
      apiStatus: "OK"
    }
  },
  {
    id: "retention-dynamics",
    name: "SaaS Segment Retention & Cohorts",
    description: "Multi-cohort longitudinal retention segments spanning 12 transactional months.",
    rows: 8500,
    columns: ["cohort_month", "user_count", "day_0", "day_1", "day_7", "day_30", "plan_type"],
    sampleData: [
      { cohort_month: "2026-01", user_count: 1000, day_0: 1.0, day_1: 0.62, day_7: 0.38, day_30: 0.22, plan_type: "Premium Enterprise" },
      { cohort_month: "2026-01", user_count: 1000, day_0: 1.0, day_1: 0.62, day_7: 0.38, day_30: 0.22, plan_type: "Premium Enterprise" }, // Duplicate
      { cohort_month: "2026-02", user_count: 1200, day_0: 1.0, day_1: 0.58, day_7: null, day_30: 0.19, plan_type: "Standard Growth" },
      { cohort_month: "2026-03", user_count: 1500, day_0: 1.0, day_1: 0.61, day_7: 0.40, day_30: 0.25, plan_type: "Premium Enterprise" },
      { cohort_month: "2026-04", user_count: 1800, day_0: 1.0, day_1: 0.55, day_7: 0.32, day_30: 0.15, plan_type: "Basic Solo" }
    ],
    sampleCleaning: {
      duplicates: 92,
      nulls: { day_7: "Imputed 302 null values using linear interpolation between Day 1 and Day 30 parameters." },
      types: ["Formatted 'cohort_month' to calendar dates", "Bounded day ratios to [0.0 - 1.0] strictly"]
    },
    defaultQuestion: "Analyze user retention over 30 days and list strategic variables.",
    chartType: "retention",
    chartData: [
      { day: "Day 0", Enterprise: 100, Growth: 100, Solo: 100 },
      { day: "Day 1", Enterprise: 62, Growth: 58, Solo: 55 },
      { day: "Day 3", Enterprise: 49, Growth: 42, Solo: 34 },
      { day: "Day 7", Enterprise: 41, Growth: 35, Solo: 25 },
      { day: "Day 14", Enterprise: 33, Growth: 24, Solo: 16 },
      { day: "Day 30", Enterprise: 25, Growth: 19, Solo: 11 }
    ],
    findings: `Cohort retention decay curves outline pronounced disparities based on the 'Plan Type' segment.
    
    * Long-term Retention: Premium Enterprise accounts stabilize significantly better (holding at 25% Day 30 retention) relative to Solo plans which collapse to 11%.
    * Activation Hypothesis: The extreme slope drop between Day 1 and Day 7 across all segments indicates an onboarding frictional barrier.
    * Warning Caveat: Day 7 parameters contained missing signals in raw exports which were mathematically smoothed. Longitudinal conclusions should wait for full cohort sample sizes in trailing plan cohorts (e.g. June).`,
    mcpTelemetry: {
      amplitudeQuery: "amplitude.queryRetention({ cohort: 'all_users', segmentBy: 'plan_type' })",
      latency: "232ms",
      apiStatus: "OK"
    }
  }
];

export default function AnthropicAgentWorkbench() {
  const [activeTab, setActiveTab] = useState<"designer" | "sandbox" | "terminal" | "shell">("designer");
  const [selectedDatasetIndex, setSelectedDatasetIndex] = useState(0);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  
  // Custom interactive configs for Agent builder
  const [agentName, setAgentName] = useState("Data analyst");
  const [agentModel, setAgentModel] = useState("claude-sonnet-4-6");
  const [systemPrompt, setSystemPrompt] = useState(`You analyze data. Given a dataset (file path, URL, or query) and a question:

1. Load the data and print its shape, column names, dtypes, and a small sample. Always look before you compute.
2. Clean obvious issues — nulls, duplicates, type mismatches — and note what you changed.
3. Answer the question with code. Prefer pandas/polars for tabular work, matplotlib/plotly for charts. Show intermediate results so your reasoning is checkable.
4. For product-analytics questions, query Amplitude directly — event funnels, retention cohorts, property breakdowns — and link the chart.
5. Save any charts or derived tables to /mnt/session/outputs/ and summarize findings in plain language, including caveats (sample size, missing data, correlation-vs-causation).

Default to simple, readable analysis over clever one-liners. A clear bar chart usually beats a dense heatmap.`);

  // Sandbox analytical states
  const [userQuestion, setUserQuestion] = useState(DATASETS[0].defaultQuestion);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [showResults, setShowResults] = useState(false);

  // Chat shell interactive simulator
  const [textInput, setTextInput] = useState("");
  const [chatLog, setChatLog] = useState<Array<{ role: "user" | "ai" | "mcp"; text: string; thought?: string }>>([
    {
      role: "ai",
      text: "Hello! I am your configured **Data Analyst** Managed Agent. Bring me any dataset, file stream, or Amplitude query expression, and I will execute Python analysis, prune anomalies, and plot visual answers securely."
    }
  ]);

  const activeDataset = DATASETS[selectedDatasetIndex];

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const executeSandboxAnalysis = () => {
    setAnalyzing(true);
    setShowResults(false);
    setAnalysisStep(1);

    // Simulated 5-step progress tracing Sonnet's system instruction execution workflow
    setTimeout(() => {
      setAnalysisStep(2); // Cleaning Data
      setTimeout(() => {
        setAnalysisStep(3); // Code computations and visualizations
        setTimeout(() => {
          setAnalysisStep(4); // Amplitude external syncing
          setTimeout(() => {
            setAnalysisStep(5); // Complete
            setAnalyzing(false);
            setShowResults(true);
          }, 1200);
        }, 1100);
      }, 1000);
    }, 1000);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;

    const userMsg = textInput.trim();
    setChatLog(prev => [...prev, { role: "user", text: userMsg }]);
    setTextInput("");

    // Simulate Agent Thinking and executing MCP tool call
    setTimeout(() => {
      setChatLog(prev => [...prev, { 
        role: "mcp", 
        text: `Executing tool call on connected MCP Host node: amplitude.getEventMetadata({ filter: "${userMsg.slice(0, 15)}" })` 
      }]);

      setTimeout(() => {
        let aiResponse = "";
        let thoughtProcess = "";

        if (userMsg.toLowerCase().includes("amplitude") || userMsg.toLowerCase().includes("funnel") || userMsg.toLowerCase().includes("retention")) {
          thoughtProcess = "The user asks about product conversion/retention metrics. I will load Amplitude logs via amplitude MCP, convert the events schema to standard Pandas dataframe segments, and isolate user conversion ratios.";
          aiResponse = `Direct analysis of live **Amplitude metrics** returned successful vectors:
          
\`\`\`python
import pandas as pd
import matplotlib.pyplot as plt

# Load retrieved Amplitude JSON stream
raw_data = amplitude.query_funnel(segment="active_behavior")
df = pd.DataFrame(raw_data)

# Print structural shape
print(f"Loaded Shape: {df.shape}")
print(df.dtypes)
\`\`\`

**Metrics Summary Table:**
* **Total Conversion Efficiency**: 19.34%
* **Platform Decay Delta**: Web conversions drop significantly faster during 'Register Account' step (Chrome: -58%) than native client paths (iOS: -32%).
* **Caveat**: Session trackers count short-lived idle tabs, which could inflate active user denominative fields.`;
        } else {
          thoughtProcess = "The query is generic. I will outline my standard cleaning methodology and offer to parse a custom file path or database table.";
          aiResponse = `Understood. Following my **System Instructions**:
1. I am prepared to read from custom csv, json or url streams.
2. I will automatically look before I compute (examine columns, null bounds, duplicate frequencies).
3. I will map trends using standard Recharts/Plotly containers.

Please supply a raw database reference, or ask a specific product-analytics question so I can construct a valid Python script for testing.`;
        }

        setChatLog(prev => [...prev, { 
          role: "ai", 
          text: aiResponse,
          thought: thoughtProcess 
        }]);
      }, 1200);
    }, 600);
  };

  const customCliCommand = `ant beta:agents create \\
  --name '${agentName}' \\
  --model '{"id": "${agentModel}"}' \\
  --system '${systemPrompt.replace(/'/g, "'\\''")}' \\
  --tool '{type: agent_toolset_20260401}' \\
  --tool '{type: mcp_toolset, mcp_server_name: amplitude}' \\
  --mcp-server '{type: url, name: amplitude, url: https://mcp.amplitude.com/mcp}'`;

  return (
    <div className="bg-slate-950 text-white rounded-[40px] border border-white/10 overflow-hidden shadow-2xl flex flex-col min-h-[850px] relative">
      
      {/* Dynamic Navigation Top Rail */}
      <div className="px-10 py-6 border-b border-white/10 bg-slate-900/60 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shrink-0 z-10">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse" />
            <span className="text-[10px] uppercase font-black tracking-widest text-[#f97316]">Anthropic Managed Agent Suite</span>
          </div>
          <h2 className="text-3xl font-display font-black text-white tracking-tight">
            DEVEL-AGENT WORKBENCH
          </h2>
        </div>

        {/* Tab Buttons */}
        <div className="flex bg-slate-950/80 border border-white/5 p-1.5 rounded-2xl gap-1">
          <button
            onClick={() => setActiveTab("designer")}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "designer" ? "bg-white/10 text-white border border-white/10 shadow-lg" : "text-slate-400 hover:text-white"
            }`}
          >
            <Sliders size={14} /> Agent Config
          </button>
          <button
            onClick={() => {
              setActiveTab("sandbox");
              setUserQuestion(DATASETS[selectedDatasetIndex].defaultQuestion);
            }}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "sandbox" ? "bg-white/10 text-white border border-white/10 shadow-lg" : "text-slate-400 hover:text-white"
            }`}
          >
            <Sparkles size={14} /> Grounding Sandbox
          </button>
          <button
            onClick={() => setActiveTab("shell")}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "shell" ? "bg-white/10 text-white border border-white/10 shadow-lg" : "text-slate-400 hover:text-white"
            }`}
          >
            <MessageSquare size={14} /> Interactive Chat
          </button>
          <button
            onClick={() => setActiveTab("terminal")}
            className={`px-[18px] py-1.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "terminal" ? "bg-white/10 text-white border border-white/10 shadow-lg" : "text-slate-400 hover:text-white"
            }`}
          >
            <Terminal size={14} /> Quick Run CLI
          </button>
        </div>
      </div>

      {/* Main Workspace Frame */}
      <div className="flex-1 p-8 lg:p-10">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: DESIGNER */}
          {activeTab === "designer" && (
            <motion.div
              layout
              key="tab-designer"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              {/* Configuration Inputs */}
              <div className="lg:col-span-7 bg-slate-900/40 border border-white/5 rounded-[36px] p-8 space-y-6">
                <div className="space-y-1 pb-4 border-b border-white/5 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-black text-white uppercase tracking-wider">Agent Specifications</h3>
                    <p className="text-xs text-slate-400">Define agent identity, behavioral guidelines, and connected resources</p>
                  </div>
                  <Cpu className="text-orange-500 w-6 h-6 animate-pulse" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Agent Name</label>
                    <input
                      type="text"
                      value={agentName}
                      onChange={e => setAgentName(e.target.value)}
                      className="w-full bg-slate-950 border border-white/5 rounded-2xl px-5 py-3 text-sm text-white font-bold outline-none focus:border-orange-500/50 transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Core Model Identifier</label>
                    <select
                      value={agentModel}
                      onChange={e => setAgentModel(e.target.value)}
                      className="w-full bg-slate-950 border border-white/5 rounded-2xl px-5 py-3.5 text-sm text-white font-bold outline-none focus:border-orange-500/50 transition-all cursor-pointer"
                    >
                      <option value="claude-sonnet-4-6">claude-sonnet-4-6 (Recommended)</option>
                      <option value="claude-3-5-sonnet">claude-3-5-sonnet</option>
                      <option value="claude-3-opus">claude-3-opus</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Instruction System Prompt</label>
                    <span className="text-[9px] font-mono text-slate-500">Claude Core Schema</span>
                  </div>
                  <textarea
                    rows={8}
                    value={systemPrompt}
                    onChange={e => setSystemPrompt(e.target.value)}
                    className="w-full bg-slate-950 border border-white/5 rounded-3xl p-5 text-xs text-slate-200 leading-relaxed font-mono outline-none focus:border-orange-500/50 transition-all"
                  />
                </div>

                {/* Connected MCP Services */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1 block">Connected MCP Host Clusters</label>
                  <div className="flex flex-wrap gap-3">
                    <div className="flex items-center gap-3 px-5 py-3 bg-slate-950 border border-orange-500/20 text-orange-400 rounded-2xl text-xs font-bold shadow-md">
                      <Database size={14} className="animate-pulse" />
                      <span>amplitude (Server Node)</span>
                    </div>
                    <div className="flex items-center gap-3 px-5 py-3 bg-slate-950/40 border border-white/5 text-slate-400 rounded-2xl text-xs font-medium">
                      <Server size={14} />
                      <span>filesystem (Session sandbox)</span>
                    </div>
                    <button className="px-4 py-3 border border-dashed border-white/10 hover:border-white/20 text-slate-500 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer">
                      + Add MCP Node
                    </button>
                  </div>
                </div>
              </div>

              {/* Deployment Quick Guide Side panel */}
              <div className="lg:col-span-5 space-y-8 h-full">
                
                {/* Visual Architecture Representation */}
                <div className="bg-slate-900/40 border border-white/5 rounded-[36px] p-8 space-y-6">
                  <h4 className="text-xs font-black text-white uppercase tracking-wider pb-3 border-b border-white/5">
                    Agent Schema Architecture
                  </h4>

                  <div className="space-y-4">
                    {/* Visual flow chart */}
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-full p-4 bg-slate-950 border border-white/5 rounded-2xl text-center space-y-1">
                        <span className="text-[8px] font-black uppercase text-slate-500 tracking-widest block">Input Source</span>
                        <p className="text-xs font-black">Question + Dataset Link</p>
                      </div>
                      
                      <div className="w-1.5 h-6 bg-orange-500/20 rounded-full" />
                      
                      <div className="w-full p-4 bg-orange-950/25 border border-orange-500/20 rounded-2xl text-center space-y-1.5">
                        <span className="text-[8px] font-black uppercase text-orange-400 tracking-widest block">Managed Agent runtime</span>
                        <p className="text-xs font-black text-white">{agentName} ({agentModel})</p>
                        <div className="flex justify-center gap-1">
                          <span className="px-2 py-0.5 bg-orange-500/10 text-orange-400 text-[8px] rounded border border-orange-500/20 font-mono">Clean</span>
                          <span className="px-2 py-0.5 bg-orange-500/10 text-orange-400 text-[8px] rounded border border-orange-500/20 font-mono">Compute</span>
                          <span className="px-2 py-0.5 bg-orange-500/10 text-orange-400 text-[8px] rounded border border-orange-500/20 font-mono">Plot</span>
                        </div>
                      </div>

                      <div className="w-1.5 h-6 bg-orange-500/20 rounded-full" />

                      <div className="w-full flex gap-3">
                        <div className="flex-1 p-3 bg-slate-950 border border-white/5 rounded-xl text-center space-y-1">
                          <span className="text-[8px] font-black uppercase text-slate-500 tracking-widest block">Data Endpoint Connection</span>
                          <p className="text-[10px] font-bold text-slate-300">Amplitude MCP</p>
                        </div>
                        <div className="flex-1 p-3 bg-slate-950 border border-white/5 rounded-xl text-center space-y-1">
                          <span className="text-[8px] font-black uppercase text-slate-500 tracking-widest block font-mono">Interactive Output</span>
                          <p className="text-[10px] font-bold text-slate-300">Montsession /mnt</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Setup Instructions checklist */}
                <div className="bg-orange-500/5 border border-orange-500/10 rounded-[30px] p-6 space-y-4">
                  <div className="flex items-center gap-2 text-orange-400">
                    <CheckCircle size={16} />
                    <span className="text-[10px] font-black uppercase tracking-widest">Active Setup Instructions</span>
                  </div>

                  <div className="space-y-3 text-xs leading-relaxed text-slate-300 font-sans">
                    <div className="flex gap-2">
                      <span className="font-mono font-bold text-orange-400">1.</span>
                      <p>Install the Anthropic Command Engine: <code className="bg-slate-950 px-1.5 py-0.5 rounded text-[10px] text-orange-300 font-mono">brew install anthropics/tap/ant</code></p>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-mono font-bold text-orange-400">2.</span>
                      <p>Export API tokens to terminal environments: <code className="bg-slate-950 px-1.5 py-0.5 rounded text-[10px] text-orange-300 font-mono">export ANTHROPIC_API_KEY="..."</code></p>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-mono font-bold text-orange-400">3.</span>
                      <p>Run CLI setup or deploy script command (Copy from the Terminal tab).</p>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-mono font-bold text-orange-400">4.</span>
                      <p>Register networking conditions: <code className="bg-slate-950 px-1.5 py-0.5 rounded text-[10px] text-orange-300 font-mono">ant beta:environments create ...</code></p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 2: GROUNDING SANDBOX */}
          {activeTab === "sandbox" && (
            <motion.div
              layout
              key="tab-sandbox"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Sandbox Inputs Frame */}
                <div className="lg:col-span-4 bg-slate-900/40 border border-white/5 rounded-[36px] p-8 space-y-6">
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-black text-orange-400 tracking-wider">Telemetry testing ground</span>
                    <h3 className="text-base font-black text-white uppercase tracking-wider">Select Dataset Stream</h3>
                    <p className="text-xs text-slate-400">Feed the agent sample database data paths or amplitude metrics logs.</p>
                  </div>

                  {/* Dataset selectors */}
                  <div className="space-y-3">
                    {DATASETS.map((dataset, idx) => (
                      <button
                        key={dataset.id}
                        onClick={() => {
                          setSelectedDatasetIndex(idx);
                          setUserQuestion(dataset.defaultQuestion);
                          setShowResults(false);
                        }}
                        className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex gap-3 items-start ${
                          selectedDatasetIndex === idx 
                            ? "bg-slate-900 border-orange-500/30 text-white" 
                            : "bg-slate-950/20 border-white/5 text-slate-400 hover:border-white/10"
                        }`}
                      >
                        <FileText size={18} className={selectedDatasetIndex === idx ? "text-orange-400 mt-0.5" : "text-slate-500 mt-0.5"} />
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-slate-200">{dataset.name}</p>
                          <p className="text-[10.5px] text-slate-400 line-clamp-2 leading-relaxed">{dataset.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Sandbox User Question input */}
                  <div className="space-y-3 pt-4 border-t border-white/5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">Ask the Agent</label>
                    <textarea
                      rows={3}
                      value={userQuestion}
                      onChange={e => setUserQuestion(e.target.value)}
                      placeholder="Enter data question..."
                      className="w-full bg-slate-950 border border-white/5 rounded-2xl p-4 text-xs font-medium text-white transition-all outline-none focus:border-orange-500/50"
                    />
                  </div>

                  {/* Run / Solve Action button */}
                  <button
                    onClick={executeSandboxAnalysis}
                    disabled={analyzing || !userQuestion.trim()}
                    className="w-full h-12 bg-orange-600 hover:bg-orange-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-orange-600/10 hover:shadow-orange-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {analyzing ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} fill="currentColor" />}
                    {analyzing ? "Code Engine Running..." : "Execute Agent Analysis"}
                  </button>
                </div>

                {/* Sandbox Outputs Screen (Aesthetics: Terminal & Clean Charts combo) */}
                <div className="lg:col-span-8 bg-slate-900/40 border border-white/5 rounded-[40px] p-8 min-h-[500px] flex flex-col justify-between">
                  
                  {/* If not analyzing and no results, show placeholder */}
                  {!analyzing && !showResults && (
                    <div className="flex-1 flex flex-col items-center justify-center py-24 text-center space-y-4">
                      <div className="w-16 h-16 bg-slate-950 border border-white/10 rounded-2xl flex items-center justify-center text-slate-500">
                        <Terminal size={28} />
                      </div>
                      <div className="max-w-md space-y-1">
                        <h4 className="text-sm font-black uppercase text-white tracking-widest">Interactive Sandbox Ready</h4>
                        <p className="text-xs text-slate-400 font-medium">Select a dataset link on the left panel, tweak your question and launch of code execution modeling.</p>
                      </div>
                    </div>
                  )}

                  {/* Analyzing progress trace */}
                  {analyzing && (
                    <div className="flex-1 flex flex-col justify-center max-w-xl mx-auto w-full space-y-8 py-12">
                      <div className="space-y-2 text-center">
                        <RefreshCw className="w-10 h-10 animate-spin text-orange-500 mx-auto" />
                        <h4 className="text-xs font-black uppercase tracking-widest text-[#cbd5e1]">Data analyst agent is running</h4>
                        <p className="text-[11px] text-slate-400">Fulfilling the 5 defined System Instructions in cloud sandboxing...</p>
                      </div>

                      {/* Step trackers */}
                      <div className="space-y-3 font-mono text-[10.5px]">
                        {[
                          { step: 1, label: "Instruct-1: Look Before Computing (Load vectors & check shape)" },
                          { step: 2, label: "Instruct-2: Parse and Clean obvious Nulls / Duplicates" },
                          { step: 3, label: "Instruct-3: Compile math calculations using pandas/polars stream" },
                          { step: 4, label: "Instruct-4: Sync Amplitude database using configured MCP nodes" },
                          { step: 5, label: "Instruct-5: Build visualizations + print clear caveat takeaways" }
                        ].map((s) => (
                          <div 
                            key={s.step} 
                            className={`flex justify-between items-center p-3 rounded-xl border transition-all ${
                              analysisStep === s.step 
                                ? "bg-orange-500/10 border-orange-500/30 text-orange-400" 
                                : analysisStep > s.step 
                                ? "bg-slate-950/40 border-white/5 text-slate-500" 
                                : "bg-slate-950/10 border-white/5 opacity-30 text-slate-600"
                            }`}
                          >
                            <span>{s.label}</span>
                            {analysisStep === s.step ? (
                              <RefreshCw size={12} className="animate-spin" />
                            ) : analysisStep > s.step ? (
                              <CheckCircle size={12} className="text-emerald-500" />
                            ) : (
                              <div className="w-2 h-2 rounded-full bg-slate-700" />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Results Display */}
                  {showResults && !analyzing && (
                    <div className="flex-grow space-y-8">
                      {/* Top identity metrics row */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-white/5">
                        <div className="flex items-center gap-3">
                          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                          <span className="text-xs font-bold text-slate-200">Execution Completed Successfully (Cloud Sandbox env)</span>
                        </div>
                        <span className="text-[10px] font-mono text-[#f97316] bg-orange-500/10 px-2.5 py-1 rounded-full border border-orange-500/20 uppercase tracking-widest">
                          Claude 3.5 Sonnet
                        </span>
                      </div>

                      {/* step 1 log */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                          <Table size={14} /> 1. Read-Before-Compute Diagnostics
                        </h4>
                        
                        <div className="bg-slate-950 border border-white/5 rounded-2xl p-4 font-mono text-xs text-slate-300 space-y-2">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[10.5px]">
                            <div><span className="text-slate-500 h-10 block">Dataset Shape:</span> <strong className="text-white">({activeDataset.rows}, {activeDataset.columns.length})</strong></div>
                            <div><span className="text-slate-500 h-10 block">Columns Count:</span> <strong className="text-white">{activeDataset.columns.length}</strong></div>
                            <div className="col-span-2"><span className="text-slate-500 h-10 block">Identified Types:</span> <strong className="text-white shrink-0">{activeDataset.columns.slice(0, 4).join(", ")}...</strong></div>
                          </div>
                          
                          {/* sample grid */}
                          <div className="pt-3 border-t border-white/5 space-y-1.5 overflow-x-auto">
                            <span className="text-[9.5px] uppercase font-bold text-slate-500">Sample Row Snapshot:</span>
                            <table className="w-full text-left text-[9.5px]">
                              <thead>
                                <tr className="border-b border-white/5 text-slate-400">
                                  {activeDataset.columns.slice(0, 4).map((col) => <th key={col} className="p-1 uppercase tracking-wider">{col}</th>)}
                                </tr>
                              </thead>
                              <tbody>
                                {activeDataset.sampleData.slice(0, 3).map((row, i) => (
                                  <tr key={i} className="border-b border-white/5 text-slate-300">
                                    {activeDataset.columns.slice(0, 4).map((col) => <td key={col} className="p-1 max-w-[120px] truncate">{(row as any)[col] ?? "NULL"}</td>)}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>

                      {/* step 2 log */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                          <Layers size={14} /> 2. Cleaning Audit Record
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-slate-950 border border-white/5 rounded-2xl p-4 text-xs">
                            <span className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">Duplicates Cleared</span>
                            <strong className="text-lg text-emerald-400">{activeDataset.sampleCleaning.duplicates} rows</strong>
                          </div>
                          <div className="col-span-2 bg-slate-950 border border-white/5 rounded-2xl p-4 text-xs space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Outlier Imputations & Cast changes</span>
                            <ul className="list-disc list-inside space-y-1 text-slate-300">
                              {activeDataset.sampleCleaning.types.map((t, idx) => <li key={idx} className="line-clamp-1 leading-relaxed">{t}</li>)}
                            </ul>
                          </div>
                        </div>
                      </div>

                      {/* step 3 & 4 visualization */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                          <BarChart3 size={14} /> 3 & 4. Analytics Computations & Funnels
                        </h4>

                        <div className="bg-slate-950 border border-white/5 rounded-3xl p-6 h-[260px] flex items-center justify-center">
                          <ResponsiveContainer width="100%" height="100%">
                            {activeDataset.chartType === "funnel" ? (
                              <BarChart data={activeDataset.chartData as any[]} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                                <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                                <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", fontSize: "11px" }} />
                                <Legend wrapperStyle={{ fontSize: "10px" }} />
                                <Bar dataKey="iOS" fill="#f97316" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="Android" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                              </BarChart>
                            ) : (
                              <RechartsLineChart data={activeDataset.chartData as any[]}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} />
                                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                                <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", fontSize: "11px" }} />
                                <Legend wrapperStyle={{ fontSize: "10px" }} />
                                <Line type="monotone" dataKey="Enterprise" stroke="#f97316" strokeWidth={3} dot={{ r: 4 }} />
                                <Line type="monotone" dataKey="Growth" stroke="#3b82f6" strokeWidth={2} />
                                <Line type="monotone" dataKey="Solo" stroke="#ef4444" strokeWidth={2} strokeDasharray="5 5" />
                              </RechartsLineChart>
                            )}
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* step 5 outputs */}
                      <div className="space-y-3 pt-4 border-t border-white/5">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                          <CheckCircle size={14} className="text-emerald-400" /> 5. Saved Outputs & Plain Language Synopsis
                        </h4>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
                          <div className="md:col-span-8 bg-slate-950 border border-white/5 rounded-3xl p-6 text-xs text-slate-300 leading-relaxed font-sans space-y-3 whitespace-pre-line">
                            {activeDataset.findings}
                          </div>

                          <div className="md:col-span-4 bg-orange-950/20 border border-orange-500/10 rounded-3xl p-6 flex flex-col justify-between">
                            <div className="space-y-2">
                              <span className="text-[8px] font-black uppercase text-orange-400 tracking-widest block">Session outputs dir</span>
                              <strong className="text-xs font-mono text-slate-200 block">/mnt/session/outputs/</strong>
                              <p className="text-[10px] text-slate-400">Charts saved: <code className="bg-slate-950 px-1 py-0.5 rounded text-orange-300 font-mono">conversion_funnel.png</code></p>
                              <p className="text-[10px] text-slate-400">Tables saved: <code className="bg-slate-950 px-1 py-0.5 rounded text-orange-300 font-mono">cleansed_aggregation.csv</code></p>
                            </div>

                            <div className="pt-4 border-t border-white/5 mt-4 space-y-1">
                              <span className="text-[8px] font-black uppercase text-slate-500 tracking-widest block font-mono">Amplitude MCP node</span>
                              <div className="flex justify-between items-center text-[10.5px] font-mono text-slate-400">
                                <span>Query:</span>
                                <span className="text-emerald-400 text-[9px] truncate max-w-[120px]">Stable (184ms)</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 3: CHAT SHELL */}
          {activeTab === "shell" && (
            <motion.div
              layout
              key="tab-shell"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="bg-slate-900/40 border border-white/5 rounded-[40px] flex flex-col h-[650px] overflow-hidden justify-between p-1"
            >
              {/* Shell Chat header */}
              <div className="px-6 py-4 bg-slate-950/40 border-b border-white/5 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-orange-500/10 text-orange-400 flex items-center justify-center font-bold">
                    <User size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider">Active Copilot Sandbox</h4>
                    <p className="text-[10px] text-slate-400">Grounded with Amplitude Schema definitions</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                  <span className="text-[9px] font-mono text-slate-400">Node Active</span>
                </div>
              </div>

              {/* Chat Log Window */}
              <div className="flex-grow p-6 overflow-y-auto space-y-6 custom-scrollbar bg-slate-950/80">
                {chatLog.map((log, i) => (
                  <div 
                    key={i} 
                    className={`flex flex-col gap-2 max-w-2xl ${
                      log.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                    }`}
                  >
                    
                    {/* Render MCP indicator differently */}
                    {log.role === "mcp" ? (
                      <div className="flex items-center gap-2 px-4 py-2 bg-indigo-950/25 border border-indigo-500/15 rounded-xl text-indigo-400 font-mono text-[10px]">
                        <RefreshCw size={10} className="animate-spin text-indigo-400" />
                        <span>{log.text}</span>
                      </div>
                    ) : (
                      <>
                        {/* System thought loop for Claude */}
                        {log.thought && (
                          <div className="w-full bg-slate-900/50 border border-white/5 rounded-2xl p-4 text-[10px] font-mono text-slate-400 max-w-xl">
                            <span className="text-[8px] font-black uppercase text-orange-400 tracking-wider block mb-1">Claude Reasoning Trace:</span>
                            {log.thought}
                          </div>
                        )}

                        <div className={`p-5 rounded-[24px] text-xs leading-relaxed ${
                          log.role === "user" 
                            ? "bg-orange-600 text-white rounded-br-sm" 
                            : "bg-slate-900 border border-white/5 text-slate-200 rounded-bl-sm"
                        }`}>
                          <p className="whitespace-pre-line font-sans">{log.text}</p>
                        </div>
                      </>
                    )}

                  </div>
                ))}
              </div>

              {/* Input Form container */}
              <form onSubmit={handleSendMessage} className="p-4 bg-slate-950/60 border-t border-white/5 flex gap-3 shrink-0 rounded-b-[40px]">
                <input 
                  type="text"
                  value={textInput}
                  onChange={e => setTextInput(e.target.value)}
                  placeholder="Ask and analyze (e.g., Run a funnel on users, analyze iOS vs Android metrics...)"
                  className="flex-grow bg-slate-950 border border-white/5 rounded-2xl px-5 py-3 text-xs text-white outline-none focus:border-orange-500/50"
                />
                <button 
                  type="submit"
                  className="px-5 bg-orange-600 hover:bg-orange-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center"
                >
                  <Send size={14} />
                </button>
              </form>
            </motion.div>
          )}

          {/* TAB 4: TERMINAL CLI */}
          {activeTab === "terminal" && (
            <motion.div
              layout
              key="tab-terminal"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              
              {/* Deploy Command Console */}
              <div className="lg:col-span-8 bg-slate-900/40 border border-white/5 rounded-[40px] p-8 space-y-6">
                <div className="flex justify-between items-center pb-4 border-b border-white/5">
                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <Terminal size={16} /> CLI Create Script
                    </h3>
                    <p className="text-xs text-slate-400">Run this code in your terminal shell with the Anthropic installation tool</p>
                  </div>

                  <button
                    onClick={() => handleCopy(customCliCommand, "cli")}
                    className="flex items-center gap-1.5 px-4 py-2 border border-white/5 bg-slate-950 hover:bg-slate-800 rounded-xl text-[10px] font-black uppercase tracking-wider text-slate-300 transition-all cursor-pointer"
                  >
                    {copiedText === "cli" ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                    {copiedText === "cli" ? "Copied Command" : "Copy Command"}
                  </button>
                </div>

                <div className="bg-slate-950 rounded-3xl p-6 overflow-x-auto relative">
                  <pre className="font-mono text-xs text-orange-300 leading-relaxed whitespace-pre-wrap select-all">
                    {customCliCommand}
                  </pre>
                </div>
              </div>

              {/* Deployment Settings and Node SDK side panel */}
              <div className="lg:col-span-4 bg-slate-900/40 border border-white/5 rounded-[40px] p-8 space-y-6">
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-white uppercase tracking-wider">Node SDK Blueprint</h4>
                  <p className="text-[11px] text-slate-400">Initialize and manage this agent trigger programmatically in your typescript backend</p>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl font-mono text-[10px] text-slate-300 overflow-x-auto">
                  <pre className="whitespace-pre">
{`import { Anthropic } from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// Start session with Managed Agent
const session = await anthropic.beta.agents.sessions.create({
  agent_id: "${agentName.toLowerCase().replace(/\s+/g, '-')}-id",
  environment_id: "env-id"
});`}
                  </pre>
                </div>

                <div className="pt-4 border-t border-white/5 space-y-2 text-[11px] text-slate-400 leading-relaxed">
                  <p className="font-semibold text-white">Prerequisites Config checklist:</p>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="text-orange-500 inline w-3.5 h-3.5" />
                    <span>Brew packages updated on sandbox machine</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="text-orange-500 inline w-3.5 h-3.5" />
                    <span>Unrestricted networking environment configured</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="text-orange-500 inline w-3.5 h-3.5" />
                    <span>Amplitude MCP server node URL correct</span>
                  </div>
                </div>
              </div>

            </motion.div>
          )}

        </AnimatePresence>
      </div>

    </div>
  );
}
