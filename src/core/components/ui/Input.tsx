import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className = '', ...props }, ref) {
    return (
      <input
        ref={ref}
        className={`neu-input px-4 py-2 text-sm text-ink placeholder:text-ink-soft ${className}`}
        {...props}
      />
    );
  },
);
