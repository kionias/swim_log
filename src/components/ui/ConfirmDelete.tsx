import React, { createContext, useContext, useState } from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';

interface Request {
  title: string;
  description: string;
  resolve: (confirmed: boolean) => void;
}

const ConfirmDeleteContext = createContext<(title: string, description: string) => Promise<boolean>>(
  async () => false
);

/** const confirmDelete = useConfirmDelete(); if (!(await confirmDelete(title, description))) return; */
export const useConfirmDelete = () => useContext(ConfirmDeleteContext);

export const ConfirmDeleteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [request, setRequest] = useState<Request | null>(null);
  const confirmDelete = (title: string, description: string) =>
    new Promise<boolean>((resolve) => setRequest({ title, description, resolve }));
  const answer = (confirmed: boolean) => {
    request?.resolve(confirmed);
    setRequest(null);
  };

  return (
    <ConfirmDeleteContext.Provider value={confirmDelete}>
      {children}
      <AlertDialog.Root open={Boolean(request)} onOpenChange={(open) => !open && answer(false)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-[70] flex items-center justify-center bg-ocean-950/45 p-4 backdrop-blur-sm">
            <AlertDialog.Content className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl focus:outline-none">
              <AlertDialog.Title className="text-lg font-extrabold text-slate-900">
                {request?.title}
              </AlertDialog.Title>
              <AlertDialog.Description className="mt-2 text-sm leading-relaxed text-slate-600">
                {request?.description}
              </AlertDialog.Description>
              <div className="mt-6 flex gap-2">
                <AlertDialog.Cancel className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
                  취소
                </AlertDialog.Cancel>
                <AlertDialog.Action
                  onClick={() => answer(true)}
                  className="flex-1 rounded-xl bg-rose-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-rose-700"
                >
                  삭제
                </AlertDialog.Action>
              </div>
            </AlertDialog.Content>
          </AlertDialog.Overlay>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </ConfirmDeleteContext.Provider>
  );
};
