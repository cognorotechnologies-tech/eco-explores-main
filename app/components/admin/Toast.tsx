'use client';
import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { CheckCircle, AlertCircle, X, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  toast: (type: ToastType, message: string) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: ToastType, message: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, type, message }]);
    // Error toasts stay longer (8s) since they contain important info
    const duration = type === 'error' ? 8000 : 4000;
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const value: ToastContextValue = {
    toast: addToast,
    success: (msg) => addToast('success', msg),
    error: (msg) => addToast('error', msg),
    info: (msg) => addToast('info', msg),
  };

  const icons = { success: CheckCircle, error: AlertCircle, info: Info };
  const styles = {
    success: {
      container: 'bg-white border-l-4 border-l-teal border border-teal/20',
      icon: 'text-teal',
      title: 'text-forest',
      message: 'text-trail',
    },
    error: {
      container: 'bg-white border-l-4 border-l-red-500 border border-red-200',
      icon: 'text-red-500',
      title: 'text-red-800',
      message: 'text-red-600',
    },
    info: {
      container: 'bg-white border-l-4 border-l-gold border border-gold/20',
      icon: 'text-gold',
      title: 'text-forest',
      message: 'text-trail',
    },
  };

  const titles = { success: 'Success', error: 'Error', info: 'Info' };

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Toast container — top-right for better visibility */}
      <div className="fixed top-20 right-6 z-[100] flex w-[380px] max-w-[calc(100vw-48px)] flex-col gap-3" aria-live="polite">
        {toasts.map(toast => {
          const Icon = icons[toast.type];
          const style = styles[toast.type];
          return (
            <div
              key={toast.id}
              className={`relative overflow-hidden rounded-lg shadow-lg ${style.container}`}
              style={{ animation: 'slideInRight 0.3s ease-out' }}
            >
              <div className="flex items-start gap-3 p-4">
                <div className="mt-0.5 shrink-0">
                  <Icon size={20} className={style.icon} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-semibold ${style.title}`}>{titles[toast.type]}</p>
                  <p className={`mt-1 text-[13px] leading-relaxed ${style.message}`}>{toast.message}</p>
                </div>
                <button
                  onClick={() => dismiss(toast.id)}
                  className="shrink-0 rounded p-1 text-trail/50 transition-colors hover:bg-mist hover:text-forest"
                >
                  <X size={16} />
                </button>
              </div>
              {/* Progress bar */}
              <div className="h-0.5 w-full bg-mist">
                <div
                  className={`h-full ${toast.type === 'error' ? 'bg-red-400' : toast.type === 'success' ? 'bg-teal' : 'bg-gold'}`}
                  style={{ animation: `shrink ${toast.type === 'error' ? '8s' : '4s'} linear forwards` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
