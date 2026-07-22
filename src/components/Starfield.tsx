import { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
  z: number; // 0..1 depth — deeper is slower & dimmer
  r: number;
  tw: number; // twinkle phase
}

/**
 * Three-depth parallax starfield. Stars drift downward past the ship;
 * their speed tracks the vehicle's speed, so the sky itself reads as a
 * speedometer. Respects prefers-reduced-motion.
 */
export function Starfield({ speedMph }: { speedMph: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speedRef = useRef(speedMph);
  speedRef.current = speedMph;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let stars: Star[] = [];
    let w = 0;
    let h = 0;
    let smooth = 0;
    let last = performance.now();

    const seed = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.floor((w * h) / 3800);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        z: Math.random(),
        r: 0.4 + Math.random() * 1.2,
        tw: Math.random() * Math.PI * 2,
      }));
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Ease toward the real speed so stops feel like coasting.
      smooth += (speedRef.current - smooth) * Math.min(1, dt * 1.6);

      ctx.clearRect(0, 0, w, h);
      const idle = 4; // gentle ambient drift even when parked
      const px = reduced ? 0 : (idle + smooth * 2.2) * dt;

      for (const s of stars) {
        s.y += px * (0.25 + s.z * 0.75);
        s.tw += dt * (0.6 + s.z);
        if (s.y > h + 2) {
          s.y = -2;
          s.x = Math.random() * w;
        }
        const a = 0.25 + s.z * 0.55 + Math.sin(s.tw) * 0.12;
        ctx.globalAlpha = Math.max(0.08, Math.min(1, a));
        ctx.fillStyle = s.z > 0.85 ? "#cfe6ff" : "#9fb4d8";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (0.6 + s.z * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      seed();
      if (reduced) {
        // Static sky: draw one frame, schedule nothing.
        frame(performance.now());
        cancelAnimationFrame(raf);
      } else {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      }
    };

    start();
    const ro = new ResizeObserver(start);
    ro.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="starfield" aria-hidden="true" />;
}
