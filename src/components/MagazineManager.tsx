import React from 'react';
import { 
  Share2, Settings, Code, BarChart2, Edit3, FileUp, 
  Library, Save, FolderInput, Copy, Download, Edit2, Trash2, CheckCircle2, Circle, ArrowLeft, ArrowRight, ExternalLink, MoreVertical, Layout, Eye, Server, Sparkles,
  FileText, Headphones
} from 'lucide-react';
import type { Magazine } from '../types';
import { safeReadJsonResponse } from '../lib/utils';
import ChatOverlay from './ChatOverlay';
import NeuralBriefingPlayer from './NeuralBriefingPlayer';

interface MagazineManagerProps {
  magazine: Magazine;
  isSaving?: boolean;
  onBack: () => void;
  onLaunch: (id: string) => void;
  onEnrich: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, newTitle: string) => void;
  onExport: (id: string) => void;
  onUpdateBinary: (id: string, file: File) => void;
  onUpdateDomain: (id: string, domain: string) => void;
}

export default function MagazineManager({ magazine, isSaving = false, onBack, onLaunch, onEnrich, onDelete, onRename, onExport, onUpdateBinary, onUpdateDomain }: MagazineManagerProps) {
  const publicUrl = magazine.custom_domain ? `${magazine.custom_domain}/v/${magazine.id}` : `online.convomag.ai/v/${magazine.id}`;
  const [downloading, setDownloading] = React.useState(false);
  const [showPodcast, setShowPodcast] = React.useState(false);

  const handleDownloadMarkdown = async () => {
    setDownloading(true);
    try {
      const res = await fetch(`/api/magazines/${magazine.id}`);
      const data = await safeReadJsonResponse(res);
      const pages = data.pages || [];
      
      // Sort pages by chunk_index
      pages.sort((a: any, b: any) => (a.chunk_index ?? 0) - (b.chunk_index ?? 0));
      
      // Clean and format markdown
      let markdownContent = `# ${magazine.title}\n\n`;
      if (magazine.edition) {
        markdownContent += `*Edition: ${magazine.edition}*\n`;
      }
      if (magazine.publication_date) {
        markdownContent += `*Published: ${magazine.publication_date}*\n`;
      }
      markdownContent += `\n---\n\n`;
      
      const cleanedPages = pages.map((page: any, idx: number) => {
        let content = page.content || "";
        
        // Clean markdown backtick wrappers if they exist: e.g. ```markdown ... ```
        content = content.replace(/^```markdown\s*/i, "");
        content = content.replace(/```$/i, "");
        content = content.replace(/^```\s*/i, ""); // Also generic code blocks
        content = content.trim();
        
        return `## Page ${idx + 1}\n\n${content}`;
      });
      
      markdownContent += cleanedPages.join("\n\n---\n\n");
      
      // Trigger file download
      const blob = new Blob([markdownContent], { type: "text/markdown;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${magazine.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-content.md`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Markdown download failed:", err);
      alert("Failed to download magazine markdown content. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfdfe] flex flex-col font-sans text-[#1e293b]">
      {/* Refined Modern Header */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 h-18 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-6">
          <button 
            onClick={onBack}
            className="w-10 h-10 flex items-center justify-center hover:bg-slate-100 rounded-xl transition-all text-slate-500 cursor-pointer active:scale-90"
          >
            <ArrowLeft size={20} />
          </button>
          
          <div className="h-8 w-px bg-slate-200"></div>

          <div className="flex flex-col">
            <h1 className="font-display font-bold text-lg text-[#0f172a] leading-tight tracking-tight">{magazine.title}</h1>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Asset #{ (magazine.id?.toString() || '0').padStart(4, '0') }</span>
              {magazine.edition && (
                <div className="flex items-center gap-2">
                   <div className="w-1 h-1 bg-slate-300 rounded-full"></div>
                   <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">{magazine.edition}</span>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
           <div className={`flex items-center gap-2 mr-4 transition-opacity duration-300 ${isSaving ? 'opacity-100' : 'opacity-0'}`}>
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Auto-saving...</span>
           </div>
           
           <button className="hidden sm:flex items-center gap-2 text-slate-600 hover:text-[#0f172a] text-sm font-bold px-4 py-2 rounded-xl hover:bg-slate-100 transition-all cursor-pointer">
             <Eye size={16} />
             <span>Preview</span>
           </button>
           <button 
             onClick={() => onLaunch(magazine.id)}
             className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold px-6 py-2.5 rounded-xl transition-all cursor-pointer shadow-lg shadow-indigo-600/20 active:scale-95 flex items-center gap-2"
           >
             <Layout size={16} />
             <span>Launch Reader</span>
           </button>
        </div>
      </nav>

      {/* Main Dashboard Layout */}
      <main className="max-w-7xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-10 p-8 sm:p-12">
        
        {/* Left Column: Preview & Status */}
        <div className="md:col-span-8 flex flex-col gap-10">
          
          {/* Quick Info Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-white px-6 py-4 border border-slate-200 shadow-sm rounded-3xl gap-4">
            <div className="flex flex-col gap-1">
               <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Public Publication URL</span>
               <div className="flex items-center gap-2 group">
                  <a href={`//${publicUrl}`} target="_blank" className="text-[#0f172a] text-sm font-bold truncate hover:text-indigo-600 transition-colors">
                    {publicUrl}
                  </a>
                  <ExternalLink size={14} className="text-slate-300 group-hover:text-indigo-400 transition-colors" />
               </div>
            </div>
            
            <div className="flex items-center gap-2">
               <button className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer select-none">
                 <Settings size={14} />
                 <span>Privacy Settings</span>
               </button>
               <button className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-900 rounded-xl text-xs font-bold text-white hover:bg-slate-800 transition-all cursor-pointer shadow-md">
                 <Share2 size={14} />
                 <span>Distribution</span>
               </button>
            </div>
          </div>

          {/* Magazine Cover Visual Block */}
          <div className="flex flex-col gap-6 items-center">
             <div 
               onClick={() => onLaunch(magazine.id)}
               className="relative group w-72 sm:w-80 aspect-[3/4] rounded-[40px] shadow-[0_40px_100px_-20px_rgba(0,0,0,0.15)] overflow-hidden cursor-pointer transition-all duration-700 hover:shadow-[0_60px_120px_-20px_rgba(79,70,229,0.2)] hover:-translate-y-2 bg-slate-100"
             >
                <img 
                  src={magazine.cover_url || `https://picsum.photos/seed/${magazine.id}/800/1200`} 
                  alt="Cover" 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                />
                
                {/* Modern "Tap to view" Overlay */}
                <div className="absolute inset-0 bg-indigo-900/40 opacity-0 group-hover:opacity-100 transition-opacity duration-500 backdrop-blur-[4px] flex flex-col items-center justify-center gap-4">
                   <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-indigo-600 shadow-2xl scale-50 group-hover:scale-100 transition-transform duration-500">
                      <Layout size={32} />
                   </div>
                   <span className="text-white font-display font-bold text-lg tracking-tight translate-y-4 group-hover:translate-y-0 transition-transform duration-500">Open Digital Reader</span>
                </div>
             </div>
             
             <p className="text-slate-400 text-sm font-medium italic">Click cover to open interactive physics-based viewer</p>
          </div>

          {/* Onboarding / Setup Assistant (Integrated Style) */}
          <div className="bg-white border border-slate-200 rounded-[40px] p-10 flex flex-col sm:flex-row gap-10 items-center">
             <div className="flex flex-col gap-4 text-center sm:text-left shrink-0">
                <div className="text-4xl font-display font-black text-emerald-600 tracking-tighter">100%</div>
                <div className="flex flex-col gap-1">
                   <span className="text-xs font-black uppercase tracking-widest text-[#0f172a]">Setup Progress</span>
                   <p className="text-xs text-emerald-500 font-bold">Node Fully Optimized</p>
                </div>
             </div>
             
             <div className="h-px sm:h-20 w-full sm:w-px bg-slate-100"></div>

             <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: "Create flipbook node", done: true },
                  { label: "Neural Brand Styles", done: true },
                  { label: "Anchor distribution", done: true },
                  { label: "Rich Media Ingest", done: true }
                ].map((step, i) => (
                  <div key={i} className="flex items-center gap-3">
                     <div className={`w-5 h-5 rounded-full flex items-center justify-center bg-emerald-50 text-emerald-600`}>
                        <CheckCircle2 size={12} fill="currentColor" className="text-emerald-100" />
                     </div>
                     <span className={`text-[11px] font-bold text-slate-900`}>{step.label}</span>
                  </div>
                ))}
             </div>
          </div>
        </div>

        {/* Right Column: Sidebar Actions */}
        <div className="md:col-span-4 flex flex-col gap-8">
          <div className="bg-white border border-slate-200 rounded-[40px] p-8 flex flex-col gap-6">
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-2">Management Controls</h2>
            
            <div className="flex flex-col gap-1">
              <SidebarButton 
                onClick={() => {
                  const domain = prompt("Enter custom domain (e.g., reader.yourbrand.com):", magazine.custom_domain || "");
                  if (domain !== null) onUpdateDomain(magazine.id, domain);
                }}
                icon={<Settings size={18} />} 
                label="Brand Customization" 
              />
              <SidebarButton 
                onClick={() => {
                  const baseUrl = window.location.origin;
                  const embedCode = `<!-- ConvoMag AI Embed -->\n<script src="${baseUrl}/embed.js" async></script>\n<convomag-reader magazine-id="${magazine.id}" base-url="${baseUrl}" height="850px"></convomag-reader>`;
                  prompt("Copy this professional Shadow DOM embed code to your website:", embedCode);
                }}
                icon={<Code size={18} />} 
                label="Embed Options" 
              />
              <SidebarButton icon={<BarChart2 size={18} />} label="Reach Analytics" />
              <SidebarButton 
                onClick={() => onEnrich(magazine.id)}
                icon={<Sparkles size={18} className="text-indigo-500 animate-pulse" />} 
                label="AI Enrichment Lab" 
                textColor="text-indigo-600"
                hoverColor="hover:bg-indigo-50"
              />
              
              <div className="my-4 h-px bg-slate-100 mx-2"></div>
              
              <SidebarButton 
                onClick={() => document.getElementById('update-binary-input')?.click()}
                icon={<FileUp size={18} />} 
                label="Update Source Binary" 
              />
              <input 
                id="update-binary-input"
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (confirm(`Are you sure you want to replace the current binary with ${file.name}? This will recalibrate the AI vector index.`)) {
                       onUpdateBinary(magazine.id, file);
                    }
                  }
                }}
              />
              
              <div className="my-4 h-px bg-slate-100 mx-2"></div>
              
              <SidebarButton icon={<Library size={18} />} label="Publish to Bookshelf" />
              <SidebarButton onClick={() => onExport(magazine.id)} icon={<Download size={18} />} label="Offline Export" />
              <SidebarButton 
                onClick={handleDownloadMarkdown} 
                disabled={downloading}
                icon={<FileText size={18} className={downloading ? "animate-pulse text-indigo-400" : "text-emerald-500"} />} 
                label={downloading ? "Formatting..." : "Download Markdown"} 
              />
              <SidebarButton 
                onClick={() => setShowPodcast(true)} 
                icon={<Headphones size={18} />} 
                label="Podcast Briefing" 
              />
              <SidebarButton 
                onClick={() => {
                  const title = prompt("Enter new publication title:", magazine.title);
                  if (title && title !== magazine.title) onRename(magazine.id, title);
                }} 
                icon={<Edit2 size={18} />} 
                label="Rename Asset" 
              />
              <SidebarButton 
                onClick={() => {
                  if (confirm("Are you sure you want to destroy this publication and all its AI vectors?")) {
                    onDelete(magazine.id);
                  }
                }}
                icon={<Trash2 size={18} />} 
                label="Destroy Publication" 
                textColor="text-red-500" 
                hoverColor="hover:bg-red-50 hover:text-red-600" 
              />
            </div>
          </div>

          {/* Infrastructure Health Status */}
          <div className="bg-slate-950 rounded-[40px] p-8 flex flex-col gap-6 text-white relative overflow-hidden">
             <div className="absolute top-0 right-0 p-8 opacity-10">
                <Server size={64} className="text-indigo-400" />
             </div>
             
             <div className="flex flex-col gap-2 relative z-10">
               <div className="flex items-center justify-between">
                 <span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">Node Lifecycle</span>
                 <div className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-[9px] font-black text-emerald-400">
                   <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                   ACTIVE
                 </div>
               </div>
               <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
                 Layout parsing completed successfully. Vectors are currently synchronized with the Gemini-2 context buffer.
               </p>
             </div>

             <button className="w-full py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl text-[10px] font-bold text-white transition-all uppercase tracking-widest cursor-pointer">
                View Node Logs
             </button>
          </div>
        </div>

      </main>
      
      {showPodcast && (
        <div className="fixed inset-0 z-50 bg-[#0f172a]/95 backdrop-blur-xl">
           <NeuralBriefingPlayer magazineId={magazine.id} onClose={() => setShowPodcast(false)} />
        </div>
      )}
      <ChatOverlay magazineId={magazine.id} />
    </div>
  );
}

// Reusable component for the sidebar action links
function SidebarButton({ icon, label, onClick, disabled = false, textColor = "text-slate-600", hoverColor = "hover:bg-slate-50 hover:text-indigo-600" }: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  textColor?: string;
  hoverColor?: string;
}) {
  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-3 w-full px-4 py-3 rounded-[20px] transition-all text-left text-xs font-bold group
        ${disabled? 'opacity-30 cursor-not-allowed grayscale' : `${textColor} ${hoverColor} cursor-pointer active:scale-95`}
      `}
    >
      <div className={`p-2 rounded-xl transition-all ${disabled ? 'bg-slate-50' : 'bg-slate-50 group-hover:bg-indigo-50 group-hover:text-indigo-600'}`}>
        {icon}
      </div>
      <span className="tracking-tight">{label}</span>
      {!disabled && <ArrowRight size={14} className="ml-auto opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-indigo-400" />}
    </button>
  );
}
