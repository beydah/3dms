"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Box,
  Check,
  Database,
  DollarSign,
  FileCode2,
  Layers,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { OrderFunnel } from "@/components/OrderFunnel";
import { OrderStatusBadge, QuoteStatusBadge } from "@/components/StatusBadge";
import {
  adjustFilamentStockRequest,
  advanceOrderStatusRequest,
  createModelRequest,
  deleteModelRequest,
  fetchAdminMetrics,
  fetchCatalog,
  fetchFilaments,
  fetchOrders,
  fetchQuotes,
  reviewQuoteRequest,
} from "@/lib/api";
import {
  DEMO_FILAMENTS,
  DEMO_METRICS,
  DEMO_MODELS,
  DEMO_ORDERS,
  DEMO_QUOTES,
} from "@/lib/demo-data";
import { formatCurrencyCents } from "@/lib/pricing";
import { createModelSchema } from "@/lib/schemas";
import type {
  CustomQuote,
  DashboardMetrics,
  Filament,
  Model3D,
  Order,
  OrderStatus,
  PreviewPreset,
  QuoteStatus,
} from "@/lib/types";
import { useAuthStore } from "@/store/useAuthStore";

type AdminTab = "orders" | "catalog" | "filaments" | "quotes";

const NEXT_STAGE_MAP: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "slicing",
  slicing: "printing",
  printing: "post_processing",
  post_processing: "shipped",
  shipped: "delivered",
};

