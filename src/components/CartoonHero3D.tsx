"use client";

import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group } from "three";

function ExpressiveFriend({
  position,
  shirtColor,
  skinColor,
  hairColor,
  hasCap = false,
  hasGlasses = false,
  hasBackpack = false,
  phase,
  reducedMotion,
  armDirection = 0,
}: {
  position: [number, number, number];
  shirtColor: string;
  skinColor: string;
  hairColor: string;
  hasCap?: boolean;
  hasGlasses?: boolean;
  hasBackpack?: boolean;
  phase: number;
  reducedMotion: boolean;
  armDirection?: -1 | 0 | 1;
}) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (reducedMotion || !groupRef.current) return;
    const t = clock.getElapsedTime() + phase;
    groupRef.current.position.y = position[1] + Math.sin(t * 1.8) * 0.06;
    groupRef.current.rotation.y = Math.sin(t * 0.85) * 0.14;
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Backpack for trip friend */}
      {hasBackpack && (
        <mesh position={[-0.18, 0.36, -0.22]}>
          <boxGeometry args={[0.32, 0.42, 0.2]} />
          <meshStandardMaterial color="#115e59" roughness={0.6} />
        </mesh>
      )}

      {/* Torso */}
      <mesh position={[0, 0.34, 0]}>
        <capsuleGeometry args={[0.25, 0.32, 10, 18]} />
        <meshStandardMaterial color={shirtColor} roughness={0.5} />
      </mesh>

      {/* Arms */}
      <mesh
        position={[-0.31, 0.36, armDirection === 1 ? 0.1 : 0]}
        rotation={[0, 0, armDirection === 1 ? 0.5 : 0.35]}
      >
        <capsuleGeometry args={[0.075, 0.24, 6, 12]} />
        <meshStandardMaterial color={skinColor} roughness={0.55} />
      </mesh>
      <mesh
        position={[0.31, 0.36, armDirection === -1 ? 0.1 : 0]}
        rotation={[0, 0, armDirection === -1 ? -0.5 : -0.35]}
      >
        <capsuleGeometry args={[0.075, 0.24, 6, 12]} />
        <meshStandardMaterial color={skinColor} roughness={0.55} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 0.88, 0]}>
        <sphereGeometry args={[0.25, 24, 24]} />
        <meshStandardMaterial color={skinColor} roughness={0.5} />
      </mesh>

      {/* Hair / Cap */}
      {hasCap ? (
        <group position={[0, 1.03, 0]}>
          <mesh>
            <sphereGeometry args={[0.255, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={shirtColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.02, 0.22]} rotation={[0.15, 0, 0]}>
            <boxGeometry args={[0.32, 0.04, 0.2]} />
            <meshStandardMaterial color="#115e59" roughness={0.5} />
          </mesh>
        </group>
      ) : (
        <mesh position={[0, 0.99, -0.03]}>
          <sphereGeometry args={[0.255, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color={hairColor} roughness={0.65} />
        </mesh>
      )}

      {/* Expressive Eyes (sclera + pupil) */}
      <group position={[0, 0.9, 0.215]}>
        <mesh position={[-0.085, 0, 0]}>
          <sphereGeometry args={[0.042, 12, 12]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-0.085, 0, 0.026]}>
          <sphereGeometry args={[0.022, 10, 10]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>

        <mesh position={[0.085, 0, 0]}>
          <sphereGeometry args={[0.042, 12, 12]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0.085, 0, 0.026]}>
          <sphereGeometry args={[0.022, 10, 10]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>

      {/* Eyebrows */}
      <mesh position={[-0.085, 0.97, 0.22]} rotation={[0, 0, 0.1]}>
        <boxGeometry args={[0.08, 0.018, 0.02]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>
      <mesh position={[0.085, 0.97, 0.22]} rotation={[0, 0, -0.1]}>
        <boxGeometry args={[0.08, 0.018, 0.02]} />
        <meshStandardMaterial color={hairColor} />
      </mesh>

      {/* Glasses */}
      {hasGlasses && (
        <group position={[0, 0.9, 0.245]}>
          <mesh position={[-0.085, 0, 0]}>
            <torusGeometry args={[0.058, 0.01, 8, 20]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0.085, 0, 0]}>
            <torusGeometry args={[0.058, 0.01, 8, 20]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.06, 0.012, 0.012]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        </group>
      )}

      {/* Smile */}
      <mesh position={[0, 0.8, 0.225]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.055, 0.014, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#7c2d12" />
      </mesh>
    </group>
  );
}

function TripBillScene({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 5, 4]} intensity={1.1} />
      <directionalLight position={[-3, 2, 2]} intensity={0.4} />

      <ExpressiveFriend
        position={[-1.12, -0.25, 0.05]}
        shirtColor="#0f766e"
        skinColor="#fdba74"
        hairColor="#1e293b"
        hasCap
        hasBackpack
        phase={0}
        reducedMotion={reducedMotion}
        armDirection={-1}
      />

      <ExpressiveFriend
        position={[0, -0.18, -0.28]}
        shirtColor="#d97706"
        skinColor="#fed7aa"
        hairColor="#451a03"
        phase={1.6}
        reducedMotion={reducedMotion}
      />

      <ExpressiveFriend
        position={[1.12, -0.25, 0.05]}
        shirtColor="#1e293b"
        skinColor="#fdba74"
        hairColor="#0f172a"
        hasGlasses
        phase={3.1}
        reducedMotion={reducedMotion}
        armDirection={1}
      />

      {/* Shared Table & Trip Receipt */}
      <mesh position={[0, -0.45, 0.28]}>
        <boxGeometry args={[2.2, 0.12, 1.0]} />
        <meshStandardMaterial color="#e7e2d8" roughness={0.7} />
      </mesh>
      <mesh position={[0, -0.34, 0.35]} rotation={[-0.35, 0, 0]}>
        <boxGeometry args={[0.72, 0.04, 0.52]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.31, 0.32]} rotation={[-0.35, 0, 0]}>
        <boxGeometry args={[0.45, 0.02, 0.06]} />
        <meshStandardMaterial color="#0f766e" />
      </mesh>
    </>
  );
}

export default function CartoonHero3D({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  return (
    <div
      className="h-72 sm:h-80 w-full rounded-2xl overflow-hidden border border-[#E7E2D8] bg-gradient-to-b from-[#FFFDF9] to-[#ECFDF5]"
      aria-label="Interactive 3D cartoon scene of three friends back from a trip sorting out bills"
    >
      <Canvas camera={{ position: [0, 0.78, 3.65], fov: 42 }}>
        <TripBillScene reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
