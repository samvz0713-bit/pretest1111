import { useEffect, useRef } from "react";

type R = { x: number; y: number; vy: number; ty: number; h: number };
type P = { x: number; y: number; vx: number; vy: number; l: number; h: number };

export function Fireworks() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const x = c.getContext("2d")!;
    let W = 0, H = 0, raf = 0;
    const rk: R[] = [], pt: P[] = [];
    const rs = () => {
      const r = devicePixelRatio || 1;
      W = c.clientWidth; H = c.clientHeight;
      c.width = W * r; c.height = H * r;
      x.setTransform(r, 0, 0, r, 0, 0);
    };
    const launch = () => rk.push({ x: W * (0.15 + Math.random() * 0.7), y: H, vy: -(H / 55 + Math.random() * 4), ty: H * (0.15 + Math.random() * 0.4), h: Math.random() * 360 });
    const boom = (r: R) => {
      for (let i = 0; i < 80; i++) {
        const a = (i / 80) * 6.283, s = 1.5 + Math.random() * 4.5;
        pt.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, h: r.h + Math.random() * 40 });
      }
    };
    const loop = () => {
      x.globalCompositeOperation = "destination-out";
      x.fillStyle = "rgba(0,0,0,.22)";
      x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = "lighter";
      if (Math.random() < 0.04) launch();
      for (let i = rk.length - 1; i >= 0; i--) {
        const r = rk[i]!;
        r.y += r.vy; r.vy *= 0.985;
        x.fillStyle = `hsl(${r.h},100%,70%)`;
        x.fillRect(r.x, r.y, 2.5, 8);
        if (r.y <= r.ty || r.vy > -2) { boom(r); rk.splice(i, 1); }
      }
      for (let i = pt.length - 1; i >= 0; i--) {
        const p = pt[i]!;
        p.x += p.vx; p.y += p.vy; p.vx *= 0.98; p.vy = p.vy * 0.98 + 0.06; p.l -= 0.012;
        if (p.l <= 0) { pt.splice(i, 1); continue; }
        x.fillStyle = `hsla(${p.h},100%,62%,${p.l})`;
        x.beginPath(); x.arc(p.x, p.y, 2.2 * p.l + 0.4, 0, 6.283); x.fill();
      }
      raf = requestAnimationFrame(loop);
    };
    addEventListener("resize", rs); rs();
    const t = [0, 1, 2].map((k) => setTimeout(launch, k * 350));
    loop();
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", rs); t.forEach(clearTimeout); };
  }, []);
  return <canvas id="fx" ref={ref} />;
}