export default function AdminOpsPage() {
  const { token, signInDemo } = useAuthStore();

  const [tab, setTab] = useState<AdminTab>("orders");
  const [metrics, setMetrics] = useState<DashboardMetrics>(DEMO_METRICS);
  const [orders, setOrders] = useState<Order[]>(DEMO_ORDERS);
  const [models, setModels] = useState<Model3D[]>(DEMO_MODELS);
  const [filaments, setFilaments] = useState<Filament[]>(DEMO_FILAMENTS);
  const [quotes, setQuotes] = useState<CustomQuote[]>(DEMO_QUOTES);
  const [notice, setNotice] = useState<string | null>(null);

  // Quick Catalog Create Form
  const [newTitle, setNewTitle] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [newCategory, setNewCategory] = useState("Mechanical");
  const [newPreset, setNewPreset] = useState<PreviewPreset>("precision-gear");
  const [newBasePrice, setNewBasePrice] = useState(4500);
  const [newDigitalPrice, setNewDigitalPrice] = useState(1400);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAdminMetrics(token),
      fetchOrders(token),
      fetchCatalog(),
      fetchFilaments(),
      fetchQuotes(token),
    ]).then(([mRes, oRes, cRes, fRes, qRes]) => {
      if (!active) return;
      setMetrics(mRes.data);
      setOrders(oRes.data);
      setModels(cRes.data);
      setFilaments(fRes.data);
      setQuotes(qRes.data);
    });
    return () => {
      active = false;
    };
  }, [token]);

  const isLive = Boolean(token && !token.startsWith("demo_"));

  const handleAdvanceOrder = async (order: Order, nextStatus: OrderStatus) => {
    try {
      if (isLive) {
        const updated = await advanceOrderStatusRequest(token, order.id, nextStatus);
        setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      } else {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  status: nextStatus,
                  allowed_next_statuses: NEXT_STAGE_MAP[nextStatus]
                    ? [NEXT_STAGE_MAP[nextStatus] as OrderStatus]
                    : [],
                }
              : o,
          ),
        );
      }
      setNotice(`Order ${order.order_number} transitioned to ${nextStatus.replace("_", " ")}.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Unable to update order.");
    }
  };

  const handleAdjustStock = async (filament: Filament, deltaGrams: number) => {
    if (filament.stock_grams + deltaGrams < 0) return;
    try {
      if (isLive) {
        const updated = await adjustFilamentStockRequest(
          token,
          filament.id,
          deltaGrams,
          deltaGrams > 0 ? "Spool restock" : "Production consumption",
        );
        setFilaments((prev) => prev.map((f) => (f.id === filament.id ? updated : f)));
      } else {
        setFilaments((prev) =>
          prev.map((f) => {
            if (f.id !== filament.id) return f;
            const nextStock = f.stock_grams + deltaGrams;
            return {
              ...f,
              stock_grams: nextStock,
              is_low_stock: nextStock <= f.low_stock_threshold_grams,
            };
          }),
        );
      }
      setNotice(
        `${filament.name} adjusted by ${deltaGrams > 0 ? "+" : ""}${deltaGrams}g.`,
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Stock adjustment failed.");
    }
  };

  const handleReviewQuote = async (quote: CustomQuote, status: QuoteStatus) => {
    const adminNotes =
      status === "approved"
        ? "Mesh manifold verified — cleared for print farm queue."
        : "Wall thickness below 0.8mm minimum — geometry revision requested.";
    try {
      if (isLive) {
        const updated = await reviewQuoteRequest(token, quote.id, status, adminNotes);
        setQuotes((prev) => prev.map((q) => (q.id === quote.id ? updated : q)));
      } else {
        setQuotes((prev) =>
          prev.map((q) =>
            q.id === quote.id ? { ...q, status, admin_notes: adminNotes } : q,
          ),
        );
      }
      setNotice(`Quote ${quote.quote_number} marked ${status}.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Quote update failed.");
    }
  };

  const handleCreateModel = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: newTitle,
      summary: newSummary,
      description: `${newSummary} Engineered for calibrated 0.16mm–0.20mm FDM/SLA manufacturing with verified manifold topology.`,
      category: newCategory,
      asset_format: "stl" as const,
      preview_preset: newPreset,
      base_price_cents: newBasePrice,
      digital_price_cents: newDigitalPrice,
      estimated_weight_grams: 120,
      estimated_print_minutes: 210,
      dimensions_x_mm: 100,
      dimensions_y_mm: 90,
      dimensions_z_mm: 60,
    };

    const parsed = createModelSchema.safeParse(payload);
    if (!parsed.success) {
      setNotice(parsed.error.issues[0]?.message ?? "Complete all catalog fields.");
      return;
    }

    try {
      if (isLive) {
        const created = await createModelRequest(token, parsed.data);
        setModels((prev) => [created, ...prev]);
      } else {
        const slug = parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const created: Model3D = {
          id: Date.now(),
          slug,
          ...parsed.data,
          has_downloadable_asset: true,
          asset_size_bytes: 1_920_000,
          dimensions_mm: { x: 100, y: 90, z: 60 },
          triangle_count: 46000,
          is_featured: false,
          is_published: true,
          downloads_count: 0,
        };
        setModels((prev) => [created, ...prev]);
      }
      setNewTitle("");
      setNewSummary("");
      setNotice(`Catalog model "${parsed.data.title}" published.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to publish model.");
    }
  };

  const handleDeleteModel = async (model: Model3D) => {
    try {
      if (isLive) {
        await deleteModelRequest(token, model.id);
      }
      setModels((prev) => prev.filter((m) => m.id !== model.id));
      setNotice(`Removed "${model.title}" from catalog.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
            Studio Telemetry &amp; Production Ops
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-50">
            Admin Operations Center
          </h1>
        </div>
        <button
          type="button"
          onClick={() => signInDemo("admin")}
          className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 font-mono text-xs text-cyan-200 hover:bg-cyan-500/25"
        >
          Active Role: Studio Admin ({isLive ? "Live API" : "Demo Sandbox"})
        </button>
      </div>

      {/* 6 KPI Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="rounded-xl border border-white/10 bg-[#131317] p-4">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-mono text-[10px] uppercase">Revenue</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-zinc-50 tabular-nums">
            {formatCurrencyCents(metrics.total_revenue_cents)}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#131317] p-4">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-mono text-[10px] uppercase">Active Prints</span>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-cyan-300 tabular-nums">
            {metrics.active_production_orders}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#131317] p-4">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-mono text-[10px] uppercase">Total Orders</span>
            <Box className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-zinc-50 tabular-nums">
            {orders.length}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#131317] p-4">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-mono text-[10px] uppercase">3D Models</span>
            <Layers className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-zinc-50 tabular-nums">
            {models.length}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#131317] p-4">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-mono text-[10px] uppercase">Low Spools</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-amber-300 tabular-nums">
            {filaments.filter((f) => f.is_low_stock).length}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#131317] p-4">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-mono text-[10px] uppercase">Open Quotes</span>
            <FileCode2 className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-zinc-50 tabular-nums">
            {quotes.filter((q) => q.status === "submitted").length}
          </p>
        </div>
      </section>

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-200">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {(
          [
            { id: "orders", label: `Order Funnel (${orders.length})` },
            { id: "catalog", label: `3D Catalog CRUD (${models.length})` },
            { id: "filaments", label: `Filament Spools (${filaments.length})` },
            { id: "quotes", label: `Quote Queue (${quotes.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === item.id
                ? "bg-cyan-500 text-zinc-950"
                : "border border-white/10 bg-[#131317] text-zinc-300 hover:border-white/25"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Orders Lifecycle Funnel Manager */}
      {tab === "orders" && (
        <div className="space-y-4">
          {orders.map((order) => {
            const nextStage = NEXT_STAGE_MAP[order.status];
            return (
              <div
                key={order.id}
                className="space-y-4 rounded-2xl border border-white/10 bg-[#131317] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-zinc-100">
                      {order.order_number}
                    </span>
                    <OrderStatusBadge status={order.status} />
                    <span className="text-xs text-zinc-400">
                      {order.customer?.name ?? "Customer"} ·{" "}
                      <span className="font-mono text-cyan-300">
                        {formatCurrencyCents(order.total_cents)}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {nextStage && (
                      <button
                        type="button"
                        onClick={() => void handleAdvanceOrder(order, nextStage)}
                        className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
                      >
                        Advance → {nextStage.replace("_", " ")}
                      </button>
                    )}
                    {order.status !== "delivered" && order.status !== "cancelled" && (
                      <button
                        type="button"
                        onClick={() => void handleAdvanceOrder(order, "cancelled")}
                        className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                <OrderFunnel status={order.status} />
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: 3D Catalog CRUD */}
      {tab === "catalog" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateModel}
            className="space-y-3 rounded-2xl border border-white/10 bg-[#131317] p-5 lg:col-span-4"
          >
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <Plus className="h-4 w-4 text-cyan-400" />
              <span>Publish New 3D Model</span>
            </h2>
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Model title (e.g. Cycloidal Drive v2)"
              required
              className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
            />
            <textarea
              rows={2}
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Short engineering summary (min 10 chars)..."
              required
              className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="rounded-lg border border-white/10 bg-black/70 px-2.5 py-2 text-xs text-zinc-100"
              >
                <option>Mechanical</option>
                <option>Lighting</option>
                <option>Robotics</option>
                <option>Home &amp; Desk</option>
                <option>Architecture</option>
              </select>
              <select
                value={newPreset}
                onChange={(e) => setNewPreset(e.target.value as PreviewPreset)}
                className="rounded-lg border border-white/10 bg-black/70 px-2.5 py-2 text-xs text-zinc-100"
              >
                <option value="precision-gear">Gearbox Mesh</option>
                <option value="voronoi-lantern">Voronoi Mesh</option>
                <option value="robot-actuator">Actuator Mesh</option>
                <option value="desk-monolith">Monolith Mesh</option>
                <option value="turbine-core">Turbine Mesh</option>
                <option value="brutalist-pavilion">Pavilion Mesh</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-mono text-[10px] uppercase text-zinc-500">
                  Print Cents
                </label>
                <input
                  type="number"
                  value={newBasePrice}
                  onChange={(e) => setNewBasePrice(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 font-mono text-xs text-zinc-100"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] uppercase text-zinc-500">
                  Digital Cents
                </label>
                <input
                  type="number"
                  value={newDigitalPrice}
                  onChange={(e) => setNewDigitalPrice(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 font-mono text-xs text-zinc-100"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
            >
              Add Model to Storefront
            </button>
          </form>

          <div className="space-y-3 lg:col-span-8">
            {models.map((model) => (
              <div
                key={model.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#131317] p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-100">
                      {model.title}
                    </span>
                    <span className="rounded bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase text-cyan-300">
                      .{model.asset_format}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500">
                      {model.category}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-zinc-400 tabular-nums">
                    Print {formatCurrencyCents(model.base_price_cents)} · Digital{" "}
                    {formatCurrencyCents(model.digital_price_cents)} ·{" "}
                    {model.estimated_weight_grams}g
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDeleteModel(model)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Filament Spool Inventory */}
      {tab === "filaments" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filaments.map((f) => (
            <div
              key={f.id}
              className={`rounded-xl border bg-[#131317] p-5 ${
                f.is_low_stock ? "border-amber-500/40" : "border-white/10"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-4 w-4 rounded-full border border-white/25"
                    style={{ backgroundColor: f.color_hex }}
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-100">{f.name}</h3>
                    <p className="font-mono text-[10px] uppercase text-zinc-500">
                      {f.brand} · {f.material} · ${(f.price_per_gram_cents / 100).toFixed(2)}/g
                    </p>
                  </div>
                </div>
                {f.is_low_stock && (
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] uppercase text-amber-300">
                    Low Stock
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-baseline justify-between rounded-lg border border-white/5 bg-black/40 px-3 py-2.5">
                <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                  <Database className="h-3.5 w-3.5 text-cyan-400" />
                  Available
                </span>
                <span className="font-mono text-base font-semibold text-zinc-100 tabular-nums">
                  {f.stock_grams.toLocaleString()} g
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleAdjustStock(f, -250)}
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 font-mono text-xs text-zinc-300 hover:border-white/25"
                >
                  -250 g
                </button>
                <button
                  type="button"
                  onClick={() => void handleAdjustStock(f, 1000)}
                  className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1.5 font-mono text-xs text-cyan-200 hover:bg-cyan-500/25"
                >
                  +1000 g Spool
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Quotes Queue */}
      {tab === "quotes" && (
        <div className="space-y-3">
          {quotes.map((q) => (
            <div
              key={q.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#131317] p-5"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs text-zinc-400">
                    {q.quote_number}
                  </span>
                  <QuoteStatusBadge status={q.status} />
                </div>
                <h3 className="mt-1.5 text-sm font-semibold text-zinc-100">
                  {q.project_title}
                </h3>
                <p className="mt-1 font-mono text-xs text-zinc-400 tabular-nums">
                  {q.customer_name} ({q.customer_email}) · {q.volume_cm3} cm³ · Qty {q.quantity} ·{" "}
                  <span className="text-cyan-300">
                    {formatCurrencyCents(q.estimated_price_cents)}
                  </span>
                </p>
                {q.admin_notes && (
                  <p className="mt-1 text-xs text-zinc-500">Note: {q.admin_notes}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleReviewQuote(q, "approved")}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => void handleReviewQuote(q, "rejected")}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                >
                  <X className="h-3.5 w-3.5" />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
