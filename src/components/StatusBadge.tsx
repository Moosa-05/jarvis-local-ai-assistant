import React from 'react';
import { clsx } from 'clsx';

interface StatusBadgeProps {
  label: string;
  variant?: 'cyan' | 'yellow' | 'magenta' | 'green' | 'red' | 'blue';
  size?: 'sm' | 'md';
  dotPulse?: boolean;
  icon?: React.ReactNode;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  variant = 'cyan',
  size = 'md',
  dotPulse = true,
  icon,
}) => {
  const variantStyles = {
    cyan: 'bg-[#00F0FF]/10 text-[#00F0FF] border-[#00F0FF] shadow-[2px_2px_0px_0px_#00F0FF]',
    yellow: 'bg-[#FFE600]/10 text-[#FFE600] border-[#FFE600] shadow-[2px_2px_0px_0px_#FFE600]',
    magenta: 'bg-[#FF007A]/10 text-[#FF007A] border-[#FF007A] shadow-[2px_2px_0px_0px_#FF007A]',
    green: 'bg-emerald-500/10 text-emerald-400 border-emerald-400 shadow-[2px_2px_0px_0px_#10B981]',
    red: 'bg-rose-500/10 text-rose-400 border-rose-400 shadow-[2px_2px_0px_0px_#F43F5E]',
    blue: 'bg-blue-500/10 text-blue-400 border-blue-400 shadow-[2px_2px_0px_0px_#3B82F6]',
  };

  const dotColors = {
    cyan: 'bg-[#00F0FF]',
    yellow: 'bg-[#FFE600]',
    magenta: 'bg-[#FF007A]',
    green: 'bg-emerald-400',
    red: 'bg-rose-400',
    blue: 'bg-blue-400',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider border rounded-md border-black bg-slate-950/80 backdrop-blur-sm',
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs',
        variantStyles[variant]
      )}
    >
      {dotPulse && (
        <span className="relative flex h-2 w-2">
          <span
            className={clsx(
              'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
              dotColors[variant]
            )}
          />
          <span className={clsx('relative inline-flex rounded-full h-2 w-2', dotColors[variant])} />
        </span>
      )}
      {icon && <span className="text-current">{icon}</span>}
      <span>{label}</span>
    </span>
  );
};
