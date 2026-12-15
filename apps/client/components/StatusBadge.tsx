import { ORDER_STATUS_LABELS, type OrderStatus, type QuoteStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const ORDER_STYLES: Record<OrderStatus, string> = {
  pending: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  slicing: "border-indigo-500/30 bg-indigo-500/15 text-indigo-300",
  printing: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
  post_processing: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  shipped: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  delivered: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  cancelled: "border-rose-500/40 bg-rose-500/15 text-rose-300",
};

const QUOTE_STYLES: Record<QuoteStatus, string> = {
  submitted: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  under_review: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  approved: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  rejected: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  converted: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider",
        ORDER_STYLES[status],
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider",
        QUOTE_STYLES[status],
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status.replace("_", " ")}
    </span>
  );
}
