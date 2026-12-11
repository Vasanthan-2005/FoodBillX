import React from 'react';

export const SkeletonCard = () => (
  <div className="app-card p-5 animate-pulse space-y-3">
    <div className="flex justify-between items-center">
      <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-24" />
      <div className="h-9 w-9 bg-slate-200 dark:bg-slate-800 rounded-xl" />
    </div>
    <div className="h-7 bg-slate-200 dark:bg-slate-800 rounded w-32" />
    <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-28" />
  </div>
);

export const SkeletonChart = ({ heightClass = 'h-72' }) => (
  <div className="app-card p-6 animate-pulse space-y-4">
    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-48" />
    <div className={`${heightClass} bg-slate-100 dark:bg-slate-800/60 rounded-xl`} />
  </div>
);
