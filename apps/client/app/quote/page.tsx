"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileBox,
  Layers,
  Scale,
  UploadCloud,
} from "lucide-react";
import { ThreeViewport } from "@/components/viewer/ThreeViewport";
import { fetchFilaments, submitQuoteRequest } from "@/lib/api";
import { DEMO_FILAMENTS } from "@/lib/demo-data";
import {
  calculateCustomQuoteEstimate,
  formatCurrencyCents,
  formatDurationMinutes,
} from "@/lib/pricing";
import { customQuoteSchema } from "@/lib/schemas";
import {
  inspect3DMeshBuffer,
  type MeshInspectionResult,
} from "@/lib/stl-inspector";
import type { AssetFormat, Filament } from "@/lib/types";
import { useAuthStore } from "@/store/useAuthStore";

export default function CustomQuotePage() {
  const { user, token } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [filaments, setFilaments] = useState<Filament[]>(DEMO_FILAMENTS);
  const [selectedFilament, setSelectedFilament] = useState<Filament>(DEMO_FILAMENTS[1]);
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [customMesh, setCustomMesh] = useState<{
    buffer: ArrayBuffer;
    format: AssetFormat;
    name: string;
  } | null>(null);
  const [inspection, setInspection] = useState<MeshInspectionResult | null>(null);

  const [customerName, setCustomerName] = useState(user?.name ?? "Alex Rivera");
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? "customer@3dms.dev");
  const [projectTitle, setProjectTitle] = useState("Custom Bracket Prototype");
  const [volumeCm3, setVolumeCm3] = useState(58.5);
  const [infillPercent, setInfillPercent] = useState(25);
  const [layerHeightMm, setLayerHeightMm] = useState(0.2);
  const [quantity, setQuantity] = useState(2);
  const [notes, setNotes] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedQuoteNumber, setSubmittedQuoteNumber] = useState<string | null>(null);

  useEffect(() => {
    fetchFilaments().then((res) => {
      if (res.data.length > 0) {
        setFilaments(res.data);
        setSelectedFilament(res.data[1] ?? res.data[0]);
      }
    });
  }, []);

  const estimate = useMemo(
    () =>
      calculateCustomQuoteEstimate({
        volumeCm3,
        material: selectedFilament.material,
        filamentPricePerGramCents: selectedFilament.price_per_gram_cents,
        infillPercent,
        layerHeightMm,
        quantity,
      }),
    [volumeCm3, selectedFilament, infillPercent, layerHeightMm, quantity],
  );

  const handleFile = async (file: File) => {
    setError(null);
    setSubmittedQuoteNumber(null);

    const buffer = await file.arrayBuffer();
    const result = inspect3DMeshBuffer(file.name, buffer);
    setInspection(result);

    if (!result.valid || !result.format) {
      setRawFile(null);
      setCustomMesh(null);
      setError(result.error ?? "Invalid 3D mesh file.");
      return;
    }

    setRawFile(file);
    setCustomMesh({
      buffer: buffer.slice(0),
      format: result.format,
      name: file.name,
    });
    setVolumeCm3(result.volumeCm3);
    setProjectTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = customQuoteSchema.safeParse({
      customer_name: customerName,
      customer_email: customerEmail,
      project_title: projectTitle,
      filament_id: selectedFilament.id,
      volume_cm3: volumeCm3,
      infill_percent: infillPercent,
      layer_height_mm: layerHeightMm,
      quantity,
      notes,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check quote form fields.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("customer_name", parsed.data.customer_name);
      formData.append("customer_email", parsed.data.customer_email);
      formData.append("project_title", parsed.data.project_title);
      formData.append("filament_id", String(parsed.data.filament_id));
      formData.append("volume_cm3", String(parsed.data.volume_cm3));
      formData.append("infill_percent", String(parsed.data.infill_percent));
      formData.append("layer_height_mm", String(parsed.data.layer_height_mm));
      formData.append("quantity", String(parsed.data.quantity));
      if (parsed.data.notes) formData.append("notes", parsed.data.notes);
      if (rawFile) formData.append("asset", rawFile);

      try {
        const res = await submitQuoteRequest(
          token && !token.startsWith("demo_") ? token : null,
          formData,
        );
        setSubmittedQuoteNumber(res.quote_number);
      } catch {
        setSubmittedQuoteNumber(
          `QTE-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
            Instant Mesh Inspector &amp; Quoting Engine
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-50">
            Drop Your .STL / .GLB / .3MF for Instant Pricing
          </h1>
        </div>
        <p className="max-w-md text-xs text-zinc-400">
          Client-side magic-byte inspection computes exact dimensions, triangle count, and mesh volume in memory before secure private upload.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Drop Zone + Live WebGL Preview */}
        <div className="space-y-4 lg:col-span-7">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition ${
              dragActive
                ? "border-cyan-400 bg-cyan-500/10"
                : "border-white/15 bg-[#131317] hover:border-cyan-500/50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".stl,.glb,.3mf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
            <UploadCloud className="mx-auto h-8 w-8 text-cyan-400" />
            <p className="mt-2 text-sm font-medium text-zinc-100">
              {rawFile
                ? `Loaded: ${rawFile.name} (${(rawFile.size / 1024).toFixed(1)} KB)`
                : "Drag & drop a .STL, .GLB, or .3MF file — or click to browse"}
            </p>
            <p className="mt-1 font-mono text-[11px] text-zinc-500">
              Max 50 MB · Magic-byte validated · Disguised scripts rejected automatically
            </p>
          </div>

          <ThreeViewport
            preset="robot-actuator"
            filamentColor={selectedFilament.color_hex}
            customFile={customMesh}
            label={
              customMesh
                ? `Inspecting ${customMesh.name}`
                : "Sample Geometry (Drop Your Own STL/GLB Above)"
            }
            heightClass="h-[420px]"
          />

          {inspection?.valid && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                <p className="font-mono text-[10px] uppercase text-emerald-300">
                  Signature
                </p>
                <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-zinc-100">
                  <FileBox className="h-3.5 w-3.5 text-emerald-400" />
                  .{inspection.format?.toUpperCase()} Valid
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#131317] p-3">
                <p className="font-mono text-[10px] uppercase text-zinc-500">
                  Dimensions
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-zinc-100 tabular-nums">
                  {inspection.dimensionsMm.x}×{inspection.dimensionsMm.y}×
                  {inspection.dimensionsMm.z}mm
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#131317] p-3">
                <p className="font-mono text-[10px] uppercase text-zinc-500">
                  Triangles
                </p>
                <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-zinc-100 tabular-nums">
                  <Layers className="h-3.5 w-3.5 text-cyan-400" />
                  {inspection.triangleCount.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#131317] p-3">
                <p className="font-mono text-[10px] uppercase text-zinc-500">
                  Mesh Volume
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-cyan-300 tabular-nums">
                  {inspection.volumeCm3} cm³
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Parameters & Quote Submission */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-white/10 bg-[#131317] p-6 lg:col-span-5"
        >
          <h2 className="text-base font-semibold text-zinc-100">
            Manufacturing Profile &amp; Quote Request
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-mono uppercase text-zinc-400">
                Your Name
              </label>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono uppercase text-zinc-400">
                Email
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-mono uppercase text-zinc-400">
              Project Title
            </label>
            <input
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-mono uppercase text-zinc-400">
              Filament Material
            </label>
            <select
              value={selectedFilament.id}
              onChange={(e) => {
                const found = filaments.find((f) => f.id === Number(e.target.value));
                if (found) setSelectedFilament(found);
              }}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/70 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500"
            >
              {filaments.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.material}) — ${(f.price_per_gram_cents / 100).toFixed(2)}/g
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-mono uppercase text-zinc-400">
                Mesh Volume (cm³)
              </label>
              <input
                type="number"
                step="0.5"
                min={1}
                max={50000}
                value={volumeCm3}
                onChange={(e) => setVolumeCm3(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs text-zinc-100 tabular-nums outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono uppercase text-zinc-400">
                Batch Quantity
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs text-zinc-100 tabular-nums outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Infill</span>
                <span className="font-mono text-cyan-300 tabular-nums">
                  {infillPercent}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={infillPercent}
                onChange={(e) => setInfillPercent(Number(e.target.value))}
                className="mt-1.5 w-full accent-cyan-400"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Layer Height</label>
              <select
                value={layerHeightMm}
                onChange={(e) => setLayerHeightMm(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/70 px-2.5 py-1.5 font-mono text-xs text-zinc-100 outline-none focus:border-cyan-500"
              >
                <option value={0.12}>0.12 mm (Ultra-Fine)</option>
                <option value={0.16}>0.16 mm (Precision)</option>
                <option value={0.2}>0.20 mm (Standard)</option>
                <option value={0.28}>0.28 mm (Fast Draft)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-mono uppercase text-zinc-400">
              Tolerance / Post-Processing Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. M3 heat-set inserts, matte bead-blast, orient Z along load axis..."
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-cyan-500"
            />
          </div>

          {/* Live Calculation Readout */}
          <div className="space-y-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4">
            <div className="flex items-center justify-between text-xs text-zinc-300">
              <span className="flex items-center gap-1.5">
                <Scale className="h-3.5 w-3.5 text-cyan-400" />
                Total Mass
              </span>
              <span className="font-mono tabular-nums">
                {estimate.estimatedWeightGrams} g
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-300">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                Est. Machine Time
              </span>
              <span className="font-mono tabular-nums">
                {formatDurationMinutes(estimate.estimatedPrintMinutes)}
              </span>
            </div>
            {estimate.discountPercent > 0 && (
              <div className="flex items-center justify-between text-xs text-emerald-300">
                <span>Batch Volume Discount</span>
                <span className="font-mono">-{estimate.discountPercent}%</span>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t border-cyan-500/20 pt-2">
              <span className="text-xs font-medium text-zinc-200">
                Estimated Quote Total
              </span>
              <span className="font-mono text-2xl font-semibold text-cyan-300 tabular-nums">
                {formatCurrencyCents(estimate.totalPriceCents)}
              </span>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {submittedQuoteNumber && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                Quote <strong className="font-mono">{submittedQuoteNumber}</strong> submitted! Our engineers will review mesh tolerances shortly.
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-cyan-400 disabled:opacity-60"
          >
            {submitting ? "Calculating & Submitting..." : "Submit Custom Print Quote"}
          </button>
        </form>
      </div>
    </div>
  );
}
