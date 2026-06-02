import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Box,
  CalendarDays,
  CircleDollarSign,
  ClipboardList,
  FileUp,
  PackageCheck,
  RefreshCw,
  ShoppingCart,
  SlidersHorizontal,
  Warehouse,
  XCircle
} from "lucide-react";
import type { PageName, ProductIntent } from "../App";
import { api } from "../lib/api";
import { formatCurrency, formatNumber, relativeTime } from "../lib/formatters";

function newestFirst<T extends { id: number; createdAt: string }>(items: T[]) {
  return [...items].sort((first, second) => {
    const timeDiff = new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime();
    return timeDiff === 0 ? second.id - first.id : timeDiff;
  });
}

export function DashboardPage({
  onNavigate,
  onOpenProducts
}: {
  onNavigate: (page: PageName) => void;
  onOpenProducts: (intent?: ProductIntent) => void;
}) {
  const { data, isLoading } = useQuery({ queryKey: ["summary"], queryFn: api.getSummary });
  const auditQuery = useQuery({
    queryKey: ["audit-logs", "dashboard"],
    queryFn: () => api.getAuditLogs({ page: 1, pageSize: 4 })
  });

  if (isLoading) return <div className="page-card">Loading dashboard...</div>;
  if (!data) return <div className="page-card">Unable to load dashboard.</div>;

  const healthyCount = Math.max(
    0,
    data.metrics.totalProducts - data.metrics.lowStockCount - data.metrics.outOfStockCount
  );
  const inventoryHealth =
    data.metrics.totalProducts === 0
      ? 100
      : Math.round((healthyCount / data.metrics.totalProducts) * 100);
  const safeHealth = Math.max(0, inventoryHealth);
  const healthStyle = {
    background: `conic-gradient(#22c55e ${safeHealth * 3.6}deg, #e8edf5 0deg)`
  };
  const totalProducts = Math.max(data.metrics.totalProducts, 1);
  const statusStyle = {
    background: `conic-gradient(#22c55e 0deg ${(healthyCount / totalProducts) * 360}deg, #facc15 0deg ${((healthyCount + data.metrics.lowStockCount) / totalProducts) * 360}deg, #ef4444 0deg)`
  };

  const topCards = [
    { label: "Total Products", value: formatNumber(data.metrics.totalProducts), icon: PackageCheck, tone: "blue", sub: "Open full catalog", intent: { type: "filter", filter: "all" } as const },
    { label: "Inventory Value", value: formatCurrency(data.metrics.totalInventoryValue), icon: CircleDollarSign, tone: "green", sub: "Current stock value", intent: { type: "filter", filter: "all" } as const },
    { label: "Stock Units", value: formatNumber(data.metrics.totalStockUnits), icon: Warehouse, tone: "purple", sub: "Available units", intent: { type: "filter", filter: "all" } as const },
    { label: "Inventory Health", value: `${safeHealth}%`, icon: Activity, tone: "green", sub: safeHealth >= 80 ? "Healthy" : "Needs attention", health: true, intent: { type: "filter", filter: safeHealth >= 80 ? "all" : "low" } as const }
  ];

  const alertCards = [
    { label: "Low Stock", value: formatNumber(data.metrics.lowStockCount), icon: AlertTriangle, tone: "warning", sub: "Products below threshold", intent: { type: "filter", filter: "low" } as const },
    { label: "Out of Stock", value: formatNumber(data.metrics.outOfStockCount), icon: XCircle, tone: "danger", sub: "Products out of stock", intent: { type: "filter", filter: "out" } as const },
    { label: "Recent Sales", value: formatNumber(data.metrics.recentSalesCount), icon: ShoppingCart, tone: "blue", sub: "Latest sales recorded", intent: { type: "filter", filter: "all" } as const }
  ];

  return (
    <section className="page dashboard-page reveal">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>At-a-glance inventory health and recent activity.</p>
        </div>
        <div className="dashboard-tools">
          <button className="date-chip">
            <CalendarDays size={16} />
            This week
          </button>
          <span className="update-chip">
            <RefreshCw size={15} />
            Updated just now
          </span>
        </div>
      </div>

      <div className="dashboard-metrics">
        {topCards.map((card) => {
          const Icon = card.icon;
          return (
            <button key={card.label} className={`erp-metric ${card.tone}`} onClick={() => onOpenProducts(card.intent)}>
              <div className="metric-icon-wrap">
                <Icon size={24} />
              </div>
              <div className="metric-copy">
                <span>{card.label}</span>
                <strong>{card.value}</strong>
                <small>{card.sub}</small>
              </div>
              {card.health ? (
                <div className="health-ring" style={healthStyle}>
                  <span />
                </div>
              ) : (
                <div className="sparkline" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="alert-strip">
        {alertCards.map((card) => {
          const Icon = card.icon;
          return (
            <button key={card.label} className={`alert-card ${card.tone}`} onClick={() => onOpenProducts(card.intent)}>
              <span className="alert-icon"><Icon size={22} /></span>
              <span>
                <small>{card.label}</small>
                <strong>{card.value}</strong>
                <em>{card.sub}</em>
              </span>
              <ArrowUpRight size={18} />
            </button>
          );
        })}
      </div>

      <div className="dashboard-grid">
        <section className="dash-panel inventory-alerts">
          <div className="section-title">
            <h2>Inventory Alerts</h2>
            <button className="text-link" onClick={() => onOpenProducts({ type: "filter", filter: "low" })}>View all</button>
          </div>
          {data.lowStockProducts.length === 0 ? (
            <p className="empty">No low-stock products right now.</p>
          ) : (
            <div className="alert-product-list">
              {data.lowStockProducts.slice(0, 5).map((product) => {
                const threshold = Math.max(product.lowStockThreshold, 1);
                const ratio = Math.min(100, Math.round((product.stockQuantity / threshold) * 100));
                return (
                  <button key={product.id} className="alert-product" onClick={() => onOpenProducts({ type: "openDetail", productId: product.id })}>
                    <span className="product-avatar"><Box size={20} /></span>
                    <span className="product-alert-main">
                      <strong>{product.name}</strong>
                      <small>{product.sku}</small>
                    </span>
                    <span className="stock-progress">
                      <strong>{product.stockQuantity} / {product.lowStockThreshold}</strong>
                      <i><b style={{ width: `${ratio}%` }} /></i>
                      <small>Stock / Threshold</small>
                    </span>
                    <span className={`status-badge ${product.stockQuantity === 0 ? "danger" : "warning"}`}>
                      {product.stockQuantity === 0 ? "Out of Stock" : "Low Stock"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="dash-panel quick-actions">
          <div className="section-title">
            <h2>Quick Actions</h2>
          </div>
          <button onClick={() => onOpenProducts({ type: "openAdd" })}>
            <span className="quick-icon blue"><PackageCheck size={20} /></span>
            <span><strong>Add Product</strong><small>Create a new product</small></span>
          </button>
          <button onClick={() => onOpenProducts({ type: "filter", filter: "all" })}>
            <span className="quick-icon green"><ShoppingCart size={20} /></span>
            <span><strong>Record Sale</strong><small>Record a new sale</small></span>
          </button>
          <button onClick={() => onOpenProducts({ type: "filter", filter: "all" })}>
            <span className="quick-icon purple"><SlidersHorizontal size={20} /></span>
            <span><strong>Adjust Stock</strong><small>Update stock levels</small></span>
          </button>
          <button onClick={() => onOpenProducts({ type: "openImport" })}>
            <span className="quick-icon amber"><FileUp size={20} /></span>
            <span><strong>Import CSV</strong><small>Import products in bulk</small></span>
          </button>
        </section>

        <section className="dash-panel status-panel">
          <div className="section-title">
            <h2>Inventory by Status</h2>
          </div>
          <div className="donut-block">
            <div className="status-donut" style={statusStyle}>
              <span><strong>{data.metrics.totalProducts}</strong><small>Total</small></span>
            </div>
            <div className="status-legend">
              <span><i className="green" /> In Stock <strong>{healthyCount}</strong></span>
              <span><i className="yellow" /> Low Stock <strong>{data.metrics.lowStockCount}</strong></span>
              <span><i className="red" /> Out of Stock <strong>{data.metrics.outOfStockCount}</strong></span>
            </div>
          </div>
        </section>
      </div>

      <div className="dashboard-bottom-grid">
        <section className="dash-panel">
          <div className="section-title">
            <h2>Recent Sales</h2>
            <button className="text-link" onClick={() => onOpenProducts({ type: "filter", filter: "all" })}>View all</button>
          </div>
          {data.recentSales.length === 0 ? (
            <p className="empty">No sales recorded yet. Record your first sale from the Products page.</p>
          ) : (
            <div className="sales-feed">
              {data.recentSales.map((sale) => (
                <button key={sale.id} className="sales-row" onClick={() => onOpenProducts({ type: "openDetail", productId: sale.product.id })}>
                  <span className="product-avatar"><ShoppingCart size={19} /></span>
                  <span>
                    <strong>{sale.product.name}</strong>
                    <small>{sale.quantitySold} sold at {formatCurrency(sale.unitPrice)}</small>
                  </span>
                  <span>
                    <strong>{formatCurrency(sale.totalAmount)}</strong>
                    <small>{relativeTime(sale.createdAt)}</small>
                  </span>
                  <span className="mini-trend"><ArrowUpRight size={15} /></span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="dash-panel">
          <div className="section-title">
            <h2>Recent Activity</h2>
            <button className="text-link" onClick={() => onNavigate("audit")}>View all</button>
          </div>
          {auditQuery.isLoading ? (
            <p className="empty">Loading activity...</p>
          ) : auditQuery.data?.items.length ? (
            <div className="activity-feed">
              {newestFirst(auditQuery.data.items).map((log) => (
                <div key={log.id} className="activity-row">
                  <span className="quick-icon blue"><ClipboardList size={18} /></span>
                  <span>
                    <strong>{log.action.replace(/_/g, " ")}</strong>
                    <small>{log.description}</small>
                  </span>
                  <span>
                    <small>{relativeTime(log.createdAt)}</small>
                    <small>{log.actor || "system"}</small>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty">No audit activity yet.</p>
          )}
        </section>
      </div>
    </section>
  );
}
