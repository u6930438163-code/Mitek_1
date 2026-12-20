import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Grid3X3,
  Layers,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { LambdaOsState } from '../core/lambdaOsEngine';

interface LambdaOsViewport3DProps {
  lambdaOs: LambdaOsState;
  compact?: boolean;
}

type CameraPresetId = 'overview' | 'signal' | 'kernel' | 'shadow' | 'top';

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { label: 'Całość', pos: [4.6, 2.55, 5.2], target: [0, 0.05, 0] },
  signal: { label: 'Sygnał λ', pos: [5.4, 0.9, 2.2], target: [0, 0.1, 0] },
  kernel: { label: 'Jądro OS', pos: [2.4, 2.1, 3.6], target: [0, 0.0, 0] },
  shadow: { label: 'Rdzeń Shadow', pos: [1.8, 0.65, 2.45], target: [0, 0.05, 0] },
  top: { label: 'Z góry', pos: [0.01, 6.8, 0.9], target: [0, 0, 0] },
};

function createDialCanvasTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#18202c';
    ctx.fillRect(0, 0, size, size);

    // Subtle brushed horizontal grain
    for (let y = 0; y < size; y += 2) {
      const alpha = (y % 4 === 0 ? 0.05 : 0.025);
      ctx.fillStyle = `rgba(180, 210, 240, ${alpha})`;
      ctx.fillRect(0, y, size, 1);
    }

    // Calibrated precision ticks along U axis
    for (let i = 0; i < 64; i++) {
      const x = (i / 64) * size;
      const major = i % 8 === 0;
      ctx.fillStyle = major ? 'rgba(56, 189, 248, 0.85)' : 'rgba(148, 163, 184, 0.35)';
      ctx.fillRect(x, major ? 120 : 175, major ? 3 : 1.5, major ? 110 : 50);
      ctx.fillRect(x, major ? 282 : 288, major ? 3 : 1.5, major ? 110 : 50);
    }

    // Center bus track
    ctx.fillStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.fillRect(0, 250, size, 12);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.needsUpdate = true;
  return tex;
}

function createStageGridTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, size / 2);
    grad.addColorStop(0, '#101826');
    grad.addColorStop(0.65, '#090d14');
    grad.addColorStop(1, '#06090f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Concentric calibration rings
    const radii = [56, 108, 160, 212, 244];
    radii.forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = idx === 2 ? 'rgba(34, 211, 238, 0.36)' : 'rgba(100, 116, 139, 0.22)';
      ctx.lineWidth = idx === 2 ? 2 : 1;
      ctx.stroke();
    });

    // Radial spokes
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
      ctx.lineTo(cx + Math.cos(a) * 246, cy + Math.sin(a) * 246);
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(71, 85, 105, 0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLambdaEmblemGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Precision geometric Lambda (λ) profile centered near (0, 0)
  shape.moveTo(-0.46, -0.58);
  shape.lineTo(-0.26, -0.58);
  shape.lineTo(0.02, 0.08);
  shape.lineTo(0.24, -0.58);
  shape.lineTo(0.47, -0.58);
  shape.lineTo(0.06, 0.54);
  shape.lineTo(-0.18, 0.54);
  shape.lineTo(-0.24, 0.37);
  shape.lineTo(-0.04, 0.37);
  shape.lineTo(-0.46, -0.58);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

function createHelicalConduitCurve(phaseAngle: number, radius: number, verticalAmp: number): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const steps = 48;
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const r = radius + Math.sin(t * 3 + phaseAngle) * 0.16;
    const x = Math.cos(t + phaseAngle) * r;
    const z = Math.sin(t + phaseAngle) * r;
    const y = Math.cos(t * 2 + phaseAngle) * verticalAmp;
    pts.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
}

