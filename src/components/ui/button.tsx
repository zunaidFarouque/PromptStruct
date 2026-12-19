import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'secondary', size = 'md', children, disabled, ...props }, ref) => {
    const base = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer';

    const variants = {
      // Soft monochrome button — comfortable contrast without glare
      primary: 'bg-zinc-200 hover:bg-zinc-100 text-zinc-950 font-semibold shadow-sm border border-zinc-300/60',
      secondary: 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 hover:border-zinc-700 shadow-sm',
      outline: 'bg-transparent hover:bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700',
      ghost: 'bg-transparent hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100',
      danger: 'bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/60 shadow-sm',
      accent: 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-600 shadow-sm',
    };

    const sizes = {
      xs: 'text-xs px-2 py-1 gap-1 h-6',
      sm: 'text-xs px-2.5 py-1.5 gap-1.5 h-8',
      md: 'text-sm px-3.5 py-2 gap-2 h-9',
      lg: 'text-base px-5 py-2.5 gap-2.5 h-11',
      icon: 'h-8 w-8 p-0',
    };

    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
