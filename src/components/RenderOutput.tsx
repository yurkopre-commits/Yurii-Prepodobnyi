import React from 'react';
import { motion } from 'motion/react';
import { X, FileText, Download, Printer, RotateCcw } from 'lucide-react';

interface RenderOutputProps {
  type: 'ortho' | 'section';
  onClose: () => void;
}

const RenderOutput: React.FC<RenderOutputProps> = ({ type, onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
      className="fixed inset-4 md:inset-20 bg-[#111] border border-white/10 rounded-[2.5rem] shadow-[0_0_100px_rgba(0,0,0,0.8)] z-[200] flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="p-8 border-b border-white/5 flex items-center justify-between bg-gradient-to-b from-white/[0.02] to-transparent">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-white border border-white/5 shadow-inner">
            <FileText size={20} />
          </div>
          <div>
            <h3 className="text-sm font-black uppercase text-white tracking-[0.3em] mb-1">
              {type === 'ortho' ? 'Orthogonal Render' : 'Section Analysis'}
            </h3>
            <p className="text-[10px] text-white/30 font-bold uppercase tracking-widest">Output Preview • EPSG:4326</p>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="w-12 h-12 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/40 hover:text-white transition-all border border-white/5"
        >
          <X size={20} />
        </button>
      </div>

      {/* Viewport content */}
      <div className="flex-1 relative bg-[#060606] m-6 rounded-3xl overflow-hidden border border-white/5 shadow-2xl">
        {/* Mocked Viewport content */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
            <div className="w-full h-full border border-white/5 flex flex-col p-10 justify-between">
                <div className="flex justify-between border-t border-l border-white/10 w-40 h-40" />
                <div className="flex justify-between border-b border-r border-white/10 w-40 h-40 self-end" />
            </div>
        </div>
        
        {/* The "Render" image */}
        <div className="absolute inset-0 flex items-center justify-center p-12">
            <div className="w-full h-full bg-white/[0.02] rounded-2xl border border-white/5 flex items-center justify-center overflow-hidden">
                <div className="relative w-full h-full p-8 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-64 h-64 border-2 border-dashed border-white/10 rounded-full animate-[spin_20s_linear_infinite] flex items-center justify-center">
                        <div className="w-48 h-48 border-2 border-dashed border-white/10 rounded-full animate-[spin_15s_linear_infinite_reverse]" />
                    </div>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                        <FileText size={32} className="text-white/20 mx-auto mb-4" />
                        <h4 className="text-lg font-bold text-white tracking-tight uppercase">Processing Dataset</h4>
                        <p className="text-xs text-white/40 font-medium">Generating high-resolution {type} output...</p>
                    </div>
                </div>
            </div>
        </div>

        {/* Viewport Controls */}
        <div className="absolute top-6 left-6 flex flex-col gap-2">
            <button className="w-10 h-10 rounded-xl bg-black/80 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-white hover:text-black transition-all">
                <RotateCcw size={16} />
            </button>
        </div>
      </div>

      {/* Footer footer */}
      <div className="p-8 bg-white/[0.02] border-t border-white/5 flex items-center justify-between">
        <div className="flex gap-4">
            <div className="flex flex-col gap-1">
                <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">Resolution</span>
                <span className="text-xs font-bold text-white">0.01 mm/px</span>
            </div>
            <div className="w-px h-8 bg-white/5 mx-2" />
            <div className="flex flex-col gap-1">
                <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">Scale</span>
                <span className="text-xs font-bold text-white">1:100</span>
            </div>
        </div>

        <div className="flex gap-3">
            <button className="px-8 py-4 bg-white/5 border border-white/10 rounded-2xl text-white/60 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 hover:text-white transition-all flex items-center gap-2">
                <Printer size={14} />
                Preview
            </button>
            <button className="px-10 py-4 bg-white rounded-2xl text-black text-[10px] font-black uppercase tracking-widest hover:bg-gray-200 transition-all shadow-xl shadow-black/20 flex items-center gap-2">
                <Download size={14} />
                Export PDF
            </button>
        </div>
      </div>
    </motion.div>
  );
};

export default RenderOutput;
