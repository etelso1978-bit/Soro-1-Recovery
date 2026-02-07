
import React from 'react';

interface StatsCardProps {
  label: string;
  value: string | number;
  subValue?: string;
  variant?: 'default' | 'success' | 'danger' | 'warning';
}

const StatsCard: React.FC<StatsCardProps> = ({ label, value, subValue, variant = 'default' }) => {
  const variantStyles = {
    default: 'border-slate-700 bg-slate-800/50',
    success: 'border-emerald-500/30 bg-emerald-500/5',
    danger: 'border-rose-500/30 bg-rose-500/5',
    warning: 'border-amber-500/30 bg-amber-500/5',
  };

  const textStyles = {
    default: 'text-slate-100',
    success: 'text-emerald-400',
    danger: 'text-rose-400',
    warning: 'text-amber-400',
  };

  return (
    <div className={`p-4 rounded-xl border ${variantStyles[variant]} backdrop-blur-sm transition-all hover:shadow-lg`}>
      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">{label}</p>
      <div className="flex items-baseline gap-2">
        <h3 className={`text-2xl font-bold mono ${textStyles[variant]}`}>{value}</h3>
        {subValue && <span className="text-xs text-slate-500">{subValue}</span>}
      </div>
    </div>
  );
};

export default StatsCard;
