export type CoreStatusKey = 'FREE' | 'USED' | 'RESERVED' | 'DAMAGED';

export interface EndInput {
  siteId?: number | null;
  closureId?: number | null;
}

export interface EndRecord {
  siteId: number | null;
  closureId: number | null;
}

/**
 * Ujung kabel harus terhubung ke TEPAT SATU: site atau closure.
 * Nilai null dan undefined sama-sama dianggap "kosong", karena form di frontend
 * biasanya mengirim { siteId: 1, closureId: null }.
 */
export function endKind(end: EndInput): 'site' | 'closure' | null {
  const hasSite = end.siteId != null;
  const hasClosure = end.closureId != null;
  if (hasSite === hasClosure) return null;
  return hasSite ? 'site' : 'closure';
}

/** True kalau ujung yang dikirim sama persis dengan ujung yang tersimpan (berarti tidak ada perubahan) */
export function isSameEnd(current: EndRecord | undefined, next: EndInput): boolean {
  if (!current) return false;
  return (
    (current.siteId ?? null) === (next.siteId ?? null) &&
    (current.closureId ?? null) === (next.closureId ?? null)
  );
}

export function emptyCoreStats(): Record<CoreStatusKey, number> {
  return { FREE: 0, USED: 0, RESERVED: 0, DAMAGED: 0 };
}

export function countCoreStats(cores: { status: CoreStatusKey }[]): Record<CoreStatusKey, number> {
  const stats = emptyCoreStats();
  for (const c of cores) stats[c.status]++;
  return stats;
}