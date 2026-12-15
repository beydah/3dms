import { Check } from "lucide-react";
import { ORDER_FUNNEL_STAGES, ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function OrderFunnel({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return (
      <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 font-mono text-xs text-rose-300">
        Production cancelled · reserved filament grams returned to studio stock.
      </div>
    );
  }

  const activeIndex = ORDER_FUNNEL_STAGES.indexOf(status);

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
      {ORDER_FUNNEL_STAGES.map((stage, index) => {
        const completed = index < activeIndex;
        const current = index === activeIndex;

        return (
          <div
            key={stage}
            className={cn(
              "flex flex-col gap-1.5 rounded-lg border px-3 py-2 transition",
              current && "border-cyan-500/50 bg-cyan-500/15 text-cyan-200",
              completed && "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
              !current && !completed && "border-white/5 bg-white/[0.02] text-zinc-500",
            )}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                0{index + 1}
              </span>
              {completed ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : current ? (
                <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
              )}
            </div>
            <span className="truncate text-xs font-medium">
              {ORDER_STATUS_LABELS[stage]}
            </span>
          </div>
        );
      })}
    </div>
  );
}
