import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  onClose: () => void;
  actions?: React.ReactNode; // buttons shown next to the close button
  size?: 'md' | 'xl' | '3xl';
  children: React.ReactNode;
}

const SIZES = { md: 'max-w-md', xl: 'max-w-xl', '3xl': 'max-w-3xl' };

/** Render it only while open. Escape, outside click, focus and scroll lock come from Radix. */
export const Modal: React.FC<ModalProps> = ({ title, onClose, actions, size = 'xl', children }) => (
  <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[60] flex items-center justify-center bg-ocean-950/45 p-3 backdrop-blur-sm sm:p-6">
        <Dialog.Content
          aria-describedby={undefined}
          className={`flex max-h-full w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl focus:outline-none ${SIZES[size]}`}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 py-3 pl-5 pr-3">
            <Dialog.Title className="text-base font-extrabold text-slate-900">{title}</Dialog.Title>
            <div className="flex items-center gap-1">
              {actions}
              <Dialog.Close
                aria-label="닫기"
                className="rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </Dialog.Content>
      </Dialog.Overlay>
    </Dialog.Portal>
  </Dialog.Root>
);
