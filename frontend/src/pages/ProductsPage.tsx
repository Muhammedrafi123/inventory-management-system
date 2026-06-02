import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Box,
  ChevronDown,
  CircleDollarSign,
  Download,
  Edit3,
  FileUp,
  Loader2,
  PackageCheck,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Trash2,
  X,
  XCircle
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Modal } from "../components/ui/Modal";
import { Pagination } from "../components/ui/Pagination";
import { useToast } from "../components/toast/ToastContext";
import type { ProductIntent } from "../App";
import { api, ApiError } from "../lib/api";
import { queryClient } from "../lib/queryClient";
import { formatCurrency, formatNumber, relativeTime } from "../lib/formatters";
import type { Product } from "../types/api";

type ModalState =
  | { type: "add" }
  | { type: "edit"; product: Product }
  | { type: "sale"; product: Product }
  | { type: "adjust"; product: Product }
  | { type: "delete"; product: Product }
  | { type: "detail"; product: Product }
  | { type: "csv" }
  | null;

type StockFilter = "all" | "low" | "out";

type OpenRowMenu = {
  product: Product;
  top: number;
  left: number;
} | null;

const pageSize = 10;
const stockFilterPageSize = 100;

async function getProductsForStockFilter(q?: string) {
  const firstPage = await api.getProducts({ page: 1, pageSize: stockFilterPageSize, q: q || undefined });
  const pageCount = Math.ceil(firstPage.total / stockFilterPageSize);

  if (pageCount <= 1) return firstPage.items;

  const remainingPages = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, index) =>
      api.getProducts({ page: index + 2, pageSize: stockFilterPageSize, q: q || undefined })
    )
  );

  return [firstPage.items, ...remainingPages.map((page) => page.items)].flat();
}

