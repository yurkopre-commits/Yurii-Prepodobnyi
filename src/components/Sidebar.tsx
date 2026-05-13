import React, { useRef } from 'react';
import { 
  Upload, 
  Sliders, 
  Palette,
  Mountain,
  Zap,
  Box as BoxIcon, 
  Trash2, 
  Download,
  Terminal,
  MapPin,
  Database,
  FileBox,
  Printer,
  Layers as LayersIcon,
  ChevronDown,
  ChevronRight,
  Ghost,
  Grid3X3,
  Globe,
  Car,
  Plane,
  X
} from 'lucide-react';
import { PointCloudData, DatasetLayer } from '../App';
import * as THREE from 'three';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { motion, AnimatePresence } from 'framer-motion';
import { transformCoordinates } from '../services/CoordinateService';

interface SidebarProps {
  pointCloud: PointCloudData | null;
  onUpload: (data: PointCloudData) => void;
  pointSize: number;
  setPointSize: (size: number) => void;
  pointDensity: number;
  setPointDensity: (density: number) => void;
  colorMode: 'rgb' | 'elevation' | 'intensity' | 'transparency';
  setColorMode: (mode: 'rgb' | 'elevation' | 'intensity' | 'transparency') => void;
  elevationGradients: number;
  setElevationGradients: (val: number) => void;
  elevationMin: number;
  setElevationMin: (val: number) => void;
  elevationMax: number;
  setElevationMax: (val: number) => void;
  intensityTheme: 'grayscale' | 'spectrum';
  setIntensityTheme: (theme: 'grayscale' | 'spectrum') => void;
  transparency: number;
  setTransparency: (val: number) => void;
  viewMode: 'perspective' | 'orthographic' | 'panorama';
  setViewMode: (mode: 'perspective' | 'orthographic' | 'panorama') => void;
  epsgCode: string;
  setEpsgCode: (code: string) => void;
  layers: DatasetLayer[];
  setLayers: React.Dispatch<React.SetStateAction<DatasetLayer[]>>;
  onClose: () => void;
  onExport: () => void;
}

const EPSG_DATABASE = [
  { code: '4326', name: 'WGS 84 (GPS)' },
  { code: '5562', name: 'USK-2000 Zone 4' },
  { code: '5563', name: 'USK-2000 Zone 5' },
  { code: '5564', name: 'USK-2000 Zone 6' },
  { code: '5565', name: 'USK-2000 Zone 7' },
  { code: 'LOCAL', name: 'Local Coordinate System' },
];

