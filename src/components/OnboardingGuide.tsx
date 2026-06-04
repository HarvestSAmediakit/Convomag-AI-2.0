import { useState } from 'react';
import { BookOpen, Headphones, MessageSquare, Megaphone, Code, CheckCircle, Copy, PlayCircle } from 'lucide-react';
import { motion } from 'motion/react';

export default function OnboardingGuide() {
  const [copied, setCopied] = useState(false);

  const embedCode = `<script src="https://cdn.convomag.ai/embed.js"></script>
<div id="convomag-ai" data-magazine-id="your-magazine-id"></div>`;

  const handleCopy = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const journeySteps = [
    { icon: <BookOpen className="w-6 h-6 text-primary-500" />, title: "Launch & Flip", desc: "Reader opens the interactive flipbook and explores visually." },
    { icon: <Headphones className="w-6 h-6 text-primary-500" />, title: "Play Podcast", desc: "Reader listens to the AI-narrated audio version of articles." },
    { icon: <MessageSquare className="w-6 h-6 text-primary-500" />, title: "Chat with AI", desc: "Reader asks questions about the content or advertisers." },
    { icon: <CheckCircle className="w-6 h-6 text-primary-500" />, title: "AI Answers", desc: "Reader gets context-aware answers with source citations." },
    { icon: <Megaphone className="w-6 h-6 text-primary-500" />, title: "Engage", desc: "Reader engages with sponsor content interactively." }
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">Publisher Setup & Integration</h1>
          <p className="mt-2 text-slate-600 font-body">Follow this guide to upload your magazine and integrate it into your site.</p>
        </div>
      </div>

      {/* Reader Journey Map */}
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-heading font-semibold text-slate-900 mb-6 flex items-center gap-2">
          <PlayCircle className="w-5 h-5 text-accent-500" /> 
          The Reader Journey
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative">
          <div className="hidden md:block absolute top-[28px] left-[10%] right-[10%] h-0.5 bg-slate-100 z-0" />
          {journeySteps.map((step, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="relative z-10 flex flex-col items-center text-center space-y-3"
            >
              <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center border-4 border-slate-50 shadow-sm">
                {step.icon}
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 text-sm mb-1">{step.title}</h3>
                <p className="text-xs text-slate-500 px-2">{step.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Integration Code */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-8 pb-6 text-white border-b border-white/10">
          <div className="flex items-center gap-3 mb-2">
            <Code className="w-6 h-6 text-teal-400" />
            <h2 className="text-2xl font-heading font-semibold tracking-tight">Embed Configuration</h2>
          </div>
          <p className="text-slate-400 text-sm">Add this snippet to your website's HTML to launch the interactive reader experience.</p>
        </div>
        
        <div className="p-8 bg-black/20">
          <div className="relative group">
            <pre className="p-6 rounded-xl bg-black/40 border border-white/10 text-teal-300 font-mono text-sm overflow-x-auto shadow-inner">
              <code>{embedCode}</code>
            </pre>
            <button 
              onClick={handleCopy}
              className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-lg backdrop-blur-sm transition-all focus:ring-2 focus:ring-teal-500 outline-none"
              title="Copy code"
            >
              {copied ? <CheckCircle className="w-5 h-5 text-teal-400" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>
          
          <div className="mt-6 flex flex-col sm:flex-row gap-4">
            <div className="flex-1 bg-white/5 rounded-xl p-4 border border-white/5">
              <h4 className="text-white font-medium text-sm mb-1">1. Generate Content</h4>
              <p className="text-slate-400 text-xs">Upload your PDF in the Dashboard to automatically generate embeddings and podcasts.</p>
            </div>
            <div className="flex-1 bg-white/5 rounded-xl p-4 border border-white/5">
              <h4 className="text-white font-medium text-sm mb-1">2. Get Magazine ID</h4>
              <p className="text-slate-400 text-xs">Replace <code className="text-teal-200">your-magazine-id</code> with the ID provided in your library.</p>
            </div>
          </div>
        </div>
      </div>
      
    </div>
  );
}
