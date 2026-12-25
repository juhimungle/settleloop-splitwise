"use client";

import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group } from "three";

export type HeroScenario = "trip" | "flatmates" | "colleagues";

const SCENARIO_COLORS: Record<
  HeroScenario,
  { c1: string; c2: string; c3: string; table: string }
> = {
  trip: { c1: "#0f766e", c2: "#ea580c", c3: "#2563eb", table: "#fef3c7" },
  flatmates: { c1: "#0f766e", c2: "#7c3aed", c3: "#0284c7", table: "#e0f2fe" },
  colleagues: { c1: "#1e293b", c2: "#0f766e", c3: "#d97706", table: "#f1f5f9" },
};

function CartoonBuddy({
  position,
  shirtColor,
  phase,
  reducedMotion,
}: {
  position: [number, number, number];
  shirtColor: string;
  phase: number;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (reducedMotion || !groupRef.current) return;
    const t = clock.getElapsedTime() + phase;
    groupRef.current.position.y = position[1] + Math.sin(t * 2) * 0.08;
    groupRef.current.rotation.y = Math.sin(t * 0.9) * 0.15;
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Body */}
      <mesh position={[0, 0.35, 0]}>
        <capsuleGeometry args={[0.26, 0.35, 8, 16]} />
        <meshStandardMaterial color={shirtColor} roughness={0.45} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.92, 0]}>
        <sphereGeometry args={[0.24, 20, 20]} />
        <meshStandardMaterial color="#fdba74" roughness={0.5} />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.08, 0.95, 0.21]}>
        <sphereGeometry args={[0.032, 10, 10]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.08, 0.95, 0.21]}>
        <sphereGeometry args={[0.032, 10, 10]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
    </group>
  );
}

function SceneContent({
  scenario,
  reducedMotion,
}: {
  scenario: HeroScenario;
  reducedMotion: boolean;
}) {
  const palette = SCENARIO_COLORS[scenario];
  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[4, 6, 4]} intensity={1.1} />
      <CartoonBuddy
        position={[-1.15, -0.2, 0]}
        shirtColor={palette.c1}
        phase={0}
        reducedMotion={reducedMotion}
      />
      <CartoonBuddy
        position={[0, -0.15, -0.35]}
        shirtColor={palette.c2}
        phase={1.8}
        reducedMotion={reducedMotion}
      />
      <CartoonBuddy
        position={[1.15, -0.2, 0]}
        shirtColor={palette.c3}
        phase={3.2}
        reducedMotion={reducedMotion}
      />
      {/* Shared Receipt / Table */}
      <mesh position={[0, -0.38, 0.25]} rotation={[-0.1, 0, 0]}>
        <boxGeometry args={[2.1, 0.14, 1.05]} />
        <meshStandardMaterial color={palette.table} roughness={0.6} />
      </mesh>
    </>
  );
}

export default function CartoonHero3D({
  scenario,
  reducedMotion,
}: {
  scenario: HeroScenario;
  reducedMotion: boolean;
}) {
  return (
    <div className="h-56 w-full rounded-xl overflow-hidden bg-gradient-to-b from-slate-100 to-teal-50/70 border border-slate-200">
      <Canvas camera={{ position: [0, 0.9, 3.8], fov: 42 }}>
        <SceneContent scenario={scenario} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
