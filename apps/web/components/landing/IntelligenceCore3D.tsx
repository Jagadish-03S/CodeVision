"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const FRESNEL_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vWorldPos;
  uniform float uTime;

  void main() {
    float pulse = sin(uTime * 1.4 + position.y * 4.0) * 0.025;
    vec3 displaced = position + normal * pulse;
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewPosition = -mvPosition.xyz;
    vWorldPos = displaced;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRESNEL_FRAGMENT = `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vWorldPos;
  uniform float uTime;

  void main() {
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 2.4);
    float wave = 0.5 + 0.5 * sin(uTime * 1.6 + vWorldPos.x * 5.0 + vWorldPos.z * 3.0);

    vec3 deepIndigo = vec3(0.067, 0.086, 0.192);
    vec3 electricBlue = vec3(0.337, 0.471, 1.0);
    vec3 iceCyan = vec3(0.329, 0.898, 0.949);
    vec3 softViolet = vec3(0.631, 0.541, 1.0);

    vec3 rimColor = mix(electricBlue, iceCyan, wave);
    vec3 finalColor = mix(deepIndigo, rimColor, fresnel * 0.95);
    finalColor += softViolet * pow(fresnel, 4.0) * 0.45;

    float alpha = 0.35 + fresnel * 0.62;
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

const SATELLITE_NODES: { pos: [number, number, number]; color: string; r: number }[] = [
  { pos: [-1.85, 0.95, 0.45], color: "#54E5F2", r: 0.09 },
  { pos: [1.9, 0.78, -0.35], color: "#A18AFF", r: 0.1 },
  { pos: [-1.5, -1.18, -0.5], color: "#5678FF", r: 0.085 },
  { pos: [1.55, -1.05, 0.62], color: "#54E5F2", r: 0.095 },
  { pos: [0.15, 2.05, -0.45], color: "#A18AFF", r: 0.08 },
  { pos: [-0.25, -2.02, 0.25], color: "#5678FF", r: 0.08 },
  { pos: [-2.65, -0.05, -0.7], color: "#54E5F2", r: 0.075 },
  { pos: [2.72, -0.15, 0.35], color: "#5678FF", r: 0.085 },
  { pos: [-0.95, 1.38, -1.4], color: "#54E5F2", r: 0.07 },
  { pos: [1.08, 1.25, 1.2], color: "#A18AFF", r: 0.08 },
  { pos: [0.78, -0.45, -1.6], color: "#5678FF", r: 0.075 },
  { pos: [-1.05, -0.3, 1.55], color: "#A18AFF", r: 0.08 },
];

const CONNECTIONS: [number, number][] = [
  [0, 4], [0, 6], [0, 8], [0, 11],
  [1, 4], [1, 7], [1, 9], [1, 10],
  [2, 5], [2, 6], [2, 11],
  [3, 5], [3, 7], [3, 9], [3, 10],
  [8, 10], [9, 11],
];

function IntelligenceEngine({ compact = false }: { compact?: boolean }) {
  const rootRef = useRef<THREE.Group>(null);
  const latticeRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Group>(null);
  const ring2Ref = useRef<THREE.Group>(null);
  const ring3Ref = useRef<THREE.Group>(null);
  const { pointer } = useThree();

  const shaderUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const lineGeo = useMemo(() => {
    const pts: number[] = [];
    for (const n of SATELLITE_NODES) {
      pts.push(0, 0, 0, ...n.pos);
    }
    for (const [a, b] of CONNECTIONS) {
      pts.push(...SATELLITE_NODES[a].pos, ...SATELLITE_NODES[b].pos);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return geo;
  }, []);

  const particles = useMemo(() => {
    const count = compact ? 110 : 280;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 9301 + 49297;
      const r = 1.9 + ((seed % 233280) / 233280) * 3.1;
      const theta = (i * 2.39996) % (Math.PI * 2);
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.cos(phi) * 0.82;
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return arr;
  }, [compact]);

  useEffect(() => {
    return () => {
      lineGeo.dispose();
    };
  }, [lineGeo]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    shaderUniforms.uTime.value = t;

    if (rootRef.current) {
      rootRef.current.rotation.y += delta * 0.1;
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        Math.sin(t * 0.22) * 0.08 + pointer.y * 0.18,
        0.05,
      );
      rootRef.current.position.x = THREE.MathUtils.lerp(
        rootRef.current.position.x,
        pointer.x * 0.22,
        0.04,
      );
      rootRef.current.position.y = Math.sin(t * 0.5) * 0.07;
    }
    if (latticeRef.current) {
      latticeRef.current.rotation.y -= delta * 0.22;
      latticeRef.current.rotation.z += delta * 0.11;
    }
    if (ring1Ref.current) ring1Ref.current.rotation.z += delta * 0.24;
    if (ring2Ref.current) ring2Ref.current.rotation.z -= delta * 0.17;
    if (ring3Ref.current) ring3Ref.current.rotation.x += delta * 0.13;
  });

  const scale = compact ? 0.78 : 1;

  return (
    <group ref={rootRef} scale={scale}>
      {/* Custom GLSL Fresnel Volumetric Core */}
      <mesh>
        <icosahedronGeometry args={[0.78, 5]} />
        <shaderMaterial
          vertexShader={FRESNEL_VERTEX}
          fragmentShader={FRESNEL_FRAGMENT}
          uniforms={shaderUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Inner bright singularity */}
      <mesh>
        <octahedronGeometry args={[0.26, 0]} />
        <meshBasicMaterial color="#54E5F2" transparent opacity={0.9} />
      </mesh>

      {/* Geodesic outer wireframe shell */}
      <mesh ref={latticeRef}>
        <icosahedronGeometry args={[1.22, 1]} />
        <meshBasicMaterial color="#5678FF" wireframe transparent opacity={0.22} />
      </mesh>

      {/* Gyroscopic orbital ring 1 + pulse node */}
      <group ref={ring1Ref} rotation={[Math.PI / 2.25, 0.28, 0]}>
        <mesh>
          <torusGeometry args={[1.95, 0.008, 12, 128]} />
          <meshBasicMaterial color="#5678FF" transparent opacity={0.5} />
        </mesh>
        <mesh position={[1.95, 0, 0]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshBasicMaterial color="#54E5F2" />
        </mesh>
      </group>

      {/* Gyroscopic orbital ring 2 + pulse node */}
      <group ref={ring2Ref} rotation={[Math.PI / 1.65, -0.52, 0.35]}>
        <mesh>
          <torusGeometry args={[2.38, 0.006, 12, 128]} />
          <meshBasicMaterial color="#54E5F2" transparent opacity={0.34} />
        </mesh>
        <mesh position={[-2.38, 0, 0]}>
          <sphereGeometry args={[0.048, 16, 16]} />
          <meshBasicMaterial color="#A18AFF" />
        </mesh>
      </group>

      {/* Gyroscopic orbital ring 3 */}
      <group ref={ring3Ref} rotation={[0.4, 0.9, 1.1]}>
        <mesh>
          <torusGeometry args={[2.8, 0.005, 10, 128]} />
          <meshBasicMaterial color="#A18AFF" transparent opacity={0.2} />
        </mesh>
      </group>

      {/* Neural edges */}
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial color="#5678FF" transparent opacity={0.22} />
      </lineSegments>

      {/* Satellite software nodes */}
      {SATELLITE_NODES.map((n, idx) => (
        <mesh key={idx} position={n.pos}>
          <octahedronGeometry args={[n.r, 1]} />
          <meshStandardMaterial
            color={n.color}
            emissive={n.color}
            emissiveIntensity={1.1}
            roughness={0.2}
            metalness={0.7}
          />
        </mesh>
      ))}

      {/* Atmospheric starfield particles */}
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particles.length / 3}
            array={particles}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#9DB6FF"
          size={0.028}
          transparent
          opacity={0.62}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

function StaticCoreFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="relative h-56 w-56 rounded-full border border-cv-primary/35 shadow-glow">
        <div className="absolute inset-5 rounded-full border border-dashed border-cv-cyan/40 animate-spin-slow" />
        <div className="absolute inset-12 rounded-full border border-cv-secondary/45" />
        <div className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-cv-primary via-cv-secondary to-cv-cyan opacity-80 blur-[2px]" />
      </div>
    </div>
  );
}

export function IntelligenceCore3D({ compact = false }: { compact?: boolean }) {
  const [canRender, setCanRender] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setCanRender(false);
      return;
    }
    try {
      const c = document.createElement("canvas");
      setCanRender(Boolean(c.getContext("webgl2") || c.getContext("webgl")));
    } catch {
      setCanRender(false);
    }
  }, []);

  if (!canRender) return <StaticCoreFallback />;

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.15, compact ? 5.6 : 6.1], fov: 44 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <ambientLight intensity={0.35} />
      <pointLight position={[5, 4, 5]} intensity={1.8} color="#5678FF" />
      <pointLight position={[-5, -3, 3]} intensity={1.1} color="#54E5F2" />
      <pointLight position={[0, 4, -5]} intensity={0.9} color="#A18AFF" />
      <IntelligenceEngine compact={compact} />
    </Canvas>
  );
}
