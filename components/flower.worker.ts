import { startFlowers, type FlowerState } from "@/lib/flowerRenderer";

// Dedicated worker: owns the OffscreenCanvas and animates it independently of the page's main thread.
const g = self as any;
const st: FlowerState = { w: 0, h: 0, tx: 0, ty: 0, scrollProgress: 0, hidden: false };
let canvas: any = null;
let ctx: any = null;
let stop: (() => void) | null = null;

function size(w: number, h: number, dpr: number) {
  st.w = w; st.h = h;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

g.onmessage = (e: MessageEvent) => {
  const m = e.data;
  if (m.type === "init") {
    canvas = m.canvas;
    ctx = canvas.getContext("2d");
    size(m.w, m.h, m.dpr);
    Object.assign(st, m.state);
    stop = startFlowers(ctx, st, !!m.reduced, (cb) => g.requestAnimationFrame(cb), (id) => g.cancelAnimationFrame(id), 33);
  } else if (m.type === "size" && canvas) {
    size(m.w, m.h, m.dpr);
  } else if (m.type === "state") {
    Object.assign(st, m.patch);
  } else if (m.type === "stop") {
    stop?.();
    g.close();
  }
};
