import React from 'react';

export default function KpiCard({ title, value, sub, icon: Icon, accent = 'slate' }) {
  const accentMap = {
    emerald: {
      card: 'border-slate-200 bg-white',
      icon: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    },
    amber: {
      card: 'border-slate-200 bg-white',
      icon: 'bg-amber-50 text-amber-600 border-amber-200',
    },
    cyan: {
      card: 'border-slate-200 bg-white',
      icon: 'bg-sky-50 text-sky-600 border-sky-200',
    },
    rose: {
      card: 'border-slate-200 bg-white',
      icon: 'bg-rose-50 text-rose-600 border-rose-200',
    },
    slate: {
      card: 'border-slate-200 bg-white',
      icon: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    },
  };

  const styles = accentMap[accent] || accentMap.slate;

  return (
    <div className={`rounded-2xl border p-4.5 shadow-xs ${styles.card}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</span>
        {Icon && (
          <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${styles.icon}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="text-xl sm:text-2xl font-black text-slate-900 mt-2 tabular-nums">{value}</div>
      {sub && <div className="text-[11px] text-slate-500 mt-1">{sub}</div>}
    </div>
  );
}
