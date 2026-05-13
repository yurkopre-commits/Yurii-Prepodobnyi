/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Box, 
  Download, 
  Settings, 
  Layers, 
  MousePointer2, 
  Scissors, 
  Trash2, 
  Upload,
  Maximize2,
  MapPin,
  Ruler,
  Settings2,
  Square,
  Pentagon,
  Spline,
  Home,
  Database,
  BookOpen,
  Globe,
  FileCode,
  LayoutGrid,
  ChevronRight,
  Menu,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Viewer3D, { Viewer3DHandle } from './components/Viewer3D';
import Sidebar from './components/Sidebar';
import ToolInspector from './components/ToolInspector';
import RenderOutput from './components/RenderOutput';
import { exportToPLY } from './utils/plyExporter';

export interface PointCloudData {
  points: Float32Array;
  colors?: Float32Array;
  intensities?: Float32Array;
  count: number;
  metadata?: {
    globalShift?: { x: number; y: number; z: number };
    originalEpsg?: string;
  };
}

export interface SubLayer {
  id: string;
  label: string;
  active: boolean;
}

export interface SubLayerGroup {
  id: string;
  label: string;
  layers: SubLayer[];
}

export interface DatasetType {
  id: string;
  label: string;
  active: boolean;
  disabled?: boolean;
  description?: string;
  metadata?: Record<string, string>;
  subLayerGroups?: SubLayerGroup[];
  imported?: boolean;
}

export interface DatasetLayer {
  year: number;
  types: DatasetType[];
}

