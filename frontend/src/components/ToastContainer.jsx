import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const STYLE_MAP = {
  success: {
    wrap: 'border-emerald-200 bg-white text-slate-900',
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />,
  },
  error: {
    wrap: 'border-rose-200 bg-white text-slate-900',
    icon: <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />,
  },
  info: {
    wrap: 'border-sky-200 bg-white text-slate-900',
    icon: <Info className="h-4 w-4 shrink-0 text-sky-600" />,
  },
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2">
      {toasts.map((toast) => {
        const style = STYLE_MAP[toast.type] || STYLE_MAP.info;
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm shadow-lg ${style.wrap}`}
          >
            <div className="mt-0.5">{style.icon}</div>
            <p className="flex-1 text-xs leading-relaxed text-slate-800">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-slate-400 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
