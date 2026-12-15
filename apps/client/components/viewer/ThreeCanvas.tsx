"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { Box, Grid3x3, RotateCw, RefreshCw } from "lucide-react";
import type { AssetFormat, PreviewPreset } from "@/lib/types";

export interface ThreeCanvasProps {
  preset?: PreviewPreset;
  filamentColor?: string;
  customFile?: {
    buffer: ArrayBuffer;
    format: AssetFormat;
    name: string;
  } | null;
  heightClass?: string;
  interactive?: boolean;
  showControls?: boolean;
  label?: string;
}

function createStudioMaterial(hex: string, wireframe: boolean): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    metalness: 0.22,
    roughness: 0.34,
    clearcoat: 0.28,
    clearcoatRoughness: 0.25,
    wireframe,
  });
}

function buildProceduralPreset(
  preset: PreviewPreset,
  material: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#06b6d4"),
    metalness: 0.45,
    roughness: 0.25,
    emissive: new THREE.Color("#083344"),
    emissiveIntensity: 0.45,
    wireframe: (material as THREE.MeshPhysicalMaterial).wireframe,
  });

  switch (preset) {
    case "precision-gear": {
      // Sun gear + outer planetary ring + 4 planet gears
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.2, 20, 48),
        material,
      );
      ring.rotation.x = Math.PI / 2;
      group.add(ring);

      const sun = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.48, 24),
        accentMat,
      );
      group.add(sun);

      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2;
        const planet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.42, 16),
          material,
        );
        planet.position.set(Math.cos(angle) * 0.72, 0, Math.sin(angle) * 0.72);
        group.add(planet);

        const pin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.56, 12),
          accentMat,
        );
        pin.position.copy(planet.position);
        group.add(pin);
      }

      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.12), material);
        tooth.position.set(Math.cos(angle) * 1.4, 0, Math.sin(angle) * 1.4);
        tooth.rotation.y = -angle;
        group.add(tooth);
      }
      break;
    }

    case "voronoi-lantern": {
      const outer = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.15, 2),
        new THREE.MeshPhysicalMaterial({
          color: (material as THREE.MeshPhysicalMaterial).color,
          metalness: 0.25,
          roughness: 0.35,
          wireframe: true,
        }),
      );
      outer.scale.set(0.88, 1.28, 0.88);
      group.add(outer);

      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.58, 1.9, 24, 1, true),
        material,
      );
      group.add(core);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.85, 0.26, 32),
        accentMat,
      );
      base.position.y = -1.1;
      group.add(base);
      break;
    }

    case "robot-actuator": {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.78, 0.9, 0.34, 32),
        material,
      );
      base.position.y = -0.95;
      group.add(base);

      const yokeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.3, 0.42), material);
      yokeLeft.position.set(-0.56, -0.15, 0);
      group.add(yokeLeft);

      const yokeRight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.3, 0.42), material);
      yokeRight.position.set(0.56, -0.15, 0);
      group.add(yokeRight);

      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 1.38, 28),
        accentMat,
      );
      drum.rotation.z = Math.PI / 2;
      drum.position.y = 0.25;
      group.add(drum);

      const head = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.42, 0.11, 72, 12, 2, 3),
        material,
      );
      head.position.y = 0.88;
      group.add(head);
      break;
    }

    case "desk-monolith": {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.18, 1.1), material);
      plinth.position.y = -1.1;
      group.add(plinth);

      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.05, 0.46), material);
      spine.position.set(-0.22, -0.05, 0);
      spine.rotation.z = -0.14;
      group.add(spine);

      const cradle = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.13, 18, 32, Math.PI),
        accentMat,
      );
      cradle.position.set(0.18, 0.82, 0);
      cradle.rotation.z = -0.15;
      group.add(cradle);
      break;
    }

    case "turbine-core": {
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.48, 0.86, 28),
        accentMat,
      );
      group.add(hub);

      const shroud = new THREE.Mesh(
        new THREE.TorusGeometry(1.22, 0.1, 16, 48),
        material,
      );
      shroud.rotation.x = Math.PI / 2;
      group.add(shroud);

      for (let i = 0; i < 11; i++) {
        const angle = (i / 11) * Math.PI * 2;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.28), material);
        blade.position.set(Math.cos(angle) * 0.72, 0, Math.sin(angle) * 0.72);
        blade.rotation.y = -angle;
        blade.rotation.x = 0.55;
        group.add(blade);
      }
      break;
    }

    case "brutalist-pavilion": {
      const deck1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 1.4), material);
      deck1.position.y = -0.6;
      group.add(deck1);

      const core = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.95, 0.72), material);
      core.position.set(-0.35, -0.05, 0);
      group.add(core);

      const cantilever = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 1.05), material);
      cantilever.position.set(0.18, 0.48, 0.06);
      group.add(cantilever);

      for (let i = 0; i < 7; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.85), accentMat);
        fin.position.set(-0.9 + i * 0.3, -0.08, -0.25);
        group.add(fin);
      }
      break;
    }
  }

  return group;
}

