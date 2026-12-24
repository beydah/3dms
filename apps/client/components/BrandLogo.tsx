import { useId } from "react";

export function BrandLogo({ className = "h-9 w-9" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-label="3DMS Studio Mark"
    >
      <defs>
        <linearGradient
          id={`${uid}-top`}
          x1="12"
          y1="8"
          x2="52"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="55%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
        <linearGradient
          id={`${uid}-left`}
          x1="10"
          y1="20"
          x2="32"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0891b2" />
          <stop offset="100%" stopColor="#164e63" />
        </linearGradient>
        <linearGradient
          id={`${uid}-mid`}
          x1="10"
          y1="30"
          x2="32"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#0891b2" />
        </linearGradient>
        <linearGradient
          id={`${uid}-rim`}
          x1="10"
          y1="6"
          x2="54"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.25" />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        fill="#131317"
        stroke="#27272a"
        strokeWidth="1.5"
      />
      <path d="M12 40.5 L32 52 L32 45.5 L12 34 Z" fill={`url(#${uid}-left)`} opacity="0.88" />
      <path
        d="M52 40.5 L32 52 L32 45.5 L52 34 Z"
        fill="#18181b"
        stroke="#27272a"
        strokeWidth="0.75"
      />
      <path d="M12 30.8 L32 42.3 L32 36.2 L12 24.7 Z" fill={`url(#${uid}-mid)`} />
      <path
        d="M52 30.8 L32 42.3 L32 36.2 L52 24.7 Z"
        fill="#18181b"
        stroke="#06b6d4"
        strokeOpacity="0.45"
        strokeWidth="0.8"
      />
      <path d="M32 10 L52 21.5 L32 33 L12 21.5 Z" fill={`url(#${uid}-top)`} />
      <path d="M32 15.8 L41.8 21.5 L32 27.2 L22.2 21.5 Z" fill="#09090b" fillOpacity="0.78" />
      <path d="M32 18.6 L36.8 21.5 L32 24.4 L27.2 21.5 Z" fill="#67e8f9" />
      <path
        d="M32 10 L52 21.5 L52 40.5 L32 52 L12 40.5 L12 21.5 Z"
        fill="none"
        stroke={`url(#${uid}-rim)`}
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <line
        x1="32"
        y1="33"
        x2="32"
        y2="52"
        stroke="#67e8f9"
        strokeOpacity="0.65"
        strokeWidth="1.15"
      />
    </svg>
  );
}
