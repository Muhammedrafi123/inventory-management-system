import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  CalendarDays,
  ClipboardList,
  Clock3,
  FileText,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  UserRound
} from "lucide-react";
import { useMemo, useState } from "react";
import { api } from "../lib/api";
import { relativeTime } from "../lib/formatters";
import { Pagination } from "../components/ui/Pagination";

const pageSize = 10;
const metricsPageSize = 100;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfWeek(date: Date) {
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(date.getFullYear(), date.getMonth(), diff);
}

function actionLabel(action: string) {
  return action.replace(/_/g, " ");
}

function actionTone(action: string) {
  if (action.includes("SALE")) return "sale";
  if (action.includes("STOCK")) return "stock";
  if (action.includes("DELETE")) return "delete";
  if (action.includes("UPDATED")) return "update";
  if (action.includes("CSV")) return "csv";
  return "product";
}

function newestFirst<T extends { id: number; createdAt: string }>(items: T[]) {
  return [...items].sort((first, second) => {
    const timeDiff = new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime();
    return timeDiff === 0 ? second.id - first.id : timeDiff;
  });
}

async function getAuditLogsForMetrics(filters: { entityType?: string; action?: string; from?: string; to?: string }) {
  const firstPage = await api.getAuditLogs({ ...filters, page: 1, pageSize: metricsPageSize });
  const pageCount = Math.ceil(firstPage.total / metricsPageSize);

  if (pageCount <= 1) return firstPage;

  const remainingPages = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, index) =>
      api.getAuditLogs({ ...filters, page: index + 2, pageSize: metricsPageSize })
    )
  );

  return {
    ...firstPage,
    items: [firstPage.items, ...remainingPages.map((page) => page.items)].flat()
  };
}

export function AuditLogPage() {
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const { data, isLoading, dataUpdatedAt } = useQuery({
    queryKey: ["audit-logs", page, entityType, action, from, to],
    queryFn: () => api.getAuditLogs({ page, pageSize, entityType, action, from, to })
  });

  const visibleLogs = newestFirst(data?.items || []);

  const metricsQuery = useQuery({
    queryKey: ["audit-log-metrics", entityType, action, from, to],
    queryFn: () => getAuditLogsForMetrics({ entityType, action, from, to })
  });

  const metrics = useMemo(() => {
    const logs = metricsQuery.data?.items || [];
    const now = new Date();
    const today = startOfDay(now);
    const week = startOfWeek(now);
    const month = new Date(now.getFullYear(), now.getMonth(), 1);
    const uniqueEntities = new Set(
      logs
        .filter((log) => log.entityId > 0)
        .map((log) => `${log.entityType}:${log.entityId}`)
    );

    return {
      totalLogs: metricsQuery.data?.total || logs.length,
      today: logs.filter((log) => new Date(log.createdAt) >= today).length,
      week: logs.filter((log) => new Date(log.createdAt) >= week).length,
      month: logs.filter((log) => new Date(log.createdAt) >= month).length,
      entities: uniqueEntities.size
    };
  }, [metricsQuery.data]);

  const metricCards = [
    { label: "Total Logs", value: metrics.totalLogs, sub: "All time records", icon: FileText, tone: "purple" },
    { label: "Today", value: metrics.today, sub: "Logs recorded today", icon: Activity, tone: "green" },
    { label: "This Week", value: metrics.week, sub: "Logs this week", icon: CalendarDays, tone: "amber" },
    { label: "This Month", value: metrics.month, sub: "Logs this month", icon: Clock3, tone: "red" },
    { label: "Entities", value: metrics.entities, sub: "Unique entities", icon: ShieldCheck, tone: "blue" }
  ];

  return (
    <section className="page audit-page reveal">
      <div className="audit-hero">
        <div>
          <h1>Audit Log</h1>
          <p>Immutable state-changing operation history.</p>
        </div>
        <div className="audit-toolbar-status">
          <span className="update-chip">
            <span className="live-dot" />
            Updated {dataUpdatedAt ? relativeTime(new Date(dataUpdatedAt).toISOString()) : "never"}
          </span>
          <button className="icon-button" aria-label="Refresh audit logs" onClick={() => window.location.reload()}>
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      <div className="audit-metrics-grid">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className={`audit-metric-card ${card.tone}`}>
              <span className="audit-metric-icon"><Icon size={24} /></span>
              <span>
                <small>{card.label}</small>
                <strong>{card.value}</strong>
                <em>{card.sub}</em>
              </span>
            </article>
          );
        })}
      </div>

      <section className="audit-filter-card">
        <select value={entityType} onChange={(event) => { setEntityType(event.target.value); setPage(1); }}>
          <option value="">All entities</option>
          <option value="product">Product</option>
          <option value="sale">Sale</option>
        </select>
        <select value={action} onChange={(event) => { setAction(event.target.value); setPage(1); }}>
          <option value="">All actions</option>
          <option value="PRODUCT_CREATED">Product Created</option>
          <option value="PRODUCT_UPDATED">Product Updated</option>
          <option value="PRODUCT_DELETED">Product Deleted</option>
          <option value="SALE_RECORDED">Sale Recorded</option>
          <option value="STOCK_ADJUSTED">Stock Adjusted</option>
          <option value="CSV_IMPORT">CSV Import</option>
        </select>
        <input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} />
        <input type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} />
        <button className="button secondary audit-clear-btn" onClick={() => { setEntityType(""); setAction(""); setFrom(""); setTo(""); setPage(1); }}>
          <RotateCcw size={16} />
          Clear Filters
        </button>
      </section>

      <section className="audit-table-card">
        <div className="audit-table-wrap">
          <table className="audit-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Description</th>
                <th>Entity</th>
                <th>Actor</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={5}>Loading audit logs...</td></tr>}
              {visibleLogs.map((log) => (
                <tr key={log.id}>
                  <td>
                    <span className={`audit-action-badge ${actionTone(log.action)}`}>
                      <ClipboardList size={15} />
                      {actionLabel(log.action)}
                    </span>
                  </td>
                  <td className="audit-description">
                    <strong>{log.description}</strong>
                    {log.metadata?.length ? (
                      <div className="audit-meta-grid">
                        {log.metadata.map((item) => (
                          <span key={`${log.id}-${item.label}`}>
                            <em>{item.label}</em>
                            <b>{item.value}</b>
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </td>
                  <td><span className="entity-chip">{log.entityLabel || `${log.entityType} #${log.entityId}`}</span></td>
                  <td>
                    <span className="actor-chip">
                      <UserRound size={15} />
                      {log.actor || "system"}
                    </span>
                  </td>
                  <td>
                    <span className="time-cell">
                      <strong>{relativeTime(log.createdAt)}</strong>
                      <small>{new Date(log.createdAt).toLocaleString()}</small>
                    </span>
                  </td>
                </tr>
              ))}
              {data && data.items.length === 0 && (
                <tr><td colSpan={5}>No audit logs match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {data && (
          <div className="audit-table-footer">
            <span>Showing {(page - 1) * pageSize + (data.items.length ? 1 : 0)} to {(page - 1) * pageSize + data.items.length} of {data.total} logs</span>
            <Pagination page={page} pageSize={pageSize} total={data.total} onPageChange={setPage} />
          </div>
        )}
      </section>
    </section>
  );
}