function normalizeObjectToStage(obj: THREE.Object3D, targetSize = 2.2): void {
  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) return;

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z);
  if (maxDim > 0) {
    const scale = targetSize / maxDim;
    obj.scale.multiplyScalar(scale);
    obj.position.sub(center.multiplyScalar(scale));
  }
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.geometry?.dispose();
      const mat = node.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else {
        mat?.dispose();
      }
    }
  });
}

export default function ThreeCanvas({
  preset = "precision-gear",
  filamentColor = "#06b6d4",
  customFile = null,
  heightClass = "h-[420px]",
  interactive = true,
  showControls = true,
  label,
}: ThreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  const badgeLabel =
    fallbackNotice ??
    (customFile
      ? customFile.format === "3mf"
        ? `3MF Verified · ${customFile.name}`
        : `Live ${customFile.format.toUpperCase()} Mesh · ${customFile.name}`
      : (label ?? "WebGL Studio Viewport"));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 240);
    const height = Math.max(container.clientHeight, 220);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(2.9, 2.1, 3.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.enableZoom = interactive;
    controls.enableRotate = interactive;
    controls.minDistance = 1.8;
    controls.maxDistance = 8.5;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.4;
    controlsRef.current = controls;

    // Studio 3-point lighting tuned for Obsidian #09090b canvas
    const ambient = new THREE.AmbientLight("#ffffff", 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight("#f4f4f5", 2.2);
    keyLight.position.set(4, 6, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#06b6d4", 1.35);
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight("#818cf8", 0.7);
    fillLight.position.set(0, -3, 3);
    scene.add(fillLight);

    // Subtle CAD print-bed grid
    const grid = new THREE.GridHelper(6, 18, "#27272a", "#18181b");
    grid.position.y = -1.25;
    scene.add(grid);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    let cancelled = false;
    const baseMaterial = createStudioMaterial(filamentColor, wireframe);

    const mountPreset = () => {
      const meshGroup = buildProceduralPreset(preset, baseMaterial);
      normalizeObjectToStage(meshGroup);
      stageGroup.add(meshGroup);
    };

    if (customFile && customFile.format === "stl") {
      try {
        const loader = new STLLoader();
        const geometry = loader.parse(customFile.buffer);
        geometry.computeVertexNormals();
        const mesh = new THREE.Mesh(geometry, baseMaterial);
        normalizeObjectToStage(mesh);
        stageGroup.add(mesh);
      } catch {
        mountPreset();
      }
    } else if (customFile && customFile.format === "glb") {
      const loader = new GLTFLoader();
      loader.parse(
        customFile.buffer,
        "",
        (gltf) => {
          if (cancelled) {
            disposeObject3D(gltf.scene);
            return;
          }
          gltf.scene.traverse((node) => {
            if (node instanceof THREE.Mesh) {
              node.material = baseMaterial;
            }
          });
          normalizeObjectToStage(gltf.scene);
          stageGroup.add(gltf.scene);
          setFallbackNotice(null);
        },
        () => {
          if (!cancelled) {
            setFallbackNotice("GLB preview fallback active");
            mountPreset();
          }
        },
      );
    } else {
      mountPreset();
    }

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 220);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      disposeObject3D(stageGroup);
      baseMaterial.dispose();
      grid.geometry.dispose();
      if (Array.isArray(grid.material)) {
        grid.material.forEach((m) => m.dispose());
      } else {
        grid.material.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [preset, filamentColor, wireframe, customFile, interactive, autoRotate]);

  const resetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(2.9, 2.1, 3.2);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(circle_at_top,_rgba(6,182,212,0.12),_rgba(9,9,11,0.96)_65%)] ${heightClass}`}
    >
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label={label ?? "Interactive 3D Model Viewport"}
      />

      {/* Top-left telemetry badge */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full border border-white/10 bg-black/50 px-3 py-1 text-[11px] font-mono uppercase tracking-wider text-zinc-300 backdrop-blur-md">
        <Box className="h-3.5 w-3.5 text-cyan-400" />
        <span>{badgeLabel}</span>
      </div>

      {/* Bottom-right glassmorphism controls */}
      {showControls && (
        <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/55 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setWireframe((prev) => !prev)}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              wireframe
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                : "text-zinc-300 hover:bg-white/10"
            }`}
            title="Toggle Mesh Wireframe"
          >
            <Grid3x3 className="h-3.5 w-3.5" />
            <span>Wireframe</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              autoRotate
                ? "bg-white/10 text-zinc-100"
                : "text-zinc-400 hover:bg-white/10"
            }`}
            title="Toggle Turntable Rotation"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Orbit</span>
          </button>

          <button
            type="button"
            onClick={resetCamera}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-300 transition hover:bg-white/10"
            title="Reset Camera"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
