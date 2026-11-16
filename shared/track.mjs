export const LENGTH = 580;
export const RADIUS = 0.38;
export const THEMES = {
  neon: { name: 'Neon Arena', sky: 0x07131d, road: 0x183a48, rail: 0x42ead5, accent: 0xff9552 },
  ice: { name: 'Buz Vadisi', sky: 0x142638, road: 0x6d9db1, rail: 0xc4fbff, accent: 0x668cff },
  lava: { name: 'Lav Fabrikası', sky: 0x1d1019, road: 0x44303a, rail: 0xff784a, accent: 0xffce67 }
};
export function center(s) { return 12 * Math.sin(s / 42) + 5 * Math.sin(s / 19); }
export function slopeX(s) { return 12 / 42 * Math.cos(s / 42) + 5 / 19 * Math.cos(s / 19); }
export function curvature(s) { return -12 / (42 * 42) * Math.sin(s / 42) - 5 / (19 * 19) * Math.sin(s / 19); }
export function height(s, l = 0) {
  const bumps = s > 405 && s < 460 ? 0.10 * Math.sin(s * 2) * Math.sin(Math.PI * (s - 405) / 55) : 0;
  return 72 - s * 0.105 + 0.22 * Math.sin(s / 15) + bumps + 0.014 * l * l;
}
export function width(s) {
  if (s > 220 && s < 275) return 5.8 - 3.0 * Math.sin(Math.PI * (s - 220) / 55);
  return 5.8;
}
export function world(s, l = 0, lift = 0) { return { x: center(s) + l, y: height(s, l) + lift, z: -s }; }
export function section(s) {
  if (s < 85) return 'Start rampası';
  if (s < 155) return 'S virajları';
  if (s < 220) return 'Dönen kanatlar';
  if (s < 275) return 'Daralan huni';
  if (s < 405) return 'Çift koridor';
  if (s < 470) return 'Sekmeli zemin';
  return 'Final düzlüğü';
}
export const BUMPERS = [
  { s: 103, l: -2.8, r: 0.8 }, { s: 119, l: 2.5, r: 0.8 },
  { s: 138, l: 0, r: 1.0 }, { s: 287, l: -3.0, r: 0.85 },
  { s: 329, l: -3.5, r: 0.8 }, { s: 354, l: -1.8, r: 0.8 },
  { s: 380, l: 3.3, r: 1.0 }, { s: 427, l: 0, r: 0.7 }
];
export const SPINNERS = [{ s: 172, l: 0, length: 4.1, speed: 0.75 }, { s: 204, l: 0, length: 3.6, speed: -0.9 }];
export function hash(text) { let h = 2166136261; for (const c of String(text)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function clean(text, max = 64) {
  return Array.from(String(text ?? '').replace(/[\p{Cc}\p{Cf}]/gu, '').trim()).slice(0, max).join('');
}
