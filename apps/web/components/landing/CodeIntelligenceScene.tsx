"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface GraphNode {
  pos: [number, number, number];
  size: number;
  color: string;
}

const CORE_NODES: GraphNode[] = [
  { pos: [0, 0, 0], size: 0.24, color: "#39D5E8" },
  { pos: [-1.6, 0.9, 0.4], size: 0.14, color: "#6C8CFF" },
  { pos: [1.7, 0.7, -0.3], size: 0.15, color: "#A78BFA" },
  { pos: [-1.3, -1.1, -0.4], size: 0.12, color: "#6C8CFF" },
  { pos: [1.4, -1.0, 0.5], size: 0.14, color: "#39D5E8" },
  { pos: [0.1, 1.75, -0.5], size: 0.12, color: "#A78BFA" },
  { pos: [-0.2, -1.8, 0.2], size: 0.11, color: "#6C8CFF" },
  { pos: [-2.4, -0.1, -0.6], size: 0.1, color: "#39D5E8" },
  { pos: [2.5, -0.1, 0.2], size: 0.1, color: "#6C8CFF" },
  { pos: [-0.8, 1.25, -1.2], size: 0.09, color: "#39D5E8" },
  { pos: [0.95, 1.15, 1.0], size: 0.1, color: "#6C8CFF" },
  { pos: [0.7, -0.35, -1.4], size: 0.1, color: "#A78BFA" },
  { pos: [-0.9, -0.25, 1.35], size: 0.11, color: "#A78BFA" },
];

const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [0, 5],
  [0, 6],
  [1, 5],
  [1, 7],
  [1, 9],
  [1, 12],
  [2, 5],
  [2, 8],
  [2, 10],
  [2, 11],
  [3, 6],
  [3, 7],
  [3, 12],
  [4, 6],
  [4, 8],
  [4, 10],
  [4, 11],
  [9, 11],
  [10, 12],
];

function CodeNetwork() {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  const lineGeometry = useMemo(() => {
    const points: number[] = [];
    for (const [a, b] of EDGES) {
      points.push(...CORE_NODES[a].pos, ...CORE_NODES[b].pos);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    return geo;
  }, []);

  const particlePositions = useMemo(() => {
    const count = 180;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution for clean hydration
      const seed = (i + 1) * 9301 + 49297;
      const r = 2.1 + ((seed % 233280) / 233280) * 2.4;
      const theta = ((i * 2.39996) % (Math.PI * 2));
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.cos(phi) * 0.85;
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return arr;
  }, []);

  useEffect(() => {
    return () => {
      lineGeometry.dispose();
    };
  }, [lineGeometry]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.16;
      groupRef.current.rotation.x = Math.sin(t * 0.25) * 0.12;
      groupRef.current.position.y = Math.sin(t * 0.6) * 0.08;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.12;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.09;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Orbital intelligence rings */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.2, 0.2, 0]}>
        <torusGeometry args={[2.15, 0.008, 12, 96]} />
        <meshBasicMaterial color="#6C8CFF" transparent opacity={0.35} />
      </mesh>
      <mesh ref={ring2Ref} rotation={[Math.PI / 1.75, -0.45, 0.3]}>
        <torusGeometry args={[2.65, 0.006, 12, 96]} />
        <meshBasicMaterial color="#39D5E8" transparent opacity={0.22} />
      </mesh>

      {/* Edge connections */}
      <lineSegments geometry={lineGeometry}>
        <lineBasicMaterial color="#6C8CFF" transparent opacity={0.38} />
      </lineSegments>

      {/* Graph nodes */}
      {CORE_NODES.map((node, idx) => (
        <mesh key={idx} position={node.pos}>
          <icosahedronGeometry args={[node.size, 2]} />
          <meshStandardMaterial
            color={node.color}
            emissive={node.color}
            emissiveIntensity={idx === 0 ? 1.15 : 0.75}
            roughness={0.25}
            metalness={0.6}
          />
        </mesh>
      ))}

      {/* Core halo */}
      <mesh>
        <sphereGeometry args={[0.52, 24, 24]} />
        <meshBasicMaterial color="#39D5E8" transparent opacity={0.07} />
      </mesh>

      {/* Floating code particles */}
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particlePositions.length / 3}
            array={particlePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#98B4FF"
          size={0.032}
          transparent
          opacity={0.65}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

function StaticFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-cv-border/80 bg-cv-bg-secondary/70">
      <div className="absolute inset-0 cv-grid-overlay opacity-70" />
      <div className="relative h-52 w-52 rounded-full border border-cv-primary/40 shadow-glow">
        <div className="absolute inset-5 rounded-full border border-cv-cyan/40" />
        <div className="absolute inset-12 rounded-full border border-cv-secondary/50" />
        <div className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cv-cyan/80 shadow-glow-cyan" />
      </div>
      <div className="absolute bottom-4 left-4 rounded-md border border-cv-border bg-cv-bg/80 px-2.5 py-1 font-mono text-[11px] text-cv-muted">
        2D architecture fallback active
      </div>
    </div>
  );
}

export function CodeIntelligenceScene() {
  const [canRender3D, setCanRender3D] = useState(false);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) {
      setCanRender3D(false);
      return;
    }

    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2") || canvas.getContext("webgl");
      setCanRender3D(Boolean(gl));
    } catch {
      setCanRender3D(false);
    }
  }, []);

  if (!canRender3D) {
    return <StaticFallback />;
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-cv-border/70 bg-gradient-to-b from-cv-bg-secondary/60 via-cv-bg/50 to-cv-bg-secondary/80 shadow-glow">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.2, 6.2], fov: 44 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.45} />
        <pointLight position={[5, 4, 5]} intensity={1.8} color="#6C8CFF" />
        <pointLight position={[-5, -3, 3]} intensity={1.1} color="#39D5E8" />
        <pointLight position={[0, 4, -4]} intensity={0.9} color="#A78BFA" />
        <CodeNetwork />
      </Canvas>
      <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between font-mono text-[10px] tracking-wider text-cv-muted/85">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-cv-cyan" />
          GRAPH TOPOLOGY · 13 NODES · 23 LINKS
        </span>
        <span>THREE.JS / R3F</span>
      </div>
    </div>
  );
}
