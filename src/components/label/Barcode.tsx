"use client";

import React from 'react';

interface BarcodeProps {
  value: string;
  className?: string;
}

export function Barcode({ value, className }: BarcodeProps) {
  // Simple representation of a barcode for visual preview
  // In a production app, we would use JsBarcode or similar
  const segments = React.useMemo(() => {
    const bars = [];
    const seed = value.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const pattern = (seed % 1000).toString(2).padStart(10, '0');
    
    for (let i = 0; i < 40; i++) {
      const isBlack = (i + seed) % 3 !== 0;
      bars.push(isBlack);
    }
    return bars;
  }, [value]);

  return (
    <div className={`flex flex-col items-center justify-center bg-white p-1 ${className}`}>
      <div className="flex items-stretch h-8 w-full gap-[1px]">
        {segments.map((isBlack, i) => (
          <div
            key={i}
            className={`flex-1 ${isBlack ? 'bg-black' : 'bg-transparent'}`}
          />
        ))}
      </div>
      <span className="text-[8px] font-mono mt-0.5 tracking-[0.2em]">{value}</span>
    </div>
  );
}