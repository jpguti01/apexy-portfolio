"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

type ToastKind = "success" | "error" | "info";
type Toast = {
  id: string;
  kind: ToastKind;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
};

type ToastContextValue = {
  show: (t: Omit<Toast, "id">) => string;
  success: (title: string, opts?: Partial<Omit<Toast, "id" | "kind" | "title">>) => string;
  error: (title: string, opts?: Partial<Omit<Toast, "id" | "kind" | "title">>) => string;
  info: (title: string, opts?: Partial<Omit<Toast, "id" | "kind" | "title">>) => string;
  dismiss: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const STYLES: Record<ToastKind, { Icon: typeof CheckCircle2; ringColor: string; iconColor: string }> = {
  success: { Icon: CheckCircle2, ringColor: "rgba(212,245,106,0.35)", iconColor: "#d4f56a" },
  error: { Icon: AlertTriangle, ringColor: "rgba(239,68,68,0.35)", iconColor: "#EF4444" },
  info: { Icon: Info, ringColor: "rgba(156,200,74,0.35)", iconColor: "#9cc84a" },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) { clearTimeout(timer); timers.current.delete(id); }
  }, []);

  const show = useCallback((t: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2, 10);
    setToasts((prev) => [...prev, { ...t, id }]);
    const ttl = t.kind === "error" ? 6000 : 4000;
    const timer = setTimeout(() => dismiss(id), ttl);
    timers.current.set(id, timer);
    return id;
  }, [dismiss]);

  const success = useCallback((title: string, opts?: Partial<Omit<Toast, "id" | "kind" | "title">>) => show({ kind: "success", title, ...opts }), [show]);
  const error = useCallback((title: string, opts?: Partial<Omit<Toast, "id" | "kind" | "title">>) => show({ kind: "error", title, ...opts }), [show]);
  const info = useCallback((title: string, opts?: Partial<Omit<Toast, "id" | "kind" | "title">>) => show({ kind: "info", title, ...opts }), [show]);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ show, success, error, info, dismiss }}>
      {children}
      <div aria-live="polite" role="status" className="fixed bottom-4 right-4 z-[200] flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => {
            const style = STYLES[t.kind];
            const Icon = style.Icon;
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, x: 80, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 80, scale: 0.96, transition: { duration: 0.14 } }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-auto min-w-[280px] max-w-sm bg-surface border rounded-card shadow-2xl overflow-hidden"
                style={{ borderColor: style.ringColor }}
              >
                <div className="flex items-start gap-3 p-3">
                  <span className="w-7 h-7 flex items-center justify-center rounded-full flex-shrink-0" style={{ background: `${style.iconColor}18` }}>
                    <Icon size={14} style={{ color: style.iconColor }} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary">{t.title}</p>
                    {t.description && <p className="text-xs text-text-muted mt-0.5 leading-relaxed">{t.description}</p>}
                    {t.action && (
                      <button onClick={() => { t.action?.onClick(); dismiss(t.id); }} className="mt-2 text-xs font-semibold text-[#d4f56a] hover:underline">{t.action.label}</button>
                    )}
                  </div>
                  <button onClick={() => dismiss(t.id)} aria-label="Fechar" className="w-6 h-6 flex items-center justify-center text-text-muted hover:text-text-primary transition-colors flex-shrink-0">
                    <X size={13} />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de <ToastProvider>.");
  return ctx;
}
