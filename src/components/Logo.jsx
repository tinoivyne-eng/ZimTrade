import { APP_NAME } from "../config";

// The ZimTrade mark: a "Z" whose top and bottom strokes end in arrows (buying and selling)
export function LogoMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={APP_NAME}>
      <defs>
        <linearGradient id="zt-grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#12b76a" />
          <stop offset="1" stopColor="#085d3a" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="url(#zt-grad)" />
      <path
        d="M15 15 L49 15 L55 19 L49 23 L28 41 L49 41 L49 49 L15 49 L9 45 L15 41 L36 23 L15 23 Z"
        fill="#ffffff"
        stroke="#ffffff"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Mark + name. Use light on dark backgrounds (like the footer).
export default function Logo({ light = false, size = 36 }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <span
        className={`text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-slate-900"}`}
      >
        {APP_NAME}
        <span className="text-accent-400">.</span>
      </span>
    </span>
  );
}