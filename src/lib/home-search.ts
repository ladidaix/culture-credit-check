import { CONFIDENCES, ROLES } from "@/lib/credit-constants";

export type HomeSearch = {
  q?: string;
  role?: string[];
  confidence?: string[];
  record?: string | undefined;
  demo?: boolean | undefined;
};

function readList(value: unknown, allowed: readonly string[]): string[] {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  return raw.filter((v): v is string => typeof v === "string" && allowed.includes(v));
}

export const foldAccents = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function buildHomeSearch(q: string, roles: string[], confidences: string[]): HomeSearch {
  const out: HomeSearch = {};
  if (q) out.q = foldAccents(q);
  if (roles.length > 0) out.role = roles;
  if (confidences.length > 0) out.confidence = confidences;
  return out;
}

export function readHomeSearch(search: Record<string, unknown>): HomeSearch {
  const rawQ = search["q"];
  const q = typeof rawQ === "string" ? rawQ : typeof rawQ === "number" ? String(rawQ) : "";
  const out = buildHomeSearch(
    q,
    readList(search["role"], ROLES),
    readList(search["confidence"], CONFIDENCES),
  );
  const record = search["record"];
  if (typeof record === "string" && record.trim()) out.record = record;
  if (search["demo"] === true || search["demo"] === "true") out.demo = true;
  return out;
}
