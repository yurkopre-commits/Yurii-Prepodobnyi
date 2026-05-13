import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Trash2, 
  Ruler, 
  MapPin, 
  ChevronDown, 
  Settings2,
  Box,
  Palette,
  Mountain,
  Zap,
  Ghost,
  Scissors,
  Eye,
  Activity,
  History,
  Image as ImageIcon,
  FileText,
  Plus,
  Square,
  Pentagon,
  Spline,
  MousePointer2,
  Layers as LayersIcon
} from 'lucide-react';

type Tool = 'orbit' | 'select' | 'distance' | 'point' | 'area' | 'rect' | 'lasso' | 'poly' | 'ortho' | 'section';

interface ToolInspectorProps {
  activeTool: Tool;
  onClose: () => void;
  onGenerate?: (tool: 'ortho' | 'section') => void;
}

const ToolInspector: React.FC<ToolInspectorProps> = ({ activeTool, onClose, onGenerate }) => {
  if (activeTool === 'orbit') return null;

  const toolConfigs = {
    distance: {
      title: 'Distance Measurement',
      icon: <Ruler size={14} />,
      options: [
        { label: 'Origin Point', value: { x: '0.000', y: '0.000', z: '0.000' }, type: 'coords' },
        { label: 'Target Point', value: { x: '0.000', y: '0.000', z: '0.000' }, type: 'coords' },
        { label: 'Units', value: 'Meters (m)', type: 'select' },
        { label: 'Snap to points', value: true, type: 'toggle' },
      ],
      actions: ['Clear Distance', 'Save Measurement']
    },
    point: {
      title: 'Coordinate Picker',
      icon: <MapPin size={14} />,
      options: [
        { label: 'Annotation', value: '', type: 'input', placeholder: 'Enter description...' },
        { label: 'Coordinates (XYZ)', value: { x: '48.8584', y: '2.2945', z: '35.200' }, type: 'coords' },
        { label: 'Coordinate System', value: 'EPSG:4326', type: 'select' },
        { label: 'Precision', value: '6 Decimals', type: 'select' },
        { label: 'Marker Style', value: 'Standard', type: 'select' },
      ],
      actions: ['Save Point', 'Copy Coordinates'],
      attachments: [
        { name: 'Point_Detail.jpg', type: 'image' },
        { name: 'Technical_Note.pdf', type: 'pdf' }
      ]
    },
    area: {
      title: 'Area Measurement',
      icon: <Pentagon size={14} />,
      options: [
        { label: 'Units', value: 'Sq. Meters (m²)', type: 'select' },
        { label: 'Vertex Mode', value: 'Polygon', type: 'select' },
        { label: 'Closed Loop', value: true, type: 'toggle' },
      ],
      actions: ['Clear Area', 'Calculate Area']
    },
    select: {
      title: 'Zone Selection',
      icon: <Box size={14} />,
      options: [
        { label: 'Selection Type', value: 'Rectangle', type: 'select' },
        { label: 'Constrain Z', value: false, type: 'toggle' },
      ],
      actions: ['Crop to Selection', 'Clear Zone']
    },
    rect: {
      title: 'Rectangle Select',
      icon: <Square size={14} />,
      options: [
        { label: 'Aspect Ratio', value: 'Free', type: 'select' },
        { label: 'Snap to Grid', value: true, type: 'toggle' },
      ],
      actions: ['Confirm Area', 'Cancel']
    },
    lasso: {
      title: 'Lasso Select',
      icon: <Pentagon size={14} />,
      options: [
        { label: 'Smoothness', value: 'Medium', type: 'select' },
        { label: 'Closed Loop', value: true, type: 'toggle' },
      ],
      actions: ['Finish Lasso', 'Clear Path']
    },
    poly: {
      title: 'Polyline Select',
      icon: <Spline size={14} />,
      options: [
        { label: 'Join Type', value: 'Miter', type: 'select' },
        { label: 'Thickness', value: '1px', type: 'select' },
      ],
      actions: ['Complete Poly', 'Undo Last']
    },
    ortho: {
      title: 'Ortho Generation',
      icon: <LayersIcon size={14} />,
      options: [
        { label: 'Projection', value: 'Planar (Top-Down)', type: 'select' },
        { label: 'Render Mode', value: 'rgb', type: 'render-mode' },
        { label: 'Resolution (GSD)', value: '0.01m', type: 'select' },
        { label: 'Blending', value: 'Average', type: 'select' },
      ],
      actions: ['Define Area', 'Generate Ortho']
    },
    section: {
      title: 'Planar Section',
      icon: <Scissors size={14} />,
      options: [
        { label: 'Cut Width (m)', value: '0.5', type: 'input' },
        { label: 'Opacity', value: 0.8, type: 'slider' },
        { label: 'Show Points', value: true, type: 'toggle' },
      ],
      actions: ['Generate Section', 'Delete Cut']
    }
  };

  const config = toolConfigs[activeTool as keyof typeof toolConfigs];

  return (
    <motion.div
      initial={{ x: 300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 300, opacity: 0 }}
      className="absolute top-6 right-6 bottom-6 w-72 bg-black/80 backdrop-blur-xl border border-white/10 rounded-[2rem] shadow-2xl z-40 flex flex-col overflow-hidden"
    >
      <div className="p-6 border-bottom border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white/60">
            {config.icon}
          </div>
          <div>
            <h3 className="text-[11px] font-black uppercase text-white tracking-widest leading-none">
              {config.title}
            </h3>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="w-8 h-8 rounded-full hover:bg-white/5 flex items-center justify-center text-white/20 hover:text-white transition-all"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-2 custom-scrollbar">
        <div className="space-y-6">
          {/* Saved Annotations for Point Tool (Reference List) */}
          {activeTool === 'point' && (
            <div className="pb-6 border-b border-white/5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin size={10} className="text-[#32977E]" />
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50">Saved Annotations</span>
                </div>
                <button className="flex items-center gap-1.5 px-3 py-1 bg-[#32977E]/10 hover:bg-[#32977E]/20 text-[#32977E] rounded-full transition-all group">
                  <Plus size={10} />
                  <span className="text-[8px] font-black uppercase tracking-widest">Create New</span>
                </button>
              </div>
              
              <div className="space-y-2 max-h-[180px] overflow-y-auto pr-2 custom-scrollbar">
                {[
                  { id: 'AN-001', label: 'South Wall Crack', coords: '48.8584, 2.2945, 35.2', time: '10m ago' },
                  { id: 'AN-002', label: 'HVAC Intake', coords: '48.8586, 2.2948, 36.1', time: '1h ago' }
                ].map((point, i) => (
                  <div key={i} className="p-3 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/5 transition-all cursor-pointer group">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#32977E]" />
                        <span className="text-[10px] font-bold text-white/80">{point.label}</span>
                      </div>
                      <span className="text-[8px] font-black text-white/20 uppercase">{point.id}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[8px] font-mono text-white/30 truncate mr-4">{point.coords}</span>
                      <span className="text-[8px] text-white/20 font-black uppercase whitespace-nowrap">{point.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Options */}
          <div className="space-y-4">
             {config.options.map((opt, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/30">{opt.label}</span>
                  </div>
                  {opt.type === 'input' ? (
                    <textarea 
                      placeholder={(opt as any).placeholder || "Enter data..."}
                      className="w-full bg-white/5 rounded-xl px-4 py-3 text-xs font-bold text-white/70 border border-transparent focus:border-[#32977E]/50 focus:bg-white/10 transition-all outline-none resize-none min-h-[60px]"
                      defaultValue={String(opt.value)}
                    />
                  ) : opt.type === 'render-mode' ? (
                    <div className="grid grid-cols-4 gap-1 bg-white/[0.03] p-1 rounded-xl border border-white/5">
                      {[
                        { mode: 'rgb', icon: Palette, label: 'RGB' },
                        { mode: 'elevation', icon: Mountain, label: 'Height' },
                        { mode: 'intensity', icon: Zap, label: 'Intensity' },
                        { mode: 'transparency', icon: Ghost, label: 'Transparency' }
                      ].map(({ mode, icon: Icon, label }) => (
                        <button
                          key={mode}
                          title={label}
                          className={`flex items-center justify-center py-2 rounded-lg transition-all ${
                            opt.value === mode 
                              ? 'bg-white text-black shadow-md shadow-white/5' 
                              : 'text-white/30 hover:text-white/60 hover:bg-white/5'
                          }`}
                        >
                          <Icon size={14} />
                        </button>
                      ))}
                    </div>
                  ) : opt.type === 'coords' ? (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 grid grid-cols-3 gap-2">
                        {['x', 'y', 'z'].map((coord) => (
                          <div key={coord} className="space-y-1">
                            <span className="text-[7px] font-black text-white/20 uppercase tracking-widest pl-1">{coord}</span>
                            <input 
                              type="text" 
                              defaultValue={(opt.value as any)[coord]}
                              className="w-full bg-white/5 rounded-lg px-2 py-2 text-[10px] font-mono text-white/70 border border-transparent focus:border-[#32977E]/30 focus:bg-white/10 transition-all outline-none"
                            />
                          </div>
                        ))}
                      </div>
                      <button className="mt-4 w-9 h-9 rounded-xl bg-[#32977E]/10 hover:bg-[#32977E]/20 text-[#32977E] flex items-center justify-center transition-all group shrink-0" title="Pick from Model">
                        <MousePointer2 size={14} className="group-hover:scale-110 transition-transform" />
                      </button>
                    </div>
                  ) : (
                    <div className="bg-white/5 rounded-xl px-4 py-2.5 flex items-center justify-between group hover:bg-white/10 transition-all cursor-pointer border border-transparent hover:border-white/5">
                      <span className="text-xs font-bold text-white/70">{String(opt.value)}</span>
                      <ChevronDown size={12} className="text-white/20 group-hover:text-white transition-all" />
                    </div>
                  )}
                </div>
             ))}
          </div>

          {/* Attachments Section for Points */}
          {activeTool === 'point' && (
            <div className="pt-6 border-t border-white/5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Box size={10} className="text-white/20" />
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/20">Attachments</span>
                </div>
                <button className="p-1 hover:bg-white/5 rounded text-white/40 hover:text-white transition-all">
                  <Plus size={12} />
                </button>
              </div>
              <div className="space-y-2">
                {(config as any).attachments?.map((file: any, i: number) => (
                  <div key={i} className="flex flex-col gap-2 p-3 bg-white/[0.03] border border-white/5 rounded-xl group hover:bg-white/5 transition-all cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/40">
                        {file.type === 'image' ? <ImageIcon size={14} /> : <FileText size={14} />}
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <p className="text-[10px] font-bold text-white/60 truncate">{file.name}</p>
                        <p className="text-[8px] text-white/20 uppercase font-black">{file.type}</p>
                      </div>
                    </div>
                    {file.type === 'image' && (
                      <div className="mt-1 relative aspect-video rounded-lg overflow-hidden border border-white/5">
                        <img 
                          src="https://images.unsplash.com/photo-1548504769-900b70012201?auto=format&fit=crop&q=80&w=400" 
                          alt="Preview" 
                          className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity"
                        />
                      </div>
                    )}
                    {file.type === 'pdf' && (
                      <div className="mt-1 p-4 flex flex-col items-center justify-center bg-black/40 rounded-lg border border-dashed border-white/5 group-hover:border-white/20 transition-all">
                        <FileText size={24} className="text-white/10 group-hover:text-white/20 mb-2" />
                        <span className="text-[7px] font-black uppercase text-white/10 tracking-[0.2em]">Preview not available</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* History / Info */}
          <div className="pt-6 border-t border-white/5 space-y-4">
             <div className="flex items-center gap-2">
                <History size={10} className="text-white/20" />
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/20">Session Data</span>
             </div>
             <div className="bg-white/[0.02] rounded-2xl p-4 border border-white/5 space-y-3">
                <div className="flex justify-between text-[10px]">
                   <span className="text-white/30">Last activity</span>
                   <span className="text-white/60 font-bold">2m ago</span>
                </div>
                <div className="flex justify-between text-[10px]">
                   <span className="text-white/30">Items created</span>
                   <span className="text-white/60 font-bold">0</span>
                </div>
             </div>
          </div>
        </div>
      </div>

      <div className="p-6 bg-white/[0.02] border-t border-white/5 space-y-2">
        {config.actions.map((action, i) => (
          <button 
            key={i}
            onClick={() => {
              if (action.includes('Generate') && onGenerate && (activeTool === 'ortho' || activeTool === 'section')) {
                onGenerate(activeTool);
              }
            }}
            className={`w-full py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              i === 0 ? 'bg-white text-black' : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white'
            }`}
          >
            {action}
          </button>
        ))}
      </div>
    </motion.div>
  );
};

export default ToolInspector;
