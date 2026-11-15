import React from 'react';

interface BppEmblemProps {
  className?: string;
}

export const BppEmblem: React.FC<BppEmblemProps> = ({ className = 'w-11 h-11' }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Lambang BPP Kaway XVI"
    >
      <path
        d="M32 5L55 13V31C55 44.5 45.2 54.8 32 59C18.8 54.8 9 44.5 9 31V13L32 5Z"
        fill="#14532D"
        stroke="#0F172A"
        strokeWidth="2"
      />
      <path
        d="M32 10L50 16.5V31C50 41.8 42.3 50.1 32 53.8C21.7 50.1 14 41.8 14 31V16.5L32 10Z"
        stroke="#A7F3D0"
        strokeWidth="1.2"
      />
      <path
        d="M32 45V21M32 28C27 28 23 24.5 23 20C27.5 20 31.5 23.2 32 28ZM32 34C37 34 41 30.5 41 26C36.5 26 32.5 29.2 32 34ZM32 39C27.5 39 24 35.8 24 31.5C28 31.5 31.5 34.6 32 39Z"
        stroke="#ECFDF5"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
