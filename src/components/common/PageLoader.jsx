import React from 'react';
import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ size = 'md', className = '' }) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  };

  return (
    <Loader2
      className={`animate-spin text-[#2563EB] ${sizeClasses[size] || sizeClasses.md} ${className}`}
      aria-hidden="true"
    />
  );
}

export default function PageLoader({ label = 'Loading...', rows = 0, fullScreen = false }) {
  if (fullScreen) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex flex-col items-center justify-center gap-3 px-4 text-slate-200">
        <div className="w-11 h-11 rounded-xl bg-blue-500/15 border border-blue-400/30 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-blue-400" aria-hidden="true" />
        </div>
        <p className="text-[13px] font-medium text-slate-300 tracking-tight">{label}</p>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-6 sm:p-8"
    >
      <div className="flex flex-col items-center justify-center gap-2.5 py-4">
        <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center">
          <LoadingSpinner size="md" />
        </div>
        <p className="text-[13.5px] font-medium text-[#475569]">{label}</p>
      </div>

      {rows > 0 && (
        <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-5">
          {Array.from({ length: rows }).map((_, index) => (
            <div
              key={index}
              className="h-11 rounded-lg bg-slate-100/80 animate-pulse"
            />
          ))}
        </div>
      )}
    </div>
  );
}
