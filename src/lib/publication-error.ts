/** Turns a failed publication attempt into something worth reading in the server logs.
 * Supabase RPC failures arrive as plain objects, not Error instances, so a plain
 * `error.message` check loses the reason the database rejected the stage.
 */
export function describePublicationError(error: unknown): string {
  if (error instanceof Error) return error.message || 'Error with no message';
  if (error && typeof error === 'object') {
    const record = error as Record<string, unknown>;
    const parts = [
      typeof record['code'] === 'string' || typeof record['code'] === 'number' ? String(record['code']) : '',
      typeof record['message'] === 'string' ? record['message'] : '',
      typeof record['details'] === 'string' ? record['details'] : '',
    ].filter(Boolean);
    if (parts.length) return parts.join(' · ');
    try {
      const json = JSON.stringify(error);
      if (json && json !== '{}') return json.slice(0, 500);
    } catch {
      /* circular or non-serializable payload: fall through */
    }
  }
  return 'Unknown error';
}
