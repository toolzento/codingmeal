import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: React.ReactNode;
}

export function StatCard({ label, value, helper, icon }: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">{label}</span>
        {icon && <span className="text-orange-500">{icon}</span>}
      </div>
      <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-slate-50">
        {value}
      </div>
      {helper && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{helper}</p>
      )}
    </div>
  );
}
