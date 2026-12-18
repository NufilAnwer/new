import React from 'react';

export interface BrandMarkProps {
  readonly size?: number;
}

export function BrandMark({ size = 32 }: BrandMarkProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="16" fill="#0F141F" />
      <rect x="2" y="2" width="60" height="60" rx="14" stroke="#2D3A52" strokeWidth="2" />
      <path
        d="M25 18C20.5 18 19 20.4 19 24.5V27.5C19 30.2 17.4 31.6 15 32C17.4 32.4 19 33.8 19 36.5V39.5C19 43.6 20.5 46 25 46"
        stroke="#60A5FA"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M39 18C43.5 18 45 20.4 45 24.5V27.5C45 30.2 46.6 31.6 49 32C46.6 32.4 45 33.8 45 36.5V39.5C45 43.6 43.5 46 39 46"
        stroke="#34D399"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="26" r="3" fill="#E2E8F0" />
      <circle cx="32" cy="38" r="3" fill="#60A5FA" />
    </svg>
  );
}
