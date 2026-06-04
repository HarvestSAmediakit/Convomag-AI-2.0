import React from 'react';
import FeatureCards from './FeatureCards';

export default function FeatureDashboard({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-navy-950 text-slate-100 overflow-hidden font-sans">
      {/* Nebula Background Effect */}
      <div className="absolute inset-0 z-0">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-azure-900/20 blur-[150px]" />
        <div className="absolute top-[20%] right-[5%] w-[30%] h-[30%] rounded-full bg-indigo-900/20 blur-[150px]" />
        <div className="absolute -bottom-[10%] left-[20%] w-[35%] h-[35%] rounded-full bg-blue-900/20 blur-[150px]" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 p-8 space-y-12">
        <header className="text-center space-y-2">
          <h1 className="text-5xl font-extrabold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white via-azure-100 to-azure-300">
            ConvoMagAI
          </h1>
          <p className="text-lg text-slate-400">The Future of Interactive Editorial</p>
        </header>

        <FeatureCards />
        
        {/* Children (Library/Dash content) */}
        <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl p-8">
            {children}
        </div>
      </div>
    </div>
  );
}
