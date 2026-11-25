import React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-semibold text-tejstitch-charcoal">
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            'w-full min-h-[48px] rounded-xl border border-tejstitch-beige bg-white px-4 py-2.5 text-base text-tejstitch-charcoal placeholder:text-stone-400 focus:border-tejstitch-wine focus:outline-none focus:ring-2 focus:ring-tejstitch-wine/20',
            error && 'border-red-600 focus:border-red-600 focus:ring-red-200',
            className
          )}
          {...props}
        />
        {error && <p className="text-sm text-red-700 font-medium">{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';
