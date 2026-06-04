import React from 'react';
import { Bot, Mic, FileText, Zap, Key, ShieldCheck, Database, Layers } from 'lucide-react';
import { motion } from 'motion/react';

const features = [
  {
    title: 'Create & Edit Media',
    description: 'Create and edit images on text prompts. Animate images into video & Generate scratch with advanced image edit controls.',
    icon: FileText,
  },
  {
    title: 'Voice AI',
    description: 'Turn Gemini into a voice-driven conversation partner. Row way chat, WaveNet Wave and ElevenLabs.',
    icon: Mic,
  },
  {
    title: 'Real-World AI',
    description: 'Calls go, real-time info from Google Search, Use Google Maps data like street grounding.',
    icon: Zap,
  },
  {
    title: 'Conversational AI',
    description: 'Power chatbox overlay, Generate Gen Channel, refinement with Gemini.',
    icon: Bot,
  },
  {
    title: 'Data Security & Voice Alignment',
    description: 'Calls, quantum AI/bits supported, Ensure AI voice 3000. Ensure high signs of conversation.',
    icon: ShieldCheck,
  },
  {
    title: 'Multi-Feature Fusion',
    description: 'Calls, blend media, with capabilities opened and use non-article content, and thinking AI experience.',
    icon: Layers,
  },
];

export default function FeatureCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
      {features.map((feature, i) => (
        <motion.div
          key={feature.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
          className="bg-navy-800/50 backdrop-blur-md border border-white/10 p-6 rounded-2xl hover:border-azure-500/50 transition-colors"
        >
          <div className="w-12 h-12 rounded-xl bg-azure-900/40 flex items-center justify-center mb-4 text-azure-300">
            <feature.icon className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
          <p className="text-sm text-slate-400">{feature.description}</p>
        </motion.div>
      ))}
    </div>
  );
}