export function ProductsPage({
  intent,
  onIntentHandled
}: {
  intent?: ProductIntent;
  onIntentHandled?: () => void;
}) {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [searchedOnce, setSearchedOnce] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const [openMenu, setOpenMenu] = useState<OpenRowMenu>(null);
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
      if (search.trim()) setSearchedOnce(true);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const productsQuery = useQuery({
    queryKey: ["products", page, debounced],
    queryFn: () => api.getProducts({ page, pageSize, q: debounced || undefined })
  });
  const stockFilterProductsQuery = useQuery({
    queryKey: ["products", "stock-filter", debounced],
    queryFn: () => getProductsForStockFilter(debounced),
    enabled: stockFilter !== "all"
  });
  const summaryQuery = useQuery({ queryKey: ["summary"], queryFn: api.getSummary });

  const products = productsQuery.data?.items || [];
  const stockFilterProducts = stockFilterProductsQuery.data || [];
  const apiError =
    productsQuery.error instanceof Error
      ? productsQuery.error.message
      : stockFilterProductsQuery.error instanceof Error
        ? stockFilterProductsQuery.error.message
        : "";
  const stockFilteredProducts = stockFilterProducts.filter((product) => {
    if (stockFilter === "low") return product.stockQuantity > 0 && product.stockQuantity <= product.lowStockThreshold;
    if (stockFilter === "out") return product.stockQuantity === 0;
    return true;
  });
  const filteredProducts =
    stockFilter === "all"
      ? products
      : stockFilteredProducts.slice((page - 1) * pageSize, page * pageSize);
  const visibleTotal = stockFilter === "all" ? productsQuery.data?.total || 0 : stockFilteredProducts.length;

  const summaryCards: Array<{
    label: string;
    value: string;
    sub: string;
    icon: typeof PackageCheck;
    tone: string;
    filter: StockFilter;
  }> = [
    {
      label: "Total Products",
      value: formatNumber(summaryQuery.data?.metrics.totalProducts ?? 0),
      sub: "All products in catalog",
      icon: PackageCheck,
      tone: "blue",
      filter: "all"
    },
    {
      label: "Low Stock",
      value: formatNumber(summaryQuery.data?.metrics.lowStockCount ?? 0),
      sub: "Products below threshold",
      icon: AlertTriangle,
      tone: "warning",
      filter: "low"
    },
    {
      label: "Out Of Stock",
      value: formatNumber(summaryQuery.data?.metrics.outOfStockCount ?? 0),
      sub: "Products out of stock",
      icon: XCircle,
      tone: "danger",
      filter: "out"
    },
    {
      label: "Inventory Value",
      value: formatCurrency(summaryQuery.data?.metrics.totalInventoryValue ?? 0),
      sub: "Total value of current stock",
      icon: CircleDollarSign,
      tone: "green",
      filter: "all"
    }
  ];

  useEffect(() => {
    if (!intent) return;

    if (intent.type === "filter") {
      setStockFilter(intent.filter);
      setPage(1);
      setOpenMenu(null);
      onIntentHandled?.();
      return;
    }

    if (intent.type === "openAdd") {
      setModal({ type: "add" });
      setOpenMenu(null);
      onIntentHandled?.();
      return;
    }

    if (intent.type === "openImport") {
      setModal({ type: "csv" });
      setOpenMenu(null);
      onIntentHandled?.();
      return;
    }

    if (intent.type === "openDetail") {
      const existingProduct = products.find((product) => product.id === intent.productId);

      if (existingProduct) {
        setModal({ type: "detail", product: existingProduct });
        setOpenMenu(null);
        onIntentHandled?.();
        return;
      }

      let cancelled = false;
      void api.getProduct(intent.productId)
        .then((product) => {
          if (cancelled) return;
          setModal({ type: "detail", product });
          setOpenMenu(null);
          onIntentHandled?.();
        })
        .catch(() => {
          if (cancelled) return;
          showToast("error", "Unable to open product details.");
          onIntentHandled?.();
        });

      return () => {
        cancelled = true;
      };
    }
  }, [intent, onIntentHandled, products, showToast]);

  return (
    <section className="page products-page reveal">
      <div className="products-hero">
        <div>
          <h1>Products <span className="count-badge">{productsQuery.data?.total || 0}</span></h1>
          <p>Manage catalog, stock levels, sales, and movement history.</p>
        </div>
        <div className="header-actions">
          <button className="button secondary premium-action" onClick={() => setModal({ type: "csv" })}>
            <FileUp size={17} /> Import CSV
          </button>
          <button className="button primary premium-action" onClick={() => setModal({ type: "add" })}>
            <span className="plus-mark">+</span> Add Product
          </button>
        </div>
      </div>

      <div className="product-summary-grid">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              className={`product-summary-card ${card.tone} ${stockFilter === card.filter ? "active" : ""}`}
              onClick={() => {
                setStockFilter(card.filter);
                setOpenMenu(null);
              }}
            >
              <span className="summary-icon"><Icon size={25} /></span>
              <span>
                <small>{card.label}</small>
                <strong>{card.value}</strong>
                <em>{card.sub}</em>
              </span>
            </button>
          );
        })}
      </div>

      <section className="products-table-card">
        <div className="products-toolbar">
          <div className="product-search">
            <Search size={19} />
            <input
              value={search}
              placeholder="Search by name or SKU..."
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setSearch("");
                  event.currentTarget.blur();
                }
              }}
            />
            {productsQuery.isFetching && <Loader2 className="spin" size={16} />}
            {search && <button aria-label="Clear search" onClick={() => setSearch("")}><X size={16} /></button>}
          </div>
        </div>

        <div className="premium-table-wrap">
        <table className="premium-products-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Price</th>
              <th>Current Stock</th>
              <th>Threshold</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(productsQuery.isLoading || stockFilterProductsQuery.isLoading) && <tr><td colSpan={7}>Loading products...</td></tr>}
            {apiError && (
              <tr>
                <td colSpan={7}>
                  <div className="api-error">
                    <strong>Products API is not reachable.</strong>
                    <span>{apiError}</span>
                  </div>
                </td>
              </tr>
            )}
            {filteredProducts.map((product) => {
              const stockState = product.stockQuantity === 0 ? "danger" : product.stockQuantity <= product.lowStockThreshold ? "warning" : "healthy";
              const threshold = Math.max(product.lowStockThreshold, 1);
              const stockRatio = Math.min(100, Math.round((product.stockQuantity / threshold) * 100));
              return (
              <tr key={product.id}>
                <td>
                  <button className="product-identity" onClick={() => setModal({ type: "detail", product })}>
                    <span className="product-thumb"><Box size={24} /></span>
                    <span>
                      <strong>{product.name}</strong>
                      <small>{product.description || "Inventory product"}</small>
                    </span>
                  </button>
                </td>
                <td><span className="sku-badge">{product.sku}</span></td>
                <td className="price-cell">{formatCurrency(product.price)}</td>
                <td>
                  <span className={`stock-health ${stockState}`}>
                    <span>
                      <strong>{product.stockQuantity}</strong>
                      <small>/ {product.lowStockThreshold}</small>
                    </span>
                    <i><b style={{ width: `${stockRatio}%` }} /></i>
                  </span>
                </td>
                <td>{product.lowStockThreshold}</td>
                <td>
                  <span className={`status-badge ${stockState}`}>
                    {product.stockQuantity === 0 ? "Out of Stock" : product.stockQuantity <= product.lowStockThreshold ? "Low Stock" : "In Stock"}
                  </span>
                </td>
                <td>
                  <div className="premium-actions">
                    <button className="record-sale-btn" disabled={product.stockQuantity <= 0} onClick={() => setModal({ type: "sale", product })}>
                      <ShoppingCart size={16} /> Record Sale
                    </button>
                    <div className="more-menu-wrap">
                      <button
                        className={`more-btn ${openMenu?.product.id === product.id ? "active" : ""}`}
                        onClick={(event) => {
                          const rect = event.currentTarget.getBoundingClientRect();
                          const menuHeight = 160;
                          const top = rect.bottom + menuHeight + 12 > window.innerHeight
                            ? Math.max(12, rect.top - menuHeight - 8)
                            : rect.bottom + 8;
                          setOpenMenu(openMenu?.product.id === product.id ? null : {
                            product,
                            top,
                            left: Math.max(12, rect.right - 210)
                          });
                        }}
                      >
                        More <ChevronDown size={16} />
                      </button>
                    </div>
                  </div>
                </td>
              </tr>
            );
            })}
            {productsQuery.data && filteredProducts.length === 0 && (
              <tr>
                <td colSpan={7}>
                  {stockFilter !== "all"
                    ? `No ${stockFilter === "low" ? "low stock" : "out of stock"} products match the current view.`
                    : debounced && searchedOnce ? "No products match your search. Try a different name or SKU." : "No products yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {productsQuery.data && (
        <div className="products-table-footer">
          <span>
            Showing {(page - 1) * pageSize + (filteredProducts.length ? 1 : 0)} to {(page - 1) * pageSize + filteredProducts.length} of {visibleTotal} products
            {stockFilter !== "all" ? ` (${stockFilter === "low" ? "Low Stock" : "Out Of Stock"})` : ""}
          </span>
          <Pagination page={page} pageSize={pageSize} total={visibleTotal} onPageChange={setPage} />
        </div>
      )}
      </section>

      {openMenu && (
        <>
          <button className="menu-scrim" aria-label="Close row actions" onClick={() => setOpenMenu(null)} />
          <div className="floating-row-menu" style={{ top: openMenu.top, left: openMenu.left }}>
            <button onClick={() => { setModal({ type: "adjust", product: openMenu.product }); setOpenMenu(null); }}>
              <SlidersHorizontal size={16} /> Adjust Stock
            </button>
            <button onClick={() => { setModal({ type: "edit", product: openMenu.product }); setOpenMenu(null); }}>
              <Edit3 size={16} /> Edit Product
            </button>
            <button className="danger" onClick={() => { setModal({ type: "delete", product: openMenu.product }); setOpenMenu(null); }}>
              <Trash2 size={16} /> Delete Product
            </button>
          </div>
        </>
      )}

      {modal?.type === "add" && <ProductFormModal onClose={() => setModal(null)} />}
      {modal?.type === "edit" && <ProductFormModal product={modal.product} onClose={() => setModal(null)} />}
      {modal?.type === "sale" && <RecordSaleModal product={modal.product} onClose={() => setModal(null)} />}
      {modal?.type === "adjust" && <StockAdjustModal product={modal.product} onClose={() => setModal(null)} />}
      {modal?.type === "delete" && <DeleteConfirmDialog product={modal.product} onClose={() => setModal(null)} />}
      {modal?.type === "detail" && <ProductDetailPanel product={modal.product} onClose={() => setModal(null)} />}
      {modal?.type === "csv" && <CSVImportModal onClose={() => setModal(null)} />}
    </section>
  );
}

