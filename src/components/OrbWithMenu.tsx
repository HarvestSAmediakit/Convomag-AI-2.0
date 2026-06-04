import React, { useState } from 'react';
import { motion, AnimatePresence, Variants } from 'motion/react';
import { Home, Mic, BarChart, FileText, Bot, Settings, Edit, Eye, Share2 } from 'lucide-react';
import AIOrb from './AIOrb';

const contexts = {
  default: [
    { icon: Home, label: 'Dashboard', route: 'dashboard' },
    { icon: Mic, label: 'Podcasts', route: 'podcasts' },
    { icon: BarChart, label: 'Analytics', route: 'analytics' },
    { icon: FileText, label: 'Documents', route: 'documents' },
    { icon: Bot, label: 'AI Assistant', route: 'chat' },
    { icon: Settings, label: 'Settings', route: 'settings' },
  ],
  reading: [
    { icon: Home, label: 'Home', route: 'dashboard' },
    { icon: Bot, label: 'Ask AI', route: 'ask' },
    { icon: Mic, label: 'Listen', route: 'listen' },
    { icon: Share2, label: 'Share', route: 'share' },
  ],
  managing: [
    { icon: Home, label: 'Home', route: 'dashboard' },
    { icon: Edit, label: 'Edit', route: 'edit' },
    { icon: Eye, label: 'Preview', route: 'preview' },
    { icon: Bot, label: 'Launch', route: 'launch' },
  ],
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.1 },
  },
  exit: { opacity: 0, transition: { staggerChildren: 0.05, staggerDirection: -1 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, scale: 0 },
  visible: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 400, damping: 25 } },
  exit: { opacity: 0, scale: 0, transition: { duration: 0.2 } },
};

export default function OrbWithMenu({ 
  onNavigate, 
  context = 'default',
  status = 'idle'
}: { 
  onNavigate: (route: string) => void;
  context?: keyof typeof contexts;
  status?: 'idle' | 'listening' | 'thinking' | 'responding';
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuItems = contexts[context] || contexts.default;

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100]">
      <div className="relative">
        <AnimatePresence>
          {isOpen && (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="absolute bottom-16 left-1/2 -translate-x-1/2 w-64 h-64 flex items-center justify-center pointer-events-none"
            >
              {/* Radial Glow Background */}
              <motion.div 
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1.2 }}
                exit={{ opacity: 0, scale: 0.5 }}
                className="absolute w-80 h-80 rounded-full bg-azure-500/10 blur-[60px]"
              />
              {menuItems.map((item, index) => {
                // Wider arc: -160deg to -20deg
                const angle = (-160 + (index * (140 / (menuItems.length - 1)))) * (Math.PI / 180);
                const radius = 170;
                const x = Math.cos(angle) * radius;
                const y = Math.sin(angle) * radius;

                return (
                  <motion.div
                    key={item.label}
                    variants={itemVariants}
                    className="absolute flex flex-col items-center gap-2 pointer-events-auto"
                    style={{ x, y }}
                  >
                    <motion.button
                      whileHover={{ scale: 1.2, boxShadow: "0 0 30px rgba(59,130,246,0.8)" }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => onNavigate(item.route)}
                      className="w-16 h-16 rounded-full bg-gradient-to-br from-slate-800/90 to-slate-950/90 backdrop-blur-xl border border-white/20 border-t-white/30 flex items-center justify-center text-azure-300 shadow-2xl"
                    >
                      <item.icon className="w-7 h-7" />
                    </motion.button>
                    <span className="text-[10px] text-slate-300 uppercase tracking-widest font-semibold opacity-90 drop-shadow-md bg-navy-900/50 px-2 py-0.5 rounded-full backdrop-blur-sm">
                      {item.label}
                    </span>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
        <AIOrb status={status} onClick={() => setIsOpen(!isOpen)} />
      </div>
    </div>
  );
}