export const LambdaOsViewport3D: React.FC<LambdaOsViewport3DProps> = ({ lambdaOs, compact = false }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(false);
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [rendererBadge, setRendererBadge] = useState<string>('WebGL2 PBR');

  // Mutable live refs read by the animation loop without rebuilding the WebGL scene
  const livePropsRef = useRef({
    threatLevel: lambdaOs.security.threatLevel,
    modulationMode: lambdaOs.signal.modulationMode,
    frequencyThz: lambdaOs.signal.frequencyThz,
    binaryFrame: lambdaOs.signal.binaryFrame,
    voltageMv: lambdaOs.signal.voltageMv,
    explodeFactor,
    wireframeMode,
    autoRotate,
  });

  livePropsRef.current = {
    threatLevel: lambdaOs.security.threatLevel,
    modulationMode: lambdaOs.signal.modulationMode,
    frequencyThz: lambdaOs.signal.frequencyThz,
    binaryFrame: lambdaOs.signal.binaryFrame,
    voltageMv: lambdaOs.signal.voltageMv,
    explodeFactor,
    wireframeMode,
    autoRotate,
  };

  const cameraGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.overview.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.overview.target),
  });

  const handleSelectPreset = (presetId: CameraPresetId) => {
    setActivePreset(presetId);
    const preset = CAMERA_PRESETS[presetId];
    cameraGoalRef.current.pos.set(...preset.pos);
    cameraGoalRef.current.target.set(...preset.target);
    cameraGoalRef.current.active = true;
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('Silnik WebGL2 jest niedostępny w tej przeglądarce.');
      return;
    }

    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|angle.*swiftshader|microsoft basic render/i.test(
      rendererStr
    );
    setRendererBadge(isSoftwareGl ? 'WebGL2 · Software Safe' : 'WebGL2 · GPU PBR');

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 260);
    renderer.setSize(initW, initH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError('Utracono kontekst WebGL2 — trwa próba odtworzenia.');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Scene & PMREM RoomEnvironment
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06090f);
    scene.fog = new THREE.FogExp2(0x06090f, 0.036);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.88;

    // Camera & OrbitControls (adaptive FOV for narrow portrait viewports)
    const initAspect = initW / initH;
    const camera = new THREE.PerspectiveCamera(initAspect < 1 ? 56 : 42, initAspect, 0.1, 60);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(...CAMERA_PRESETS.overview.target);
    const onControlStart = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Balanced 3-Point Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0x8ec5ff, 0x161d2b, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1de, 2.2);
    keyLight.position.set(5.5, 7.5, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -4.5;
      keyLight.shadow.camera.right = 4.5;
      keyLight.shadow.camera.top = 4.5;
      keyLight.shadow.camera.bottom = -4.5;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.9);
    rimLight.position.set(-5.2, 3.4, -5.0);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0x38bdf8, 2.6, 8.5, 2);
    coreLight.position.set(0, 0.1, 0);
    scene.add(coreLight);

    // Textures
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const dialTex = createDialCanvasTexture();
    dialTex.anisotropy = maxAniso;
    const stageTex = createStageGridTexture();
    stageTex.anisotropy = maxAniso;
    const shadowTex = createContactShadowTexture();

    // Grounded Technical Stage Platform
    const stageGroup = new THREE.Group();
    stageGroup.position.y = -2.05;
    scene.add(stageGroup);

    const stageDiscGeo = new THREE.CylinderGeometry(3.75, 4.05, 0.14, 64);
    const stageDiscMat = new THREE.MeshStandardMaterial({
      map: stageTex,
      roughness: 0.62,
      metalness: 0.42,
    });
    const stageDisc = new THREE.Mesh(stageDiscGeo, stageDiscMat);
    stageDisc.receiveShadow = !isSoftwareGl;
    stageGroup.add(stageDisc);

    const stageBezelGeo = new THREE.TorusGeometry(3.76, 0.045, 16, 72);
    const stageBezelMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.3,
      metalness: 0.88,
    });
    const stageBezel = new THREE.Mesh(stageBezelGeo, stageBezelMat);
    stageBezel.rotation.x = Math.PI / 2;
    stageBezel.position.y = 0.06;
    stageGroup.add(stageBezel);

    const contactShadowGeo = new THREE.PlaneGeometry(4.4, 4.4);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.085;
    stageGroup.add(contactShadow);

    // Master Tri-Fusion Assembly
    const rootAssembly = new THREE.Group();
    rootAssembly.position.y = 0.12;
    scene.add(rootAssembly);

    // =========================================================================
    // LAYER 1: Binary-Electric Signal Ring (Outer Stator + Coils + Helical Buses)
    // =========================================================================
    const signalGroup = new THREE.Group();
    rootAssembly.add(signalGroup);

    const titaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0x222c3c,
      metalness: 0.88,
      roughness: 0.28,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    });

    const copperMat = new THREE.MeshPhysicalMaterial({
      color: 0xc98449,
      metalness: 0.92,
      roughness: 0.24,
      anisotropy: 0.65,
    });

    const statorRingGeo = new THREE.TorusGeometry(2.38, 0.085, 20, 72);
    const statorRing = new THREE.Mesh(statorRingGeo, titaniumMat);
    statorRing.rotation.x = Math.PI / 2;
    statorRing.castShadow = !isSoftwareGl;
    signalGroup.add(statorRing);

    const coilTopGeo = new THREE.TorusGeometry(2.26, 0.032, 14, 64);
    const coilTop = new THREE.Mesh(coilTopGeo, copperMat);
    coilTop.rotation.x = Math.PI / 2;
    coilTop.position.y = 0.14;
    signalGroup.add(coilTop);

    const coilBot = new THREE.Mesh(coilTopGeo, copperMat);
    coilBot.rotation.x = Math.PI / 2;
    coilBot.position.y = -0.14;
    signalGroup.add(coilBot);

    // 24 Machined Radial Fins (InstancedMesh)
    const finGeo = new THREE.BoxGeometry(0.14, 0.34, 0.075);
    const finInst = new THREE.InstancedMesh(finGeo, titaniumMat, 24);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      dummy.position.set(Math.cos(angle) * 2.52, 0, Math.sin(angle) * 2.52);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.set(1, i % 4 === 0 ? 1.32 : 0.92, 1);
      dummy.updateMatrix();
      finInst.setMatrixAt(i, dummy.matrix);
    }
    finInst.instanceMatrix.needsUpdate = true;
    signalGroup.add(finInst);

    // 3 Helical Binary-Electric Signal Bus Conduits
    const conduitCurves = [
      createHelicalConduitCurve(0, 2.02, 0.42),
      createHelicalConduitCurve((Math.PI * 2) / 3, 2.02, 0.42),
      createHelicalConduitCurve((Math.PI * 4) / 3, 2.02, 0.42),
    ];
    const conduitMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0891b2,
      emissiveIntensity: 0.72,
      roughness: 0.25,
      metalness: 0.6,
    });
    const conduitGeos: THREE.TubeGeometry[] = [];
    conduitCurves.forEach((curve) => {
      const tubeGeo = new THREE.TubeGeometry(curve, 72, 0.022, 8, true);
      conduitGeos.push(tubeGeo);
      const tubeMesh = new THREE.Mesh(tubeGeo, conduitMat);
      signalGroup.add(tubeMesh);
    });

    // 96 Orbiting Binary-Electric Pulses (InstancedMesh)
    const PULSE_COUNT = 96;
    const pulseGeo = new THREE.BoxGeometry(0.055, 0.055, 0.13);
    const pulseMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.75,
      roughness: 0.2,
      metalness: 0.2,
    });
    const pulseInst = new THREE.InstancedMesh(pulseGeo, pulseMat, PULSE_COUNT);
    signalGroup.add(pulseInst);

    // =========================================================================
    // LAYER 2: Lambda OS Kernel Gyroscope (Gimbal Rings + 8 Migrated Modules)
    // =========================================================================
    const kernelGroup = new THREE.Group();
    rootAssembly.add(kernelGroup);

    const gimbalMat = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      map: dialTex,
      metalness: 0.82,
      roughness: 0.3,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
    });

    const gimbalOuterGeo = new THREE.TorusGeometry(1.52, 0.075, 20, 64);
    const gimbalOuter = new THREE.Mesh(gimbalOuterGeo, gimbalMat);
    gimbalOuter.castShadow = !isSoftwareGl;
    kernelGroup.add(gimbalOuter);

    const gimbalInnerGeo = new THREE.TorusGeometry(1.26, 0.052, 18, 56);
    const gimbalInner = new THREE.Mesh(gimbalInnerGeo, titaniumMat);
    gimbalInner.rotation.y = Math.PI / 2;
    kernelGroup.add(gimbalInner);

    // 8 Migrated Subsystem Blades orbiting the OS Kernel
    const moduleGeo = new THREE.BoxGeometry(0.24, 0.11, 0.36);
    const moduleMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.55,
      metalness: 0.72,
      roughness: 0.26,
      clearcoat: 0.5,
    });
    const moduleInst = new THREE.InstancedMesh(moduleGeo, moduleMat, 8);
    kernelGroup.add(moduleInst);

    // =========================================================================
    // LAYER 3: Shadow AI Neural Core (Sculpted 3D Lambda + Optical Crystal + Lattice)
    // =========================================================================
    const shadowGroup = new THREE.Group();
    rootAssembly.add(shadowGroup);

    const lambdaGeo = createLambdaEmblemGeometry();
    const lambdaMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.4,
      metalness: 0.65,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    const lambdaMesh = new THREE.Mesh(lambdaGeo, lambdaMat);
    lambdaMesh.castShadow = !isSoftwareGl;
    shadowGroup.add(lambdaMesh);

    const crystalGeo = new THREE.OctahedronGeometry(0.92, 1);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      metalness: 0.06,
      roughness: 0.1,
      ior: 1.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.86,
      thickness: 0.45,
      transparent: true,
      opacity: isSoftwareGl ? 0.22 : 0.96,
      depthWrite: !isSoftwareGl,
    });
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    shadowGroup.add(crystalMesh);

    const crystalEdgesGeo = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.95, 0));
    const crystalEdgesMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
    });
    const crystalEdges = new THREE.LineSegments(crystalEdgesGeo, crystalEdgesMat);
    shadowGroup.add(crystalEdges);

    // 36 Synaptic Resonance Nodes around Shadow Core
    const SYNAPSE_COUNT = 36;
    const synapseGeo = new THREE.IcosahedronGeometry(0.032, 0);
    const synapseMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.3,
    });
    const synapseInst = new THREE.InstancedMesh(synapseGeo, synapseMat, SYNAPSE_COUNT);
    shadowGroup.add(synapseInst);

    // =========================================================================
    // LAYER 4: EARTH BINARY-ELECTRIC SPHERICAL MESH (16 Nodes -> 0D(0,0,0) Point)
    // =========================================================================
    const earthMeshGroup = new THREE.Group();
    rootAssembly.add(earthMeshGroup);

    const earthSphereGeo = new THREE.IcosahedronGeometry(3.04, 2);
    const earthSphereEdgesGeo = new THREE.EdgesGeometry(earthSphereGeo);
    const earthSphereMat = new THREE.LineBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.16,
    });
    const earthSphereLines = new THREE.LineSegments(earthSphereEdgesGeo, earthSphereMat);
    earthMeshGroup.add(earthSphereLines);

    const EARTH_NODE_COUNT = 16;
    const earthNodeGeo = new THREE.OctahedronGeometry(0.058, 0);
    const earthNodeMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.5,
      roughness: 0.25,
      metalness: 0.4,
    });
    const earthNodeInst = new THREE.InstancedMesh(earthNodeGeo, earthNodeMat, EARTH_NODE_COUNT);
    const convergencePositions = new Float32Array(EARTH_NODE_COUNT * 2 * 3);
    for (let i = 0; i < EARTH_NODE_COUNT; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / EARTH_NODE_COUNT);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 3.04;
      const nx = r * Math.sin(phi) * Math.cos(theta);
      const ny = r * Math.cos(phi);
      const nz = r * Math.sin(phi) * Math.sin(theta);
      dummy.position.set(nx, ny, nz);
      dummy.rotation.set(phi, theta, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      earthNodeInst.setMatrixAt(i, dummy.matrix);
      // Radial convergence ray from Earth sphere node straight into 0D(0,0,0) singularity
      convergencePositions[i * 6] = nx;
      convergencePositions[i * 6 + 1] = ny;
      convergencePositions[i * 6 + 2] = nz;
      convergencePositions[i * 6 + 3] = 0;
      convergencePositions[i * 6 + 4] = 0;
      convergencePositions[i * 6 + 5] = 0;
    }
    earthNodeInst.instanceMatrix.needsUpdate = true;
    earthMeshGroup.add(earthNodeInst);

    const convergenceGeo = new THREE.BufferGeometry();
    convergenceGeo.setAttribute('position', new THREE.BufferAttribute(convergencePositions, 3));
    const convergenceMat = new THREE.LineBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.22,
    });
    const convergenceRays = new THREE.LineSegments(convergenceGeo, convergenceMat);
    earthMeshGroup.add(convergenceRays);

    // =========================================================================
    // DEFENSIVE FORTRESS SHIELD (Activates on INTRUDER_ALERT / SEALED_LOCKDOWN)
    // =========================================================================
    const shieldGeo = new THREE.IcosahedronGeometry(2.85, 2);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      wireframe: true,
      transparent: true,
      opacity: 0.0,
    });
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    shieldMesh.visible = false;
    rootAssembly.add(shieldMesh);

    // Hoisted reusable vectors & colors (zero GC inside animation loop)
    const tmpPos = new THREE.Vector3();
    const tmpTangent = new THREE.Vector3();
    const tmpLook = new THREE.Vector3();
    const targetAccent = new THREE.Color(0x22d3ee);
    const targetEmissive = new THREE.Color(0x0891b2);
    const currentAccent = new THREE.Color(0x22d3ee);
    const currentEmissive = new THREE.Color(0x0891b2);

    const wireframeTargets: THREE.MeshStandardMaterial[] = [
      titaniumMat,
      copperMat,
      conduitMat,
      gimbalMat,
      moduleMat,
      lambdaMat,
    ];

    // ResizeObserver for crisp viewport fit & immediate synchronous redraw (prevents blank frame after resize)
    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 220);
      const nextAspect = w / h;
      camera.aspect = nextAspect;
      camera.fov = nextAspect < 1 ? 56 : 42;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      controls.update();
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    let elapsed = 0;
    let lastTs = performance.now();
    let currentExplode = 0;
    let currentShieldOpacity = 0;
    let frameHandle: number | null = null;
    let timerHandle: number | null = null;

    // Software WebGL fence-sync helper (keeps CPU/SwiftShader responsive)
    const afterDraw = (onReady: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl) {
        frameHandle = requestAnimationFrame(onReady);
        return;
      }
      const gl2 = gl as WebGL2RenderingContext;
      if (typeof gl2.fenceSync === 'function') {
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl2.flush();
          const poll = () => {
            if (disposed) {
              gl2.deleteSync(sync);
              return;
            }
            const status = gl2.clientWaitSync(sync, 0, 0);
            if (status === gl2.TIMEOUT_EXPIRED) {
              timerHandle = window.setTimeout(poll, 16);
              return;
            }
            gl2.deleteSync(sync);
            timerHandle = window.setTimeout(onReady, 80);
          };
          timerHandle = window.setTimeout(poll, 16);
          return;
        }
      }
      timerHandle = window.setTimeout(onReady, 90);
    };

    const tick = () => {
      if (disposed || document.hidden) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const props = livePropsRef.current;
      const isLockdown =
        props.threatLevel === 'SEALED_LOCKDOWN' || props.threatLevel === 'INTRUDER_ALERT';
      const isElevated = props.threatLevel === 'ELEVATED';

      // Target semantic palette
      if (isLockdown) {
        targetAccent.setHex(0xf43f5e);
        targetEmissive.setHex(0xe11d48);
      } else if (isElevated) {
        targetAccent.setHex(0xf59e0b);
        targetEmissive.setHex(0xd97706);
      } else {
        targetAccent.setHex(0x22d3ee);
        targetEmissive.setHex(0x0891b2);
      }

      const colorDamp = 1 - Math.exp(-5 * dt);
      currentAccent.lerp(targetAccent, colorDamp);
      currentEmissive.lerp(targetEmissive, colorDamp);

      rimLight.color.copy(currentAccent);
      coreLight.color.copy(currentAccent);
      conduitMat.color.copy(currentAccent);
      conduitMat.emissive.copy(currentEmissive);
      pulseMat.color.copy(currentAccent);
      pulseMat.emissive.copy(currentAccent);
      lambdaMat.emissive.copy(currentAccent);
      crystalEdgesMat.color.copy(currentAccent);
      moduleMat.color.copy(currentAccent);

      for (let i = 0; i < wireframeTargets.length; i++) {
        wireframeTargets[i].wireframe = props.wireframeMode;
      }

      // Smooth Exploded-View Layer Separation
      currentExplode = THREE.MathUtils.damp(currentExplode, props.explodeFactor, 6, dt);
      signalGroup.position.y = -currentExplode * 1.05;
      kernelGroup.position.y = currentExplode * 0.05;
      shadowGroup.position.y = currentExplode * 1.15;

      // Speed driven by live binary-electric frequency
      const freqFactor = THREE.MathUtils.clamp(props.frequencyThz / 4.82, 0.45, 2.4);
      const speedMult = props.autoRotate ? freqFactor : 0.12;

      // Layer motions
      earthMeshGroup.rotation.y += dt * 0.065 * speedMult;
      earthMeshGroup.rotation.z = Math.sin(elapsed * 0.25) * 0.08;
      earthSphereMat.color.copy(currentAccent);
      earthSphereMat.opacity = isLockdown ? 0.28 : 0.16;
      convergenceMat.opacity = 0.16 + 0.09 * Math.sin(elapsed * 2.2);
      signalGroup.rotation.y += dt * 0.24 * speedMult;
      gimbalOuter.rotation.x += dt * 0.34 * speedMult;
      gimbalOuter.rotation.y -= dt * 0.22 * speedMult;
      gimbalInner.rotation.z += dt * 0.42 * speedMult;
      gimbalInner.rotation.x -= dt * 0.18 * speedMult;

      lambdaMesh.rotation.y += dt * 0.55 * speedMult;
      lambdaMesh.position.y = Math.sin(elapsed * 1.9) * 0.055;
      crystalMesh.rotation.y -= dt * 0.28 * speedMult;
      crystalMesh.rotation.z = Math.sin(elapsed * 0.8) * 0.16;
      crystalEdges.rotation.copy(crystalMesh.rotation);

      // Animate 8 Migrated Subsystem Modules around Kernel
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + elapsed * 0.38 * speedMult;
        const r = 1.66 + currentExplode * 0.22;
        dummy.position.set(
          Math.cos(a) * r,
          Math.sin(a * 2 + elapsed) * 0.16,
          Math.sin(a) * r
        );
        dummy.rotation.set(0.25 * Math.sin(a), -a, 0.15);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        moduleInst.setMatrixAt(i, dummy.matrix);
      }
      moduleInst.instanceMatrix.needsUpdate = true;

      // Animate 96 Binary-Electric Pulses along the 3 helical bus conduits
      const frameBits = props.binaryFrame || '1011010011001011';
      const frameLen = frameBits.length;
      for (let i = 0; i < PULSE_COUNT; i++) {
        const curveIdx = i % 3;
        const curve = conduitCurves[curveIdx];
        const u = ((i / PULSE_COUNT) + elapsed * 0.11 * speedMult * (curveIdx === 1 ? -1 : 1)) % 1;
        const uNorm = u < 0 ? u + 1 : u;
        curve.getPointAt(uNorm, tmpPos);
        curve.getTangentAt(uNorm, tmpTangent);
        const bitOn = frameBits[i % frameLen] === '1';
        dummy.position.copy(tmpPos);
        tmpLook.copy(tmpPos).add(tmpTangent);
        dummy.lookAt(tmpLook);
        const s = bitOn ? 1.25 : 0.55;
        dummy.scale.set(s * 0.85, s * 0.85, bitOn ? 1.6 : 0.65);
        dummy.updateMatrix();
        pulseInst.setMatrixAt(i, dummy.matrix);
      }
      pulseInst.instanceMatrix.needsUpdate = true;

      // Animate 36 Synaptic Resonance Nodes around Shadow Core
      for (let i = 0; i < SYNAPSE_COUNT; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / SYNAPSE_COUNT);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + elapsed * 0.5 * speedMult;
        const r = 1.08 + Math.sin(elapsed * 2.1 + i * 0.7) * 0.05;
        dummy.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi),
          r * Math.sin(phi) * Math.sin(theta)
        );
        dummy.rotation.set(elapsed, theta, 0);
        const pulseScale = 0.85 + 0.35 * Math.sin(elapsed * 3.0 + i);
        dummy.scale.setScalar(pulseScale);
        dummy.updateMatrix();
        synapseInst.setMatrixAt(i, dummy.matrix);
      }
      synapseInst.instanceMatrix.needsUpdate = true;

      // Defensive Fortress Shield transition
      const desiredShieldOpacity = isLockdown ? 0.32 : isElevated ? 0.1 : 0.0;
      currentShieldOpacity = THREE.MathUtils.damp(currentShieldOpacity, desiredShieldOpacity, 4.5, dt);
      shieldMesh.visible = currentShieldOpacity > 0.01;
      if (shieldMesh.visible) {
        shieldMat.opacity = currentShieldOpacity;
        shieldMat.color.copy(currentAccent);
        shieldMesh.rotation.y += dt * 0.16;
        shieldMesh.rotation.x -= dt * 0.08;
      }

      // Smooth Camera Preset Transition
      if (cameraGoalRef.current.active) {
        const camDamp = 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(cameraGoalRef.current.pos, camDamp);
        controls.target.lerp(cameraGoalRef.current.target, camDamp);
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.03 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.03
        ) {
          cameraGoalRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      afterDraw(tick);
    };

    const onVisibilityChange = () => {
      if (disposed) return;
      if (document.hidden) {
        if (frameHandle !== null) {
          cancelAnimationFrame(frameHandle);
          frameHandle = null;
        }
        if (timerHandle !== null) {
          clearTimeout(timerHandle);
          timerHandle = null;
        }
      } else {
        lastTs = performance.now();
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (!document.hidden) {
      tick();
    }

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (frameHandle !== null) cancelAnimationFrame(frameHandle);
      if (timerHandle !== null) clearTimeout(timerHandle);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      // Dispose all GPU resources cleanly
      stageDiscGeo.dispose();
      stageDiscMat.dispose();
      stageBezelGeo.dispose();
      stageBezelMat.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      statorRingGeo.dispose();
      coilTopGeo.dispose();
      finGeo.dispose();
      conduitGeos.forEach((g) => g.dispose());
      pulseGeo.dispose();
      gimbalOuterGeo.dispose();
      gimbalInnerGeo.dispose();
      moduleGeo.dispose();
      lambdaGeo.dispose();
      crystalGeo.dispose();
      crystalEdgesGeo.dispose();
      synapseGeo.dispose();
      earthSphereGeo.dispose();
      earthSphereEdgesGeo.dispose();
      earthNodeGeo.dispose();
      convergenceGeo.dispose();
      shieldGeo.dispose();

      titaniumMat.dispose();
      copperMat.dispose();
      conduitMat.dispose();
      pulseMat.dispose();
      gimbalMat.dispose();
      moduleMat.dispose();
      lambdaMat.dispose();
      crystalMat.dispose();
      crystalEdgesMat.dispose();
      synapseMat.dispose();
      earthSphereMat.dispose();
      earthNodeMat.dispose();
      convergenceMat.dispose();
      shieldMat.dispose();

      dialTex.dispose();
      stageTex.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  const threatColor =
    lambdaOs.security.threatLevel === 'SEALED_LOCKDOWN' ||
    lambdaOs.security.threatLevel === 'INTRUDER_ALERT'
      ? 'text-rose-400'
      : lambdaOs.security.threatLevel === 'ELEVATED'
        ? 'text-amber-300'
        : 'text-emerald-400';

  const threatLabel =
    lambdaOs.security.threatLevel === 'SEALED_LOCKDOWN'
      ? 'LOCKDOWN ZERO-TRUST'
      : lambdaOs.security.threatLevel === 'INTRUDER_ALERT'
        ? 'ALARM INTRUZ'
        : lambdaOs.security.threatLevel === 'ELEVATED'
          ? 'PODWYŻSZONA CZUJNOŚĆ'
          : 'NOMINALNY';

  return (
    <section
      data-testid="lambda-3d-viewport"
      aria-label="Wizualizacja 3D Rdzenia Shadow-λ OS"
      className={`relative w-full overflow-hidden rounded-xl border border-zinc-800/90 bg-[#06090f] ${
        compact ? 'h-[340px] sm:h-[400px]' : 'h-[430px] sm:h-[520px] lg:h-[560px]'
      }`}
    >
      {/* WebGL2 Canvas Mount */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Fallback message if WebGL2 fails */}
      {webglError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#06090f]/95 p-6 text-center">
          <div className="max-w-sm space-y-2">
            <div className="font-display text-base font-semibold text-zinc-100">
              Rdzeń Shadow-λ OS (Tryb zastępczy)
            </div>
            <p className="text-xs text-zinc-400">{webglError}</p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Title Overlay (No backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-3.5 left-4 z-10 max-w-[68%]">
        <div className="font-display text-sm sm:text-base font-bold tracking-tight text-zinc-50">
          {lambdaOs.osName} · Sfera Ziemi 0D · Rdzeń λ
        </div>
        <div className="text-[11px] font-mono text-zinc-400 tabular-nums truncate">
          {lambdaOs.earthSphereHost?.hostFqdn ?? '0d.earth-binary-electric.sphere.mesh'} · 0D(0,0,0) · {lambdaOs.earthSphereHost?.stealthMode ?? 'GHOST_ZERO_TRACE'}
        </div>
      </div>

      {/* Minimal Top-Right Telemetry Strip (Zero pills, hairline dot-separated text) */}
      <div className="pointer-events-none absolute top-3.5 right-4 z-10 hidden sm:flex items-center gap-2 text-[11px] font-mono tabular-nums bg-[#090d14]/90 border border-zinc-800/80 rounded-lg px-3 py-1.5">
        <span className={threatColor}>{threatLabel}</span>
        <span className="text-zinc-600">·</span>
        <span className="text-cyan-300">{lambdaOs.signal.frequencyThz.toFixed(2)} THz</span>
        <span className="text-zinc-600">·</span>
        <span className="text-zinc-300">{lambdaOs.signal.voltageMv} mV</span>
        <span className="text-zinc-600">·</span>
        <span className="text-zinc-400">{rendererBadge}</span>
      </div>

      {/* Single Collapsible Bottom Control Dock (Zero side occlusion, zero backdrop-filter) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[calc(100%-1.5rem)] max-w-2xl">
        <div className="rounded-xl border border-zinc-800/90 bg-[#0a0e16]/95 text-zinc-200 shadow-xl">
          {/* Compact Dock Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-2.5 sm:px-3 py-2">
            <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1">
              {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`lambda-cam-${id}`}
                  onClick={() => handleSelectPreset(id)}
                  className={`px-2 sm:px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activePreset === id
                      ? 'bg-cyan-400 text-zinc-950 font-semibold'
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-800/80'
                  }`}
                >
                  {CAMERA_PRESETS[id].label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 border-t border-zinc-800/70 pt-1.5 sm:border-t-0 sm:pt-0">
              <span className="sm:hidden text-[10px] font-mono text-zinc-400 tabular-nums">
                <span className={threatColor}>{threatLabel}</span> · {lambdaOs.signal.frequencyThz.toFixed(2)} THz
              </span>
              <button
                type="button"
                data-testid="lambda-3d-dock-toggle"
                onClick={() => setDockOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-700/80 bg-zinc-900 text-[11px] font-mono text-zinc-200 hover:border-cyan-400/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Inspekcja 3D</span>
                {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Collapsible Expanded Controls */}
          {dockOpen && (
            <div className="border-t border-zinc-800/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <label className="flex items-center gap-2.5 min-w-[200px] flex-1">
                <span className="text-[11px] font-mono text-zinc-400 whitespace-nowrap">
                  Rozdzielenie warstw λ:
                </span>
                <input
                  type="range"
                  data-testid="lambda-explode-slider"
                  min={0}
                  max={1}
                  step={0.05}
                  value={explodeFactor}
                  onChange={(e) => setExplodeFactor(Number(e.target.value))}
                  className="flex-1 accent-cyan-400 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-cyan-300 w-9 text-right tabular-nums">
                  {Math.round(explodeFactor * 100)}%
                </span>
              </label>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-700/80 bg-zinc-900 text-[11px] text-zinc-200 hover:border-cyan-400/60 cursor-pointer whitespace-nowrap"
                >
                  {autoRotate ? <Pause className="w-3 h-3 text-cyan-400" /> : <Play className="w-3 h-3 text-emerald-400" />}
                  {autoRotate ? 'Pauza' : 'Obrót'}
                </button>
                <button
                  type="button"
                  data-testid="lambda-wireframe-btn"
                  onClick={() => setWireframeMode((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] cursor-pointer whitespace-nowrap ${
                    wireframeMode
                      ? 'border-cyan-400/70 bg-cyan-400/15 text-cyan-200'
                      : 'border-zinc-700/80 bg-zinc-900 text-zinc-200 hover:border-zinc-600'
                  }`}
                >
                  <Grid3X3 className="w-3 h-3" />
                  Siatka
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExplodeFactor(0);
                    setWireframeMode(false);
                    setAutoRotate(true);
                    handleSelectPreset('overview');
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-700/80 bg-zinc-900 text-[11px] text-zinc-300 hover:text-white cursor-pointer whitespace-nowrap"
                  title="Resetuj kamerę i warstwy"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subtle Orbit Hint (hidden when dock expanded or on narrow screens to prevent overlap) */}
      {!dockOpen && (
        <div className="pointer-events-none absolute top-14 right-4 z-10 hidden xl:flex items-center gap-1.5 text-[10px] font-mono text-zinc-500">
          <Eye className="w-3 h-3" />
          <span>Przeciągnij, aby obracać · Scroll przybliża</span>
        </div>
      )}
    </section>
  );
};
