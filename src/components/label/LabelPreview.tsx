
"use client";

import React from 'react';
import { LabelData } from '@/types/label';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface LabelPreviewProps {
  data: LabelData;
  scale?: number;
  className?: string;
}

export function LabelPreview({ data, scale = 1, className }: LabelPreviewProps) {
  const { width, height } = data.size;
  
  // Base dimensions in pixels (assuming 1mm = 3.78px for screen display)
  const pxWidth = width * 3.78 * scale;
  const pxHeight = height * 3.78 * scale;

  // Base font size scaling
  const baseFontSize = Math.max(8, (width / 100) * 12);
  const productNameMultiplier = data.productNameFontSize || 1.1;

  return (
    <div
      className={cn(
        "bg-white border border-gray-200 shadow-md overflow-hidden p-3 flex flex-col justify-between font-sans text-black select-none transition-all duration-300",
        className
      )}
      style={{
        width: `${pxWidth}px`,
        height: `${pxHeight}px`,
        fontSize: `${baseFontSize}px`,
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-black pb-2 mb-1">
        {data.logoUrl && (
          <div className="relative shrink-0" style={{ width: `${pxWidth * 0.15}px`, height: `${pxWidth * 0.15}px` }}>
            <Image
              src={data.logoUrl}
              alt="Logo"
              fill
              className="object-contain"
              data-ai-hint="supermarket logo"
            />
          </div>
        )}
        <div className="flex-1 text-center">
          <h2 className="font-bold uppercase tracking-wider text-[1.2em] leading-tight">{data.storeName}</h2>
        </div>
      </div>

      {/* Product Name Bilingual */}
      <div className="flex flex-col gap-1 items-center justify-center flex-1 py-1 text-center">
        <div 
          className="font-bold uppercase leading-tight line-clamp-2"
          style={{ fontSize: `${productNameMultiplier}em` }}
        >
          {data.productNameEn}
        </div>
        <div 
          className="font-bold leading-tight line-clamp-2" 
          dir="rtl"
          style={{ fontSize: `${productNameMultiplier + 0.1}em` }}
        >
          {data.productNameAr}
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[0.9em] border-t border-black pt-1 mt-1">
        <div className="flex justify-between border-b border-gray-200 items-center">
          <span className="opacity-70">Weight:</span>
          <span className="font-semibold">{data.weight.toFixed(3)} {data.weightUnit}</span>
        </div>
        <div className="flex justify-between border-b border-gray-200 items-center">
          <span className="opacity-70">Rate:</span>
          <span className="font-semibold">{data.rate.toFixed(2)} /{data.weightUnit}</span>
        </div>
        <div className="flex justify-between border-b border-gray-200 items-center">
          <span className="opacity-70">Packed:</span>
          <span className="font-semibold">{data.packedOn}</span>
        </div>
        <div className="flex justify-between border-b border-gray-200 items-center">
          <span className="opacity-70">Expiry:</span>
          <span className="font-semibold">{data.expiry}</span>
        </div>
        {/* Large Amount Display */}
        <div className="col-span-2 flex justify-between items-center mt-1 pt-1 bg-black/5 px-2 py-1 rounded">
          <span className="font-bold uppercase text-[0.8em]">Total Amount:</span>
          <span className="font-black text-[2.2em] leading-none">{data.amount.toFixed(2)} <span className="text-[0.5em]">QR</span></span>
        </div>
      </div>
    </div>
  );
}
