"use client";

import { useEffect, useRef } from "react";

type Grain = { x: number; y: number; vx: number; vy: number; r: number; drag: number; color: string; phase: number; spin: number; touch: boolean };

const COLORS = ["#ffb300", "#ffc93c", "#ffd86b", "#ffe9a8", "#ff8a2b", "#fa3a4d", "#ff9aa5"];
const GRAVITY = 75; // low gravity + heavy drag: grains sink slowly, as if in liquid
const BOUNCE = 0.12;
const STIR_LAG = 0.5; // seconds the liquid takes to follow the pointer
const STIR_FADE = 1.5; // seconds a pointer push keeps acting after the pointer stops
const BREEZE_MIN_MS = 2500, BREEZE_MAX_MS = 5000; // idle time before the inner breeze starts

/**
 * Glitter inside a glass button. Fills its (position: relative) parent, which must be a
 * circle or a pill. The grains sink and rest on the floor. Scrolling nudges them, the
 * pointer stirs the liquid with a lag, and after 2.5-5 idle seconds a soft breeze keeps
 * them drifting until the next scroll or pointer move.
 */
export function GlitterJar() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, grains: Grain[] = [];
    let frame = 0, timer = 0, last = 0, calm = 0;
    let lastScroll = window.scrollY, px = 0, py = 0, tracking = false;
    // Pointer stir: `want*` is what the pointer asked for, `flow*` is what the liquid does so far.
    let wantX = 0, wantY = 0, wantLift = 0, flowX = 0, flowY = 0, flowLift = 0;
    let breezeOn = false, breeze = 0, breezeAt = 0;

    const seed = (count: number) => {
      grains = Array.from({ length: count }, () => {
        const size = Math.random();
        return {
          x: h / 2 + Math.random() * Math.max(w - h, 1), y: h * (0.2 + Math.random() * 0.5),
          vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
          r: 0.5 + size * size * 0.5, drag: 2.2 + Math.random() * 1.4,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          phase: Math.random() * Math.PI * 2, spin: 0.6 + Math.random() * 1.6, touch: false,
        };
      });
    };

    // Keeps a grain inside the pill: a segment between the two end-cap centres, radius h / 2.
    const contain = (g: Grain) => {
      const R = h / 2;
      const cx = w <= h ? w / 2 : Math.min(Math.max(g.x, R), w - R);
      const dx = g.x - cx, dy = g.y - R, d = Math.hypot(dx, dy), limit = R - g.r;
      if (d <= limit || d === 0) return;
      const nx = dx / d, ny = dy / d;
      g.x = cx + nx * limit; g.y = R + ny * limit;
      if (ny > 0.5) g.touch = true; // only the floor supports a grain
      const vn = g.vx * nx + g.vy * ny;
      if (vn > 0) {
        g.vx = (g.vx - (1 + BOUNCE) * vn * nx) * 0.9;
        g.vy = (g.vy - (1 + BOUNCE) * vn * ny) * 0.9;
      }
    };

    const step = (dt: number, time: number) => {
      const t = time / 1000;
      const follow = 1 - Math.exp(-dt / STIR_LAG), fade = Math.exp(-dt / STIR_FADE);
      flowX += (wantX - flowX) * follow; flowY += (wantY - flowY) * follow; flowLift += (wantLift - flowLift) * follow;
      wantX *= fade; wantY *= fade; wantLift *= fade;
      breeze += ((breezeOn ? 1 : 0) - breeze) * (1 - Math.exp(-dt / (breezeOn ? 1.4 : 0.35)));

      for (const g of grains) {
        let ax = 0, ay = GRAVITY;
        if (tracking || flowLift > 0.5) {
          const dx = g.x - px, dy = g.y - py, near = 0.3 + 0.7 * Math.exp(-(dx * dx + dy * dy) / 1800);
          ax += flowX * near; ay += flowY * near - flowLift * (0.45 + 0.55 * Math.sin(g.phase * 3 + t * g.spin));
        }
        if (breeze > 0.01) {
          ax += breeze * 55 * Math.sin(t * 0.7 + g.y * 0.18 + g.phase * 0.5);
          ay -= breeze * GRAVITY * (0.8 + 0.9 * Math.sin(t * 0.9 * g.spin + g.phase + g.x * 0.07));
        }
        g.vx += ax * dt; g.vy += ay * dt;
        if (Math.hypot(g.vx, g.vy) > 6) g.vx += Math.sin(time * 0.002 * g.spin + g.phase) * 45 * dt; // slow drift while afloat
        const damp = Math.exp(-g.drag * dt);
        g.vx *= damp; g.vy *= damp;
        g.x += g.vx * dt; g.y += g.vy * dt;
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < grains.length; i++) {
          const a = grains[i];
          for (let j = i + 1; j < grains.length; j++) {
            const b = grains[j];
            const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r + 0.3, d2 = dx * dx + dy * dy;
            if (d2 >= min * min || d2 < 0.0001) continue;
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (min - d) / 2;
            a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
            if (ny > 0.3 && b.touch) a.touch = true; else if (ny < -0.3 && a.touch) b.touch = true; // resting on a supported grain
            const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (rel < 0) { const k = rel * 0.6; a.vx += k * nx; a.vy += k * ny; b.vx -= k * nx; b.vy -= k * ny; }
          }
        }
        for (const g of grains) contain(g);
      }
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const g of grains) {
        const twinkle = 0.65 + 0.35 * Math.sin(time * 0.004 * g.spin + g.phase);
        ctx.fillStyle = g.color;
        ctx.globalAlpha = 0.16 * twinkle;
        ctx.beginPath(); ctx.arc(g.x, g.y, g.r + 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.75 + 0.25 * twinkle;
        ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    function tick(now: number) {
      const dt = Math.max(0, Math.min((now - last) / 1000, 1 / 30)) / 2;
      last = now;
      if (!breezeOn && now >= breezeAt) breezeOn = true;
      const before = grains.map(g => { g.touch = false; return [g.x, g.y]; });
      step(dt, now); step(dt, now);
      const stirred = breeze > 0.02 || Math.abs(flowX) + Math.abs(flowY) + flowLift > 3;
      let fastest = 0;
      grains.forEach((g, i) => {
        const moved = Math.hypot(g.x - before[i][0], g.y - before[i][1]) / (dt * 2 || 1);
        if (!stirred && g.touch && moved < 6) { g.vx *= 0.5; g.vy *= 0.5; } // resting grains stick instead of jittering
        fastest = Math.max(fastest, moved);
      });
      draw(now);
      calm = !stirred && fastest < 4 ? calm + 1 : 0;
      if (calm > 45) { // settled: sleep until the breeze is due
        frame = 0;
        timer = window.setTimeout(startBreeze, Math.max(0, breezeAt - performance.now()));
      } else frame = requestAnimationFrame(tick);
    }

    function startBreeze() {
      timer = 0; breezeOn = true; calm = 0;
      if (!frame && w) { last = performance.now(); frame = requestAnimationFrame(tick); }
    }

    // Any interaction: stop the breeze, postpone the next one, make sure the loop runs.
    const wake = () => {
      if (still || !w) return;
      calm = 0; breezeOn = false;
      breezeAt = performance.now() + BREEZE_MIN_MS + Math.random() * (BREEZE_MAX_MS - BREEZE_MIN_MS);
      window.clearTimeout(timer); timer = 0;
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };

    const resize = () => {
      const nw = host.clientWidth, nh = host.clientHeight;
      if (nw === w && nh === h) return;
      w = nw; h = nh;
      if (!w || !h) { cancelAnimationFrame(frame); window.clearTimeout(timer); frame = 0; timer = 0; return; }
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(Math.max(Math.round(w * h / 20), 48), 280);
      if (grains.length !== count) seed(count);
      if (still) { for (let i = 0; i < 900; i++) step(1 / 120, 0); draw(0); } else wake();
    };

    const onScroll = () => {
      const delta = Math.max(-90, Math.min(90, window.scrollY - lastScroll));
      lastScroll = window.scrollY;
      if (!delta || !w) return;
      // Scrolling down lifts the grains, scrolling up presses them down towards the floor.
      const force = Math.abs(delta) * (delta > 0 ? 1 : 0.7), dir = Math.sign(delta);
      for (const g of grains) { g.vy -= dir * force * (0.8 + Math.random()); g.vx += (Math.random() - 0.5) * force * 1.2; }
      wake();
    };

    // The pointer only sets what the liquid should do; step() eases towards it, so the
    // grains answer late and slowly instead of jumping.
    const onMove = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const x = event.clientX - box.left - host.clientLeft, y = event.clientY - box.top - host.clientTop;
      const mx = tracking ? x - px : 0, my = tracking ? y - py : 0;
      px = x; py = y; tracking = true;
      wantX = Math.max(-130, Math.min(130, wantX + mx * 7));
      wantY = Math.max(-90, Math.min(90, wantY + my * 5));
      wantLift = Math.min(200, wantLift + Math.hypot(mx, my) * 8);
      wake();
    };
    const onLeave = () => { tracking = false; };
    const onDown = () => { wantLift = Math.min(220, wantLift + 140); wake(); };

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    if (!still) {
      window.addEventListener("scroll", onScroll, { passive: true });
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerleave", onLeave);
      host.addEventListener("pointerdown", onDown);
    }
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return <canvas ref={ref} className="glitter-jar" aria-hidden="true" />;
}
