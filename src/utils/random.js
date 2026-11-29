export const randomInt = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
export const pickRandom = a => a[randomInt(0, a.length - 1)];
export const chance = p => Math.random() < p;
export const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
