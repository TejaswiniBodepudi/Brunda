import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tejstitch-wine focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none min-h-[48px] px-5 py-3 text-base',
  {
    variants: {
      variant: {
        primary: 'bg-tejstitch-wine text-white hover:bg-tejstitch-burgundy shadow-sm',
        secondary: 'bg-tejstitch-beige text-tejstitch-charcoal hover:bg-tejstitch-rose/40 border border-tejstitch-rose/50',
        outline: 'border-2 border-tejstitch-wine text-tejstitch-wine bg-white hover:bg-tejstitch-cream',
        ghost: 'text-tejstitch-charcoal hover:bg-tejstitch-beige/60',
      },
      size: {
        default: 'min-h-[48px] px-5 py-3',
        lg: 'min-h-[54px] px-7 py-3.5 text-lg',
        sm: 'min-h-[40px] px-3.5 py-2 text-sm',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
);
Button.displayName = 'Button';