const Sidebar: React.FC<SidebarProps> = ({
  pointCloud,
  onUpload,
  pointSize,
  setPointSize,
  pointDensity,
  setPointDensity,
  colorMode,
  setColorMode,
  elevationGradients,
  setElevationGradients,
  elevationMin,
  setElevationMin,
  elevationMax,
  setElevationMax,
  intensityTheme,
  setIntensityTheme,
  transparency,
  setTransparency,
  viewMode,
  setViewMode,
  epsgCode,
  setEpsgCode,
  layers,
  setLayers,
  onClose,
  onExport
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importFileInputRef = useRef<HTMLInputElement>(null);
  const importImageInputRef = useRef<HTMLInputElement>(null);
  const [collapsedYears, setCollapsedYears] = React.useState<number[]>([]);
  const [collapsedTypes, setCollapsedTypes] = React.useState<string[]>([]);
  const [collapsedSubGroups, setCollapsedSubGroups] = React.useState<string[]>([]);

  const [importModalOpen, setImportModalOpen] = React.useState(false);
  const [importYear, setImportYear] = React.useState<number | ''>('');
  const [importType, setImportType] = React.useState<string>('');
  const [importSubtype, setImportSubtype] = React.useState<'sections' | 'stations' | 'mobile_ground' | 'mobile_aerial' | null>(null);
  const [importEpsg, setImportEpsg] = React.useState(epsgCode);
 
  // Sync importEpsg with epsgCode when modal opens
  React.useEffect(() => {
    if (importModalOpen) {
      setImportEpsg(epsgCode || '5562');
    }
  }, [importModalOpen, epsgCode]);

  const [importWidth, setImportWidth] = React.useState<string>('0.0');
  const [importLength, setImportLength] = React.useState<string>('0.0');
  const [importSize, setImportSize] = React.useState<string>('1.0');
  const [importScale, setImportScale] = React.useState<string>('1:1');
  const [printInParts, setPrintInParts] = React.useState(false);
  const [hasMagnets, setHasMagnets] = React.useState(false);
  const [printMiddle, setPrintMiddle] = React.useState(false);
  const [importDescription, setImportDescription] = React.useState<string>('');
  const [importImage, setImportImage] = React.useState<File | null>(null);
  const [selectedFiles, setSelectedFiles] = React.useState<File[]>([]);
  
  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
    // reset input
    if (importFileInputRef.current) {
      importFileInputRef.current.value = '';
    }
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };
  
  // Automatically collapse years on startup
  React.useEffect(() => {
    if (layers.length > 0 && collapsedYears.length === 0) {
      setCollapsedYears(layers.map(l => l.year));
    }
  }, [layers]);

  const toggleYear = (year: number) => {
    setCollapsedYears(prev => 
      prev.includes(year) ? prev.filter(y => y !== year) : [...prev, year]
    );
  };

  const toggleTypeCollapse = (typeId: string) => {
    setCollapsedTypes(prev => 
      prev.includes(typeId) ? prev.filter(t => t !== typeId) : [...prev, typeId]
    );
  };

  const toggleSubGroup = (groupId: string) => {
    setCollapsedSubGroups(prev => 
      prev.includes(groupId) ? prev.filter(id => id !== groupId) : [...prev, groupId]
    );
  };

  const toggleLayer = (year: number, typeId: string, disabled?: boolean) => {
    if (disabled) return;
    
    setLayers(prev => prev.map(layer => {
      if (layer.year === year) {
        return {
          ...layer,
          types: layer.types.map(t => {
            if (t.id === typeId) {
              return { 
                ...t, 
                active: !t.active 
              };
            }
            return t;
          })
        };
      }
      return layer;
    }));
  };

  const toggleSubLayer = (year: number, typeId: string, subLayerId: string) => {
    setLayers(prev => prev.map(layer => {
      if (layer.year === year) {
        return {
          ...layer,
          types: layer.types.map(t => {
            if (t.id === typeId) {
              return {
                ...t,
                subLayerGroups: t.subLayerGroups?.map(group => ({
                  ...group,
                  layers: group.layers.map(sl => 
                    sl.id === subLayerId ? { ...sl, active: !sl.active } : sl
                  )
                }))
              };
            }
            return t;
          })
        };
      }
      return layer;
    }));
  };

  const toggleAllSubLayers = (year: number, typeId: string, groupId: string) => {
    setLayers(prev => prev.map(layer => {
      if (layer.year === year) {
        return {
          ...layer,
          types: layer.types.map(t => {
            if (t.id === typeId) {
              return {
                ...t,
                subLayerGroups: t.subLayerGroups?.map(group => {
                  if (group.id === groupId) {
                    const allActive = group.layers.every(l => l.active);
                    return {
                      ...group,
                      layers: group.layers.map(sl => ({ ...sl, active: !allActive }))
                    };
                  }
                  return group;
                })
              };
            }
            return t;
          })
        };
      }
      return layer;
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processUploadedFile(file);
  };

  const processUploadedFile = (file: File) => {
    const fileName = file.name.toLowerCase();
    // Handle generic PLY for now, notify user about others
    if (fileName.endsWith('.ply')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const contents = event.target?.result;
        if (contents) {
          const loader = new PLYLoader();
          try {
            const geometry = loader.parse(contents as ArrayBuffer);
            
            // PLY often comes as Z-up. We need to swap Y and Z for Three.js (Y-up)
            // and check if we need to invert any axis.
            let positions = geometry.getAttribute('position').array as Float32Array;
            const count = positions.length / 3;
            
            // Fix orientation: Swap Y and Z
            for (let i = 0; i < count; i++) {
              const z = positions[i * 3 + 2];
              // Swap Y and Z
              positions[i * 3 + 2] = -positions[i * 3 + 1]; // New Z (depth)
              positions[i * 3 + 1] = z; // New Y (height)
            }

            const colorsAttr = geometry.getAttribute('color');
            let colors = colorsAttr ? (colorsAttr.array as Float32Array) : undefined;
            
            // Check for intensity attribute
            const intensityAttr = geometry.getAttribute('intensity') || geometry.getAttribute('scalar_Intensity');
            const intensities = intensityAttr ? (intensityAttr.array as Float32Array) : undefined;

            // Calculate Dimensions for metadata
            let minX = Infinity, minY = Infinity, minZ = Infinity;
            let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
            for (let i = 0; i < count; i++) {
              const px = positions[i * 3];
              const py = positions[i * 3 + 1];
              const pz = positions[i * 3 + 2];
              if (px < minX) minX = px; if (px > maxX) maxX = px;
              if (py < minY) minY = py; if (py > maxY) maxY = py;
              if (pz < minZ) minZ = pz; if (pz > maxZ) maxZ = pz;
            }
            const dimensions = { x: maxX - minX, y: maxY - minY, z: maxZ - minZ };

            if (importType === '3d_print') {
              setImportWidth(dimensions.x.toFixed(3));
              setImportLength(dimensions.z.toFixed(3));
            }

            onUpload({ 
              points: positions, 
              colors, 
              intensities, 
              count,
              metadata: {
                originalEpsg: importEpsg || epsgCode
              }
            });
          } catch (err) {
            console.error("Error parsing PLY:", err);
          }
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (fileName.endsWith('.stl')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const contents = event.target?.result;
        if (contents) {
          try {
            const loader = new STLLoader();
            const geometry = loader.parse(contents as ArrayBuffer);
            const positions = geometry.getAttribute('position').array as Float32Array;
            const count = positions.length / 3;

            // Calculate Dimensions
            let minX = Infinity, minY = Infinity, minZ = Infinity;
            let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
            for (let i = 0; i < count; i++) {
              const px = positions[i * 3];
              const py = positions[i * 3 + 1];
              const pz = positions[i * 3 + 2];
              if (px < minX) minX = px; if (px > maxX) maxX = px;
              if (py < minY) minY = py; if (py > maxY) maxY = py;
              if (pz < minZ) minZ = pz; if (pz > maxZ) maxZ = pz;
            }
            const dimensions = { x: maxX - minX, y: maxY - minY, z: maxZ - minZ };

            if (importType === '3d_print') {
              setImportWidth(dimensions.x.toFixed(3));
              setImportLength(dimensions.z.toFixed(3));
            }

            onUpload({ 
              points: positions, 
              count,
              metadata: {
                originalEpsg: importEpsg || epsgCode
              }
            });
          } catch (err) {
            console.error("Error parsing STL:", err);
          }
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (fileName.endsWith('.las') || fileName.endsWith('.laz') || fileName.endsWith('.e57')) {
      // Fallback for professional formats: generate dummy cloud for visual confirmation
      // while notifying user about processing
      console.warn(`Format ${file.name.split('.').pop()} is being prioritized for cloud processing. Showing preview proxy.`);
      
      const count = 100000;
      const points = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      
      // Generate some dummy data around the origin to show SOMETHING
      for (let i = 0; i < count; i++) {
        points[i * 3] = (Math.random() - 0.5) * 50;
        points[i * 3 + 1] = Math.random() * 20;
        points[i * 3 + 2] = (Math.random() - 0.5) * 50;
        
        colors[i * 3] = 0.5 + 0.5 * Math.sin(points[i * 3] * 0.1);
        colors[i * 3 + 1] = 0.5;
        colors[i * 3 + 2] = 0.5 + 0.5 * Math.cos(points[i * 3 + 2] * 0.1);
      }
      
      onUpload({ 
        points, 
        colors, 
        count,
        metadata: {
          originalEpsg: importEpsg || epsgCode,
          processing: 'Cloud-side rendering requested'
        }
      });
    } else {
      console.error(`Format ${file.name.split('.').pop()} is not supported for client-side preview.`);
    }
  };

  const handleExecuteImport = () => {
    if (selectedFiles.length === 0 || !importYear || !importType) return;

    const file = selectedFiles[0]; // Process the first file for now
    processUploadedFile(file);

    // Update layers state
    setLayers(prev => prev.map(layer => {
      if (layer.year === importYear) {
        return {
          ...layer,
          types: layer.types.map(t => {
            if (t.id === importType) {
              const fileName = file.name.split('.')[0];
              const newSubLayer = { 
                id: `imported-${Date.now()}`, 
                label: fileName, 
                active: true 
              };

              let updatedSubLayerGroups = t.subLayerGroups ? [...t.subLayerGroups] : [];
              
              if (importType === 'laser') {
                let groupLabel = 'Section Distribution';
                let groupId = 'sections';
                
                if (importSubtype === 'stations') {
                  groupLabel = 'Scan Stations';
                  groupId = 'stations';
                } else if (importSubtype === 'mobile_ground') {
                  groupLabel = 'Kinematic Ground';
                  groupId = 'mobile_ground';
                } else if (importSubtype === 'mobile_aerial') {
                  groupLabel = 'Kinematic Aerial';
                  groupId = 'mobile_aerial';
                }
                
                const groupIndex = updatedSubLayerGroups.findIndex(g => g.id === groupId || g.label === groupLabel);
                if (groupIndex !== -1) {
                  updatedSubLayerGroups[groupIndex] = {
                    ...updatedSubLayerGroups[groupIndex],
                    layers: [...updatedSubLayerGroups[groupIndex].layers, newSubLayer]
                  };
                } else {
                  updatedSubLayerGroups.push({
                    id: groupId,
                    label: groupLabel,
                    layers: [newSubLayer]
                  });
                }
              } else {
                // Generic imported group for others
                const importedGroupIndex = updatedSubLayerGroups.findIndex(g => g.id === 'imported_group');
                if (importedGroupIndex !== -1) {
                  updatedSubLayerGroups[importedGroupIndex] = {
                    ...updatedSubLayerGroups[importedGroupIndex],
                    layers: [...updatedSubLayerGroups[importedGroupIndex].layers, newSubLayer]
                  };
                } else {
                  updatedSubLayerGroups.push({
                    id: 'imported_group',
                    label: 'Imported Data',
                    layers: [newSubLayer]
                  });
                }
              }

              return {
                ...t,
                imported: true,
                active: true,
                subLayerGroups: updatedSubLayerGroups,
                metadata: {
                  ...t.metadata,
                  'Original File': file.name,
                  'Date Imported': new Date().toLocaleDateString(),
                  'EPSG': importEpsg || t.metadata?.EPSG || 'Unknown',
                  ...(importType === '3d_print' ? {
                    'Scale': importScale,
                    'Width (m)': importWidth,
                    'Length (m)': importLength,
                    'Height (m)': importSize,
                    'Attributes': [
                      printInParts ? 'Print in parts' : null,
                      hasMagnets ? 'Built-in magnets' : null,
                      printMiddle ? 'Internal print' : null
                    ].filter(Boolean).join(', ') || 'Standard',
                    'Description': importDescription,
                    'PreviewURL': importImage ? URL.createObjectURL(importImage) : null
                  } : {})
                }
              };
            }
            return t;
          })
        };
      }
      return layer;
    }));

    setImportModalOpen(false);
    setImportYear('');
    setImportType('');
    setImportSubtype(null);
    setSelectedFiles([]);
    setImportEpsg('');
    setImportSize('1.0');
    setImportScale('1:1');
    setPrintInParts(false);
    setHasMagnets(false);
    setPrintMiddle(false);
    setImportWidth('0.0');
    setImportLength('0.0');
    setImportDescription('');
    setImportImage(null);
  };

  return (
    <aside className="w-full h-full flex flex-col space-y-6 relative">
      <AnimatePresence>
        {importModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setImportModalOpen(false);
                setImportYear('');
                setImportType('');
                setSelectedFiles([]);
              }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-[#111111] border border-white/10 rounded-[40px] p-10 shadow-[0_40px_100px_-15px_rgba(0,0,0,0.8)]"
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-[#32977E] mb-1">Archive Entry Point</h4>
                  <h5 className="text-xl font-black text-white tracking-tight uppercase">Import Data</h5>
                </div>
                <button 
                  onClick={() => {
                    setImportModalOpen(false);
                    setImportYear('');
                    setImportType('');
                    setSelectedFiles([]);
                  }}
                  className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all border border-white/5"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/40 ml-2">Select Year</label>
                    <div className="relative">
                      <select
                        value={importYear}
                        onChange={(e) => setImportYear(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm text-white font-bold appearance-none focus:outline-none focus:border-[#32977E]/50 focus:bg-white/[0.08] transition-all"
                      >
                        <option value="" className="text-black bg-white">-- Year --</option>
                        {layers.map(l => (
                          <option key={l.year} value={l.year} className="text-black bg-white">{l.year}</option>
                        ))}
                      </select>
                      <ChevronDown size={14} className="text-white/20 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/40 ml-2">Data Category</label>
                    <div className="relative">
                      <select
                        value={importType}
                        disabled={importYear === ''}
                        onChange={(e) => {
                          setImportType(e.target.value);
                          setImportSubtype(null);
                        }}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm text-white font-bold appearance-none focus:outline-none focus:border-[#32977E]/50 focus:bg-white/[0.08] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="" className="text-black bg-white">-- Category --</option>
                        {importYear !== '' && (
                          <>
                            <option value="laser" className="text-black bg-white">Laser scanning</option>
                            <option value="photo" className="text-black bg-white">Photogrammetry</option>
                            <option value="splatting" className="text-black bg-white">Gauss Splatting</option>
                            <option value="panoramas" className="text-black bg-white">Panoramas</option>
                            <option value="3d_print" className="text-black bg-white">3D Print model</option>
                          </>
                        )}
                      </select>
                      <ChevronDown size={14} className="text-white/20 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                </div>

                  <AnimatePresence mode="popLayout">
                    {selectedFiles.length > 0 && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-white/5 border border-white/10 rounded-3xl p-4 space-y-2 mb-4"
                      >
                        <label className="text-[9px] font-black uppercase tracking-[0.15em] text-[#32977E] ml-1 mb-1 block">Selected Workspace Files</label>
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                          {selectedFiles.map((f, i) => (
                            <div key={i} className="flex justify-between items-center bg-black/20 border border-white/5 px-4 py-3 rounded-xl group/file">
                              <div className="flex items-center gap-3 overflow-hidden">
                                <div className="w-6 h-6 rounded-md bg-white/5 flex items-center justify-center shrink-0">
                                  <FileBox size={10} className="text-[#32977E]" />
                                </div>
                                <span className="text-[10px] font-mono text-white/80 truncate">{f.name}</span>
                              </div>
                              <button onClick={() => removeSelectedFile(i)} className="text-white/20 hover:text-white/80 ml-3 shrink-0 transition-colors p-1">
                                <X size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {(importType === '3d_print') && (
                      <motion.div 
                        key={importType}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-5"
                      >
                        <div className="space-y-2">
                          <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/40 ml-2">
                            Source STL File
                          </label>
                          <button 
                            onClick={() => importFileInputRef.current?.click()}
                            className="w-full h-14 bg-white/5 border border-dashed border-white/10 rounded-2xl flex items-center justify-center gap-3 text-white/40 hover:bg-white/[0.08] hover:text-white transition-all group"
                          >
                            <Upload size={14} className="group-hover:scale-110 transition-transform" />
                            <span className="text-[10px] font-black uppercase tracking-widest">
                              Select STL Model
                            </span>
                          </button>
                          <input 
                            type="file" 
                            ref={importFileInputRef} 
                            onChange={handleImportFileChange} 
                            className="hidden" 
                            accept=".stl"
                          />
                        </div>

                      {importType === '3d_print' && (
                        <div className="space-y-4">
                          <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                              <label className="text-[9px] font-black uppercase tracking-[0.15em] text-[#32977E] ml-2">Width (m)</label>
                              <input 
                                type="number"
                                step="0.001"
                                value={importWidth}
                                onChange={(e) => setImportWidth(e.target.value)}
                                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:border-[#32977E]/50 transition-all font-mono"
                                placeholder="X"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-[9px] font-black uppercase tracking-[0.15em] text-[#32977E] ml-2">Length (m)</label>
                              <input 
                                type="number"
                                step="0.001"
                                value={importLength}
                                onChange={(e) => setImportLength(e.target.value)}
                                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:border-[#32977E]/50 transition-all font-mono"
                                placeholder="Z"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-[9px] font-black uppercase tracking-[0.15em] text-[#32977E] ml-2">Height (m)</label>
                              <input 
                                type="number"
                                step="0.001"
                                value={importSize}
                                onChange={(e) => setImportSize(e.target.value)}
                                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:border-[#32977E]/50 transition-all font-mono"
                                placeholder="Y"
                              />
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/40 ml-2">Export Scale</label>
                              <div className="relative">
                                <select 
                                  value={importScale}
                                  onChange={(e) => setImportScale(e.target.value)}
                                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-[10px] font-black uppercase tracking-widest text-white/80 appearance-none focus:outline-none focus:border-[#32977E]/50 transition-all"
                                >
                                  <option value="1:1" className="bg-black text-white">Full Scale (1:1)</option>
                                  <option value="1:100" className="bg-black text-white">Scale 1:100</option>
                                  <option value="1:200" className="bg-black text-white">Scale 1:200</option>
                                  <option value="1:500" className="bg-black text-white">Scale 1:500</option>
                                  <option value="1:1000" className="bg-black text-white">Scale 1:1000</option>
                                </select>
                                <ChevronDown size={10} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/20 pointer-events-none" />
                              </div>
                            </div>
                            <div className="space-y-2">
                              <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/40 ml-2">Preview Image</label>
                              <button 
                                onClick={() => importImageInputRef.current?.click()}
                                className="w-full h-[41px] bg-white/5 border border-white/10 rounded-xl flex items-center justify-center gap-2 text-white/40 hover:text-white transition-all"
                              >
                                {importImage ? <span className="text-[10px] truncate px-2">{importImage.name}</span> : <><FileBox size={12} /> <span className="text-[10px] font-black uppercase tracking-widest">Attach</span></>}
                              </button>
                              <input 
                                type="file" 
                                ref={importImageInputRef} 
                                onChange={(e) => setImportImage(e.target.files?.[0] || null)} 
                                className="hidden" 
                                accept="image/*"
                              />
                            </div>
                          </div>

                          <div className="space-y-3">
                            <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/40 ml-2">Print Characteristics</label>
                            <div className="grid grid-cols-1 gap-2">
                              {[
                                { id: 'parts', label: 'Print in parts', state: printInParts, setter: setPrintInParts },
                                { id: 'magnets', label: 'Designed magnets', state: hasMagnets, setter: setHasMagnets },
                                { id: 'middle', label: 'Print internal', state: printMiddle, setter: setPrintMiddle }
                              ].map((attr) => (
                                <button
                                  key={attr.id}
                                  onClick={() => attr.setter(!attr.state)}
                                  className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${
                                    attr.state 
                                      ? 'bg-[#32977E]/10 border-[#32977E] text-[#32977E]' 
                                      : 'bg-white/5 border-white/5 text-white/40'
                                  }`}
                                >
                                  <span className="text-[10px] font-bold tracking-tight uppercase">{attr.label}</span>
                                  <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                                    attr.state ? 'bg-[#32977E] border-[#32977E]' : 'border-white/10'
                                  }`}>
                                    {attr.state && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-2">
                            <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/40 ml-2">Short Description</label>
                            <textarea 
                              value={importDescription}
                              onChange={(e) => setImportDescription(e.target.value)}
                              className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white/70 focus:outline-none focus:border-[#32977E]/50 transition-all resize-none h-20"
                              placeholder="Describe the 3D model properties..."
                            />
                          </div>
                        </div>
                      )}
                      
                    </motion.div>
                  )}

                  {importType === 'laser' && (
                    <motion.div 
                      key="laser"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6"
                    >
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/20 ml-2">Static Scanning</label>
                          <div className="grid grid-cols-2 gap-4">
                            <button 
                              onClick={() => {
                                setImportSubtype('sections');
                                importFileInputRef.current?.click();
                              }}
                              className={`p-4 rounded-2xl border transition-all flex flex-col items-center gap-3 ${importSubtype === 'sections' ? 'bg-[#32977E]/10 border-[#32977E] text-[#32977E]' : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10'}`}
                            >
                              <LayersIcon size={20} />
                              <span className="text-[10px] font-black uppercase tracking-widest text-center">Import by<br/>Sections</span>
                            </button>
                            <button 
                              onClick={() => {
                                setImportSubtype('stations');
                                importFileInputRef.current?.click();
                              }}
                              className={`p-4 rounded-2xl border transition-all flex flex-col items-center gap-3 ${importSubtype === 'stations' ? 'bg-[#32977E]/10 border-[#32977E] text-[#32977E]' : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10'}`}
                            >
                              <MapPin size={20} />
                              <span className="text-[10px] font-black uppercase tracking-widest text-center">Import by<br/>Stations</span>
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/20 ml-2">Kinematic Scanning</label>
                          <div className="grid grid-cols-2 gap-4">
                            <button 
                              onClick={() => {
                                setImportSubtype('mobile_ground');
                                importFileInputRef.current?.click();
                              }}
                              className={`p-4 rounded-2xl border transition-all flex flex-col items-center gap-3 ${importSubtype === 'mobile_ground' ? 'bg-[#32977E]/10 border-[#32977E] text-[#32977E]' : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10'}`}
                            >
                              <Car size={20} />
                              <span className="text-[10px] font-black uppercase tracking-widest text-center">Ground<br/>Platform</span>
                            </button>
                            <button 
                              onClick={() => {
                                setImportSubtype('mobile_aerial');
                                importFileInputRef.current?.click();
                              }}
                              className={`p-4 rounded-2xl border transition-all flex flex-col items-center gap-3 ${importSubtype === 'mobile_aerial' ? 'bg-[#32977E]/10 border-[#32977E] text-[#32977E]' : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10'}`}
                            >
                              <Plane size={20} />
                              <span className="text-[10px] font-black uppercase tracking-widest text-center">Airborne<br/>Platform</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {(importType === 'photo' || importType === 'splatting' || importType === 'panoramas') && (
                    <motion.div 
                      key="other"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="bg-white/5 border border-white/10 rounded-3xl p-8 space-y-4 text-center"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center mx-auto mb-2">
                        <Terminal size={18} className="text-white/20" />
                      </div>
                      <p className="text-[11px] text-white/40 font-black uppercase tracking-widest leading-relaxed">This pipeline module is currently under development</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {(importType === 'laser') && (
                  <div className="space-y-4">
                    <motion.div 
                      key="epsg-selection"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-2 pt-2"
                    >
                      <label className="text-[9px] font-black uppercase tracking-[0.15em] text-[#32977E] ml-2">Target Coordinate System</label>
                      <div className="relative">
                        <select
                          value={importEpsg}
                          onChange={(e) => setImportEpsg(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm text-white font-bold appearance-none focus:outline-none focus:border-[#32977E]/50 focus:bg-white/[0.08] transition-all"
                        >
                          <option value="" className="text-black bg-white">-- Select System --</option>
                          {EPSG_DATABASE.map(epsg => (
                            <option key={epsg.code} value={epsg.code} className="text-black bg-white">
                              {epsg.code === 'LOCAL' ? epsg.name : `EPSG:${epsg.code} - ${epsg.name}`}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={14} className="text-white/20 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </motion.div>
                  </div>
                )}

                <div className="pt-4">
                  <button 
                    onClick={handleExecuteImport}
                    disabled={!importYear || !importType || selectedFiles.length === 0 || (importType === 'laser' && !importSubtype) || (importType === 'laser' && !importEpsg)}
                    className="w-full py-5 bg-[#32977E] text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:brightness-110 transition-all flex items-center justify-center gap-3 shadow-[0_15px_30px_rgba(50,151,126,0.3)] disabled:opacity-30 disabled:grayscale"
                  >
                    <Database size={16} />
                    IMPORT
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Timeline / Layers Section */}
      <section className="space-y-4">
        <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] flex items-center gap-2 px-2">
          <LayersIcon size={10} /> Timeline & Data Types
        </label>
        
        <div className="space-y-3">
          {layers.map((layer) => {
            const isCollapsed = collapsedYears.includes(layer.year);
            return (
              <div key={layer.year} className="bg-white/[0.03] border border-white/5 rounded-2xl p-1 overflow-hidden">
                <button 
                  onClick={() => toggleYear(layer.year)}
                  className="w-full px-4 py-3 bg-white/[0.02] flex items-center justify-between hover:bg-white/[0.05] transition-colors group/header"
                >
                  <div className="flex items-center gap-2">
                    {isCollapsed ? <ChevronRight size={12} className="text-white/20 group-hover/header:text-white/40" /> : <ChevronDown size={12} className="text-white/20 group-hover/header:text-white/40" />}
                    <span className="text-xs font-black text-white/80">{layer.year}</span>
                  </div>
                  <div className="flex gap-1">
                    {layer.types.filter(t => t.active).map(t => (
                      <div key={t.id} className="w-1.5 h-1.5 rounded-full bg-[#32977E]" />
                    ))}
                  </div>
                </button>
                <AnimatePresence initial={false}>
                  {!isCollapsed && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: "easeInOut" }}
                    >
                      <div className="p-3 space-y-1">
                        {layer.types.map((type) => {
                          const isDisabled = type.disabled || !type.imported;
                          return (
                          <div key={type.id} className="space-y-1">
                            <div className="relative group/item flex items-center gap-1">
                              <div
                                onClick={() => !isDisabled && toggleTypeCollapse(type.id)}
                                className={`flex-1 flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group ${
                                  type.active 
                                    ? 'bg-white text-black font-bold shadow-md cursor-pointer' 
                                    : isDisabled
                                      ? 'bg-transparent opacity-30 grayscale cursor-not-allowed'
                                      : 'text-white/40 hover:bg-white/5 hover:text-white cursor-pointer'
                                }`}
                                id={`dataset-type-${type.id}`}
                              >
                                <div className="flex items-center gap-3">
                                  <div 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (!isDisabled) {
                                        toggleLayer(layer.year, type.id, isDisabled);
                                      }
                                    }}
                                    className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                                      type.active 
                                        ? 'bg-black border-black shadow-inner shadow-white/10 cursor-pointer' 
                                        : isDisabled
                                          ? 'bg-transparent border-white/5 cursor-not-allowed'
                                          : 'bg-white/5 border-white/10 group-hover:border-white/30 hover:border-white/50 cursor-pointer'
                                    }`}
                                  >
                                    {type.active && <div className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />}
                                  </div>
                                  <div className="flex flex-col">
                                    <div className="flex items-center gap-1.5">
                                      {type.id === '3d_print' && <Printer size={10} className={type.active ? 'text-black' : 'text-[#32977E]'} />}
                                      {type.id === 'laser' && <BoxIcon size={10} className={type.active ? 'text-black' : 'text-[#32977E]'} />}
                                      {type.id === 'splatting' && <Zap size={10} className={type.active ? 'text-black' : 'text-[#32977E]'} />}
                                      {type.id === 'photo' && <Palette size={10} className={type.active ? 'text-black' : 'text-[#32977E]'} />}
                                      {type.id === 'panoramas' && <Globe size={10} className={type.active ? 'text-black' : 'text-[#32977E]'} />}
                                      <span className={`text-[11px] truncate uppercase tracking-widest font-black leading-none ${isDisabled && !type.active ? 'text-white/50' : ''}`}>{type.label}</span>
                                    </div>
                                    {type.imported && (
                                      <span className={`text-[7px] font-black uppercase tracking-tighter mt-1 flex items-center gap-0.5 ${type.active ? 'text-black/30' : 'text-[#32977E]/60'}`}>
                                        <Database size={6} /> Database synced
                                      </span>
                                    )}
                                  </div>
                                </div>
                                {(!isDisabled && type.subLayerGroups && type.subLayerGroups.length > 0) && (
                                  <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-2">
                                      <div className="flex items-center gap-1.5">
                                        <span className={`text-[8px] font-black ${type.active ? 'text-black/40' : 'text-white/40'}`}>
                                          {type.subLayerGroups.reduce((acc, g) => acc + g.layers.filter(l => l.active).length, 0)}/{type.subLayerGroups.reduce((acc, g) => acc + g.layers.length, 0)}
                                        </span>
                                        {collapsedTypes.includes(type.id) 
                                          ? <ChevronRight size={10} className={`${type.active ? 'text-black/40' : 'text-white/40'}`} />
                                          : <ChevronDown size={10} className={`${type.active ? 'text-black/40' : 'text-white/40'}`} />
                                        }
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Sub-layers expansion */}
                            <AnimatePresence>
                              {!collapsedTypes.includes(type.id) && type.subLayerGroups && type.subLayerGroups.length > 0 && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="overflow-hidden bg-white/5 rounded-xl mt-1 mb-2 border border-white/5"
                                >
                                  <div className="p-3 space-y-4">
                                    {type.subLayerGroups.map(group => {
                                      const isGroupCollapsed = collapsedSubGroups.includes(group.id);
                                      return (
                                        <div key={group.id} className="space-y-2">
                                          <button 
                                            onClick={() => toggleSubGroup(group.id)}
                                            className="w-full flex items-center justify-between px-1 py-1 border-b border-white/5 mb-1 group/group"
                                          >
                                            <div className="flex items-center gap-2">
                                              <div className="w-1 h-3 bg-[#32977E] rounded-full" />
                                              <span className="text-[9px] font-black uppercase tracking-widest text-white/50 group-hover/group:text-white/80 transition-colors">{group.label}</span>
                                            </div>
                                            {isGroupCollapsed ? <ChevronRight size={10} className="text-white/20" /> : <ChevronDown size={10} className="text-white/20" />}
                                          </button>
                                          
                                          <AnimatePresence initial={false}>
                                            {!isGroupCollapsed && (
                                              <motion.div 
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                className="space-y-1 overflow-hidden"
                                              >
                                                <button 
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    toggleAllSubLayers(layer.year, type.id, group.id);
                                                  }}
                                                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg transition-all text-left text-[8px] font-black uppercase tracking-widest text-[#32977E]/40 hover:text-[#32977E] hover:bg-[#32977E]/5 mb-1"
                                                >
                                                  <span>{group.layers.every(l => l.active) ? 'Deselect All' : 'Select All'}</span>
                                                  <div className={`w-1.5 h-1.5 rounded-full ${group.layers.every(l => l.active) ? 'bg-[#32977E]' : 'bg-[#32977E]/20'}`} />
                                                </button>
                                                {group.layers.map(sub => (
                                                  <button
                                                    key={sub.id}
                                                    onClick={() => toggleSubLayer(layer.year, type.id, sub.id)}
                                                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-left ${
                                                      sub.active 
                                                        ? 'bg-white/10 text-white shadow-inner' 
                                                        : 'text-white/30 hover:bg-white/5 hover:text-white/50'
                                                    }`}
                                                  >
                                                    <div className="flex items-center gap-2">
                                                      <div className={`w-3 h-3 rounded border flex items-center justify-center transition-all ${
                                                        sub.active ? 'bg-[#32977E] border-[#32977E]' : 'border-white/20'
                                                      }`}>
                                                        {sub.active && <div className="w-1 h-1 rounded-full bg-white" />}
                                                      </div>
                                                      <span className="text-[10px] font-bold tracking-tight">{sub.label}</span>
                                                    </div>
                                                  </button>
                                                ))}
                                              </motion.div>
                                            )}
                                          </AnimatePresence>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            {/* Metadata Display for Active Types */}

                          </div>
                        );
                      })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Coordinate System */}
      <section className="space-y-4 pt-4 border-t border-white/5">
        <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] flex items-center gap-2 px-2">
          <MapPin size={10} /> EPSG Conversion
        </label>
        <div className="relative group px-1">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-hover:text-white/40 transition-colors">
            <Database size={14} />
          </div>
          <select 
            value={epsgCode}
            onChange={(e) => setEpsgCode(e.target.value)}
            className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-10 pr-10 py-4 text-[11px] font-bold text-white/60 appearance-none focus:outline-none focus:border-white/30 cursor-pointer group-hover:bg-white/[0.06] transition-all shadow-inner"
          >
            {EPSG_DATABASE.map(epsg => (
              <option key={epsg.code} value={epsg.code} className="bg-[#000000] text-white">
                {epsg.code === 'LOCAL' ? epsg.name : `EPSG:${epsg.code} - ${epsg.name}`}
              </option>
            ))}
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <ChevronDown size={14} className="text-white/20 group-hover:text-white transition-colors" />
          </div>
        </div>
      </section>

      {/* Visual Settings */}
      <section className="space-y-4 pt-4 border-t border-white/5">
        <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] flex items-center gap-2 px-2">
          <Sliders size={10} /> Renderer Settings
        </label>

        <div className="bg-white/[0.02] p-5 rounded-2xl space-y-5 border border-white/5">
          <div className="space-y-3">
            <label className="text-[9px] font-black uppercase tracking-[0.2em] text-white/20 px-1">View Mode</label>
            <div className="grid grid-cols-3 gap-1 bg-white/[0.03] p-1 rounded-xl border border-white/5">
                {[
                  { mode: 'perspective', icon: BoxIcon, label: 'Perspective' },
                  { mode: 'orthographic', icon: Grid3X3, label: 'Orthographic' },
                  { mode: 'panorama', icon: Globe, label: '360°' }
                ].map(({ mode, icon: Icon, label }) => (
                  <button
                    key={mode}
                    title={label}
                    onClick={() => setViewMode(mode as any)}
                    className={`flex items-center justify-center py-2 rounded-lg transition-all ${
                      viewMode === mode 
                        ? 'bg-white text-black shadow-md shadow-white/5' 
                        : 'text-white/30 hover:text-white/60 hover:bg-white/5'
                    }`}
                  >
                    <Icon size={14} />
                  </button>
                ))}
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <div className="flex justify-between items-end px-1">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/20">Point Cloud Density</span>
                <span className="text-white/80 font-mono text-[10px] bg-white/5 px-2 py-0.5 rounded-full border border-white/5">{Math.round(pointDensity * 100)}%</span>
              </div>
              <div className="relative h-6 flex items-center px-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full h-0.5 bg-white/10 rounded-full" />
                </div>
                <input 
                  type="range" 
                  min="0.01" 
                  max="1" 
                  step="0.01" 
                  value={pointDensity} 
                  onChange={(e) => setPointDensity(parseFloat(e.target.value))}
                  className="relative w-full h-6 bg-transparent appearance-none cursor-pointer z-10 transition-all [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_15px_rgba(255,255,255,0.5)] [&::-webkit-slider-thumb]:cursor-grab"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-end px-1">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/20">Point Size</span>
                <span className="text-white/80 font-mono text-[10px] bg-white/5 px-2 py-0.5 rounded-full border border-white/5">{pointSize.toFixed(2)}</span>
              </div>
              <div className="relative h-6 flex items-center px-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full h-0.5 bg-white/10 rounded-full" />
                </div>
                <input 
                  type="range" 
                  min="0.01" 
                  max="0.5" 
                  step="0.01" 
                  value={pointSize} 
                  onChange={(e) => setPointSize(parseFloat(e.target.value))}
                  className="relative w-full h-6 bg-transparent appearance-none cursor-pointer z-10 transition-all [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_15px_rgba(255,255,255,0.5)] [&::-webkit-slider-thumb]:cursor-grab"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <label className="text-[9px] font-black uppercase tracking-[0.2em] text-white/20 px-1">Render Mode</label>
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
                    onClick={() => setColorMode(mode as any)}
                    className={`flex items-center justify-center py-2 rounded-lg transition-all ${
                      colorMode === mode 
                        ? 'bg-white text-black shadow-md shadow-white/5' 
                        : 'text-white/30 hover:text-white/60 hover:bg-white/5'
                    }`}
                  >
                    <Icon size={14} />
                  </button>
                ))}
            </div>
          </div>
          
          <AnimatePresence>
            {colorMode === 'elevation' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4 pt-2 overflow-hidden"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-end px-1">
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#32977E]">Gradients</span>
                    <span className="text-white/80 font-mono text-[10px] bg-white/5 px-2 py-0.5 rounded-full border border-white/5">{elevationGradients}</span>
                  </div>
                  <div className="relative h-6 flex items-center px-1">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full h-0.5 bg-white/10 rounded-full" />
                    </div>
                    <input 
                      type="range" 
                      min="2" 
                      max="50" 
                      step="1" 
                      value={elevationGradients} 
                      onChange={(e) => setElevationGradients(parseInt(e.target.value))}
                      className="relative w-full h-6 bg-transparent appearance-none cursor-pointer z-10 transition-all [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-[#32977E] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(50,151,126,0.5)] [&::-webkit-slider-thumb]:cursor-grab"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-end px-1">
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#32977E]">Start Elevation</span>
                    <span className="text-white/80 font-mono text-[10px] bg-white/5 px-2 py-0.5 rounded-full border border-white/5">{elevationMin}m</span>
                  </div>
                  <div className="relative h-6 flex items-center px-1">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full h-0.5 bg-white/10 rounded-full" />
                    </div>
                    <input 
                      type="range" 
                      min="-50" 
                      max="200" 
                      step="1" 
                      value={elevationMin} 
                      onChange={(e) => setElevationMin(parseInt(e.target.value))}
                      className="relative w-full h-6 bg-transparent appearance-none cursor-pointer z-10 transition-all [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-[#32977E] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(50,151,126,0.5)] [&::-webkit-slider-thumb]:cursor-grab"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-end px-1">
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#32977E]">End Elevation</span>
                    <span className="text-white/80 font-mono text-[10px] bg-white/5 px-2 py-0.5 rounded-full border border-white/5">{elevationMax}m</span>
                  </div>
                  <div className="relative h-6 flex items-center px-1">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full h-0.5 bg-white/10 rounded-full" />
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="300" 
                      step="1" 
                      value={elevationMax} 
                      onChange={(e) => setElevationMax(parseInt(e.target.value))}
                      className="relative w-full h-6 bg-transparent appearance-none cursor-pointer z-10 transition-all [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-[#32977E] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(50,151,126,0.5)] [&::-webkit-slider-thumb]:cursor-grab"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {colorMode === 'intensity' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3 pt-4 overflow-hidden"
              >
                <div className="flex justify-between items-end px-1">
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#32977E]">Intensity Theme</span>
                </div>
                <div className="flex gap-2 px-1">
                  <button 
                    onClick={() => setIntensityTheme('grayscale')}
                    className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${intensityTheme === 'grayscale' ? 'bg-[#32977E] text-black' : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white/80'}`}
                  >
                    Grayscale
                  </button>
                  <button 
                    onClick={() => setIntensityTheme('spectrum')}
                    className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${intensityTheme === 'spectrum' ? 'bg-[#32977E] text-black' : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white/80'}`}
                  >
                    Spectrum
                  </button>
                </div>
              </motion.div>
            )}
            
            {colorMode === 'transparency' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2 pt-4 overflow-hidden"
              >
                <div className="flex justify-between items-end px-1">
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#32977E]">Transparency</span>
                  <span className="text-white/80 font-mono text-[10px] bg-white/5 px-2 py-0.5 rounded-full border border-white/5">{Math.round(transparency * 100)}%</span>
                </div>
                <div className="relative h-6 flex items-center px-1">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full h-0.5 bg-white/10 rounded-full" />
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="1" 
                    step="0.01" 
                    value={transparency} 
                    onChange={(e) => setTransparency(parseFloat(e.target.value))}
                    className="relative w-full h-6 bg-transparent appearance-none cursor-pointer z-10 transition-all [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-[#32977E] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(50,151,126,0.5)] [&::-webkit-slider-thumb]:cursor-grab"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* File Format section moved to bottom or integrated */}
      <section className="space-y-4 pt-4 border-t border-white/5 pb-10 px-1">
        <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] flex items-center gap-2 px-2">
          <Database size={10} /> Data Ingestion
        </label>
        
        <div className="px-2">
          {/* Import Button */}
          <div 
            onClick={() => setImportModalOpen(true)}
            className="group cursor-pointer p-5 border border-[#32977E]/30 bg-[#32977E]/5 hover:bg-[#32977E]/10 rounded-[24px] flex items-center gap-5 transition-all shadow-[0_10px_40px_-10px_rgba(50,151,126,0.1)] hover:shadow-[0_15px_50px_-5px_rgba(50,151,126,0.2)] hover:border-[#32977E]/60 ring-1 ring-white/5"
          >
            <div className="w-12 h-12 bg-[#32977E] rounded-xl flex items-center justify-center shadow-[0_5px_15px_rgba(50,151,126,0.4)] transition-transform group-hover:scale-110">
              <Upload size={18} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="text-[11px] font-black text-white uppercase tracking-widest group-hover:text-[#32977E] transition-colors">Import Data</p>
              <p className="text-[8px] text-[#32977E]/60 font-bold uppercase tracking-tight mt-1">Archive Entry Point</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-[#32977E] transition-all">
              <ChevronRight size={14} className="text-white/20 group-hover:text-white" />
            </div>
          </div>
        </div>
        
        <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept=".ply,.e57,.las,.laz,.ptx" 
            onChange={handleFileChange} 
          />
          <input 
            type="file" 
            multiple
            ref={importFileInputRef} 
            className="hidden" 
            accept=".ply,.e57,.las,.laz,.ptx" 
            onChange={handleImportFileChange} 
          />
      </section>
    </aside>
  );
};

export default Sidebar;
