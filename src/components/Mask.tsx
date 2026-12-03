import { useId } from "react";

export function Mask({ className = "" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const gold = `maskGold-${uid}`;
  const feather = `maskFeather-${uid}`;

  return (
    <svg
      className={className}
      viewBox="0 0 120 92"
      role="img"
      aria-label="Máscara de carnaval"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.45" stopColor="#ffc94d" />
          <stop offset="1" stopColor="#ff8a2b" />
        </linearGradient>
        <linearGradient id={feather} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#7a5cff" />
          <stop offset="1" stopColor="#ff3d8b" />
        </linearGradient>
      </defs>

      <g fill={`url(#${feather})`} opacity="0.9">
        <path d="M20 16 C32 22 46 34 54 40 C40 36 28 28 20 16 Z" />
        <path d="M100 16 C88 22 74 34 66 40 C80 36 92 28 100 16 Z" />
        <path d="M34 6 C44 16 54 30 58 38 C46 30 38 20 34 6 Z" />
        <path d="M86 6 C76 16 66 30 62 38 C74 30 82 20 86 6 Z" />
        <path d="M60 2 C66 14 66 26 60 40 C54 26 54 14 60 2 Z" />
      </g>

      <path
        fillRule="evenodd"
        fill={`url(#${gold})`}
        stroke="#ff3d8b"
        strokeWidth="2"
        strokeLinejoin="round"
        d="M6 48 C6 34 20 28 34 32 C44 35 52 40 60 40 C68 40 76 35 86 32 C100 28 114 34 114 48 C114 62 100 72 86 70 C72 68 66 60 60 60 C54 60 48 68 34 70 C20 72 6 62 6 48 Z
           M23 49 C23 44.88 28.85 41.5 36 41.5 C43.15 41.5 49 44.88 49 49 C49 53.12 43.15 56.5 36 56.5 C28.85 56.5 23 53.12 23 49 Z
           M71 49 C71 44.88 76.85 41.5 84 41.5 C91.15 41.5 97 44.88 97 49 C97 53.12 91.15 56.5 84 56.5 C76.85 56.5 71 53.12 71 49 Z"
      />

      <g fill="#fff8e1" opacity="0.85">
        <circle cx="18" cy="38" r="2" />
        <circle cx="102" cy="38" r="2" />
        <circle cx="60" cy="66" r="2.2" />
      </g>
    </svg>
  );
}