function invalidateInventoryQueries() {
  void queryClient.invalidateQueries({ queryKey: ["products"] });
  void queryClient.invalidateQueries({ queryKey: ["summary"] });
  void queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
}

function ProductFormModal({ product, onClose }: { product?: Product; onClose: () => void }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: product?.name || "",
    sku: product?.sku || "",
    description: product?.description || "",
    price: product?.price || "",
    stockQuantity: product?.stockQuantity ?? 0,
    lowStockThreshold: product?.lowStockThreshold ?? 5
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useMutation({
    mutationFn: () => product ? api.updateProduct(product.id, form) : api.createProduct(form),
    onSuccess: () => {
      invalidateInventoryQueries();
      showToast("success", product ? "Product updated." : "Product created.");
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError) setErrors(error.details as Record<string, string>);
      showToast("error", error instanceof Error ? error.message : "Unable to save product.");
    }
  });

  const formErrors = useMemo(() => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Name is required";
    if (!form.sku.trim()) next.sku = "SKU is required";
    if (Number(form.price) < 0 || form.price === "") next.price = "Price cannot be negative";
    if (Number(form.stockQuantity) < 0) next.stockQuantity = "Stock cannot be negative";
    if (Number(form.lowStockThreshold) < 0) next.lowStockThreshold = "Low stock threshold cannot be negative";
    return next;
  }, [form]);

  const validate = () => {
    setErrors(formErrors);
    return Object.keys(formErrors).length === 0;
  };

  return (
    <Modal title={product ? "Edit Product" : "Add Product"} onClose={onClose}>
      <form className="form-grid" onSubmit={(event) => { event.preventDefault(); if (validate()) mutation.mutate(); }}>
        <Field label="Name" error={errors.name}>
          <input autoFocus value={form.name} onChange={(event) => { setErrors({ ...errors, name: "" }); setForm({ ...form, name: event.target.value }); }} onBlur={validate} />
        </Field>
        <Field label="SKU" error={errors.sku}>
          <input value={form.sku} onChange={(event) => { setErrors({ ...errors, sku: "" }); setForm({ ...form, sku: event.target.value }); }} onBlur={validate} />
        </Field>
        <Field label="Price" error={errors.price}>
          <input type="number" min="0" step="0.01" value={form.price} onChange={(event) => { setErrors({ ...errors, price: "" }); setForm({ ...form, price: event.target.value }); }} onBlur={validate} />
        </Field>
        <Field label="Stock Quantity" error={errors.stockQuantity}>
          <input type="number" min="0" value={form.stockQuantity} onChange={(event) => { setErrors({ ...errors, stockQuantity: "" }); setForm({ ...form, stockQuantity: Number(event.target.value) }); }} onBlur={validate} />
        </Field>
        <Field label="Low Stock Threshold" error={errors.lowStockThreshold}>
          <input type="number" min="0" value={form.lowStockThreshold} onChange={(event) => { setErrors({ ...errors, lowStockThreshold: "" }); setForm({ ...form, lowStockThreshold: Number(event.target.value) }); }} onBlur={validate} />
        </Field>
        <Field label="Description">
          <textarea value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        </Field>
        <button className="button primary full" disabled={Object.keys(formErrors).length > 0 || mutation.isPending}>{mutation.isPending ? "Saving..." : "Save Product"}</button>
      </form>
    </Modal>
  );
}

function RecordSaleModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const { showToast } = useToast();
  const [quantitySold, setQuantitySold] = useState(1);
  const [notes, setNotes] = useState("");
  const total = quantitySold * Number(product.price);
  const invalid = quantitySold < 1 || quantitySold > product.stockQuantity;
  const mutation = useMutation({
    mutationFn: () => api.recordSale({ productId: product.id, quantitySold, notes }),
    onSuccess: () => {
      invalidateInventoryQueries();
      void queryClient.invalidateQueries({ queryKey: ["sales"] });
      showToast("success", "Sale recorded.");
      onClose();
    },
    onError: (error) => showToast("error", error instanceof Error ? error.message : "Unable to record sale.")
  });

  return (
    <Modal title="Record Sale" onClose={onClose}>
      <div className="context-box">
        <strong>{product.name}</strong>
        <span>{product.sku}</span>
        <span>Available: {product.stockQuantity} units</span>
        <span>Unit Price: {formatCurrency(product.price)}</span>
      </div>
      {product.stockQuantity <= 0 && <p className="field-error">This product is out of stock and cannot be sold.</p>}
      <form className="form-grid" onSubmit={(event) => { event.preventDefault(); if (!invalid) mutation.mutate(); }}>
        <Field label="Quantity" error={quantitySold > product.stockQuantity ? `Only ${product.stockQuantity} units available` : undefined}>
          <input type="number" min="1" max={Math.max(1, product.stockQuantity)} value={quantitySold} onChange={(event) => setQuantitySold(Number(event.target.value))} />
        </Field>
        <div className="total-line">Total: {formatCurrency(total)}</div>
        <Field label="Notes">
          <textarea value={notes} onChange={(event) => setNotes(event.target.value)} />
        </Field>
        <button className="button primary full" disabled={invalid || mutation.isPending}>Record Sale</button>
      </form>
    </Modal>
  );
}

function StockAdjustModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const { showToast } = useToast();
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState("");
  const nextStock = product.stockQuantity + delta;
  const invalid = delta === 0 || nextStock < 0 || !reason.trim();
  const mutation = useMutation({
    mutationFn: () => api.adjustStock(product.id, { delta, reason }),
    onSuccess: () => {
      invalidateInventoryQueries();
      showToast("success", "Stock adjusted.");
      onClose();
    },
    onError: (error) => showToast("error", error instanceof Error ? error.message : "Unable to adjust stock.")
  });

  return (
    <Modal title="Adjust Stock" onClose={onClose}>
      <div className="context-box">
        <strong>{product.name}</strong>
        <span>{product.sku}</span>
        <span>Current Stock: {product.stockQuantity} units</span>
      </div>
      <form className="form-grid" onSubmit={(event) => { event.preventDefault(); if (!invalid) mutation.mutate(); }}>
        <Field label="Adjustment (+/-)" help="Use positive values to add stock, negative values to remove.">
          <input type="number" value={delta} onChange={(event) => setDelta(Number(event.target.value))} />
        </Field>
        <div className={`total-line ${nextStock < 0 ? "danger-text" : ""}`}>New Stock: {nextStock} units</div>
        {delta === 0 && <p className="field-error">Adjustment cannot be zero</p>}
        {nextStock < 0 && <p className="field-error">Adjustment would result in negative stock.</p>}
        <Field label="Reason for adjustment" error={!reason.trim() ? "Reason is required" : undefined}>
          <input value={reason} onChange={(event) => setReason(event.target.value)} />
        </Field>
        <button className="button primary full" disabled={invalid || mutation.isPending}>Apply Adjustment</button>
      </form>
    </Modal>
  );
}

function DeleteConfirmDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const { showToast } = useToast();
  const mutation = useMutation({
    mutationFn: () => api.deleteProduct(product.id),
    onSuccess: () => {
      invalidateInventoryQueries();
      showToast("success", "Product deleted.");
      onClose();
    },
    onError: (error) => showToast("error", error instanceof Error ? error.message : "Unable to delete product.")
  });
  return (
    <Modal title="Delete Product" onClose={onClose}>
      <p>Are you sure you want to delete {product.name}? This cannot be undone.</p>
      <div className="modal-actions">
        <button className="button secondary" onClick={onClose}>Cancel</button>
        <button className="button destructive" onClick={() => mutation.mutate()}>Delete</button>
      </div>
    </Modal>
  );
}

