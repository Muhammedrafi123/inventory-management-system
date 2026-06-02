import type { AuditLog, Page, Product, Sale, Summary } from "../types/api";

const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

export class ApiError extends Error {
  code: string;
  details: Record<string, unknown>;

  constructor(error: { code: string; message: string; details?: Record<string, unknown> }) {
    super(error.message);
    this.code = error.code;
    this.details = error.details || {};
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: init?.body instanceof FormData ? init.headers : { "Content-Type": "application/json", ...init?.headers }
  });
  const payload = await response.json();
  if (!payload.success) throw new ApiError(payload.error);
  return payload.data;
}

export const api = {
  getSummary: () => request<Summary>("/summary"),
  getProducts: (params: { page?: number; pageSize?: number; q?: string }) => {
    const search = new URLSearchParams();
    search.set("page", String(params.page || 1));
    search.set("pageSize", String(params.pageSize || 10));
    if (params.q) search.set("q", params.q);
    return request<Page<Product>>(`/products?${search}`);
  },
  getProduct: (id: number) => request<Product>(`/products/${id}`),
  createProduct: (data: unknown) => request<Product>("/products", { method: "POST", body: JSON.stringify(data) }),
  updateProduct: (id: number, data: unknown) =>
    request<Product>(`/products/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteProduct: (id: number) => request<{ id: number }>(`/products/${id}`, { method: "DELETE" }),
  adjustStock: (id: number, data: unknown) =>
    request<Product>(`/products/${id}/adjust`, { method: "POST", body: JSON.stringify(data) }),
  recordSale: (data: unknown) => request<Sale>("/sales", { method: "POST", body: JSON.stringify(data) }),
  getSales: (pageSize = 10) => request<Page<Sale>>(`/sales?page=1&pageSize=${pageSize}`),
  importProducts: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<{ importedCount: number; failedCount: number; errors: Array<{ row: number; sku: string; reason: string }> }>(
      "/products/import",
      { method: "POST", body: form }
    );
  },
  getAuditLogs: (params: { page?: number; pageSize?: number; entityType?: string; action?: string; from?: string; to?: string }) => {
    const search = new URLSearchParams();
    search.set("page", String(params.page || 1));
    search.set("pageSize", String(params.pageSize || 10));
    if (params.entityType) search.set("entityType", params.entityType);
    if (params.action) search.set("action", params.action);
    if (params.from) search.set("from", params.from);
    if (params.to) search.set("to", params.to);
    return request<Page<AuditLog>>(`/audit-logs?${search}`);
  }
};
