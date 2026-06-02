import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type Toast = { id: number; type: "success" | "error" | "info"; message: string };

const ToastContext = createContext<{ toasts: Toast[]; showToast: (type: Toast["type"], message: string) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const value = useMemo(
    () => ({
      toasts,
      showToast: (type: Toast["type"], message: string) => {
        const id = Date.now();
        setToasts((items) => [{ id, type, message }, ...items].slice(0, 3));
        window.setTimeout(() => setToasts((items) => items.filter((toast) => toast.id !== id)), 4000);
      }
    }),
    [toasts]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
