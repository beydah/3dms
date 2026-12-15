"use client";

import dynamic from "next/dynamic";
import { Box } from "lucide-react";
import type { ThreeCanvasProps } from "./ThreeCanvas";

const DynamicThreeCanvas = dynamic(() => import("./ThreeCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-white/10 bg-[#131317] text-zinc-400">
      <Box className="h-7 w-7 animate-pulse text-cyan-400" />
      <span className="font-mono text-xs uppercase tracking-widest">
        Initializing WebGL 3D Viewport...
      </span>
    </div>
  ),
});

export function ThreeViewport(props: ThreeCanvasProps) {
  return <DynamicThreeCanvas {...props} />;
}