export default function App() {
  const [pointCloud, setPointCloud] = useState<PointCloudData | null>(null);
  const [pointSize, setPointSize] = useState(0.05);
  const [pointDensity, setPointDensity] = useState(0.5);
  const [colorMode, setColorMode] = useState<'rgb' | 'elevation' | 'intensity' | 'transparency'>('rgb');
  const [elevationGradients, setElevationGradients] = useState(10);
  const [elevationMin, setElevationMin] = useState(0);
  const [elevationMax, setElevationMax] = useState(100);
  const [intensityTheme, setIntensityTheme] = useState<'grayscale' | 'spectrum'>('grayscale');
  const [transparency, setTransparency] = useState(0.5);
  const [viewMode, setViewMode] = useState<'perspective' | 'orthographic' | 'panorama'>('perspective');
  const [activeTool, setActiveTool] = useState<'orbit' | 'select' | 'distance' | 'point' | 'area' | 'rect' | 'lasso' | 'poly' | 'ortho' | 'section'>('orbit');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [appMode, setAppMode] = useState<'data' | 'story'>('data');
  const [epsgCode, setEpsgCode] = useState('4326');
  const [layers, setLayers] = useState<DatasetLayer[]>([
    { 
      year: 2026, 
      types: [
        { 
          id: 'laser', 
          label: 'Laser scanning', 
          active: false,
          description: 'High-density terrestrial and kinematic laser scanning of the interior and exterior areas.',
          metadata: { 'Sensor': 'Leica RTC360 / NavVis VLX', 'Date': '2026-02-15', 'EPSG': '6382 - USK-2000 / UTM 35N' },
          imported: false
        },
        { 
          id: 'photo', 
          label: 'Photogrammetry', 
          active: false,
          description: 'High-resolution image acquisition for colorizing point clouds and creating meshes.',
          metadata: { 'Camera': 'Sony A7R IV', 'EPSG': '4326 - WGS 84 (GPS)' },
          imported: false
        },
        { 
          id: 'splatting', 
          label: 'Gauss Splatting', 
          active: false,
          description: '3D scene representation using Gaussian Splats for photorealistic visualization and real-time rendering.',
          metadata: { 'Format': '.ply' },
          imported: false
        },
        { 
          id: 'panoramas', 
          label: 'Panoramas', 
          active: false,
          description: 'High-resolution 360-degree panoramic captures for virtual tours and detail inspection.',
          metadata: { 'Format': '.exr' },
          imported: false
        },
        {
          id: '3d_print',
          label: '3D Print model',
          active: false,
          description: 'Optimized 3D models for additive manufacturing and physical scale reproduction.',
          metadata: { 'Format': '.stl' },
          imported: false
        },
      ]
    },
    { 
      year: 2022, 
      types: [
        { 
          id: 'laser', 
          label: 'Laser scanning', 
          active: false,
          description: 'External scanning of the cathedral walls for structural monitoring.',
          metadata: { 'Sensor': 'Faro Focus S70', 'EPSG': '6383 - USK-2000 / UTM 36N' },
          imported: false
        },
        { 
          id: 'photo', 
          label: 'Photogrammetry', 
          active: false,
          description: 'Drone-based photogrammetry for roof inspection.',
          metadata: { 'EPSG': '4326 - WGS 84 (GPS)' },
          imported: false
        },
        { id: 'splatting', label: 'Gauss Splatting', active: false, imported: false },
        { id: 'panoramas', label: 'Panoramas', active: false, imported: false },
        {
          id: '3d_print',
          label: '3D Print model',
          active: false,
          description: 'Optimized 3D models for additive manufacturing and physical scale reproduction.',
          metadata: { 'Format': '.stl' },
          imported: false
        },
      ]
    }
  ]);
  const [isSelectionMenuOpen, setIsSelectionMenuOpen] = useState(false);
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState(false);
  const [renderResult, setRenderResult] = useState<'ortho' | 'section' | null>(null);
  const viewerRef = useRef<Viewer3DHandle>(null);

  const handleFileUpload = (data: PointCloudData) => {
    setPointCloud(data);
  };

  const handleExport = () => {
    if (viewerRef.current) {
      const data = viewerRef.current.getPointsInSelection();
      if (data) {
        const blob = exportToPLY(data);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `selection_epsg${epsgCode}_${new Date().getTime()}.ply`;
        a.click();
        URL.revokeObjectURL(url);
      }
    }
  };

  return (
    <div className="flex h-screen bg-[#000000] overflow-hidden font-sans">
      {/* Sidebar - Inspired by Skeiron Admin */}
      <AnimatePresence mode="wait">
        {isSidebarOpen && (
          <motion.div
            initial={{ x: -336 }}
            animate={{ x: 0 }}
            exit={{ x: -336 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="z-20 w-[336px] bg-[#000000] border-r border-white/5 h-full flex flex-col p-4 relative"
          >
            {/* Logo */}
            <div className="flex items-center justify-between px-2 mb-10 mt-2">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-[1px]">
                  <span className="text-white font-black text-2xl tracking-tighter">SK</span>
                  <div className="flex flex-col gap-[2px] mt-[1px]">
                    <div className="w-4 h-[3px] bg-white rounded-full"></div>
                    <div className="w-4 h-[3px] bg-white rounded-full"></div>
                    <div className="w-4 h-[3px] bg-white rounded-full"></div>
                  </div>
                  <span className="text-white font-black text-2xl tracking-tighter">IRON</span>
                </div>
              </div>
              <button onClick={() => setIsSidebarOpen(false)} className="text-white/40 hover:text-white lg:hidden">
                <Menu size={20} />
              </button>
            </div>

            {/* Current Object Context */}
            <div className="px-2 mb-8">
              <div className="flex flex-col gap-1">
                <h2 className="text-white font-bold text-lg leading-tight">Saint Sophia Cathedral</h2>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-2 h-2 rounded-full bg-[#32977E]" />
                  <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest">Kyiv, Kyiv region, Ukraine</span>
                </div>
              </div>
              
              {/* Mode Switcher */}
              <div className="mt-8 relative bg-white/5 border border-white/10 p-1.5 rounded-full flex items-center">
                <div 
                  className="absolute inset-y-1.5 w-[calc(50%-6px)] h-[calc(100%-12px)] rounded-full bg-[#32977E] shadow-[0_0_15px_rgba(50,151,126,0.3)] transition-all duration-300 ease-in-out pointer-events-none"
                  style={{ left: appMode === 'data' ? '6px' : 'calc(50% + 0px)' }}
                />
                
                <button
                  onClick={() => setAppMode('data')}
                  className={`relative z-10 flex-1 flex items-center justify-center gap-2 py-3 rounded-full text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${
                    appMode === 'data' 
                      ? 'text-white' 
                      : 'text-white/40 hover:text-white/80'
                  }`}
                >
                  <Database size={14} className={appMode === 'data' ? 'text-black fill-black/20' : ''} />
                  <span className={appMode === 'data' ? 'text-black mix-blend-color-burn font-bold' : ''}>Digitization</span>
                </button>
                <button
                  onClick={() => setAppMode('story')}
                  className={`relative z-10 flex-1 flex items-center justify-center gap-2 py-3 rounded-full text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${
                    appMode === 'story' 
                      ? 'text-white' 
                      : 'text-white/40 hover:text-white/80'
                  }`}
                >
                  <BookOpen size={14} className={appMode === 'story' ? 'text-black fill-black/20' : ''} />
                  <span className={appMode === 'story' ? 'text-black mix-blend-color-burn font-bold' : ''}>Storytelling</span>
                </button>
              </div>
            </div>

            {/* Nav Items - Redesigned as Layers/Timeline */}
            <nav className="flex-1 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
              {appMode === 'data' ? (
                <Sidebar 
                  pointCloud={pointCloud}
                  onUpload={handleFileUpload}
                  pointSize={pointSize}
                  setPointSize={setPointSize}
                  pointDensity={pointDensity}
                  setPointDensity={setPointDensity}
                  colorMode={colorMode}
                  setColorMode={setColorMode}
                  elevationGradients={elevationGradients}
                  setElevationGradients={setElevationGradients}
                  elevationMin={elevationMin}
                  setElevationMin={setElevationMin}
                  elevationMax={elevationMax}
                  setElevationMax={setElevationMax}
                  intensityTheme={intensityTheme}
                  setIntensityTheme={setIntensityTheme}
                  transparency={transparency}
                  setTransparency={setTransparency}
                  viewMode={viewMode}
                  setViewMode={setViewMode}
                  epsgCode={epsgCode}
                  setEpsgCode={setEpsgCode}
                  onExport={handleExport}
                  layers={layers}
                  setLayers={setLayers}
                  onClose={() => {}} 
                />
              ) : (
                <div className="p-4 bg-white/5 border border-white/10 rounded-2xl text-center">
                  <BookOpen size={24} className="mx-auto text-white/20 mb-3" />
                  <h3 className="text-sm font-bold text-white mb-1">Storytelling Mode</h3>
                  <p className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-4">Under development</p>
                  <p className="text-xs text-white/60">Create and manage narrative experiences, virtual tours, and annotations for the selected monument.</p>
                </div>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 relative flex flex-col bg-white">
        {!isSidebarOpen && (
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="absolute top-6 left-6 z-30 p-2 bg-white shadow-xl rounded-full border border-gray-100 hover:bg-gray-50 transition-all"
          >
            <Menu size={20} />
          </button>
        )}
        
        {/* Header toolbar */}
        <header className={`transition-all duration-500 ease-in-out relative flex items-center justify-between px-10 border-b border-gray-100 bg-white/80 backdrop-blur-md z-10 ${isToolbarCollapsed ? 'h-12' : 'h-20'}`}>
          <div className="flex-1"></div>

          <div className="flex items-center gap-4">
            <AnimatePresence mode="wait">
              {appMode === 'data' ? (
                !isToolbarCollapsed && (
                  <motion.div 
                    key="data-toolbar"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center gap-4"
                  >
                  <div className="flex items-center bg-gray-100/80 p-1 rounded-full border border-gray-200/50 shadow-inner">
                    <button 
                      onClick={() => setActiveTool('orbit')}
                      className={`px-5 py-2 rounded-full text-[10px] font-black tracking-widest uppercase transition-all flex items-center gap-2 ${activeTool === 'orbit' ? 'bg-white text-black shadow-sm ring-1 ring-black/5' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                      <Maximize2 size={12} />
                      Orbit
                    </button>
                    <button 
                      onClick={() => setActiveTool('point')}
                      className={`px-5 py-2 rounded-full text-[10px] font-black tracking-widest uppercase transition-all flex items-center gap-2 ${activeTool === 'point' ? 'bg-white text-black shadow-sm ring-1 ring-black/5' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                      <MapPin size={12} />
                      Point
                    </button>
                    <button 
                      onClick={() => setActiveTool('distance')}
                      className={`px-5 py-2 rounded-full text-[10px] font-black tracking-widest uppercase transition-all flex items-center gap-2 ${activeTool === 'distance' ? 'bg-white text-black shadow-sm ring-1 ring-black/5' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                      <Ruler size={12} />
                      Distance
                    </button>
                    <button 
                      onClick={() => setActiveTool('area')}
                      className={`px-5 py-2 rounded-full text-[10px] font-black tracking-widest uppercase transition-all flex items-center gap-2 ${activeTool === 'area' ? 'bg-white text-black shadow-sm ring-1 ring-black/5' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                      <Pentagon size={12} />
                      Area
                    </button>
                    <button 
                      onClick={() => setActiveTool('ortho')}
                      className={`px-5 py-2 rounded-full text-[10px] font-black tracking-widest uppercase transition-all flex items-center gap-2 ${activeTool === 'ortho' ? 'bg-white text-black shadow-sm ring-1 ring-black/5' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                      <Box size={12} />
                      Ortho
                    </button>
                    <button 
                      onClick={() => setActiveTool('section')}
                      className={`px-5 py-2 rounded-full text-[10px] font-black tracking-widest uppercase transition-all flex items-center gap-2 ${activeTool === 'section' ? 'bg-white text-black shadow-sm ring-1 ring-black/5' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                      <Scissors size={12} />
                      Sect
                    </button>
                  </div>
                  
                  <div className="flex items-center bg-gray-100/50 p-1 rounded-full border border-gray-200 gap-1 shadow-inner">
                    {/* Step 1: Tools */}
                    <div className="flex items-center bg-white rounded-full p-0.5 shadow-sm border border-gray-200/50">
                      <button 
                        onClick={() => setActiveTool('rect')}
                        className={`p-1.5 rounded-full transition-all flex items-center justify-center ${activeTool === 'rect' ? 'bg-black text-white shadow-sm' : 'text-gray-400 hover:text-black'}`}
                        title="Rectangle Select"
                      >
                        <Square size={13} />
                      </button>
                      <button 
                        onClick={() => setActiveTool('lasso')}
                        className={`p-1.5 rounded-full transition-all flex items-center justify-center ${activeTool === 'lasso' ? 'bg-black text-white shadow-sm' : 'text-gray-400 hover:text-black'}`}
                        title="Lasso Select"
                      >
                        <Pentagon size={13} />
                      </button>
                      <button 
                        onClick={() => setActiveTool('poly')}
                        className={`p-1.5 rounded-full transition-all flex items-center justify-center ${activeTool === 'poly' ? 'bg-black text-white shadow-sm' : 'text-gray-400 hover:text-black'}`}
                        title="Polyline Select"
                      >
                        <Spline size={13} />
                      </button>
                    </div>

                    <ChevronRight size={10} className="text-gray-300 mx-0" />

                    {/* Step 2: Selection Menu */}
                    <div className="relative">
                      <button 
                        onClick={() => setIsSelectionMenuOpen(!isSelectionMenuOpen)}
                        className={`px-3 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 border ${
                          isSelectionMenuOpen 
                            ? 'bg-black text-white border-black shadow-md' 
                            : layers.some(l => l.types.some(t => t.active))
                              ? 'bg-white text-gray-900 border-gray-200 hover:bg-gray-50'
                              : 'bg-white/50 text-gray-400 border-gray-200/50'
                        }`}
                      >
                        <LayoutGrid size={11} />
                        Selection
                      </button>
                      
                      <AnimatePresence>
                        {isSelectionMenuOpen && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="absolute top-full mt-4 right-0 w-60 bg-white shadow-2xl rounded-2xl border border-gray-100 p-4 z-50 pointer-events-auto"
                          >
                            <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-4">Export Selection</h4>
                            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar-light">
                              {layers.some(l => l.types.some(t => t.active)) ? (
                                layers.map(layer => {
                                  const activeTypes = layer.types.filter(t => t.active);
                                  if (activeTypes.length === 0) return null;
                                  return (
                                    <div key={layer.year} className="space-y-2">
                                      <div className="text-[9px] font-black text-gray-900 uppercase">{layer.year} Datasets</div>
                                      {activeTypes.map(type => (
                                        <div key={type.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                                          <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-[#32977E]" />
                                            <span className="text-[10px] font-bold text-gray-700">{type.label}</span>
                                          </div>
                                          <span className="text-[8px] font-black text-gray-400">READY</span>
                                        </div>
                                      ))}
                                    </div>
                                  );
                                })
                              ) : (
                                <div className="py-8 text-center">
                                  <p className="text-[10px] font-bold text-gray-400 uppercase">No layers selected</p>
                                </div>
                              )}
                            </div>
                            <div className="mt-4 pt-4 border-t border-gray-100">
                               <button 
                                onClick={() => {
                                  handleExport();
                                  setIsSelectionMenuOpen(false);
                                }}
                                disabled={!layers.some(l => l.types.some(t => t.active))}
                                className="w-full bg-black text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest disabled:opacity-20 transition-all hover:bg-gray-800 shadow-lg shadow-black/20"
                               >
                                 Batch Export
                               </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <ChevronRight size={10} className="text-gray-300 mx-0" />

                    {/* Step 3: Export Action */}
                    <button 
                      onClick={handleExport}
                      disabled={!pointCloud || !layers.some(l => l.types.some(t => t.active))}
                      className="bg-black text-white px-4 py-2 rounded-full text-[10px] font-black tracking-widest uppercase hover:bg-gray-800 transition-all flex items-center gap-2 disabled:opacity-20 shadow-lg shadow-black/10 active:scale-95"
                    >
                      <Download size={11} />
                      Export
                    </button>
                  </div>
                </motion.div>
                )
              ) : (
                <motion.div
                  key="story-toolbar"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex items-center gap-4 text-gray-400"
                >
                  <div className="flex items-center gap-2 bg-gray-100 p-3 rounded-full border border-gray-200/50 shadow-inner px-6">
                    <BookOpen size={16} />
                    <span className="text-[10px] font-black tracking-widest uppercase">Storytelling tools under development</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <button 
              onClick={() => setIsToolbarCollapsed(!isToolbarCollapsed)}
              className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-400 hover:text-gray-900 rounded-full transition-colors border border-gray-200 active:scale-90"
              title={isToolbarCollapsed ? "Expand Tools" : "Collapse Tools"}
            >
              {isToolbarCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
          </div>
        </header>

        {/* Viewer */}
        <div className="flex-1 relative bg-black overflow-hidden m-4 rounded-3xl shadow-2xl">
          <Viewer3D 
            ref={viewerRef}
            pointCloud={pointCloud}
            pointSize={pointSize}
            colorMode={colorMode}
            viewMode={viewMode}
            activeTool={activeTool}
            layers={layers}
            intensityTheme={intensityTheme}
          />
          
          <AnimatePresence>
            {activeTool !== 'orbit' && (
              <ToolInspector 
                activeTool={activeTool} 
                onClose={() => setActiveTool('orbit')} 
                onGenerate={(type) => setRenderResult(type)}
              />
            )}
          </AnimatePresence>

          <AnimatePresence>
            {renderResult && (
              <RenderOutput 
                type={renderResult} 
                onClose={() => setRenderResult(null)} 
              />
            )}
          </AnimatePresence>
          
          {/* Status Chips */}
          <div className="absolute bottom-6 right-6 flex flex-col gap-2 pointer-events-none z-10 transition-all duration-300">
            {pointCloud && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-black/60 backdrop-blur-xl border border-white/10 p-4 rounded-2xl flex flex-col gap-2 min-w-[200px] ${activeTool !== 'orbit' ? 'mr-72 opacity-0' : ''}`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-white/40 uppercase font-black tracking-widest">Points</span>
                  <span className="text-xs font-mono font-bold text-white tracking-widest">{pointCloud.count.toLocaleString()}</span>
                </div>
                <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                   <div className="h-full bg-[#32977E] w-2/3" />
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
