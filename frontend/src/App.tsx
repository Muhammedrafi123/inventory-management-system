import { useState } from "react";
import { BarChart3, Boxes, ClipboardList } from "lucide-react";
import { AppLayout } from "./components/layout/AppLayout";
import { ToastProvider } from "./components/toast/ToastContext";
import { DashboardPage } from "./pages/DashboardPage";
import { ProductsPage } from "./pages/ProductsPage";
import { AuditLogPage } from "./pages/AuditLogPage";

export type PageName = "dashboard" | "products" | "audit";
export type ProductIntent =
  | { type: "filter"; filter: "all" | "low" | "out" }
  | { type: "openAdd" }
  | { type: "openImport" }
  | { type: "openDetail"; productId: number }
  | null;

const nav = [
  { id: "dashboard" as const, label: "Dashboard", icon: BarChart3 },
  { id: "products" as const, label: "Products", icon: Boxes },
  { id: "audit" as const, label: "Audit Log", icon: ClipboardList }
];

export function App() {
  const [page, setPage] = useState<PageName>("dashboard");
  const [productIntent, setProductIntent] = useState<ProductIntent>(null);

  const handleNavigate = (nextPage: PageName) => {
    if (nextPage !== "products") setProductIntent(null);
    setPage(nextPage);
  };

  const openProducts = (intent: ProductIntent = null) => {
    setProductIntent(intent);
    setPage("products");
  };

  return (
    <ToastProvider>
      <AppLayout nav={nav} activePage={page} onNavigate={handleNavigate}>
        {page === "dashboard" && <DashboardPage onNavigate={handleNavigate} onOpenProducts={openProducts} />}
        {page === "products" && <ProductsPage intent={productIntent} onIntentHandled={() => setProductIntent(null)} />}
        {page === "audit" && <AuditLogPage />}
      </AppLayout>
    </ToastProvider>
  );
}
