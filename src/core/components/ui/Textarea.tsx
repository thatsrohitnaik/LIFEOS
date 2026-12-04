import { forwardRef } from 'react';
import type { TextareaHTMLAttributes } from 'react';

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className = '', ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={`neu-input min-h-[6rem] px-4 py-2 text-sm text-ink placeholder:text-ink-soft ${className}`}
      {...props}
    />
  );
});
