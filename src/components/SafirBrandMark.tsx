import React from 'react';

export const SafirBrandMark: React.FC<{ size?: 'md' | 'lg' }> = ({ size = 'lg' }) => {
  const boxClass =
    size === 'lg'
      ? 'w-24 h-24 rounded-[26px]'
      : 'w-14 h-14 rounded-[16px]';

  return (
    <div
      className={`${boxClass} bg-white shadow-md shadow-black/10 flex items-center justify-center select-none`}
      aria-label="نشان سفیر زبیلو"
    >
      <svg
        viewBox="0 0 80 80"
        className={size === 'lg' ? 'w-14 h-14' : 'w-9 h-9'}
        aria-hidden="true"
      >
        {/* Curved Basket Handle */}
        <path
          d="M23 34 C23 16, 57 16, 57 34"
          fill="none"
          stroke="#0F7B33"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        {/* Rim */}
        <rect x="11" y="32" width="58" height="6" rx="3" fill="#0F7B33" />
        {/* Basket Body */}
        <path
          d="M14 36 H66 L60 60 C58.8 64.5 55 67 50.5 67 H29.5 C25 67 21.2 64.5 20 60 L14 36 Z"
          fill="#0F7B33"
        />
        {/* Zabilo Smile */}
        <path
          d="M28 48 C34 56, 46 56, 52 48"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
