import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  description = 'Are you sure you want to proceed? This action cannot be undone.',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onConfirm?.();
              onClose?.();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-peach/50 dark:bg-teal-light flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5 text-coral-dark dark:text-coral" />
        </div>
        <div>
          <h3 className="font-serif text-lg font-semibold text-teal dark:text-canvas">{title}</h3>
          <p className="text-sm text-teal/80 dark:text-sage-light mt-1.5 leading-relaxed">
            {description}
          </p>
        </div>
      </div>
    </Modal>
  );
}
