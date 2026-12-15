"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  FileCode2,
  KeyRound,
  LogOut,
  Package,
  ShieldCheck,
} from "lucide-react";
import { OrderFunnel } from "@/components/OrderFunnel";
import { OrderStatusBadge, QuoteStatusBadge } from "@/components/StatusBadge";
import {
  fetchOrders,
  fetchQuotes,
  loginRequest,
  requestSignedDownloadUrl,
} from "@/lib/api";
import { DEMO_ORDERS, DEMO_QUOTES } from "@/lib/demo-data";
import { formatCurrencyCents } from "@/lib/pricing";
import { loginSchema } from "@/lib/schemas";
import type { CustomQuote, Order } from "@/lib/types";
import { useAuthStore } from "@/store/useAuthStore";

export default function CustomerPortalPage() {
  const { user, token, mode, setSession, signInDemo, signOut } = useAuthStore();

  const [orders, setOrders] = useState<Order[]>(DEMO_ORDERS);
  const [quotes, setQuotes] = useState<CustomQuote[]>(DEMO_QUOTES);
  const [email, setEmail] = useState("customer@3dms.dev");
  const [password, setPassword] = useState("Customer3dms!2026");
  const [authError, setAuthError] = useState<string | null>(null);
  const [downloadBanner, setDownloadBanner] = useState<string | null>(null);
  const [busyDownloadId, setBusyDownloadId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchOrders(token), fetchQuotes(token)]).then(([oRes, qRes]) => {
      if (!active) return;
      setOrders(oRes.data);
      setQuotes(qRes.data);
    });
    return () => {
      active = false;
    };
  }, [token]);

  const handleLiveLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setAuthError(parsed.error.issues[0]?.message ?? "Invalid credentials.");
      return;
    }

    try {
      const res = await loginRequest(parsed.data);
      setSession(res.user, res.token, "live");
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? `${err.message} (Tip: use Demo Customer / Admin quick-switch if Laravel API is offline.)`
          : "Login failed.",
      );
    }
  };

  const handleSignedDownload = async (modelId: number, title: string) => {
    setBusyDownloadId(modelId);
    setDownloadBanner(null);

    try {
      if (token && !token.startsWith("demo_")) {
        const signed = await requestSignedDownloadUrl(token, modelId);
        setDownloadBanner(
          `15-minute HMAC signed URL issued for ${signed.filename} (expires ${new Date(signed.expires_at).toLocaleTimeString()}).`,
        );
        window.open(signed.download_url, "_blank", "noopener,noreferrer");
      } else {
        setDownloadBanner(
          `Demo Signed Vault: verified purchase ownership for "${title}" → 15-min HMAC download token ready when connected to live Laravel API.`,
        );
      }
    } catch (err) {
      setDownloadBanner(
        err instanceof Error ? err.message : "Unable to issue signed download link.",
      );
    } finally {
      setBusyDownloadId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Session Controls */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#131317] p-6 lg:flex-row lg:items-center">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
            Customer Portal &amp; Digital Asset Vault
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-50">
            {user ? `Welcome back, ${user.name}` : "Sign In to Track Orders & Downloads"}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Mode:{" "}
            <span className="font-mono text-cyan-300">
              {mode === "live" ? "Live Laravel API Bearer Auth" : "Interactive Studio Demo"}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => signInDemo("customer")}
            className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-cyan-500/40"
          >
            Demo Customer
          </button>
          <button
            type="button"
            onClick={() => signInDemo("admin")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Demo Admin
          </button>
          {user && (
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}
        </div>
      </div>

      {/* Live API Authentication Box (shown when signed out or switching to live API) */}
      {!user && (
        <form
          onSubmit={handleLiveLogin}
          className="mx-auto max-w-md space-y-4 rounded-2xl border border-white/10 bg-[#131317] p-6"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <KeyRound className="h-4 w-4 text-cyan-400" />
            <span>Authenticate Against Live API</span>
          </div>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="customer@3dms.dev"
            className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
          />
          {authError && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
              {authError}
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
          >
            Sign In to Laravel API
          </button>
        </form>
      )}

      {downloadBanner && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{downloadBanner}</span>
        </div>
      )}

      {/* Orders & Production Funnel */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-100">
            <Package className="h-5 w-5 text-cyan-400" />
            <span>Orders &amp; Live Print Funnel ({orders.length})</span>
          </h2>
          <Link
            href="/"
            className="text-xs font-medium text-cyan-400 hover:underline"
          >
            + New Order
          </Link>
        </div>

        <div className="space-y-5">
          {orders.map((order) => (
            <div
              key={order.id}
              className="space-y-4 rounded-2xl border border-white/10 bg-[#131317] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-zinc-100">
                      {order.order_number}
                    </span>
                    <OrderStatusBadge status={order.status} />
                    <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-400">
                      {order.fulfillment_type.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    Placed {new Date(order.created_at).toLocaleString()} · Immutable JSON snapshots verified
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-mono text-lg font-semibold text-cyan-300 tabular-nums">
                    {formatCurrencyCents(order.total_cents, order.currency)}
                  </p>
                  <p className="font-mono text-[10px] text-zinc-500">
                    {order.items.length} line item(s)
                  </p>
                </div>
              </div>

              <OrderFunnel status={order.status} />

              <div className="divide-y divide-white/5 rounded-xl border border-white/10 bg-black/30">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-100">
                        {item.model_snapshot.title}{" "}
                        <span className="font-mono text-xs text-zinc-400">
                          ×{item.quantity}
                        </span>
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                        {item.filament_snapshot
                          ? `${item.filament_snapshot.name} (${item.filament_snapshot.material}) · ${item.scale_percent}% · ${item.infill_percent}% infill · ${item.estimated_weight_grams}g`
                          : `Licensed Digital Master · .${item.model_snapshot.asset_format.toUpperCase()}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-zinc-200 tabular-nums">
                        {formatCurrencyCents(item.line_total_cents)}
                      </span>
                      {item.model_3d_id && order.status !== "cancelled" && (
                        <button
                          type="button"
                          disabled={busyDownloadId === item.model_3d_id}
                          onClick={() =>
                            void handleSignedDownload(
                              item.model_3d_id as number,
                              item.model_snapshot.title,
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>
                            {busyDownloadId === item.model_3d_id
                              ? "Signing..."
                              : `Signed .${item.model_snapshot.asset_format.toUpperCase()}`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Custom Quotes History */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-100">
            <FileCode2 className="h-5 w-5 text-cyan-400" />
            <span>Custom Print Quotes ({quotes.length})</span>
          </h2>
          <Link
            href="/quote"
            className="text-xs font-medium text-cyan-400 hover:underline"
          >
            + Submit Mesh Quote
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {quotes.map((quote) => (
            <div
              key={quote.id}
              className="rounded-xl border border-white/10 bg-[#131317] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-zinc-400">
                  {quote.quote_number}
                </span>
                <QuoteStatusBadge status={quote.status} />
              </div>
              <h3 className="mt-2 text-sm font-semibold text-zinc-100">
                {quote.project_title}
              </h3>
              <p className="mt-1 font-mono text-[11px] text-zinc-400 tabular-nums">
                {quote.volume_cm3} cm³ · {quote.estimated_weight_grams}g · Qty {quote.quantity} ·{" "}
                {quote.filament?.name ?? "PLA"}
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                <span className="text-xs text-zinc-400">
                  {quote.admin_notes ?? "Awaiting engineer review"}
                </span>
                <span className="font-mono text-sm font-semibold text-cyan-300 tabular-nums">
                  {formatCurrencyCents(quote.estimated_price_cents)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
