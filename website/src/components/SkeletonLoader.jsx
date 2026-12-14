import React from 'react';

export const SkeletonCard = () => (
  <div className="hb-card p-5 animate-pulse space-y-3">
    <div className="flex items-center justify-between">
      <div className="h-3 w-24 rounded bg-stone-800" />
      <div className="h-8 w-8 rounded-xl bg-stone-800" />
    </div>
    <div className="h-7 w-32 rounded bg-stone-800" />
    <div className="h-3 w-40 rounded bg-stone-900" />
  </div>
);

export const SkeletonChart = () => (
  <div className="hb-card p-6 h-[340px] animate-pulse flex flex-col justify-between">
    <div className="space-y-2">
      <div className="h-4 w-44 rounded bg-stone-800" />
      <div className="h-3 w-64 rounded bg-stone-900" />
    </div>
    <div className="h-52 w-full rounded-xl bg-stone-900/70" />
  </div>
);
