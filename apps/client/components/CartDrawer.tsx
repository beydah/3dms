"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { createOrderRequest } from "@/lib/api";
import { formatCurrencyCents } from "@/lib/pricing";
import { shippingAddressSchema } from "@/lib/schemas";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";

export function CartDrawer() {
  const router = useRouter();
  const { items, isOpen, closeDrawer, updateQuantity, removeItem, clearCart } =
    useCartStore();
  const { user, token } = useAuthStore();

  const [recipient, setRecipient] = useState(user?.name ?? "Alex Rivera");
  const [line1, setLine1] = useState("742 Precision Way");
  const [city, setCity] = useState("Austin");
  const [country, setCountry] = useState("US");
  const [postalCode, setPostalCode] = useState("78701");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNumber, setSuccessNumber] = useState<string | null>(null);

  if (!isOpen) return null;

  const hasPhysical = items.some((i) => i.fulfillmentType === "physical_print");
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0,
  );
  const shippingCents =
    !hasPhysical || subtotalCents === 0 || subtotalCents >= 12000 ? 0 : 990;
  const totalCents = subtotalCents + shippingCents;

  const handleCheckout = async () => {
    setError(null);
    if (items.length === 0) return;

    let shippingAddress = null;
    if (hasPhysical) {
      const parsed = shippingAddressSchema.safeParse({
        recipient,
        line1,
        city,
        country,
        postal_code: postalCode,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Complete shipping details.");
        return;
      }
      shippingAddress = parsed.data;
    }

    setSubmitting(true);
    try {
      if (token && !token.startsWith("demo_")) {
        const order = await createOrderRequest(token, {
          fulfillment_type: hasPhysical ? "physical_print" : "digital_download",
          shipping_address: shippingAddress,
          items: items.map((item) => ({
            model_3d_id: item.model.id,
            filament_id: item.filament?.id ?? null,
            quantity: item.quantity,
            scale_percent: item.scalePercent,
            infill_percent: item.infillPercent,
            layer_height_mm: item.layerHeightMm,
          })),
        });
        setSuccessNumber(order.order_number);
      } else {
        setSuccessNumber(`3DMS-${Math.random().toString(36).slice(2, 8).toUpperCase()}`);
      }
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to place order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0d0d11] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-zinc-100">
              Production Cart ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setSuccessNumber(null);
              closeDrawer();
            }}
            className="rounded-md p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
            aria-label="Close Cart"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {successNumber ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <h3 className="mt-3 text-base font-semibold text-zinc-50">
                Order Queued Successfully
              </h3>
              <p className="mt-1 font-mono text-xs text-emerald-300">
                {successNumber}
              </p>
              <p className="mt-2 text-xs text-zinc-400">
                Immutable model &amp; filament snapshots locked. Track production or download licensed files in Customer Portal.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSuccessNumber(null);
                  closeDrawer();
                  router.push("/portal");
                }}
                className="mt-4 w-full rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
              >
                Open Customer Portal
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-8 text-center">
              <ShoppingBag className="mx-auto h-8 w-8 text-zinc-600" />
              <p className="mt-3 text-sm text-zinc-300">Your production queue is empty.</p>
              <p className="mt-1 text-xs text-zinc-500">
                Configure a 3D model print or digital license from the catalog.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-xl border border-white/10 bg-[#131317] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-zinc-100">
                          {item.model.title}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                          {item.fulfillmentType === "digital_download"
                            ? `Digital License · .${item.model.asset_format.toUpperCase()}`
                            : `${item.filament?.name ?? "PLA"} · ${item.scalePercent}% · ${item.infillPercent}% infill · ${item.layerHeightMm}mm`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="rounded p-1 text-zinc-500 hover:bg-white/10 hover:text-rose-400"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/40 p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs text-zinc-100 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="font-mono text-sm font-semibold text-cyan-300 tabular-nums">
                        {formatCurrencyCents(item.unitPriceCents * item.quantity)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {hasPhysical && (
                <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#131317] p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                    Shipping Destination
                  </p>
                  <input
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="Recipient full name"
                    className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
                  />
                  <input
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="Street address"
                    className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="rounded-lg border border-white/10 bg-black/50 px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
                    />
                    <input
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="US"
                      className="rounded-lg border border-white/10 bg-black/50 px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
                    />
                    <input
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="Postal"
                      className="rounded-lg border border-white/10 bg-black/50 px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {error}
                </div>
              )}
            </>
          )}
        </div>

        {items.length > 0 && !successNumber && (
          <div className="space-y-3 border-t border-white/10 bg-[#09090b] p-5">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">
                  {formatCurrencyCents(subtotalCents)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Shipping (Free over $120)</span>
                <span className="font-mono tabular-nums">
                  {shippingCents === 0 ? "FREE" : formatCurrencyCents(shippingCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-semibold text-zinc-50">
                <span>Total</span>
                <span className="font-mono text-cyan-300 tabular-nums">
                  {formatCurrencyCents(totalCents)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleCheckout}
              className="w-full rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-cyan-400 disabled:opacity-60"
            >
              {submitting ? "Submitting Order..." : "Confirm & Queue Production"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
