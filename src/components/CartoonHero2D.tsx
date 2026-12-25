import React from "react";

export default function CartoonFriendsIllustration() {
  return (
    <div className="rounded-[32px] bg-[#DFE1FB] p-6">
      <svg
        viewBox="0 0 480 360"
        className="w-full h-auto"
        role="img"
        aria-label="Three cartoon friends with their trip bills"
      >
        <ellipse cx="240" cy="326" rx="200" ry="18" fill="#C3C7F4" />
        <g className="animate-bob-1">
          <rect x="62" y="180" width="92" height="140" rx="44" fill="#3438B8" />
          <circle cx="108" cy="142" r="50" fill="#F2C29B" />
          <path
            d="M58 138 Q62 80 112 88 Q158 92 158 140 Q130 110 58 138Z"
            fill="#2B1B17"
          />
          <circle cx="92" cy="146" r="5" fill="#161A3A" />
          <circle cx="124" cy="146" r="5" fill="#161A3A" />
          <path
            d="M90 166 Q108 182 126 166"
            stroke="#161A3A"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
        </g>
        <g className="animate-bob-2">
          <rect x="194" y="166" width="92" height="154" rx="44" fill="#F08A3C" />
          <circle cx="240" cy="124" r="52" fill="#C98B64" />
          <path
            d="M188 126 Q182 62 244 68 Q300 70 292 140 Q270 92 188 126Z"
            fill="#161A3A"
          />
          <circle cx="223" cy="128" r="5" fill="#161A3A" />
          <circle cx="257" cy="128" r="5" fill="#161A3A" />
          <path
            d="M222 148 Q240 164 258 148"
            stroke="#161A3A"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
          <rect x="212" y="214" width="56" height="70" rx="6" fill="#FFFFFF" />
          <path
            d="M222 232h36M222 248h36M222 264h22"
            stroke="#3438B8"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
        <g className="animate-bob-3">
          <rect x="326" y="184" width="92" height="136" rx="44" fill="#138A7E" />
          <circle cx="372" cy="148" r="48" fill="#E0A87E" />
          <path
            d="M324 146 Q330 92 374 96 Q422 96 420 148 Q400 118 324 146Z"
            fill="#5B3320"
          />
          <circle cx="357" cy="152" r="5" fill="#161A3A" />
          <circle cx="388" cy="152" r="5" fill="#161A3A" />
          <path
            d="M356 170 Q372 184 389 170"
            stroke="#161A3A"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
