'use client';
import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise(resolve => {
      setDialog({ ...options, resolve });
    });
  }, []);

  const handleConfirm = () => { dialog?.resolve(true); setDialog(null); };
  const handleCancel = () => { dialog?.resolve(false); setDialog(null); };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {dialog && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4" onClick={handleCancel}>
          <div className="w-full max-w-sm rounded-modal bg-white p-6 shadow-modal" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${dialog.destructive ? 'bg-terra/10' : 'bg-gold/10'}`}>
                <AlertTriangle size={20} className={dialog.destructive ? 'text-terra' : 'text-gold'} />
              </div>
              <div>
                <h3 className="font-display text-lg text-forest">{dialog.title}</h3>
                <p className="mt-1 text-sm text-trail">{dialog.message}</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={handleCancel} className="rounded-btn border border-forest/20 px-4 py-2 text-sm text-forest hover:bg-mist">
                {dialog.cancelText || 'Cancel'}
              </button>
              <button onClick={handleConfirm} className={`rounded-btn px-4 py-2 text-sm font-medium text-white ${dialog.destructive ? 'bg-terra hover:bg-terra/90' : 'bg-forest hover:bg-forest/90'}`}>
                {dialog.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
