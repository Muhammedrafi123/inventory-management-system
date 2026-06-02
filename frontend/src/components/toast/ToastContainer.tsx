import { CheckCircle2, Info, XCircle } from "lucide-react";
import { useToast } from "./ToastContext";

export function ToastContainer() {
  const { toasts } = useToast();
  return (
    <div className="toast-stack">
      {toasts.map((toast) => {
        const Icon = toast.type === "success" ? CheckCircle2 : toast.type === "error" ? XCircle : Info;
        return (
          <div key={toast.id} className={`toast ${toast.type}`}>
            <Icon size={18} />
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}
