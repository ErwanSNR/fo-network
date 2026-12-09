export type AuditDelegate =
  | 'site'
  | 'client'
  | 'closure'
  | 'cable'
  | 'splice'
  | 'circuit'
  | 'appUser'
  | 'core';
export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'IMPORT';

export interface AuditTarget {
  entityType: string;
  delegate: AuditDelegate;
  action: AuditAction;
  entityId: number | null;
}

const ROOTS: Record<string, { entityType: string; delegate: AuditDelegate }> = {
  sites: { entityType: 'site', delegate: 'site' },
  clients: { entityType: 'client', delegate: 'client' },
  closures: { entityType: 'closure', delegate: 'closure' },
  cables: { entityType: 'cable', delegate: 'cable' },
  splices: { entityType: 'splice', delegate: 'splice' },
  circuits: { entityType: 'circuit', delegate: 'circuit' },
  users: { entityType: 'user', delegate: 'appUser' },
};

const WRITE_METHODS = ['POST', 'PATCH', 'PUT', 'DELETE'];

/**
 * Menentukan apa yang perlu dicatat dari sebuah request, berdasarkan method dan path-nya.
 * Mengembalikan null untuk request yang tidak perlu dicatat (GET, login, dsb).
 */
export function resolveAuditTarget(method: string, path: string): AuditTarget | null {
  const m = method.toUpperCase();
  if (!WRITE_METHODS.includes(m)) return null;

  let segments = path.split('/').filter(Boolean); // contoh: ['api', 'v1', 'cables', '5']
  if (segments[0] === 'api' && /^v\d+$/.test(segments[1] ?? '')) segments = segments.slice(2);

  const [root, second, third] = segments;

  // Kasus khusus: ubah status core -> PATCH /cables/cores/:coreId/status
  if (root === 'cables' && second === 'cores' && m === 'PATCH' && segments.length === 4) {
    const id = Number(third);
    if (!Number.isInteger(id)) return null;
    return { entityType: 'core', delegate: 'core', action: 'UPDATE', entityId: id };
  }

  // Kasus khusus: import CSV splice
  if (root === 'splices' && second === 'import' && m === 'POST' && segments.length === 2) {
    return { entityType: 'splice', delegate: 'splice', action: 'IMPORT', entityId: null };
  }

  const entity = ROOTS[root];
  if (!entity) return null;

  if (m === 'POST') {
    return segments.length === 1 ? { ...entity, action: 'CREATE', entityId: null } : null;
  }

  if (segments.length !== 2) return null;
  const id = Number(second);
  if (!Number.isInteger(id)) return null;
  return { ...entity, action: m === 'DELETE' ? 'DELETE' : 'UPDATE', entityId: id };
}

const SENSITIVE_KEYS = ['password', 'passwordHash', 'password_hash', 'token', 'access_token'];

/** Membuang field rahasia dari body sebelum disimpan ke audit log */
export function sanitizeBody(body: unknown): unknown {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return body;
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body)) {
    if (!SENSITIVE_KEYS.includes(key)) clean[key] = value;
  }
  return clean;
}

/** Mengubah nilai apa pun (termasuk Date) jadi JSON murni; null/undefined jadi undefined */
export function toJson(value: unknown): unknown {
  if (value === undefined || value === null) return undefined;
  return JSON.parse(JSON.stringify(value));
}