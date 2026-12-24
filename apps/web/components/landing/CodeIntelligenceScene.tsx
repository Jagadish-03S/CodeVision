"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface GraphNode {
  pos: [number, number, number];
  size: number;
  color: string;
}

const CORE_NODES: GraphNode[] = [
  { pos: [0, 0, 0], size: 0.28, color: "#38D9E8" },
  { pos: [-1.65, 0.92, 0.42], size: 0.14, color: "#648BFF" },
  { pos: [1.72, 0.72, -0.32], size: 0.15, color: "#9875FF" },
  { pos: [-1.32, -1.12, -0.4], size: 0.13, color: "#648BFF" },
  { pos: [1.45, -1.02, 0.52], size: 0.14, color: "#38D9E8" },
  { pos: [0.1, 1.82, -0.48], size: 0.13, color: "#9875FF" },
  { pos: [-0.2, -1.85, 0.22], size: 0.12, color: "#648BFF" },
  { pos: [-2.45, -0.08, -0.62], size: 0.1, color: "#38D9E8" },
  { pos: [2.52, -0.1, 0.24], size: 0.11, color: "#648BFF" },
  { pos: [-0.85, 1.28, -1.25], size: 0.09, color: "#38D9E8" },
  { pos: [0.98, 1.18, 1.05], size: 0.1, color: "#648BFF" },
  { pos: [0.72, -0.36, -1.42], size: 0.1, color: "#9875FF" },
  { pos: [-0.94, -0.24, 1.38], size: 0.11, color: "#9875FF" },
];

const EDGES: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6],
  [1, 5], [1, 7], [1, 9], [1, 12],
  [2, 5], [2, 8], [2, 10], [2, 11],
  [3, 6], [3, 7], [3, 12],
  [4, 6], [4, 8], [4, 10], [4, 11],
  [9, 11], [10, 12],
];

function CodeNetwork() {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const { pointer } = useThree();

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
    const count = 220;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 9301 + 49297;
      const r = 2.0 + ((seed % 233280) / 233280) * 2.7;
      const theta = (i * 2.39996) % (Math.PI * 2);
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
      // Smooth continuous rotation + subtle interactive mouse parallax
      groupRef.current.rotation.y += delta * 0.14;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        Math.sin(t * 0.25) * 0.1 + pointer.y * 0.22,
        0.06,
      );
      groupRef.current.position.x = THREE.MathUtils.lerp(
        groupRef.current.position.x,
        pointer.x * 0.25,
        0.05,
      );
      groupRef.current.position.y = Math.sin(t * 0.65) * 0.09;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y -= delta * 0.45;
      coreRef.current.rotation.z += delta * 0.2;
    }
    if (ringRef.current) ringRef.current.rotation.z += delta * 0.13;
    if (ring2Ref.current) ring2Ref.current.rotation.z -= delta * 0.1;
  });

  return (
    <group ref={groupRef}>
      {/* Wireframe intelligence core */}
      <mesh ref={coreRef}>
        <octahedronGeometry args={[0.72, 1]} />
        <meshBasicMaterial color="#38D9E8" wireframe transparent opacity={0.28} />
      </mesh>

      {/* Orbital rings */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.2, 0.2, 0]}>
        <torusGeometry args={[2.18, 0.008, 12, 108]} />
        <meshBasicMaterial color="#648BFF" transparent opacity={0.4} />
      </mesh>
      <mesh ref={ring2Ref} rotation={[Math.PI / 1.75, -0.45, 0.3]}>
        <torusGeometry args={[2.72, 0.006, 12, 108]} />
        <meshBasicMaterial color="#38D9E8" transparent opacity={0.25} />
      </mesh>

      {/* Edge connections */}
      <lineSegments geometry={lineGeometry}>
        <lineBasicMaterial color="#648BFF" transparent opacity={0.42} />
      </lineSegments>

      {/* Graph nodes */}
      {CORE_NODES.map((node, idx) => (
        <mesh key={idx} position={node.pos}>
          <icosahedronGeometry args={[node.size, 2]} />
          <meshStandardMaterial
            color={node.color}
            emissive={node.color}
            emissiveIntensity={idx === 0 ? 1.25 : 0.75}
            roughness={0.22}
            metalness={0.65}
          />
        </mesh>
      ))}

      {/* Core halo */}
      <mesh>
        <sphereGeometry args={[0.62, 24, 24]} />
        <meshBasicMaterial color="#38D9E8" transparent opacity={0.08} />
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
          opacity={0.7}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

function StaticFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-3xl border border-cv-border/80 bg-cv-bg-secondary/70">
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
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      setCanRender3D(Boolean(gl));
    } catch {
      setCanRender3D(false);
    }
  }, []);

  if (!canRender3D) {
    return <StaticFallback />;
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-3xl border border-cv-border/80 bg-gradient-to-b from-cv-panel/60 via-cv-bg/60 to-cv-bg-secondary/80 shadow-glow">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.2, 6.2], fov: 44 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.45} />
        <pointLight position={[5, 4, 5]} intensity={1.9} color="#648BFF" />
        <pointLight position={[-5, -3, 3]} intensity={1.2} color="#38D9E8" />
        <pointLight position={[0, 4, -4]} intensity={1.0} color="#9875FF" />
        <CodeNetwork />
      </Canvas>
      <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between font-mono text-[10px] tracking-wider text-cv-muted/85">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-cv-cyan" />
          INTELLIGENCE CORE · INTERACTIVE PARALLAX
        </span>
        <span>THREE.JS / R3F</span>
      </div>
    </div>
  );
}
