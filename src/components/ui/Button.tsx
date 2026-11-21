import { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'outline' | 'ghost' | 'danger' | 'admin' | 'success';
type Size = 'sm' | 'md' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ' +
  'focus-visible:ring-offset-slate-50 dark:focus-visible:ring-offset-slate-950 ' +
  'disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-amber-500 text-slate-950 shadow-sm hover:bg-amber-400 focus-visible:ring-amber-500',
  outline:
    'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 ' +
    'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 ' +
    'focus-visible:ring-slate-400',
  ghost:
    'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 ' +
    'focus-visible:ring-slate-400',
  danger:
    'bg-rose-500 text-white shadow-sm hover:bg-rose-600 focus-visible:ring-rose-500',
  admin:
    'bg-purple-600 text-white shadow-sm hover:bg-purple-500 focus-visible:ring-purple-500',
  success:
    'bg-emerald-500 text-white shadow-sm hover:bg-emerald-600 focus-visible:ring-emerald-500',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  icon: 'h-9 w-9 p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', className = '', type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    />
  );
});
