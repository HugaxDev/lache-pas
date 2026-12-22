// Hasard reproductible : la même graine donne la même montagne sur tous les téléphones.
export function hacher(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
export function bruit(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let u = x - xi, v = y - yi;
  u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
  const a = hacher(xi, yi, s), b = hacher(xi + 1, yi, s), c = hacher(xi, yi + 1, s), d = hacher(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, s, n = 3) {
  let t = 0, a = 0.5, somme = 0;
  for (let i = 0; i < n; i++) { t += a * bruit(x, y, s + i * 17); somme += a; x = x * 2.03 + 11.3; y = y * 2.03 + 7.7; a *= 0.5; }
  return t / somme;
}
export function tirage(graine) {
  let a = graine | 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const borne = (v, a, b) => v < a ? a : v > b ? b : v;
export const mel = (a, b, t) => a + (b - a) * t;
export const doux = (a, b, v) => { const t = borne((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
