"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Layers, ShieldCheck, ShoppingBag, UploadCloud, User } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Storefront", icon: Box },
  { href: "/quote", label: "Custom Quote", icon: UploadCloud },
  { href: "/portal", label: "Customer Portal", icon: User },
  { href: "/admin", label: "Admin Ops", icon: ShieldCheck },
];

export function Navbar() {
  const pathname = usePathname();
  const items = useCartStore((s) => s.items);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const user = useAuthStore((s) => s.user);
  const mode = useAuthStore((s) => s.mode);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090b]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/15 text-cyan-300">
            <Layers className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-sm font-semibold tracking-tight text-zinc-50">
              3DMS Studio
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
              3D Print &amp; Asset Ops
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-white/10 text-white"
                    : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100",
                )}
              >
                <Icon className="h-4 w-4 text-cyan-400/90" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider sm:inline-flex",
              mode === "live"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-white/10 bg-white/5 text-zinc-400",
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                mode === "live" ? "bg-emerald-400" : "bg-cyan-400",
              )}
            />
            {mode === "live" ? "API Live" : "Studio Demo"}
          </span>

          {user && (
            <Link
              href={user.role === "admin" ? "/admin" : "/portal"}
              className="hidden rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-zinc-300 transition hover:border-white/20 sm:block"
            >
              {user.name}{" "}
              <span className="font-mono text-[10px] uppercase text-cyan-400">
                [{user.role}]
              </span>
            </Link>
          )}

          <button
            type="button"
            onClick={openDrawer}
            className="relative flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart</span>
            <span className="rounded-full bg-cyan-400 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-950 tabular-nums">
              {totalCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      <div className="flex items-center justify-around border-t border-white/5 px-2 py-1.5 md:hidden">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-md px-2 py-1 text-[11px]",
                active ? "text-cyan-300" : "text-zinc-400",
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </header>
  );
}