function ProductDetailPanel({ product, onClose }: { product: Product; onClose: () => void }) {
  const detail = useQuery({ queryKey: ["products", product.id], queryFn: () => api.getProduct(product.id) });
  const data = detail.data;
  return (
    <div className="drawer-panel">
      <button className="drawer-close" onClick={onClose}><X size={18} /></button>
      <h2>{product.name}</h2>
      <p className="muted">{product.sku}</p>
      <div className="detail-grid">
        <span>Price</span><strong>{formatCurrency(product.price)}</strong>
        <span>Stock</span><strong>{product.stockQuantity}</strong>
        <span>Threshold</span><strong>{product.lowStockThreshold}</strong>
        <span>Description</span><strong>{product.description || "No description"}</strong>
      </div>
      <h3>Movement History</h3>
      {detail.isLoading && <p>Loading movements...</p>}
      {data?.stockMovements?.length === 0 && <p className="empty">No stock movements yet.</p>}
      <div className="stack-list">
        {data?.stockMovements?.map((movement) => (
          <div key={movement.id} className="list-row">
            <span>
              <span className={`movement-badge ${movement.movementType.toLowerCase()}`}>{movement.movementType}</span>
              <small>{movement.notes || "No notes"}</small>
            </span>
            <span className={movement.quantityDelta < 0 ? "danger-text" : "success-text"}>
              {movement.quantityDelta > 0 ? "+" : ""}{movement.quantityDelta}
              <small>{relativeTime(movement.createdAt)}</small>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CSVImportModal({ onClose }: { onClose: () => void }) {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Awaited<ReturnType<typeof api.importProducts>> | null>(null);
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: () => api.importProducts(file!),
    onSuccess: (data) => {
      invalidateInventoryQueries();
      setResult(data);
      showToast("success", "CSV import completed.");
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Import failed.")
  });

  const selectFile = (selected?: File) => {
    setResult(null);
    setError("");
    if (!selected) return;
    if (selected.size > 5 * 1024 * 1024) {
      setError("File size must be 5MB or less.");
      return;
    }
    setFile(selected);
  };

  return (
    <Modal title="Import CSV" onClose={onClose}>
      {!result ? (
        <div className="form-grid">
          <a
            className="button secondary full"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent("name,sku,price,stock_quantity,description\nExample Product,EX-001,99.99,10,Example description")}`}
            download="product_import_template.csv"
          >
            <Download size={16} /> Download CSV Template
          </a>
          <label className="dropzone">
            <input type="file" accept=".csv,text/csv" onChange={(event) => selectFile(event.target.files?.[0])} />
            <span>Choose or drop a CSV file</span>
          </label>
          {file && <p className="muted">{file.name} - {(file.size / 1024).toFixed(1)} KB</p>}
          {error && <p className="field-error">{error}</p>}
          <button className="button primary full" disabled={!file || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? "Importing..." : "Import"}
          </button>
        </div>
      ) : (
        <div className="form-grid">
          <div className={`import-result ${result.failedCount === 0 ? "success" : result.importedCount > 0 ? "warning" : "danger"}`}>
            <AlertTriangle size={20} />
            <strong>
              {result.failedCount === 0
                ? `${result.importedCount} products imported successfully.`
                : result.importedCount > 0
                  ? `${result.importedCount} products imported. ${result.failedCount} rows were skipped.`
                  : "No products were imported."}
            </strong>
          </div>
          {result.errors.length > 0 && (
            <div className="table-wrap compact">
              <table>
                <thead><tr><th>Row #</th><th>SKU</th><th>Reason</th></tr></thead>
                <tbody>{result.errors.map((row) => <tr key={`${row.row}-${row.sku}`}><td>{row.row}</td><td>{row.sku}</td><td>{row.reason}</td></tr>)}</tbody>
              </table>
            </div>
          )}
          <button className="button primary full" onClick={onClose}>Done</button>
        </div>
      )}
    </Modal>
  );
}

function Field({ label, error, help, children }: { label: string; error?: string; help?: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error ? <small className="field-error">{error}</small> : help ? <small>{help}</small> : null}
    </label>
  );
}
