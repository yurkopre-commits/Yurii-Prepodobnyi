import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { PointCloudData, DatasetLayer } from '../App';

type Tool = 'orbit' | 'select' | 'distance' | 'point' | 'area' | 'rect' | 'lasso' | 'poly' | 'ortho' | 'section';

interface Viewer3DProps {
  pointCloud: PointCloudData | null;
  pointSize: number;
  colorMode: 'rgb' | 'elevation' | 'intensity' | 'transparency';
  viewMode: 'perspective' | 'orthographic' | 'panorama';
  activeTool: Tool;
  layers: DatasetLayer[];
  intensityTheme?: 'grayscale' | 'spectrum';
}

export interface Viewer3DHandle {
  getPointsInSelection: () => PointCloudData | null;
}

const Viewer3D = forwardRef<Viewer3DHandle, Viewer3DProps>(({ 
  pointCloud, 
  pointSize, 
  colorMode, 
  viewMode,
  activeTool,
  layers,
  intensityTheme = 'grayscale'
}, ref) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.Camera | null>(null);
  const perspectiveCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orthoCameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const transformControlsRef = useRef<TransformControls | null>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const selectionMeshRef = useRef<THREE.Mesh | null>(null);
  const markersRef = useRef<THREE.Group>(new THREE.Group());
  const measurementsRef = useRef<THREE.Group>(new THREE.Group());

  const [tempPoints, setTempPoints] = useState<THREE.Vector3[]>([]);
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());

  // Tool Click Handler
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const handleClick = (e: MouseEvent) => {
      if (activeTool === 'orbit' || activeTool === 'select') return;
      
      const rect = mount.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (cameraRef.current && pointsRef.current) {
        raycasterRef.current.setFromCamera({ x, y }, cameraRef.current);
        const intersects = raycasterRef.current.intersectObject(pointsRef.current);

        if (intersects.length > 0) {
          const point = intersects[0].point;
          
          if (activeTool === 'point') {
            const marker = new THREE.Mesh(
              new THREE.SphereGeometry(0.2),
              new THREE.MeshBasicMaterial({ color: 0xff0000 })
            );
            marker.position.copy(point);
            markersRef.current.add(marker);
          } else if (activeTool === 'distance' || activeTool === 'area' || activeTool === 'ortho' || activeTool === 'section') {
            setTempPoints(prev => [...prev, point]);
          }
        }
      }
    };

    mount.addEventListener('click', handleClick);
    return () => mount.removeEventListener('click', handleClick);
  }, [activeTool, pointCloud]);

  // Visualize temp points (lines)
  useEffect(() => {
    measurementsRef.current.clear();
    if (tempPoints.length > 1) {
      const geometry = new THREE.BufferGeometry().setFromPoints(tempPoints);
      const material = new THREE.LineBasicMaterial({ 
        color: activeTool === 'section' ? 0xff0000 : 0x00ff00,
        linewidth: 2
      });
      const line = new THREE.Line(geometry, material);
      measurementsRef.current.add(line);
      
      // If section, draw a horizontal plane indicator?
      if (activeTool === 'section' && tempPoints.length === 2) {
        const dir = new THREE.Vector3().subVectors(tempPoints[1], tempPoints[0]).normalize();
        const planeGeo = new THREE.PlaneGeometry(10, 5); // Width determined by setting?
        const planeMat = new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.2, side: THREE.DoubleSide });
        const plane = new THREE.Mesh(planeGeo, planeMat);
        plane.position.copy(tempPoints[0]).add(tempPoints[1]).divideScalar(2);
        plane.lookAt(tempPoints[1]);
        plane.rotateY(Math.PI / 2); // Orient plane along the line
        measurementsRef.current.add(plane);
      }
    }
    
    // Cleanup if tool changes
    return () => {
      // measurementsRef.current.clear();
    };
  }, [tempPoints, activeTool]);

  useEffect(() => {
    setTempPoints([]); // Clear points when tool changes
  }, [activeTool]);

  useImperativeHandle(ref, () => ({
    getPointsInSelection: () => {
      const selectionActive = activeTool === 'select';
      if (!pointCloud || !selectionMeshRef.current || !selectionActive) return pointCloud;

      const mesh = selectionMeshRef.current;
      mesh.updateMatrixWorld();
      
      const box = new THREE.Box3().setFromObject(mesh);
      const { points, colors, intensities, count } = pointCloud;
      
      const filteredPoints: number[] = [];
      const filteredColors: number[] = [];
      const filteredIntensities: number[] = [];

      for (let i = 0; i < count; i++) {
        const x = points[i * 3];
        const y = points[i * 3 + 1];
        const z = points[i * 3 + 2];

        if (box.containsPoint(new THREE.Vector3(x, y, z))) {
          filteredPoints.push(x, y, z);
          if (colors) filteredColors.push(colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]);
          if (intensities) filteredIntensities.push(intensities[i]);
        }
      }

      return {
        points: new Float32Array(filteredPoints),
        colors: filteredColors.length > 0 ? new Float32Array(filteredColors) : undefined,
        intensities: filteredIntensities.length > 0 ? new Float32Array(filteredIntensities) : undefined,
        count: filteredPoints.length / 3
      };
    }
  }));

  useEffect(() => {
    if (!mountRef.current) return;

    // SCENE
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000); 
    sceneRef.current = scene;

    // Groups
    scene.add(markersRef.current);
    scene.add(measurementsRef.current);

    // CAMERAS
    const aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
    const perspectiveCamera = new THREE.PerspectiveCamera(45, aspect, 0.1, 10000);
    perspectiveCamera.position.set(50, 50, 50);
    perspectiveCameraRef.current = perspectiveCamera;

    const frustumSize = 100;
    const orthoCamera = new THREE.OrthographicCamera(
      frustumSize * aspect / -2,
      frustumSize * aspect / 2,
      frustumSize / 2,
      frustumSize / -2,
      0.1,
      10000
    );
    orthoCamera.position.set(50, 50, 50);
    orthoCameraRef.current = orthoCamera;

    cameraRef.current = perspectiveCamera;

    // RENDERER
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: true,
      powerPreference: 'high-performance' 
    });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    
    // Clear any existing children to prevent double-rendering in development/strict mode
    mountRef.current.innerHTML = '';
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // CONTROLS
    const controls = new OrbitControls(cameraRef.current!, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    // TRANSFORM CONTROLS
    const transformControls = new TransformControls(cameraRef.current!, renderer.domElement);
    transformControls.addEventListener('dragging-changed', (event) => {
      controls.enabled = !event.value;
    });
    scene.add(transformControls as any);
    transformControlsRef.current = transformControls;

    // Selection Box Mesh
    const selectionGeo = new THREE.BoxGeometry(10, 10, 10);
    const selectionMat = new THREE.MeshBasicMaterial({ 
      color: 0x6366f1, 
      transparent: true, 
      opacity: 0.1,
      wireframe: true 
    });
    const selectionMesh = new THREE.Mesh(selectionGeo, selectionMat);
    selectionMesh.visible = false;
    scene.add(selectionMesh);
    selectionMeshRef.current = selectionMesh;

    // LIGHTS
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1.2);
    mainLight.position.set(100, 100, 100);
    scene.add(mainLight);

    const backLight = new THREE.DirectionalLight(0xffffff, 0.5);
    backLight.position.set(-100, 50, -100);
    scene.add(backLight);

    // GRID
    const grid = new THREE.GridHelper(200, 40, 0x333333, 0x1a1a1a);
    scene.add(grid);

    // ANIMATION LOOP
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (controlsRef.current) controls.update();
      if (sceneRef.current && cameraRef.current && rendererRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    // RESIZE HANDLER
    const handleResize = () => {
      if (!mountRef.current || !rendererRef.current) return;
      const width = mountRef.current.clientWidth;
      const height = mountRef.current.clientHeight;
      const aspect = width / height;

      if (perspectiveCameraRef.current) {
        perspectiveCameraRef.current.aspect = aspect;
        perspectiveCameraRef.current.updateProjectionMatrix();
      }

      if (orthoCameraRef.current) {
        const frustumSize = 100;
        orthoCameraRef.current.left = frustumSize * aspect / -2;
        orthoCameraRef.current.right = frustumSize * aspect / 2;
        orthoCameraRef.current.top = frustumSize / 2;
        orthoCameraRef.current.bottom = frustumSize / -2;
        orthoCameraRef.current.updateProjectionMatrix();
      }

      rendererRef.current.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      perspectiveCameraRef.current = null;
      orthoCameraRef.current = null;
      controlsRef.current = null;
      transformControlsRef.current = null;
    };
  }, []);

  // Handle View Mode Switch
  useEffect(() => {
    if (!perspectiveCameraRef.current || !orthoCameraRef.current || !controlsRef.current || !transformControlsRef.current) return;

    let newCamera: THREE.Camera;
    
    if (viewMode === 'orthographic') {
      newCamera = orthoCameraRef.current;
    } else if (viewMode === 'panorama') {
      // Panorama is just high-FOV perspective
      newCamera = perspectiveCameraRef.current;
      perspectiveCameraRef.current.fov = 110;
      perspectiveCameraRef.current.updateProjectionMatrix();
    } else {
      newCamera = perspectiveCameraRef.current;
      perspectiveCameraRef.current.fov = 45;
      perspectiveCameraRef.current.updateProjectionMatrix();
    }
    
    // Sync positions
    if (cameraRef.current) {
      newCamera.position.copy(cameraRef.current.position);
    }
    
    cameraRef.current = newCamera;
    controlsRef.current.object = newCamera;
    transformControlsRef.current.camera = newCamera as THREE.PerspectiveCamera; // Type cast common interface
    controlsRef.current.update();
  }, [viewMode]);

  // Handle Tools State
  useEffect(() => {
    const selectionActive = activeTool === 'select';
    if (transformControlsRef.current && selectionMeshRef.current) {
      if (selectionActive) {
        selectionMeshRef.current.visible = true;
        transformControlsRef.current.attach(selectionMeshRef.current);
      } else {
        selectionMeshRef.current.visible = false;
        transformControlsRef.current.detach();
      }
    }

    if (controlsRef.current) {
       controlsRef.current.enabled = activeTool === 'orbit';
    }

    if (mountRef.current) {
       if (activeTool === 'point') mountRef.current.style.cursor = 'crosshair';
       else if (activeTool === 'distance') mountRef.current.style.cursor = 'cell';
       else if (activeTool === 'area') mountRef.current.style.cursor = 'crosshair';
       else if (activeTool === 'select' || activeTool === 'rect') mountRef.current.style.cursor = 'move';
       else if (activeTool === 'lasso' || activeTool === 'poly') mountRef.current.style.cursor = 'crosshair';
       else mountRef.current.style.cursor = 'default';
    }
  }, [activeTool]);

  // Material Update (Points)
  useEffect(() => {
    if (pointsRef.current) {
      const material = pointsRef.current.material as THREE.PointsMaterial;
      material.size = pointSize;
      
      const isTransparencyMode = colorMode === 'transparency';
      material.opacity = isTransparencyMode ? 0.15 : 0.9;
      material.depthWrite = !isTransparencyMode;
      material.blending = isTransparencyMode ? THREE.AdditiveBlending : THREE.NormalBlending;
      material.needsUpdate = true;
    }
  }, [pointSize, colorMode]);

  // Update Point Cloud Colors when theme/mode changes
  useEffect(() => {
    if (!pointsRef.current || !pointCloud) return;

    const geometry = pointsRef.current.geometry;
    const colors = new Float32Array(pointCloud.count * 3);
    
    // Use stored bounds or compute once
    geometry.computeBoundingBox();
    const bbox = geometry.boundingBox!;
    const minY = bbox.min.y;
    const maxY = bbox.max.y;
    const rangeY = maxY - minY || 1;

    // Palettes
    const elevationPalette = [[0.1, 0.2, 0.8], [0.0, 0.7, 1.0], [0.0, 0.9, 0.3], [0.9, 0.9, 0.1], [1.0, 0.5, 0.0], [0.9, 0.1, 0.1], [0.6, 0.1, 0.6]];
    const rgbPalette = [[0.9, 0.9, 0.85], [0.83, 0.68, 0.21], [0.25, 0.25, 0.28], [0.74, 0.56, 0.56]];
    const spectrumPalette = [[0.0, 0.0, 1.0], [0.0, 1.0, 1.0], [0.0, 1.0, 0.0], [1.0, 1.0, 0.0], [1.0, 0.0, 0.0]];

    for (let i = 0; i < pointCloud.count; i++) {
        if (colorMode === 'rgb' && pointCloud.colors) {
          colors[i * 3] = pointCloud.colors[i * 3];
          colors[i * 3 + 1] = pointCloud.colors[i * 3 + 1];
          colors[i * 3 + 2] = pointCloud.colors[i * 3 + 2];
        } else if (colorMode === 'elevation') {
          const y = pointCloud.points[i * 3 + 1];
          const t = (y - minY) / rangeY;
          const colorIdx = Math.min(6, Math.floor(t * 7));
          const color = elevationPalette[colorIdx];
          colors[i * 3] = color[0];
          colors[i * 3 + 1] = color[1];
          colors[i * 3 + 2] = color[2];
        } else if (colorMode === 'rgb') {
          const x = pointCloud.points[i * 3];
          const y = pointCloud.points[i * 3 + 1];
          const z = pointCloud.points[i * 3 + 2];
          const spatialHash = Math.abs(Math.floor(x * 0.2) + Math.floor(z * 0.2) + Math.floor(y * 0.1));
          const color = rgbPalette[spatialHash % 4];
          colors[i * 3] = color[0];
          colors[i * 3 + 1] = color[1];
          colors[i * 3 + 2] = color[2];
        } else if (colorMode === 'intensity' && intensityTheme === 'spectrum') {
          const intensity = pointCloud.intensities ? pointCloud.intensities[i] : 0.8;
          const color = spectrumPalette[Math.min(4, Math.max(0, Math.floor(intensity * 5)))];
          colors[i * 3] = color[0];
          colors[i * 3 + 1] = color[1];
          colors[i * 3 + 2] = color[2];
        } else {
          const intensity = pointCloud.intensities ? pointCloud.intensities[i] : 0.8;
          colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = intensity;
        }
    }

    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    (pointsRef.current.material as THREE.PointsMaterial).needsUpdate = true;

  }, [colorMode, intensityTheme, pointCloud]);

  // Update Geometry (Positions)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !pointCloud) {
       if (pointsRef.current) {
         scene.remove(pointsRef.current);
         pointsRef.current.geometry.dispose();
         (pointsRef.current.material as THREE.Material).dispose();
         pointsRef.current = null;
       }
       return;
    }

    if (pointsRef.current) {
      scene.remove(pointsRef.current);
      pointsRef.current.geometry.dispose();
      // Reuse material if possible, or dispose
      (pointsRef.current.material as THREE.Material).dispose();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pointCloud.points, 3));
    
    // Initial colors (will be updated by the other effect immediately)
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pointCloud.count * 3), 3));

    const material = new THREE.PointsMaterial({
      size: pointSize,
      vertexColors: true,
      sizeAttenuation: true,
      transparent: true,
      opacity: colorMode === 'transparency' ? 0.15 : 0.9,
      depthWrite: colorMode !== 'transparency',
      blending: colorMode === 'transparency' ? THREE.AdditiveBlending : THREE.NormalBlending
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);
    pointsRef.current = points;

    // Focus camera
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    const center = new THREE.Vector3();
    box.getCenter(center);
    
    if (selectionMeshRef.current) {
      selectionMeshRef.current.position.copy(center);
      const size = new THREE.Vector3();
      box.getSize(size);
      selectionMeshRef.current.scale.set(size.x * 0.2, size.y * 0.2, size.z * 0.2);
    }

    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    
    if (controlsRef.current && cameraRef.current) {
      controlsRef.current.target.copy(center);
      cameraRef.current.position.set(center.x + maxDim, center.y + maxDim, center.z + maxDim);
      controlsRef.current.update();
    }
  }, [pointCloud]);

  return (
    <div ref={mountRef} className="w-full h-full cursor-crosshair" />
  );
});

export default Viewer3D;
