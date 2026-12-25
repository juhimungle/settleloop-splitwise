"use client";

import React from "react";
import { motion } from "framer-motion";

export default function CartoonHero2D({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const floatAnim = (delay: number) =>
    reducedMotion
      ? undefined
      : {
          y: [0, -6, 0],
          transition: { repeat: Infinity, duration: 2.8, delay, ease: "easeInOut" as const },
        };

  return (
    <div
      className="relative h-72 sm:h-80 w-full rounded-2xl border border-[#E7E2D8] bg-gradient-to-b from-[#FFFDF9] to-[#ECFDF5] overflow-hidden flex items-center justify-center p-4"
      role="img"
      aria-label="Illustrated cartoon of three friends back from a trip sorting out shared bills together"
    >
      <svg
        viewBox="0 0 420 250"
        className="w-full h-full max-w-[400px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Warm sun / backdrop circle */}
        <circle cx="210" cy="128" r="92" fill="#FEF3C7" opacity="0.65" />

        {/* Friend 1 (Left - Teal sweater, cap) */}
        <motion.g animate={floatAnim(0)}>
          {/* Backpack */}
          <rect x="64" y="114" width="22" height="44" rx="8" fill="#115E59" />
          {/* Torso */}
          <rect x="74" y="110" width="52" height="58" rx="20" fill="#0F766E" />
          {/* Arm pointing to receipt */}
          <path
            d="M120 128 Q145 126 158 142"
            stroke="#FDBA74"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Head */}
          <circle cx="100" cy="84" r="24" fill="#FDBA74" />
          {/* Cap */}
          <path d="M76 78 C78 58 122 58 124 78 Z" fill="#0F766E" />
          <rect x="96" y="72" width="34" height="7" rx="3.5" fill="#115E59" />
          {/* Eyes & Smile */}
          <circle cx="92" cy="86" r="3" fill="#0F172A" />
          <circle cx="108" cy="86" r="3" fill="#0F172A" />
          <path
            d="M93 95 Q100 101 107 95"
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </motion.g>

        {/* Friend 2 (Center - Warm Amber hoodie, wavy hair, holding phone/bill) */}
        <motion.g animate={floatAnim(0.4)}>
          {/* Hair back */}
          <circle cx="210" cy="70" r="27" fill="#451A03" />
          {/* Torso */}
          <rect x="182" y="102" width="56" height="64" rx="22" fill="#D97706" />
          {/* Head */}
          <circle cx="210" cy="76" r="24" fill="#FED7AA" />
          {/* Hair bangs */}
          <path
            d="M186 72 C192 54 228 54 234 72 C222 65 198 65 186 72 Z"
            fill="#451A03"
          />
          {/* Eyebrows */}
          <path d="M196 71 Q201 68 205 71" stroke="#451A03" strokeWidth="2" strokeLinecap="round" />
          <path d="M215 71 Q219 68 224 71" stroke="#451A03" strokeWidth="2" strokeLinecap="round" />
          {/* Eyes & Smile */}
          <circle cx="201" cy="78" r="3" fill="#0F172A" />
          <circle cx="219" cy="78" r="3" fill="#0F172A" />
          <path
            d="M202 88 Q210 95 218 88"
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </motion.g>

        {/* Friend 3 (Right - Slate/Blue jacket, glasses) */}
        <motion.g animate={floatAnim(0.8)}>
          {/* Torso */}
          <rect x="294" y="110" width="52" height="58" rx="20" fill="#1E293B" />
          {/* Arm */}
          <path
            d="M298 128 Q274 126 262 142"
            stroke="#FDBA74"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Head */}
          <circle cx="320" cy="84" r="24" fill="#FDBA74" />
          {/* Hair */}
          <path
            d="M296 78 C298 56 342 56 344 78 C332 68 308 68 296 78 Z"
            fill="#1E293B"
          />
          {/* Glasses */}
          <circle cx="311" cy="85" r="6.5" stroke="#0F172A" strokeWidth="2" fill="#FFFFFF" fillOpacity="0.4" />
          <circle cx="329" cy="85" r="6.5" stroke="#0F172A" strokeWidth="2" fill="#FFFFFF" fillOpacity="0.4" />
          <line x1="317.5" y1="85" x2="322.5" y2="85" stroke="#0F172A" strokeWidth="2" />
          <circle cx="311" cy="85" r="2.2" fill="#0F172A" />
          <circle cx="329" cy="85" r="2.2" fill="#0F172A" />
          <path
            d="M313 96 Q320 101 327 96"
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </motion.g>

        {/* Shared Trip Table & Receipt */}
        <rect x="132" y="156" width="156" height="16" rx="8" fill="#E7E2D8" />
        <rect
          x="170"
          y="128"
          width="80"
          height="54"
          rx="8"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="2"
        />
        <line x1="184" y1="143" x2="236" y2="143" stroke="#0F766E" strokeWidth="3" strokeLinecap="round" />
        <line x1="184" y1="154" x2="226" y2="154" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="184" y1="165" x2="218" y2="165" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
        {/* Checkmark badge */}
        <circle cx="242" cy="134" r="10" fill="#0F766E" />
        <path
          d="M238 134 L241 137 L247 131"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
