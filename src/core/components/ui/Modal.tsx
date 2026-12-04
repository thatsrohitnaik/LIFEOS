import type { ReactNode } from 'react';
import { Button } from './Button';
import { Card } from './Card';

export interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({ open, title, onClose, children, footer }: ModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-ink/30 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <Card className="max-h-[90vh] w-full max-w-lg overflow-y-auto" role="dialog" aria-modal="true" aria-label={title}>
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-medium">{title}</h2>
          <Button variant="ghost" className="px-2 py-1" onClick={onClose} aria-label="Close">
            ✕
          </Button>
        </div>
        <div className="mt-4">{children}</div>
        {footer && <div className="mt-5 flex flex-wrap justify-end gap-3">{footer}</div>}
      </Card>
    </div>
  );
}
