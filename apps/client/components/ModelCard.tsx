import Link from "next/link";
import { ArrowUpRight, Clock, Layers, Scale } from "lucide-react";
import { formatCurrencyCents, formatDurationMinutes } from "@/lib/pricing";
import type { Model3D } from "@/lib/types";

export function ModelCard({
  model,
  onSelectPreview,
  activePreview,
}: {
  model: Model3D;
  onSelectPreview?: (model: Model3D) => void;
  activePreview?: boolean;
}) {
  return (
    <article
      className={`group flex flex-col justify-between rounded-xl border bg-[#131317] p-5 transition ${
        activePreview
          ? "border-cyan-500/60 shadow-[0_0_24px_rgba(6,182,212,0.14)]"
          : "border-white/10 hover:border-white/25"
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-300">
            {model.category}
          </span>
          <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-cyan-300">
            .{model.asset_format}
          </span>
        </div>

        <h3 className="mt-3 text-base font-semibold tracking-tight text-zinc-50 group-hover:text-cyan-300 transition">
          <Link href={`/models/${model.slug}`}>{model.title}</Link>
        </h3>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
          {model.summary}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-white/5 bg-black/40 p-2.5 font-mono text-[11px] text-zinc-300 tabular-nums">
          <div className="flex items-center gap-1.5">
            <Scale className="h-3.5 w-3.5 text-cyan-400/80" />
            <span>{model.estimated_weight_grams}g</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-cyan-400/80" />
            <span>{formatDurationMinutes(model.estimated_print_minutes)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-cyan-400/80" />
            <span>{Math.round(model.triangle_count / 1000)}k</span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Print from / Digital
          </p>
          <p className="font-mono text-sm font-semibold text-zinc-100 tabular-nums">
            {formatCurrencyCents(model.base_price_cents)}{" "}
            <span className="text-xs font-normal text-zinc-500">
              / {formatCurrencyCents(model.digital_price_cents)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {onSelectPreview && (
            <button
              type="button"
              onClick={() => onSelectPreview(model)}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-cyan-500/40 hover:text-cyan-300"
            >
              Preview
            </button>
          )}
          <Link
            href={`/models/${model.slug}`}
            className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-cyan-400"
          >
            <span>Configure</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
