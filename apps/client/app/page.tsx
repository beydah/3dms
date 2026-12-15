"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { ModelCard } from "@/components/ModelCard";
import { ThreeViewport } from "@/components/viewer/ThreeViewport";
import { fetchCatalog, fetchFilaments } from "@/lib/api";
import { DEMO_FILAMENTS, DEMO_MODELS } from "@/lib/demo-data";
import { formatCurrencyCents, formatDurationMinutes } from "@/lib/pricing";
import type { Filament, Model3D } from "@/lib/types";

const CATEGORIES = ["all", "Mechanical", "Lighting", "Robotics", "Home & Desk", "Architecture"];

export default function StorefrontPage() {
  const [models, setModels] = useState<Model3D[]>(DEMO_MODELS);
  const [filaments, setFilaments] = useState<Filament[]>(DEMO_FILAMENTS);
  const [selectedModel, setSelectedModel] = useState<Model3D>(DEMO_MODELS[0]);
  const [selectedFilament, setSelectedFilament] = useState<Filament>(DEMO_FILAMENTS[1]);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [apiMode, setApiMode] = useState<"live" | "demo">("demo");

  useEffect(() => {
    let active = true;
    Promise.all([fetchCatalog(), fetchFilaments()]).then(([catRes, filRes]) => {
      if (!active) return;
      if (catRes.data.length > 0) {
        setModels(catRes.data);
        setSelectedModel(catRes.data[0]);
      }
      if (filRes.data.length > 0) {
        setFilaments(filRes.data);
        setSelectedFilament(filRes.data[1] ?? filRes.data[0]);
      }
      setApiMode(catRes.mode);
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      if (category !== "all" && m.category !== category) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          m.title.toLowerCase().includes(q) ||
          m.summary.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [models, category, search]);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero 12-Col Split with Interactive WebGL 3D Stage */}
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              Precision 3D Manufacturing · {apiMode === "live" ? "Live API" : "Interactive Demo"}
            </span>
          </div>

          <h1 className="text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
            Inspect, Configure &amp;{" "}
            <span className="bg-gradient-to-r from-cyan-400 to-sky-300 bg-clip-text text-transparent">
              Print in Real Time.
            </span>
          </h1>

          <p className="text-sm leading-relaxed text-zinc-400">
            3DMS pairs an interactive WebGL studio viewport with a Laravel 13 modular operations engine — combining verified{" "}
            <code className="font-mono text-zinc-200">.STL / .3MF / .GLB</code> asset security, real-time filament gram reservations, and signed digital licensing.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/models/${selectedModel.slug}`}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-cyan-400"
            >
              <span>Configure Active Model</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/quote"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:border-cyan-500/40 hover:bg-white/10"
            >
              <UploadCloud className="h-4 w-4 text-cyan-400" />
              <span>Drop Custom .STL / .GLB</span>
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
            <div className="rounded-lg border border-white/10 bg-[#131317] p-3">
              <p className="font-mono text-[10px] uppercase text-zinc-500">Tolerance</p>
              <p className="mt-1 font-mono text-base font-semibold text-zinc-100 tabular-nums">
                ±0.12mm
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#131317] p-3">
              <p className="font-mono text-[10px] uppercase text-zinc-500">Materials</p>
              <p className="mt-1 font-mono text-base font-semibold text-zinc-100 tabular-nums">
                {filaments.length} Spools
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#131317] p-3">
              <p className="font-mono text-[10px] uppercase text-zinc-500">Asset Vault</p>
              <p className="mt-1 font-mono text-base font-semibold text-emerald-400">
                Signed
              </p>
            </div>
          </div>
        </div>

        {/* Live 3D Stage */}
        <div className="space-y-3 lg:col-span-7">
          <ThreeViewport
            preset={selectedModel.preview_preset}
            filamentColor={selectedFilament.color_hex}
            label={`${selectedModel.title} · .${selectedModel.asset_format.toUpperCase()}`}
            heightClass="h-[440px]"
          />

          {/* Live Material Swatch Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#131317] px-4 py-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Live Material:
              </span>
              {filaments.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedFilament(f)}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition ${
                    selectedFilament.id === f.id
                      ? "border-cyan-400 bg-cyan-500/15 text-zinc-50"
                      : "border-white/10 bg-black/40 text-zinc-400 hover:border-white/25"
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/20"
                    style={{ backgroundColor: f.color_hex }}
                  />
                  <span>{f.material}</span>
                </button>
              ))}
            </div>

            <div className="font-mono text-xs text-zinc-300 tabular-nums">
              {selectedModel.dimensions_mm.x}×{selectedModel.dimensions_mm.y}×
              {selectedModel.dimensions_mm.z}mm ·{" "}
              <span className="text-cyan-300">
                {formatCurrencyCents(selectedModel.base_price_cents)}
              </span>{" "}
              · {formatDurationMinutes(selectedModel.estimated_print_minutes)}
            </div>
          </div>
        </div>
      </section>

      {/* Architecture Highlights Strip */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#131317] p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Magic-Byte 3D Asset Verification
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Inspects binary headers for .STL, .GLB, and OPC .3MF containers — neutralizing disguised payloads before private storage.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#131317] p-4">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              HMAC Temporary Signed Downloads
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Source files live strictly outside public webroots and stream only via 15-minute ownership-verified signed routes.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#131317] p-4">
          <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Immutable Order Snapshots &amp; Spool Lock
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Every order locks model geometry &amp; pricing snapshots in JSON and deducts filament grams atomically inside DB transactions.
            </p>
          </div>
        </div>
      </section>

      {/* Filterable Storefront Catalog */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
              Engineering Catalog
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-50">
              Verified 3D Models Ready to Print or License
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search models, specs..."
              className="w-full rounded-lg border border-white/10 bg-[#131317] py-2 pl-9 pr-3 text-xs text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                category === cat
                  ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200"
                  : "border-white/10 bg-[#131317] text-zinc-400 hover:border-white/25 hover:text-zinc-100"
              }`}
            >
              {cat === "all" ? "All Categories" : cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredModels.map((model) => (
            <ModelCard
              key={model.id}
              model={model}
              activePreview={selectedModel.id === model.id}
              onSelectPreview={(m) => {
                setSelectedModel(m);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
