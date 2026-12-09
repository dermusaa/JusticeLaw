// Per-account login throttling (complements the per-IP limiter in authRoutes).
// Stops credential stuffing spread across many IPs. In-memory: use Redis or a DB table when running several instances.
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
const MAX_TRACKED = 50_000; // bound memory under spraying attacks

const state = new Map(); // email -> { failures, firstAt, lockedUntil }

const now = () => Date.now();

export function isLocked(email) {
  const s = state.get(email);
  if (!s) return false;
  if (s.lockedUntil && s.lockedUntil > now()) return true;
  if (now() - s.firstAt > WINDOW_MS && !(s.lockedUntil > now())) state.delete(email);
  return false;
}

export function recordFailure(email) {
  const t = now();
  let s = state.get(email);
  if (!s || t - s.firstAt > WINDOW_MS) s = { failures: 0, firstAt: t, lockedUntil: 0 };
  s.failures += 1;
  if (s.failures >= MAX_FAILURES) s.lockedUntil = t + LOCK_MS;
  if (state.size >= MAX_TRACKED && !state.has(email)) state.delete(state.keys().next().value);
  state.set(email, s);
}

export const recordSuccess = (email) => state.delete(email);
export const _resetThrottle = () => state.clear(); // tests only
export const THROTTLE = { MAX_FAILURES, WINDOW_MS, LOCK_MS };
