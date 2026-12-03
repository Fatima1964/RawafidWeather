// Anidoodle, Copyright 2026 Alex Greenshpun. Apache-2.0.
// Browser adaptations of rng (core.ts), easeOut (seams.ts), and landSquash
// (motionKit.ts) at 4ae27d2c281fcfd01bce87ab13dc5ad4df81a795.
// This edition removes TypeScript and unused validation for the fixed landing.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function easeOut(t) {
  return 1 - Math.pow(Math.max(0, Math.min(1, 1-t)), 3);
}
export function landSquash(frame, landing, amount=0.24, frames=7) {
  const u = frame - landing;
  if (Math.abs(u)>frames) return [1,1];
  const sy = u<0 ? 1+amount*0.6*(1+u/frames) : 1-amount*(1-u/frames)**2;
  return [1/Math.sqrt(sy),sy];
}
