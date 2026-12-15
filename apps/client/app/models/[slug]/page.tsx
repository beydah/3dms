"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Clock,
  Download,
  Layers,
  Package,
  Scale,
  ShoppingBag,
} from "lucide-react";
import { ThreeViewport } from "@/components/viewer/ThreeViewport";
import { fetchFilaments, fetchModelBySlug } from "@/lib/api";
import { DEMO_FILAMENTS, DEMO_MODELS } from "@/lib/demo-data";
import {
  calculateModelPrintPrice,
  formatCurrencyCents,
  formatDurationMinutes,
} from "@/lib/pricing";
import type { Filament, FulfillmentType, Model3D } from "@/lib/types";
import { useCartStore } from "@/store/useCartStore";

const LAYER_OPTIONS = [
  { label: "0.12mm Ultra-Fine", value: 0.12 },
  { label: "0.16mm Precision", value: 0.16 },
  { label: "0.20mm Standard", value: 0.2 },
  { label: "0.28mm Draft Fast", value: 0.28 },
];

export default function ModelDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const addItem = useCartStore((s) => s.addItem);

  const fallbackModel = useMemo(
    () => DEMO_MODELS.find((m) => m.slug === slug) ?? DEMO_MODELS[0],
    [slug],
  );

  const [model, setModel] = useState<Model3D>(fallbackModel);
  const [filaments, setFilaments] = useState<Filament[]>(DEMO_FILAMENTS);
  const [selectedFilament, setSelectedFilament] = useState<Filament>(DEMO_FILAMENTS[1]);
  const [fulfillmentType, setFulfillmentType] =
    useState<FulfillmentType>("physical_print");
  const [scalePercent, setScalePercent] = useState(100);
  const [infillPercent, setInfillPercent] = useState(25);
  const [layerHeightMm, setLayerHeightMm] = useState(0.2);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let active = true;
    Promise.all([fetchModelBySlug(slug), fetchFilaments()]).then(([mRes, fRes]) => {
      if (!active) return;
      if (mRes.data) setModel(mRes.data);
      if (fRes.data.length > 0) {
        setFilaments(fRes.data);
        setSelectedFilament(fRes.data[1] ?? fRes.data[0]);
      }
    });
    return () => {
      active = false;
    };
  }, [slug]);

  const estimate = useMemo(
    () =>
      calculateModelPrintPrice({
        basePriceCents: model.base_price_cents,
        baseWeightGrams: model.estimated_weight_grams,
        basePrintMinutes: model.estimated_print_minutes,
        filamentPricePerGramCents: selectedFilament.price_per_gram_cents,
        scalePercent,
        infillPercent,
        layerHeightMm,
      }),
    [model, selectedFilament, scalePercent, infillPercent, layerHeightMm],
  );

  const activeUnitPrice =
    fulfillmentType === "digital_download"
      ? model.digital_price_cents
      : estimate.unitPriceCents;

  const handleAddToCart = () => {
    addItem({
      model,
      fulfillmentType,
      filament: fulfillmentType === "physical_print" ? selectedFilament : null,
      quantity,
      scalePercent,
      infillPercent,
      layerHeightMm,
      unitPriceCents: activeUnitPrice,
      estimatedWeightGrams:
        fulfillmentType === "physical_print" ? estimate.estimatedWeightGrams : 0,
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 transition hover:text-cyan-300"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to 3D Storefront</span>
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: 3D Studio Viewport & Specs */}
        <div className="space-y-4 lg:col-span-7">
          <ThreeViewport
            preset={model.preview_preset}
            filamentColor={selectedFilament.color_hex}
            label={`${model.title} · ${selectedFilament.name}`}
            heightClass="h-[480px]"
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#131317] p-3.5">
              <p className="font-mono text-[10px] uppercase text-zinc-500">Bounding Box</p>
              <p className="mt-1 font-mono text-xs font-semibold text-zinc-100 tabular-nums">
                {Math.round((model.dimensions_mm.x * scalePercent) / 100)}×
                {Math.round((model.dimensions_mm.y * scalePercent) / 100)}×
                {Math.round((model.dimensions_mm.z * scalePercent) / 100)} mm
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#131317] p-3.5">
              <p className="font-mono text-[10px] uppercase text-zinc-500">Est. Mass</p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-zinc-100 tabular-nums">
                <Scale className="h-3.5 w-3.5 text-cyan-400" />
                {estimate.estimatedWeightGrams} g
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#131317] p-3.5">
              <p className="font-mono text-[10px] uppercase text-zinc-500">Print Time</p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-zinc-100 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                {formatDurationMinutes(estimate.estimatedPrintMinutes)}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#131317] p-3.5">
              <p className="font-mono text-[10px] uppercase text-zinc-500">Geometry</p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-zinc-100 tabular-nums">
                <Layers className="h-3.5 w-3.5 text-cyan-400" />
                {model.triangle_count.toLocaleString()} tris
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#131317] p-5">
            <h2 className="font-mono text-xs uppercase tracking-wider text-zinc-400">
              Engineering Notes
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              {model.description}
            </p>
          </div>
        </div>

        {/* Right: Print & License Configurator */}
        <div className="space-y-5 rounded-2xl border border-white/10 bg-[#131317] p-6 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] uppercase text-zinc-300">
                {model.category}
              </span>
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-cyan-300">
                .{model.asset_format} Verified
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-zinc-50">
              {model.title}
            </h1>
            <p className="mt-1 text-xs text-zinc-400">{model.summary}</p>
          </div>

          {/* Fulfillment Selector */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setFulfillmentType("physical_print")}
              className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition ${
                fulfillmentType === "physical_print"
                  ? "border-cyan-500/60 bg-cyan-500/10"
                  : "border-white/10 bg-black/30 hover:border-white/25"
              }`}
            >
              <Package className="h-4 w-4 text-cyan-400" />
              <span className="text-xs font-semibold text-zinc-100">
                Physical Print
              </span>
              <span className="font-mono text-xs text-cyan-300 tabular-nums">
                {formatCurrencyCents(estimate.unitPriceCents)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFulfillmentType("digital_download")}
              className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition ${
                fulfillmentType === "digital_download"
                  ? "border-cyan-500/60 bg-cyan-500/10"
                  : "border-white/10 bg-black/30 hover:border-white/25"
              }`}
            >
              <Download className="h-4 w-4 text-emerald-400" />
              <span className="text-xs font-semibold text-zinc-100">
                Signed .{model.asset_format.toUpperCase()} File
              </span>
              <span className="font-mono text-xs text-emerald-300 tabular-nums">
                {formatCurrencyCents(model.digital_price_cents)}
              </span>
            </button>
          </div>

          {fulfillmentType === "physical_print" && (
            <div className="space-y-4 border-t border-white/10 pt-4">
              <div>
                <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  Filament Spool ({selectedFilament.name})
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {filaments.map((f) => {
                    const active = selectedFilament.id === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedFilament(f)}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                          active
                            ? "border-cyan-400 bg-cyan-500/15 text-zinc-50"
                            : "border-white/10 bg-black/30 text-zinc-300 hover:border-white/25"
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-white/25"
                            style={{ backgroundColor: f.color_hex }}
                          />
                          <span className="truncate">{f.name}</span>
                        </span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-cyan-300" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400">Scale</span>
                    <span className="font-mono text-cyan-300 tabular-nums">
                      {scalePercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={180}
                    step={10}
                    value={scalePercent}
                    onChange={(e) => setScalePercent(Number(e.target.value))}
                    className="mt-2 w-full accent-cyan-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400">Gyroid Infill</span>
                    <span className="font-mono text-cyan-300 tabular-nums">
                      {infillPercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={80}
                    step={5}
                    value={infillPercent}
                    onChange={(e) => setInfillPercent(Number(e.target.value))}
                    className="mt-2 w-full accent-cyan-400"
                  />
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs text-zinc-400">Layer Resolution</p>
                <div className="grid grid-cols-2 gap-2">
                  {LAYER_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setLayerHeightMm(opt.value)}
                      className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition ${
                        layerHeightMm === opt.value
                          ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200"
                          : "border-white/10 bg-black/30 text-zinc-400 hover:border-white/25"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Quantity + Total */}
          <div className="space-y-4 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-400">Quantity</span>
              <input
                type="number"
                min={1}
                max={50}
                value={quantity}
                onChange={(e) =>
                  setQuantity(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
                }
                className="w-20 rounded-lg border border-white/10 bg-black/50 px-3 py-1.5 text-center font-mono text-xs text-zinc-100 tabular-nums outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex items-baseline justify-between rounded-xl border border-white/10 bg-black/40 px-4 py-3">
              <span className="text-xs text-zinc-400">Estimated Total</span>
              <span className="font-mono text-2xl font-semibold text-cyan-300 tabular-nums">
                {formatCurrencyCents(activeUnitPrice * quantity)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-cyan-400"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Add to Production Cart</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
