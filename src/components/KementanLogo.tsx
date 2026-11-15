import React from 'react';

interface KementanLogoProps {
  className?: string;
}

const KEMENTAN_SVG_MARKUP = `
<svg viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg">
  <!-- Outer 5-lobed scalloped golden seal -->
  <path
    d="M110 10 C128 10 137 22 152 28 C168 34 184 34 193 48 C202 62 195 78 201 95 C207 112 214 126 205 142 C196 158 182 161 171 175 C160 189 156 204 139 208 C122 212 120 202 110 202 C100 202 98 212 81 208 C64 204 60 189 49 175 C38 161 24 158 15 142 C6 126 13 112 19 95 C25 78 18 62 27 48 C36 34 52 34 68 28 C83 22 92 10 110 10 Z"
    fill="#FACC15"
    stroke="#A16207"
    stroke-width="6"
    stroke-linejoin="round"
  />
  <!-- Crimson Red Inner Ring -->
  <circle cx="110" cy="112" r="68" fill="#FEF08A" stroke="#DC2626" stroke-width="8" />
  <!-- Center Vertical Stem & 3 Green Leaves -->
  <path
    d="M110 144 V82"
    stroke="#15803D"
    stroke-width="6"
    stroke-linecap="round"
  />
  <path
    d="M100 142 V120 M120 142 V120"
    stroke="#15803D"
    stroke-width="5"
    stroke-linecap="round"
  />
  <!-- Top Leaf -->
  <path
    d="M110 48 C125 65 127 87 110 105 C93 87 95 65 110 48 Z"
    fill="#EAB308"
    stroke="#15803D"
    stroke-width="5"
    stroke-linejoin="round"
  />
  <!-- Left Leaf -->
  <path
    d="M62 84 C84 82 102 96 105 120 C83 121 67 107 62 84 Z"
    fill="#EAB308"
    stroke="#15803D"
    stroke-width="5"
    stroke-linejoin="round"
  />
  <!-- Right Leaf -->
  <path
    d="M158 84 C136 82 118 96 115 120 C137 121 153 107 158 84 Z"
    fill="#EAB308"
    stroke="#15803D"
    stroke-width="5"
    stroke-linejoin="round"
  />
  <!-- Blue Water Wave underneath -->
  <path
    d="M78 153 Q110 172 142 153 Q110 163 78 153 Z"
    fill="#0284C7"
    stroke="#0369A1"
    stroke-width="2"
    stroke-linejoin="round"
  />
</svg>
`;

export const KementanLogo: React.FC<KementanLogoProps> = ({ className = 'w-32 h-32' }) => {
  return (
    <svg
      viewBox="0 0 220 220"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Lambang Kementerian Pertanian Republik Indonesia"
    >
      <path
        d="M110 10 C128 10 137 22 152 28 C168 34 184 34 193 48 C202 62 195 78 201 95 C207 112 214 126 205 142 C196 158 182 161 171 175 C160 189 156 204 139 208 C122 212 120 202 110 202 C100 202 98 212 81 208 C64 204 60 189 49 175 C38 161 24 158 15 142 C6 126 13 112 19 95 C25 78 18 62 27 48 C36 34 52 34 68 28 C83 22 92 10 110 10 Z"
        fill="#FACC15"
        stroke="#A16207"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <circle cx="110" cy="112" r="68" fill="#FEF08A" stroke="#DC2626" strokeWidth="8" />
      <path d="M110 144 V82" stroke="#15803D" strokeWidth="6" strokeLinecap="round" />
      <path d="M100 142 V120 M120 142 V120" stroke="#15803D" strokeWidth="5" strokeLinecap="round" />
      <path
        d="M110 48 C125 65 127 87 110 105 C93 87 95 65 110 48 Z"
        fill="#EAB308"
        stroke="#15803D"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M62 84 C84 82 102 96 105 120 C83 121 67 107 62 84 Z"
        fill="#EAB308"
        stroke="#15803D"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M158 84 C136 82 118 96 115 120 C137 121 153 107 158 84 Z"
        fill="#EAB308"
        stroke="#15803D"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M78 153 Q110 172 142 153 Q110 163 78 153 Z"
        fill="#0284C7"
        stroke="#0369A1"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export async function renderKementanLogoPngDataUrl(sizePx = 320): Promise<string> {
  return new Promise((resolve) => {
    const svgBlob = new Blob([KEMENTAN_SVG_MARKUP.trim()], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = sizePx;
      canvas.height = sizePx;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, sizePx, sizePx);
        ctx.drawImage(img, 0, 0, sizePx, sizePx);
      }
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('');
    };
    img.src = url;
  });
}
